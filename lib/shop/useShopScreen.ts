import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';

import { useInventory } from '../../features/inventory/inventory.context';
import { AVATAR_LABELS } from '../../features/profile/avatar.constants';
import { beginGardenJourneyOnFirstSeeds } from '../../features/garden/garden.journey';
import { ALL_SHOP_LISTINGS } from '../../features/shop/shop.constants';
import {
  applyAvatarPurchase,
  applyConsumableShopPurchase,
  applyResourceShopPurchase,
  applySeedShopPurchase,
  checkAvatarPurchase,
  getShopQuantityLimits,
} from '../../features/shop/shop.logic';
import { getShopListingDisplay } from '../../features/shop/shopListingDisplay';
import {
  isAvatarListing,
  isConsumableShopListing,
  isCosmeticListing,
  isResourceShopListing,
  isSeedShopListing,
  type ShopAvatarListing,
  type ShopListing,
} from '../../features/shop/shop.types';
import type { ShopPurchaseRequest } from '../../components/shop/ShopPurchaseSheet';
import { formatTemplate } from '../i18n/formatTemplate';
import { useTranslation } from '../i18n/useTranslation';
import type { EarthitySave } from '../shared/types';
import { loadSave, updateSave } from '../storage/storage';
import { appAlert, appToast } from '../ui/appAlert';
import { useMapShellOverlay } from '../map/MapShellOverlayContext';

export function useShopScreen() {
  const { t, lang } = useTranslation();
  const { reload: reloadInventory } = useInventory();
  const { closeOverlay, activeOverlay } = useMapShellOverlay();
  const [dobri, setDobri] = useState(0);
  const [unlockedAvatars, setUnlockedAvatars] = useState<string[]>([]);
  const [equippedAvatar, setEquippedAvatar] = useState<string | null>(null);
  const [ownedCounts, setOwnedCounts] = useState<Record<string, number>>({});
  const [purchaseRequest, setPurchaseRequest] = useState<ShopPurchaseRequest | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);

  const syncFromSave = useCallback((save: EarthitySave) => {
    setDobri(save.dobri);
    setUnlockedAvatars(save.unlockedAvatars);
    setEquippedAvatar(save.avatar);
    setOwnedCounts(
      Object.fromEntries(
        ALL_SHOP_LISTINGS.map((listing) => [
          listing.id,
          getShopQuantityLimits(save, listing).owned,
        ])
      )
    );
  }, []);

  const reloadShopState = useCallback(async () => {
    syncFromSave(await loadSave());
  }, [syncFromSave]);

  useFocusEffect(
    useCallback(() => {
      void reloadShopState();
    }, [reloadShopState])
  );

  const equipAvatar = useCallback(
    (avatarId: string) => {
      void updateSave({ avatar: avatarId })
        .then(() => {
          setEquippedAvatar(avatarId);
          appToast(
            formatTemplate(t.shopAvatarEquippedToast, {
              name: AVATAR_LABELS[avatarId] ?? avatarId,
            }),
            { tone: 'success' }
          );
        })
        .catch((e) => {
          console.warn('Shop equip error', e);
        });
    },
    [t]
  );

  const closePurchase = useCallback(() => {
    setPurchaseRequest(null);
  }, []);

  const openPurchaseSheet = useCallback(
    (listing: ShopListing) => {
      void (async () => {
        const save = await loadSave();
        syncFromSave(save);
        setPurchaseRequest({
          listing,
          limits: getShopQuantityLimits(save, listing),
          dobri: save.dobri,
        });
      })().catch((e) => {
        console.warn('Shop purchase sheet error', e);
      });
    },
    [syncFromSave]
  );

  /**
   * The whole purchase runs inside a single `updateSave` updater so the balance check
   * and the debit see the same snapshot — previously they were two separate loads.
   */
  const confirmPurchase = useCallback(
    (quantity: number) => {
      const request = purchaseRequest;
      if (!request || isPurchasing) return;
      const { listing } = request;

      setIsPurchasing(true);
      void (async () => {
        let granted = 0;
        let startedGardenJourney = false;

        const next = await updateSave((save) => {
          const limits = getShopQuantityLimits(save, listing);
          const units = Math.min(Math.max(1, Math.floor(quantity)), limits.max);
          if (units < 1) return {};

          if (isResourceShopListing(listing)) {
            granted = units * limits.amountPerUnit;
            return applyResourceShopPurchase(save, listing, units);
          }
          if (isSeedShopListing(listing)) {
            granted = units * limits.amountPerUnit;
            const seeds = applySeedShopPurchase(save, listing, units);
            // Pre-purchase save: the just-granted pack must not count as "already had seeds".
            const journey = beginGardenJourneyOnFirstSeeds(save);
            if (journey.homeGarden) startedGardenJourney = true;
            return { ...seeds, ...journey };
          }
          if (isConsumableShopListing(listing)) {
            granted = units * limits.amountPerUnit;
            return applyConsumableShopPurchase(save, listing, units);
          }
          if (isAvatarListing(listing) && checkAvatarPurchase(save, listing) === 'ok') {
            granted = 1;
            return applyAvatarPurchase(save, listing);
          }
          return {};
        });

        syncFromSave(next);
        setPurchaseRequest(null);

        if (granted < 1) {
          appToast(t.shopPurchaseUnavailable, { tone: 'warning' });
          return;
        }

        const name = getShopListingDisplay(listing, lang).label;

        if (isAvatarListing(listing)) {
          appAlert(t.shopPurchaseSuccess, name, [
            { text: t.shopEquipLater, style: 'cancel' },
            { text: t.shopEquipNow, onPress: () => equipAvatar(listing.avatarId) },
          ]);
          return;
        }

        await reloadInventory();
        appToast(
          formatTemplate(t.shopPurchaseSuccessCount, { name, count: String(granted) }),
          { tone: 'success', emoji: '🛍️' }
        );
        if (startedGardenJourney && activeOverlay === 'shop') {
          closeOverlay();
        }
      })()
        .catch((e) => {
          console.warn('Shop purchase error', e);
          appToast(t.shopPurchaseFailed, { tone: 'warning' });
        })
        .finally(() => {
          setIsPurchasing(false);
        });
    },
    [activeOverlay, closeOverlay, equipAvatar, isPurchasing, lang, purchaseRequest, reloadInventory, syncFromSave, t]
  );

  const tryPurchaseAvatar = useCallback(
    (listing: ShopAvatarListing) => {
      void (async () => {
        const save = await loadSave();
        const result = checkAvatarPurchase(save, listing);

        if (result === 'already_owned') {
          if (listing.avatarId === equippedAvatar) {
            appToast(t.shopAlreadyEquipped);
            return;
          }
          appAlert(t.shopAvatarOwned, AVATAR_LABELS[listing.avatarId] ?? listing.avatarId, [
            { text: t.shopEquipLater, style: 'cancel' },
            { text: t.shopEquipNow, onPress: () => equipAvatar(listing.avatarId) },
          ]);
          return;
        }
        if (result === 'not_enough_dobri') {
          appToast(t.shopNotEnoughDobri, { tone: 'warning' });
          return;
        }

        openPurchaseSheet(listing);
      })().catch((e) => {
        console.warn('Shop purchase check error', e);
      });
    },
    [equipAvatar, equippedAvatar, openPurchaseSheet, t]
  );

  const tryPurchase = useCallback(
    (listing: ShopListing) => {
      if (isCosmeticListing(listing)) {
        appToast(t.shopItemComingSoon);
        return;
      }
      if (isAvatarListing(listing)) {
        tryPurchaseAvatar(listing);
        return;
      }
      if (!listing.available) {
        appToast(t.shopItemComingSoon);
        return;
      }
      if (dobri < listing.priceDobri) {
        appToast(t.shopNotEnoughDobri, { tone: 'warning' });
        return;
      }
      openPurchaseSheet(listing);
    },
    [dobri, openPurchaseSheet, t, tryPurchaseAvatar]
  );

  return {
    dobri,
    unlockedAvatars,
    equippedAvatar,
    ownedCounts,
    tryPurchase,
    purchaseRequest,
    isPurchasing,
    confirmPurchase,
    closePurchase,
  };
}

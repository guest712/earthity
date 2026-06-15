import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { AVATAR_LABELS } from '../../features/profile/avatar.constants';
import { applyAvatarPurchase, checkAvatarPurchase } from '../../features/shop/shop.logic';
import type { ShopListing } from '../../features/shop/shop.types';
import { formatTemplate } from '../i18n/formatTemplate';
import { useTranslation } from '../i18n/useTranslation';
import { loadSave, updateSave } from '../storage/storage';

export function useShopScreen() {
  const { t } = useTranslation();
  const [dobri, setDobri] = useState(0);
  const [unlockedAvatars, setUnlockedAvatars] = useState<string[]>([]);
  const [equippedAvatar, setEquippedAvatar] = useState<string | null>(null);

  const reloadShopState = useCallback(async () => {
    const save = await loadSave();
    setDobri(save.dobri);
    setUnlockedAvatars(save.unlockedAvatars);
    setEquippedAvatar(save.avatar);
  }, []);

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
          Alert.alert(t.shopEquipNow, AVATAR_LABELS[avatarId] ?? avatarId);
        })
        .catch((e) => {
          console.warn('Shop equip error', e);
        });
    },
    [t]
  );

  const completePurchase = useCallback(
    (listing: ShopListing) => {
      void (async () => {
        const save = await loadSave();
        const patch = applyAvatarPurchase(save, listing);
        const next = await updateSave(patch);
        setDobri(next.dobri);
        setUnlockedAvatars(next.unlockedAvatars);

        const name = AVATAR_LABELS[listing.avatarId] ?? listing.avatarId;
        Alert.alert(t.shopPurchaseSuccess, undefined, [
          { text: t.shopEquipLater, style: 'cancel' },
          { text: t.shopEquipNow, onPress: () => equipAvatar(listing.avatarId) },
        ]);
      })().catch((e) => {
        console.warn('Shop purchase error', e);
      });
    },
    [equipAvatar, t]
  );

  const tryPurchase = useCallback(
    (listing: ShopListing) => {
      void (async () => {
        const save = await loadSave();
        const result = checkAvatarPurchase(save, listing);

        if (result === 'already_owned') {
          if (listing.avatarId === equippedAvatar) {
            Alert.alert(t.shopAlreadyEquipped);
            return;
          }
          Alert.alert(t.shopAvatarOwned, undefined, [
            { text: t.shopEquipLater, style: 'cancel' },
            { text: t.shopEquipNow, onPress: () => equipAvatar(listing.avatarId) },
          ]);
          return;
        }
        if (result === 'not_enough_dobri') {
          Alert.alert(t.shopNotEnoughDobri);
          return;
        }

        const name = AVATAR_LABELS[listing.avatarId] ?? listing.avatarId;
        Alert.alert(
          t.shopPurchaseConfirmTitle,
          formatTemplate(t.shopPurchaseConfirmMessage, {
            name,
            price: String(listing.priceDobri),
            currency: t.dobriki,
          }),
          [
            { text: t.no, style: 'cancel' },
            { text: t.yes, onPress: () => completePurchase(listing) },
          ]
        );
      })().catch((e) => {
        console.warn('Shop purchase check error', e);
      });
    },
    [completePurchase, equipAvatar, equippedAvatar, t]
  );

  return { dobri, unlockedAvatars, equippedAvatar, tryPurchase };
}

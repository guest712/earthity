import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { applyAvatarPurchase, checkAvatarPurchase } from '../../features/shop/shop.logic';
import type { ShopListing } from '../../features/shop/shop.types';
import { useTranslation } from '../i18n/useTranslation';
import { loadSave, updateSave } from '../storage/storage';

export function useShopScreen() {
  const { t } = useTranslation();
  const [dobri, setDobri] = useState(0);
  const [unlockedAvatars, setUnlockedAvatars] = useState<string[]>([]);

  const reloadShopState = useCallback(async () => {
    const save = await loadSave();
    setDobri(save.dobri);
    setUnlockedAvatars(save.unlockedAvatars);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reloadShopState();
    }, [reloadShopState])
  );

  const tryPurchase = useCallback(
    (listing: ShopListing) => {
      void (async () => {
        const save = await loadSave();
        const result = checkAvatarPurchase(save, listing);

        if (result === 'already_owned') {
          Alert.alert(t.shopAvatarOwned);
          return;
        }
        if (result === 'not_enough_dobri') {
          Alert.alert(t.shopNotEnoughDobri);
          return;
        }

        const patch = applyAvatarPurchase(save, listing);
        const next = await updateSave(patch);
        setDobri(next.dobri);
        setUnlockedAvatars(next.unlockedAvatars);
        Alert.alert(t.shopPurchaseSuccess);
      })().catch((e) => {
        console.warn('Shop purchase error', e);
      });
    },
    [t]
  );

  return { dobri, unlockedAvatars, tryPurchase };
}

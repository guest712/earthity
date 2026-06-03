import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import type { ShopListing } from '../../features/shop/shop.types';
import { useTranslation } from '../i18n/useTranslation';
import { loadSave } from '../storage/storage';

/** MVP stub: balance is read-only on tab focus; purchases are not wired to save yet. */
export function useShopScreen() {
  const { t } = useTranslation();
  const [dobri, setDobri] = useState(0);

  const reloadBalance = useCallback(async () => {
    const save = await loadSave();
    setDobri(save.dobri);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reloadBalance();
    }, [reloadBalance])
  );

  const tryPurchase = useCallback(
    (_listing: ShopListing) => {
      Alert.alert(t.shopItemComingSoon);
    },
    [t]
  );

  return { dobri, tryPurchase };
}

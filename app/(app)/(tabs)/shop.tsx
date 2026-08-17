import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ShopAvatarSlot from '../../../components/shop/ShopAvatarSlot';
import ShopCategoryTabs from '../../../components/shop/ShopCategoryTabs';
import ShopItemSlot from '../../../components/shop/ShopItemSlot';
import ShopPurchaseSheet from '../../../components/shop/ShopPurchaseSheet';
import {
  getShopCategoryLabelKey,
  SHOP_LISTINGS_BY_CATEGORY,
} from '../../../features/shop/shop.constants';
import { isAvatarListing, type ShopCategory } from '../../../features/shop/shop.types';
import { formatTemplate } from '../../../lib/i18n/formatTemplate';
import { useTranslation } from '../../../lib/i18n/useTranslation';
import { useShopScreen } from '../../../lib/shop/useShopScreen';

type ShopScreenProps = {
  embedded?: boolean;
};

export default function ShopScreen({ embedded = false }: ShopScreenProps) {
  const { t, lang } = useTranslation();
  const {
    dobri,
    unlockedAvatars,
    equippedAvatar,
    ownedCounts,
    tryPurchase,
    purchaseRequest,
    isPurchasing,
    confirmPurchase,
    closePurchase,
  } = useShopScreen();
  const [category, setCategory] = useState<ShopCategory>('avatars');
  const listings = SHOP_LISTINGS_BY_CATEGORY[category];
  const sectionKey = getShopCategoryLabelKey(category);
  const gridColumns = category === 'consumables' || category === 'resources' ? 2 : 3;

  const content = (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>{t.shopTitle}</Text>
        <Text style={styles.subtitle}>{t.shopSubtitle}</Text>
        <Text style={styles.balance}>
          {formatTemplate(t.shopYourDobri, { amount: String(dobri) })}
        </Text>
      </View>

      <ShopCategoryTabs t={t} active={category} onChange={setCategory} />

      <Text style={styles.sectionTitle}>{t[sectionKey]}</Text>

      <FlatList
        key={category}
        data={listings}
        numColumns={gridColumns}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={gridColumns > 1 ? styles.gridRow : undefined}
        renderItem={({ item }) => {
          if (isAvatarListing(item)) {
            return (
              <ShopAvatarSlot
                listing={item}
                dobri={dobri}
                owned={unlockedAvatars.includes(item.avatarId)}
                equipped={equippedAvatar === item.avatarId}
                onPress={() => tryPurchase(item)}
              />
            );
          }
          return (
            <ShopItemSlot
              listing={item}
              lang={lang}
              t={t}
              dobri={dobri}
              owned={ownedCounts[item.id] ?? 0}
              onPress={() => tryPurchase(item)}
            />
          );
        }}
      />

      <ShopPurchaseSheet
        request={purchaseRequest}
        lang={lang}
        t={t}
        busy={isPurchasing}
        onConfirm={confirmPurchase}
        onClose={closePurchase}
      />
    </>
  );

  if (embedded) {
    return <View style={styles.container}>{content}</View>;
  }

  return <SafeAreaView style={styles.container}>{content}</SafeAreaView>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0c120c' },
  header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
  title: { fontSize: 22, color: '#e8e4d8', letterSpacing: 0.5 },
  subtitle: {
    fontSize: 13,
    color: 'rgba(232,228,216,0.55)',
    marginTop: 4,
  },
  balance: {
    fontSize: 14,
    color: '#e8c97a',
    marginTop: 12,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 12,
    color: 'rgba(232,228,216,0.5)',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  grid: { paddingHorizontal: 10, paddingBottom: 40 },
  gridRow: { justifyContent: 'flex-start' },
});

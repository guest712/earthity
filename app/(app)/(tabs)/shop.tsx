import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ShopAvatarSlot from '../../../components/shop/ShopAvatarSlot';
import { SHOP_LISTINGS_BY_CATEGORY } from '../../../features/shop/shop.constants';
import { formatTemplate } from '../../../lib/i18n/formatTemplate';
import { useTranslation } from '../../../lib/i18n/useTranslation';
import { useShopScreen } from '../../../lib/shop/useShopScreen';

export default function ShopScreen() {
  const { t } = useTranslation();
  const { dobri, unlockedAvatars, equippedAvatar, tryPurchase } = useShopScreen();
  const avatarListings = SHOP_LISTINGS_BY_CATEGORY.avatars;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.shopTitle}</Text>
        <Text style={styles.subtitle}>{t.shopSubtitle}</Text>
        <Text style={styles.balance}>
          {formatTemplate(t.shopYourDobri, { amount: String(dobri) })}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>{t.shopCategoryAvatars}</Text>

      <FlatList
        data={avatarListings}
        numColumns={3}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.gridRow}
        renderItem={({ item }) => (
          <ShopAvatarSlot
            listing={item}
            dobri={dobri}
            owned={unlockedAvatars.includes(item.avatarId)}
            equipped={equippedAvatar === item.avatarId}
            onPress={() => tryPurchase(item)}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0c120c' },
  header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12 },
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

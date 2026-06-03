import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import type { ShopListing } from '@/features/shop/shop.types';
import { useTranslation } from '@/lib/i18n/useTranslation';
import { formatTemplate } from '@/lib/i18n/formatTemplate';

type Props = {
  listing: ShopListing;
  dobri: number;
  onPress: () => void;
};

export default function ShopAvatarSlot({ listing, dobri, onPress }: Props) {
  const { t } = useTranslation();
  const canAfford = dobri >= listing.priceDobri;

  return (
    <TouchableOpacity
      style={[styles.slot, canAfford ? styles.slotAffordable : styles.slotLocked]}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`${t.shopEmptySlot}, ${listing.priceDobri} ${t.dobriki}`}
    >
      <View style={styles.placeholderInner}>
        <Text style={styles.placeholderMark}>?</Text>
      </View>
      <Text style={styles.slotLabel}>{t.shopEmptySlot}</Text>
      <Text style={[styles.price, canAfford ? styles.priceOk : styles.priceBad]}>
        {formatTemplate(t.shopPriceDobri, {
          price: String(listing.priceDobri),
          currency: t.dobriki,
        })}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
    margin: 6,
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e3020',
    backgroundColor: '#0f1a0f',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  slotAffordable: {
    borderColor: '#2d6a3f',
  },
  slotLocked: {
    opacity: 0.85,
  },
  placeholderInner: {
    width: 56,
    height: 56,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#1e3020',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0c120c',
  },
  placeholderMark: {
    fontSize: 28,
    color: 'rgba(232, 228, 216, 0.25)',
    fontWeight: '600',
  },
  slotLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.45)',
    marginTop: 8,
    textAlign: 'center',
  },
  price: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'center',
  },
  priceOk: {
    color: '#e8c97a',
  },
  priceBad: {
    color: '#d49797',
  },
});

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { getShopListingDisplay } from '../../features/shop/shopListingDisplay';
import type { ShopListing } from '../../features/shop/shop.types';
import { formatTemplate } from '../../lib/i18n/formatTemplate';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import type { LanguageCode } from '../../lib/shared/types';

type Props = {
  /** Any non-avatar listing — avatars keep their own portrait slot. */
  listing: Exclude<ShopListing, { kind: 'avatar' }>;
  lang: LanguageCode;
  t: LocaleStrings;
  dobri: number;
  owned?: number;
  onPress: () => void;
};

export default function ShopItemSlot({ listing, lang, t, dobri, owned = 0, onPress }: Props) {
  const { label, description, emoji } = getShopListingDisplay(listing, lang);
  const available = listing.available;
  const canAfford = available && dobri >= listing.priceDobri;

  return (
    <TouchableOpacity
      style={[
        styles.slot,
        available ? (canAfford ? styles.slotAffordable : styles.slotLocked) : styles.slotSoon,
      ]}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={
        available
          ? `${label}, ${listing.priceDobri} ${t.dobriki}`
          : `${label}, ${t.shopItemComingSoon}`
      }
    >
      <View style={styles.emojiWrap}>
        <Text style={styles.emoji}>{emoji ?? '🛍️'}</Text>
        {!available ? (
          <View style={styles.soonBadge}>
            <Text style={styles.soonText}>⏳</Text>
          </View>
        ) : null}
      </View>

      {owned > 0 ? (
        <View style={styles.ownedBadge}>
          <Text style={styles.ownedText}>×{owned}</Text>
        </View>
      ) : null}

      <Text style={styles.slotLabel} numberOfLines={2}>
        {label}
      </Text>
      {description ? (
        <Text style={styles.effect} numberOfLines={3}>
          {description}
        </Text>
      ) : null}
      <Text
        style={[
          styles.price,
          !available ? styles.priceSoon : canAfford ? styles.priceOk : styles.priceBad,
        ]}
      >
        {available
          ? formatTemplate(t.shopPriceDobri, {
              price: String(listing.priceDobri),
              currency: t.dobriki,
            })
          : t.shopItemComingSoon}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
    margin: 6,
    minHeight: 148,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e3020',
    backgroundColor: '#0f1a0f',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  slotAffordable: {
    borderColor: '#2d6a3f',
  },
  slotLocked: {
    opacity: 0.9,
  },
  slotSoon: {
    opacity: 0.85,
    borderColor: '#2a2a1e',
  },
  emojiWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#1e3020',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0c120c',
  },
  emoji: {
    fontSize: 28,
  },
  soonBadge: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(12, 18, 12, 0.5)',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soonText: {
    fontSize: 18,
  },
  ownedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    minWidth: 26,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(126, 217, 139, 0.4)',
    backgroundColor: '#16261a',
  },
  ownedText: {
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
    color: '#9fd4a8',
  },
  slotLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.65)',
    marginTop: 8,
    textAlign: 'center',
    minHeight: 24,
    fontWeight: '600',
  },
  effect: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 12,
    minHeight: 36,
  },
  price: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 6,
    textAlign: 'center',
  },
  priceOk: {
    color: '#e8c97a',
  },
  priceBad: {
    color: '#d49797',
  },
  priceSoon: {
    color: 'rgba(232,228,216,0.45)',
    fontWeight: '600',
  },
});

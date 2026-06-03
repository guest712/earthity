import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import {
  AVATAR_LABELS,
  getAvatarById,
} from '../../features/profile/avatar.constants';
import type { ShopListing } from '../../features/shop/shop.types';
import { formatTemplate } from '../../lib/i18n/formatTemplate';
import { useTranslation } from '../../lib/i18n/useTranslation';

type Props = {
  listing: ShopListing;
  dobri: number;
  owned: boolean;
  onPress: () => void;
};

export default function ShopAvatarSlot({ listing, dobri, owned, onPress }: Props) {
  const { t } = useTranslation();
  const avatar = getAvatarById(listing.avatarId);
  const label = AVATAR_LABELS[listing.avatarId] ?? listing.avatarId;
  const canAfford = dobri >= listing.priceDobri;

  return (
    <TouchableOpacity
      style={[
        styles.slot,
        owned ? styles.slotOwned : canAfford ? styles.slotAffordable : styles.slotLocked,
      ]}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${listing.priceDobri} ${t.dobriki}`}
    >
      <View style={[styles.imageWrap, owned && styles.imageWrapOwned]}>
        {avatar ? (
          <Image source={avatar.image} style={styles.image} />
        ) : (
          <Text style={styles.placeholderMark}>?</Text>
        )}
        {!owned ? (
          <View style={styles.lockBadge}>
            <Text style={styles.lockText}>🔒</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.slotLabel} numberOfLines={1}>
        {owned ? t.shopAvatarOwned : label}
      </Text>
      {!owned ? (
        <Text style={[styles.price, canAfford ? styles.priceOk : styles.priceBad]}>
          {formatTemplate(t.shopPriceDobri, {
            price: String(listing.priceDobri),
            currency: t.dobriki,
          })}
        </Text>
      ) : null}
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
    opacity: 0.9,
  },
  slotOwned: {
    borderColor: '#5aad6a',
    opacity: 0.75,
  },
  imageWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#1e3020',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0c120c',
  },
  imageWrapOwned: {
    borderColor: '#5aad6a',
  },
  image: {
    width: 52,
    height: 52,
    borderRadius: 26,
    resizeMode: 'cover',
  },
  lockBadge: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(12, 18, 12, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockText: {
    fontSize: 18,
  },
  placeholderMark: {
    fontSize: 28,
    color: 'rgba(232, 228, 216, 0.25)',
    fontWeight: '600',
  },
  slotLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.55)',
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

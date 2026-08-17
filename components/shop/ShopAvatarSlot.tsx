import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import {
  AVATAR_LABELS,
  getAvatarById,
} from '../../features/profile/avatar.constants';
import type { ShopAvatarListing } from '../../features/shop/shop.types';
import { formatTemplate } from '../../lib/i18n/formatTemplate';
import { useTranslation } from '../../lib/i18n/useTranslation';

type Props = {
  listing: ShopAvatarListing;
  dobri: number;
  owned: boolean;
  equipped?: boolean;
  onPress: () => void;
};

export default function ShopAvatarSlot({
  listing,
  dobri,
  owned,
  equipped = false,
  onPress,
}: Props) {
  const { t } = useTranslation();
  const avatar = getAvatarById(listing.avatarId);
  const label = AVATAR_LABELS[listing.avatarId] ?? listing.avatarId;
  const canAfford = dobri >= listing.priceDobri;

  return (
    <TouchableOpacity
      style={[
        styles.slot,
        owned ? styles.slotOwned : canAfford ? styles.slotAffordable : styles.slotLocked,
        equipped && styles.slotEquipped,
      ]}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${listing.priceDobri} ${t.dobriki}`}
    >
      <View style={[styles.imageWrap, owned && styles.imageWrapOwned, equipped && styles.imageWrapEquipped]}>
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
        {equipped ? (
          <View style={styles.equippedBadge}>
            <Text style={styles.equippedCheck}>✓</Text>
          </View>
        ) : null}
      </View>
      <Text
        style={[styles.slotLabel, equipped && styles.slotLabelEquipped]}
        numberOfLines={1}
      >
        {equipped ? t.shopEquipped : label}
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
  slotEquipped: {
    borderColor: '#e8c97a',
    backgroundColor: '#161a0d',
    opacity: 1,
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
  imageWrapEquipped: {
    borderColor: '#e8c97a',
  },
  equippedBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#e8c97a',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#0c120c',
  },
  equippedCheck: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0c120c',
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
  slotLabelEquipped: {
    color: '#e8c97a',
    fontWeight: '700',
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

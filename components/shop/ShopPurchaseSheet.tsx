import { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ShopQuantityLimits } from '../../features/shop/shop.logic';
import { getShopListingDisplay } from '../../features/shop/shopListingDisplay';
import type { ShopListing } from '../../features/shop/shop.types';
import { formatTemplate } from '../../lib/i18n/formatTemplate';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import type { LanguageCode } from '../../lib/shared/types';
import { DevToolsLayer } from '../../lib/dev/DevToolsHostContext';

export type ShopPurchaseRequest = {
  listing: ShopListing;
  limits: ShopQuantityLimits;
  dobri: number;
};

type Props = {
  request: ShopPurchaseRequest | null;
  lang: LanguageCode;
  t: LocaleStrings;
  busy?: boolean;
  onConfirm: (quantity: number) => void;
  onClose: () => void;
};

export default function ShopPurchaseSheet({
  request,
  lang,
  t,
  busy = false,
  onConfirm,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const [quantity, setQuantity] = useState(1);

  const listingId = request?.listing.id ?? null;
  useEffect(() => {
    setQuantity(1);
  }, [listingId]);

  const display = useMemo(
    () => (request ? getShopListingDisplay(request.listing, lang) : null),
    [lang, request]
  );

  if (!request || !display) {
    return null;
  }

  const { listing, limits, dobri } = request;
  const max = limits.max;
  const blocked = max < 1;
  const safeQuantity = Math.min(Math.max(quantity, 1), Math.max(max, 1));
  const total = listing.priceDobri * safeQuantity;
  const granted = limits.amountPerUnit * safeQuantity;
  const balanceAfter = Math.max(0, dobri - total);
  const storageBlocked = limits.maxByStorage < 1;

  const blockedReason = storageBlocked ? t.shopStorageFull : t.shopNotEnoughDobri;

  const step = (delta: number) => {
    setQuantity((current) => {
      const next = Math.min(Math.max(current + delta, 1), Math.max(max, 1));
      return next;
    });
  };

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View entering={FadeIn.duration(140)} style={styles.root}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t.commonClose}
        />
        <Animated.View
          entering={FadeInDown.duration(210)}
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 14, 22) }]}
        >
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.iconWrap}>
              {display.image ? (
                <Image source={display.image} style={styles.iconImage} />
              ) : (
                <Text style={styles.iconEmoji}>{display.emoji ?? '🛍️'}</Text>
              )}
            </View>
            <View style={styles.headerCopy}>
              <Text style={styles.title} numberOfLines={2}>
                {display.label}
              </Text>
              {display.description ? (
                <Text style={styles.description} numberOfLines={3}>
                  {display.description}
                </Text>
              ) : null}
              <Text style={styles.unitPrice}>
                {formatTemplate(t.shopPriceDobri, {
                  price: String(listing.priceDobri),
                  currency: t.dobriki,
                })}
              </Text>
            </View>
          </View>

          {limits.supportsQuantity ? (
            <View style={styles.quantityBlock}>
              <Text style={styles.sectionLabel}>{t.shopQuantityLabel}</Text>
              <View style={styles.stepper}>
                <StepperButton
                  label="−"
                  disabled={blocked || safeQuantity <= 1}
                  accessibilityLabel={t.shopQuantityDecrease}
                  onPress={() => step(-1)}
                />
                <View style={styles.quantityValueWrap}>
                  <Text style={styles.quantityValue}>{blocked ? '0' : safeQuantity}</Text>
                </View>
                <StepperButton
                  label="+"
                  disabled={blocked || safeQuantity >= max}
                  accessibilityLabel={t.shopQuantityIncrease}
                  onPress={() => step(1)}
                />
                <TouchableOpacity
                  style={[styles.maxButton, blocked ? styles.buttonDisabled : null]}
                  disabled={blocked}
                  activeOpacity={0.85}
                  onPress={() => setQuantity(max)}
                  accessibilityRole="button"
                  accessibilityLabel={t.shopQuantityMaxButton}
                >
                  <Text style={styles.maxButtonText}>{t.shopQuantityMaxButton}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          <View style={styles.summary}>
            {limits.supportsQuantity ? (
              <SummaryRow
                label={t.shopYouGet}
                value={formatTemplate(t.shopAmountPieces, { amount: String(granted) })}
              />
            ) : null}
            {limits.cap !== null && limits.supportsQuantity ? (
              <SummaryRow
                label={t.shopOwnedCount}
                value={`${limits.owned} / ${limits.cap}`}
              />
            ) : null}
            <SummaryRow
              label={t.shopQuantityTotal}
              value={`${total} ${t.dobriki}`}
              emphasis
            />
            <SummaryRow label={t.shopBalanceAfter} value={`${balanceAfter} ${t.dobriki}`} />
          </View>

          {blocked ? <Text style={styles.blockedNote}>{blockedReason}</Text> : null}

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.actionButton, styles.cancelButton]}
              activeOpacity={0.85}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t.no}
            >
              <Text style={styles.cancelText}>{t.no}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.confirmButton,
                blocked || busy ? styles.buttonDisabled : null,
              ]}
              disabled={blocked || busy}
              activeOpacity={0.85}
              onPress={() => onConfirm(safeQuantity)}
              accessibilityRole="button"
              accessibilityLabel={t.shopBuyAction}
            >
              <Text style={styles.confirmText}>{t.shopBuyAction}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
        <DevToolsLayer />
      </Animated.View>
    </Modal>
  );
}

function StepperButton({
  label,
  disabled,
  accessibilityLabel,
  onPress,
}: {
  label: string;
  disabled: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.stepButton, disabled ? styles.buttonDisabled : null]}
      disabled={disabled}
      activeOpacity={0.85}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Text style={styles.stepButtonText}>{label}</Text>
    </TouchableOpacity>
  );
}

function SummaryRow({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, emphasis ? styles.summaryValueEmphasis : null]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2, 8, 4, 0.68)',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: 'rgba(96, 180, 116, 0.52)',
    backgroundColor: '#0f1a10',
    paddingHorizontal: 20,
    paddingTop: 10,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -8 },
    elevation: 24,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(160, 210, 170, 0.35)',
  },
  header: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 18,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1e3020',
    backgroundColor: '#0c120c',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  iconImage: {
    width: 62,
    height: 62,
    resizeMode: 'cover',
  },
  iconEmoji: {
    fontSize: 32,
  },
  headerCopy: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '700',
    color: '#e8f5ea',
  },
  description: {
    fontSize: 12,
    lineHeight: 16,
    color: 'rgba(232, 245, 234, 0.55)',
    marginTop: 3,
  },
  unitPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: '#e8c97a',
    marginTop: 6,
  },
  quantityBlock: {
    marginTop: 20,
  },
  sectionLabel: {
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: 'rgba(232, 245, 234, 0.45)',
    marginBottom: 10,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepButton: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(126, 217, 139, 0.4)',
    backgroundColor: '#16261a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonText: {
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '700',
    color: '#d8f5dd',
  },
  quantityValueWrap: {
    flex: 1,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e3020',
    backgroundColor: '#0c120c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#e8f5ea',
  },
  maxButton: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(232, 201, 122, 0.42)',
    backgroundColor: 'rgba(232, 201, 122, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  maxButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#e8c97a',
  },
  summary: {
    marginTop: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e3020',
    backgroundColor: '#0c120c',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryLabel: {
    flexShrink: 1,
    fontSize: 13,
    color: 'rgba(232, 245, 234, 0.55)',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#dce8dd',
  },
  summaryValueEmphasis: {
    fontSize: 17,
    color: '#e8c97a',
  },
  blockedNote: {
    marginTop: 12,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    color: '#e0aa7a',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  actionButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    borderColor: 'rgba(232, 245, 234, 0.16)',
    backgroundColor: 'transparent',
  },
  confirmButton: {
    flex: 1.6,
    borderColor: 'rgba(126, 217, 139, 0.55)',
    backgroundColor: '#1d3a25',
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '700',
    color: 'rgba(232, 245, 234, 0.6)',
  },
  confirmText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#d8f5dd',
  },
});

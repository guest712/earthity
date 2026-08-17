import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SHOP_CATEGORIES, getShopCategoryTabLabelKey } from '../../features/shop/shop.constants';
import type { ShopCategory } from '../../features/shop/shop.types';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';

type Props = {
  t: LocaleStrings;
  active: ShopCategory;
  onChange: (tab: ShopCategory) => void;
};

export default function ShopCategoryTabs({ t, active, onChange }: Props) {
  return (
    <View style={styles.row}>
      {SHOP_CATEGORIES.map((key) => {
        const selected = active === key;
        const labelKey = getShopCategoryTabLabelKey(key);
        return (
          <Pressable
            key={key}
            style={[styles.tab, selected && styles.tabActive]}
            onPress={() => onChange(key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
          >
            <Text style={[styles.tabText, selected && styles.tabTextActive]} numberOfLines={1}>
              {t[labelKey]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e3020',
    backgroundColor: '#0f1a0f',
    alignItems: 'center',
  },
  tabActive: {
    borderColor: '#5aad6a',
    backgroundColor: 'rgba(90,173,106,0.12)',
  },
  tabText: {
    fontSize: 11,
    color: 'rgba(232,228,216,0.55)',
    textAlign: 'center',
  },
  tabTextActive: {
    color: '#e8f5ea',
    fontWeight: '600',
  },
});

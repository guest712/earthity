import ShopScreen from '../../app/(app)/(tabs)/shop';
import React from 'react';

import { useTranslation } from '../../lib/i18n/useTranslation';
import MapShellPanelModal from './MapShellPanelModal';

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function MapShellShopOverlay({ visible, onClose }: Props) {
  const { t } = useTranslation();

  return (
    <MapShellPanelModal
      visible={visible}
      accessibilityLabel={t.mapShellCloseShop}
      onClose={onClose}
    >
      <ShopScreen embedded />
    </MapShellPanelModal>
  );
}

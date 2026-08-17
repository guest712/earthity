import InventoryScreen from '../../app/(app)/(tabs)/inventory';
import React from 'react';

import { useTranslation } from '../../lib/i18n/useTranslation';
import MapShellPanelModal from './MapShellPanelModal';

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function MapShellInventoryOverlay({ visible, onClose }: Props) {
  const { t } = useTranslation();

  return (
    <MapShellPanelModal
      visible={visible}
      accessibilityLabel={t.mapShellCloseInventory}
      onClose={onClose}
    >
      <InventoryScreen embedded />
    </MapShellPanelModal>
  );
}

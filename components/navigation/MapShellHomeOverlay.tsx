import React from 'react';

import HomeSceneOverlay from '../dom/HomeSceneOverlay';

type Props = {
  visible: boolean;
  onClose: () => void;
};

/**
 * The home is a full-screen scene, not a panel: it mounts its own R3F canvas
 * only while open and releases it on close, and it fully covers the world map
 * so the map's heavy layers can idle.
 */
export default function MapShellHomeOverlay({ visible, onClose }: Props) {
  return <HomeSceneOverlay visible={visible} onClose={onClose} />;
}

/**
 * Side-effect preload for GLB on the home path. Custom dev build only (not Expo Go).
 */
if (__DEV__) {
  const { IS_EXPO_GO } = require('../dev/map3dRuntime');
  if (!IS_EXPO_GO) {
    const Model = require('../../components/three/Model').default;
    const { CREATURES } = require('../../features/creatures/creature.constants');

    const PLAYER_MODEL = require('../../assets/models/characters/test_humanoid.glb');

    const sources = [
      PLAYER_MODEL,
      ...CREATURES.flatMap((c: { stages?: { model?: unknown }[]; model?: unknown }) =>
        [...(c.stages?.map((s) => s.model) ?? []), c.model].filter(
          (m): m is number | string => m != null
        )
      ),
    ];

    for (const src of sources) {
      Model.preload(src);
    }
  }
}

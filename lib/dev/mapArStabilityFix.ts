/**
 * Map AR stability patch (branch `fix/map-ar-stable-rollback`).
 * Rollback: `git checkout main -- lib/home/useHomeMapArObjects.ts components/map/MapARScene.tsx components/three/Model.tsx features/creatures/creature.constants.ts lib/shared/types.ts components/home/HomeScreenDevTools.tsx lib/home/useHomeMapCamera.ts lib/map/mapTiltConstants.ts`
 * or delete this file and revert the imports that read `MAP_AR_STABILITY_FIX`.
 */
export const MAP_AR_STABILITY_FIX = true;

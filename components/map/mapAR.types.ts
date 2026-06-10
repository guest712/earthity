/** Types shared without importing MapARScene / three (safe for release bundle). */

export type ModelSource = number | string;

export type SkinLocomotionHints = {
  idle?: string[];
  walk?: string[];
};

export type ARObjectPose = 'flat' | 'upright' | 'auto';

export type ARObject = {
  id: string;
  coordinate: { latitude: number; longitude: number };
  modelSource: ModelSource;
  scale?: number;
  /**
   * Auto-fit: scale the model so its largest raw dimension ≈ this many screen px.
   * Overrides `scale`. Robust against GLBs authored in arbitrary units (cm vs m).
   */
  fitPx?: number;
  /** When true, `heading` tracks device compass (relative to map bearing). */
  followCompass?: boolean;
  heading?: number | null;
  headingOffsetDeg?: number;
  /** Fixed yaw on the map plane (creatures); stable per spawn, not compass. */
  modelYawDeg?: number;
  /** `'auto'`: upright in `3D_Tilt`, flat in 2D (overlay is 3D-tilt only on home map). */
  pose?: ARObjectPose;
  pulseRing?: boolean;
  nearestSpawnProximity?: number;
  locomotion?: boolean;
  locomotionClipHints?: SkinLocomotionHints;
  locomotionHardSwitch?: boolean;
  fallbackProjectionCenter?: boolean;
  /** Radians added on pose group in flat mode (after default lay-flat +90° X). */
  flatPoseAdjust?: { x?: number; y?: number; z?: number };
  /** Radians added on pose group in upright mode (after map tilt lean on X). */
  uprightPoseAdjust?: { x?: number; y?: number; z?: number };
  /** Static GLB: `false` avoids drei `<Clone>` quirks on map creatures. */
  useDreiClone?: boolean;
  /** Optional simple material fallback for GLBs whose original materials do not render in RN map Canvas. */
  basicMaterialColor?: string;
};

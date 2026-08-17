/**
 * Camera sits low behind the player and looks toward the far limb.
 * Must match `pitch` in `useHomeMapCamera` 3D_Tilt `animateCamera` calls.
 * Native maps clamp this; we request near-horizon so the clamp lands as low as possible.
 */
export const MAP_TILT_PITCH_DEG = 88;

/** Keeps the player in the lower third while the camera looks toward the horizon. */
export const MAP_TILT_LOOK_AHEAD_M = 340;

const MAP_TILT_PITCH_RAD = (MAP_TILT_PITCH_DEG * Math.PI) / 180;

/**
 * Y-up GLB → belly on map, back toward sky (top-down token).
 * +π/2 X often shows belly toward camera ("on back"); −π/2 fixes it for wolf/fox exports.
 */
export const MAP_FLAT_LAY_X = -Math.PI / 2;

/** Screen-Y foreshortening for models on the tilted ground plane (subtle). */
export function mapTiltGroundSquashY(): number {
  return Math.max(0.58, 0.44 + 0.56 * Math.cos(MAP_TILT_PITCH_RAD));
}

/** Pose-group X: lay on map plane; in 3D tilt subtract map pitch so plane follows ground. */
export function mapFlatPoseRotationX(flatAdjX = 0, onTiltedMap: boolean): number {
  const tiltComp = onTiltedMap ? MAP_TILT_PITCH_RAD : 0;
  return MAP_FLAT_LAY_X - tiltComp + flatAdjX;
}

/**
 * Fraction of ground-slope lean. Native maps clamp the requested 88° pitch;
 * this remains a small correction on top of the actual map perspective.
 */
export const MAP_TILT_UPRIGHT_LEAN_BLEND = 10 / 30;

/** Extra degrees on top of blended lean. */
export const MAP_TILT_UPRIGHT_LEAN_OFFSET_DEG = -4;

/** Ground slope from nadir pitch: pitch 84 → −6°. */
function mapGroundSlopeLeanRad(): number {
  return MAP_TILT_PITCH_RAD - Math.PI / 2;
}

export function mapTiltUprightPoseRotationX(): number {
  const baseLeanRad = mapGroundSlopeLeanRad() * MAP_TILT_UPRIGHT_LEAN_BLEND;
  const offsetRad = (MAP_TILT_UPRIGHT_LEAN_OFFSET_DEG * Math.PI) / 180;
  return baseLeanRad + offsetRad;
}

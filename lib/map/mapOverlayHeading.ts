/**
 * Screen-fixed R3F overlay: world bearing minus map camera bearing → on-screen yaw.
 * Compass-locked map (bearing ≈ device heading) → player faces map-up with GLB offset only.
 */
export function overlayWorldYawRad(
  worldYawDeg: number,
  mapBearingDeg: number,
  forwardOffsetDeg = 0
): number {
  return ((worldYawDeg - mapBearingDeg + forwardOffsetDeg) * Math.PI) / 180;
}

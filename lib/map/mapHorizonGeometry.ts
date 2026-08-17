/** Horizon stays close to the top so gameplay map remains the dominant surface. */
export const PLANETARY_HORIZON_PEAK_RATIO = 0.2;
export const PLANETARY_HORIZON_RADIUS_WIDTH_FACTOR = 1.38;

export type PlanetaryHorizonGeometry = {
  peakY: number;
  /** Screen Y where the surface exits at the left/right viewport edges. */
  edgeY: number;
  /** Shared cubic control Y: keeps the middle calm while sides fall away. */
  controlY: number;
  radius: number;
  centerX: number;
  centerY: number;
  hazeWidth: number;
};

/**
 * A very large circle produces a subtle planetary limb instead of a cut-out
 * semicircle. The map itself stays native; haze hides the transition.
 */
export function planetaryHorizonGeometry(
  width: number,
  height: number,
  tilted: boolean
): PlanetaryHorizonGeometry {
  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);
  const peakY = tilted
    ? safeHeight * PLANETARY_HORIZON_PEAK_RATIO
    : safeHeight * 0.07;
  const radius = tilted
    ? safeWidth * PLANETARY_HORIZON_RADIUS_WIDTH_FACTOR
    : Math.max(safeWidth, safeHeight) * 3.2;
  const edgeDrop = tilted
    ? Math.min(
        118,
        Math.max(64, safeWidth * 0.19, safeHeight * 0.065)
      )
    : 0;
  const edgeY = peakY + edgeDrop;
  // For a symmetric cubic whose endpoints are peakY + edgeDrop, this puts
  // the curve's midpoint exactly at peakY while keeping it nearly horizontal.
  const controlY = peakY - edgeDrop / 3;

  return {
    peakY,
    edgeY,
    controlY,
    radius,
    centerX: safeWidth / 2,
    centerY: peakY + radius,
    hazeWidth: tilted ? Math.min(138, Math.max(96, safeWidth * 0.29)) : 0,
  };
}

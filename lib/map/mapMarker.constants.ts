/** Player avatar marker (face + gradient ring) on the map, in dp. */
export const USER_MAP_MARKER_SIZE_DP = 46;

/** Padding around the avatar bitmap inside the MapView Marker child (avoids clipping). */
export const USER_MAP_MARKER_PAD_DP = 2;

/** Total Marker child view size (bitmap + padding). */
export const USER_MAP_MARKER_SHELL_DP =
  USER_MAP_MARKER_SIZE_DP + USER_MAP_MARKER_PAD_DP * 2;

/** Default creature / story sprite marker size on the map, in dp. */
export const CREATURE_MAP_MARKER_SIZE_DP = 48;

/** Opacity for non-focused map markers when another spawn is selected. */
export const MAP_MARKER_DIMMED_OPACITY = 0.42;

/** Explicit gameplay layer order; provider-map labels stay below all of these. */
export const MAP_LAYER_Z_INDEX = {
  ambient: 1,
  footprint: 5,
  resource: 20,
  creature: 40,
  story: 70,
  cleanup: 80,
  selected: 90,
  tutorial: 120,
  playerPulse: 1000,
  player: 1001,
} as const;

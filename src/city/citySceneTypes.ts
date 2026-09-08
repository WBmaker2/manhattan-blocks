/** Camera framing options shared by destination navigation and the runtime. */
export type FocusOptions = {
  height?: number;
  distance?: number;
  targetY?: number;
  /** Optional walkable anchor, used when the destination center is water or a model footprint. */
  safeX?: number;
  safeZ?: number;
  /** Optional camera target, useful for framing a broad destination around its player anchor. */
  focusX?: number;
  focusZ?: number;
  /** Optional local camera offset for close destinations with nearby foreground geometry. */
  cameraOffsetX?: number;
  cameraOffsetY?: number;
  cameraOffsetZ?: number;
};

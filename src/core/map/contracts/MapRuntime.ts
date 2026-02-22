import type { Viewer } from "cesium";

/** Core runtime abstraction for the map engine lifecycle */
export interface MapRuntime {
  /** Initialize the viewer in the given container */
  init(container: HTMLDivElement): Promise<void>;

  /** Destroy the viewer and clean up all resources */
  destroy(): void;

  /** Request a single render frame (used with requestRenderMode) */
  requestRender(): void;

  /** Get the underlying Cesium Viewer instance */
  getViewer(): Viewer;
}

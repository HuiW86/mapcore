import {
  Viewer,
  Ion,
  ScreenSpaceEventHandler,
} from "cesium";
import type { MapRuntime } from "../contracts/MapRuntime";
import { DisposeBag } from "../utils/disposeBag";

/**
 * Concrete MapRuntime backed by CesiumJS.
 * Enables requestRenderMode by default for performance.
 */
export class CesiumRuntime implements MapRuntime {
  private viewer: Viewer | null = null;
  private disposeBag = new DisposeBag();

  async init(container: HTMLDivElement): Promise<void> {
    // Set Ion token if available
    const ionToken = import.meta.env.VITE_CESIUM_ION_TOKEN;
    if (ionToken) {
      Ion.defaultAccessToken = ionToken;
    }

    const viewer = new Viewer(container, {
      // Minimal UI — business layer handles its own controls
      animation: false,
      baseLayerPicker: false,
      fullscreenButton: false,
      geocoder: false,
      homeButton: false,
      infoBox: false,
      navigationHelpButton: false,
      sceneModePicker: false,
      selectionIndicator: false,
      timeline: false,
      // Performance: only render when needed
      requestRenderMode: true,
      maximumRenderTimeChange: Infinity,
      // Disable default imagery so we control it via LayerService
      baseLayer: false,
    });

    // Remove default credit display clutter
    (viewer.cesiumWidget.creditContainer as HTMLElement).style.display = "none";

    this.viewer = viewer;

    // Track the handler for cleanup
    const handler = new ScreenSpaceEventHandler(viewer.scene.canvas);
    this.disposeBag.add(() => handler.destroy());
    this.disposeBag.add(() => {
      if (!viewer.isDestroyed()) {
        viewer.destroy();
      }
    });
  }

  destroy(): void {
    this.disposeBag.dispose();
    this.viewer = null;
  }

  requestRender(): void {
    if (this.viewer && !this.viewer.isDestroyed()) {
      this.viewer.scene.requestRender();
    }
  }

  getViewer(): Viewer {
    if (!this.viewer) {
      throw new Error("CesiumRuntime: viewer not initialized. Call init() first.");
    }
    return this.viewer;
  }
}

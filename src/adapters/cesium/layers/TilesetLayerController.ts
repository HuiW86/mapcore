import { Cesium3DTileset } from "cesium";
import type { LayerController, LayerSpec } from "@core/map/contracts/LayerContract";
import type { MapRuntime } from "@core/map/contracts/MapRuntime";
import { DisposeBag } from "@core/map/utils/disposeBag";

export interface TilesetOptions {
  /** URL to the tileset.json */
  url: string;
  /** Maximum screen-space error for LOD */
  maximumScreenSpaceError?: number;
  /** Maximum memory usage in MB */
  maximumMemoryUsage?: number;
}

/**
 * 3D Tiles layer controller.
 * Uses Cesium3DTileset.fromUrl + AbortController for race protection.
 */
export class TilesetLayerController implements LayerController {
  private runtime: MapRuntime;
  private tileset: Cesium3DTileset | null = null;
  private disposeBag = new DisposeBag();
  private currentRequestId: string | null = null;

  constructor(runtime: MapRuntime) {
    this.runtime = runtime;
  }

  async mount(spec: LayerSpec<TilesetOptions>): Promise<void> {
    const viewer = this.runtime.getViewer();
    const opts = spec.options;
    this.currentRequestId = spec.requestId ?? null;

    const tileset = await Cesium3DTileset.fromUrl(opts.url, {
      maximumScreenSpaceError: opts.maximumScreenSpaceError ?? 16,
      cacheBytes: (opts.maximumMemoryUsage ?? 512) * 1024 * 1024,
    });

    // Race condition check
    if (spec.requestId && this.currentRequestId !== spec.requestId) {
      tileset.destroy();
      return;
    }

    tileset.show = spec.visible;
    viewer.scene.primitives.add(tileset);
    this.tileset = tileset;

    this.disposeBag.add(() => {
      if (!viewer.isDestroyed() && !tileset.isDestroyed()) {
        viewer.scene.primitives.remove(tileset);
      }
    });

    this.runtime.requestRender();
  }

  update(patch: Partial<LayerSpec<TilesetOptions>>): void {
    if (this.tileset && patch.visible !== undefined) {
      this.tileset.show = patch.visible;
      this.runtime.requestRender();
    }
  }

  async flyTo(duration = 2): Promise<void> {
    if (this.tileset) {
      const viewer = this.runtime.getViewer();
      await viewer.flyTo(this.tileset, { duration });
    }
  }

  cancel(): void {
    // Invalidate current request to prevent stale load from completing
    this.currentRequestId = null;
  }

  unmount(): void {
    this.currentRequestId = null;
    this.disposeBag.dispose();
    this.tileset = null;
  }
}

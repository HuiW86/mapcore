import {
  CesiumTerrainProvider,
  EllipsoidTerrainProvider,
} from "cesium";
import type { LayerController, LayerSpec } from "@core/map/contracts/LayerContract";
import type { MapRuntime } from "@core/map/contracts/MapRuntime";
import { DisposeBag } from "@core/map/utils/disposeBag";

export interface TerrainOptions {
  /** Terrain provider URL (Cesium Ion or custom) */
  url: string;
  /** Whether to request vertex normals */
  requestVertexNormals?: boolean;
  /** Whether to request water mask */
  requestWaterMask?: boolean;
}

/**
 * Manages terrain provider lifecycle.
 * Restores EllipsoidTerrainProvider on unmount.
 */
export class TerrainLayerController implements LayerController {
  private runtime: MapRuntime;
  private disposeBag = new DisposeBag();

  constructor(runtime: MapRuntime) {
    this.runtime = runtime;
  }

  async mount(spec: LayerSpec<TerrainOptions>): Promise<void> {
    const viewer = this.runtime.getViewer();
    const opts = spec.options;

    const terrainProvider = await CesiumTerrainProvider.fromUrl(opts.url, {
      requestVertexNormals: opts.requestVertexNormals ?? true,
      requestWaterMask: opts.requestWaterMask ?? false,
    });

    viewer.terrainProvider = terrainProvider;
    this.runtime.requestRender();

    this.disposeBag.add(() => {
      if (!viewer.isDestroyed()) {
        // Restore flat ellipsoid terrain
        viewer.terrainProvider = new EllipsoidTerrainProvider();
        this.runtime.requestRender();
      }
    });
  }

  update(_patch: Partial<LayerSpec<TerrainOptions>>): void {
    // Terrain does not support partial updates; re-mount if needed
  }

  async flyTo(duration = 2): Promise<void> {
    const viewer = this.runtime.getViewer();
    await viewer.camera.flyTo({
      destination: viewer.camera.positionWC,
      duration,
    });
  }

  unmount(): void {
    this.disposeBag.dispose();
  }
}

import {
  WebMapTileServiceImageryProvider,
  UrlTemplateImageryProvider,
  Rectangle,
} from "cesium";
import type { ImageryLayer } from "cesium";
import type { LayerController, LayerSpec } from "@core/map/contracts/LayerContract";
import type { MapRuntime } from "@core/map/contracts/MapRuntime";
import { DisposeBag } from "@core/map/utils/disposeBag";

export interface ImageryOptions {
  /** Provider type: tianditu WMTS or generic XYZ (e.g. Amap) */
  provider: "tianditu" | "xyz";
  /** URL template. For tianditu, this is the WMTS URL; for xyz, a standard {x}/{y}/{z} template. */
  url: string;
  /** Tianditu layer name, e.g. 'vec_c' for vector, 'img_c' for satellite */
  layer?: string;
  /** Tianditu token — falls back to env variable */
  token?: string;
  /** Minimum zoom level */
  minimumLevel?: number;
  /** Maximum zoom level */
  maximumLevel?: number;
}

/**
 * Manages Cesium ImageryLayer lifecycle.
 * Supports Tianditu WMTS and generic XYZ tile providers.
 */
export class ImageryLayerController implements LayerController {
  private runtime: MapRuntime;
  private imageryLayer: ImageryLayer | null = null;
  private disposeBag = new DisposeBag();

  constructor(runtime: MapRuntime) {
    this.runtime = runtime;
  }

  async mount(spec: LayerSpec<ImageryOptions>): Promise<void> {
    const viewer = this.runtime.getViewer();
    const opts = spec.options;
    let provider;

    if (opts.provider === "tianditu") {
      const token = opts.token ?? import.meta.env.VITE_TIANDITU_TOKEN ?? "";
      provider = new WebMapTileServiceImageryProvider({
        url: `${opts.url}?service=wmts&request=GetTile&version=1.0.0&LAYER=${opts.layer ?? "img_c"}&tileMatrixSet=c&TileMatrix={TileMatrix}&TileRow={TileRow}&TileCol={TileCol}&style=default&format=tiles&tk=${token}`,
        layer: opts.layer ?? "img_c",
        style: "default",
        format: "tiles",
        tileMatrixSetID: "c",
        maximumLevel: opts.maximumLevel ?? 18,
      });
    } else {
      provider = new UrlTemplateImageryProvider({
        url: opts.url,
        minimumLevel: opts.minimumLevel ?? 0,
        maximumLevel: opts.maximumLevel ?? 18,
      });
    }

    const layer = viewer.imageryLayers.addImageryProvider(provider);
    layer.show = spec.visible;
    this.imageryLayer = layer;

    this.disposeBag.add(() => {
      if (!viewer.isDestroyed()) {
        viewer.imageryLayers.remove(layer, true);
      }
    });

    this.runtime.requestRender();
  }

  update(patch: Partial<LayerSpec<ImageryOptions>>): void {
    if (this.imageryLayer && patch.visible !== undefined) {
      this.imageryLayer.show = patch.visible;
      this.runtime.requestRender();
    }
  }

  async flyTo(duration = 2): Promise<void> {
    const viewer = this.runtime.getViewer();
    // Fly to China extent as default for Tianditu
    await viewer.camera.flyTo({
      destination: Rectangle.fromDegrees(73, 3, 135, 53),
      duration,
    });
  }

  unmount(): void {
    this.disposeBag.dispose();
    this.imageryLayer = null;
  }
}

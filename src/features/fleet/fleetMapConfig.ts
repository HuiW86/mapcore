import type { LayerSpec } from "@core/map/contracts/LayerContract";
import type { ImageryOptions } from "@adapters/cesium/layers/ImageryLayerController";

/** Default layer configuration for the fleet map page */
export const fleetLayers: LayerSpec<ImageryOptions>[] = [
  {
    id: "tianditu-vec",
    type: "imagery",
    visible: true,
    status: "idle",
    options: {
      provider: "tianditu",
      url: "https://t0.tianditu.gov.cn/vec_c/wmts",
      layer: "vec_c",
      maximumLevel: 18,
    },
  },
  {
    id: "tianditu-vec-label",
    type: "imagery",
    visible: true,
    status: "idle",
    options: {
      provider: "tianditu",
      url: "https://t0.tianditu.gov.cn/cva_c/wmts",
      layer: "cva_c",
      maximumLevel: 18,
    },
  },
];

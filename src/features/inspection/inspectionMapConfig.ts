import type { LayerSpec } from "@core/map/contracts/LayerContract";
import type { ImageryOptions } from "@adapters/cesium/layers/ImageryLayerController";

/** Default layer configuration for the inspection map page */
export const inspectionLayers: LayerSpec<ImageryOptions>[] = [
  {
    id: "tianditu-img",
    type: "imagery",
    visible: true,
    status: "idle",
    options: {
      provider: "tianditu",
      url: "https://t0.tianditu.gov.cn/img_c/wmts",
      layer: "img_c",
      maximumLevel: 18,
    },
  },
  {
    id: "tianditu-label",
    type: "imagery",
    visible: true,
    status: "idle",
    options: {
      provider: "tianditu",
      url: "https://t0.tianditu.gov.cn/cia_c/wmts",
      layer: "cia_c",
      maximumLevel: 18,
    },
  },
];

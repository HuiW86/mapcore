import type { LngLat } from "./base";
import type { ProviderAdapter } from "./provider";

export interface MapInitOptions {
  container: HTMLElement;
  center: LngLat;
  zoom: number;
  pitch?: number;
  bearing?: number;
}

export interface MapLayerSpec {
  id: string;
  type: "symbol" | "line" | "fill" | "circle" | "heatmap" | "custom";
  sourceId: string;
  visible: boolean;
  zIndex?: number;
}

export interface MapEngine {
  init(options: MapInitOptions): Promise<void>;
  setProvider(provider: ProviderAdapter): Promise<void>;
  addLayer(spec: MapLayerSpec): Promise<void>;
  updateLayer(spec: Partial<MapLayerSpec> & { id: string }): void;
  removeLayer(layerId: string): void;
  flyTo(coord: LngLat, zoom?: number): void;
  on(event: string, handler: (...args: unknown[]) => void): void;
  off(event: string, handler: (...args: unknown[]) => void): void;
  destroy(): void;
}

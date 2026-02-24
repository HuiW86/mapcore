import type { CoordCRS, LngLat, ProviderId } from "./base";

export interface ProviderCapability {
  supportsTile: boolean;
  supportsGeocode: boolean;
  supportsReverseGeocode: boolean;
  supportsRoute: boolean;
  supportsOfflinePack: boolean;
  outputCRS: CoordCRS;
}

export interface GeocodeReq {
  keyword: string;
  cityCode?: string;
}

export interface GeocodeItem {
  name: string;
  address?: string;
  coord: LngLat;
  crs: CoordCRS;
}

export interface GeocodeResp {
  items: GeocodeItem[];
  provider: ProviderId;
}

export interface ReverseReq {
  coord: LngLat;
  crs: CoordCRS;
}

export interface ReverseResp {
  address: string;
  poiName?: string;
  provider: ProviderId;
}

export interface RouteReq {
  origin: LngLat;
  destination: LngLat;
  waypoints?: LngLat[];
  crs: CoordCRS;
}

export interface RouteStep {
  distanceM: number;
  durationS: number;
  instruction?: string;
  path: LngLat[];
}

export interface RouteResp {
  distanceM: number;
  durationS: number;
  steps: RouteStep[];
  provider: ProviderId;
}

export interface TileSourceConfig {
  sourceId: string;
  type: "raster" | "vector";
  urlTemplate?: string;
  tiles?: string[];
  minZoom?: number;
  maxZoom?: number;
  attribution?: string;
}

export interface ProviderAdapter {
  readonly id: ProviderId;
  capability(): ProviderCapability;
  getTileSource(): Promise<TileSourceConfig>;
  geocode(req: GeocodeReq): Promise<GeocodeResp>;
  reverseGeocode(req: ReverseReq): Promise<ReverseResp>;
  route(req: RouteReq): Promise<RouteResp>;
  dispose(): void;
}

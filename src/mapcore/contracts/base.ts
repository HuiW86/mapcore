export type ProviderId = "amap" | "tencent" | "baidu" | "custom";

export type CoordCRS = "WGS84" | "GCJ02" | "BD09";

export type TimestampMs = number;

export interface LngLat {
  lng: number;
  lat: number;
}

export interface BoundingBox {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface GeoPoint {
  id: string;
  coord: LngLat;
  crs: CoordCRS;
  altitude?: number;
  ts?: TimestampMs;
}

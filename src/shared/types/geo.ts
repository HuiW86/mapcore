/** WGS84 longitude/latitude pair */
export interface LngLat {
  lng: number;
  lat: number;
}

/** WGS84 longitude/latitude with altitude */
export interface LngLatAlt extends LngLat {
  alt: number;
}

/** Axis-aligned bounding box in WGS84 */
export interface BoundingBox {
  west: number;
  south: number;
  east: number;
  north: number;
}

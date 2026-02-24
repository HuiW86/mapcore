import type { CoordCRS, LngLat, ProviderId } from "./base";

export interface CoordinateService {
  convert(coord: LngLat, from: CoordCRS, to: CoordCRS): LngLat;
  toProvider(coordWGS84: LngLat, provider: ProviderId): LngLat;
  fromProvider(coordProvider: LngLat, provider: ProviderId): LngLat;
  validate(coord: LngLat): boolean;
}

import {
  Cartesian3,
  Cartographic,
  Math as CesiumMath,
  Ellipsoid,
} from "cesium";

export type HeightRef = "ELLIPSOID" | "MSL";

export interface CoordinateTransformer {
  wgs84ToCartesian(
    lng: number,
    lat: number,
    alt?: number,
    ref?: HeightRef,
  ): Cartesian3;
  cartesianToWgs84(
    pos: Cartesian3,
    ref?: HeightRef,
  ): { lng: number; lat: number; alt: number };
}

/**
 * Default coordinate transformer using WGS84 ellipsoid.
 * HeightRef "MSL" is a placeholder — real geoid correction requires
 * an external gravity model.
 */
export class DefaultCoordinateTransformer implements CoordinateTransformer {
  wgs84ToCartesian(
    lng: number,
    lat: number,
    alt = 0,
    _ref: HeightRef = "ELLIPSOID",
  ): Cartesian3 {
    return Cartesian3.fromDegrees(lng, lat, alt, Ellipsoid.WGS84);
  }

  cartesianToWgs84(
    pos: Cartesian3,
    _ref: HeightRef = "ELLIPSOID",
  ): { lng: number; lat: number; alt: number } {
    const carto = Cartographic.fromCartesian(pos, Ellipsoid.WGS84);
    return {
      lng: CesiumMath.toDegrees(carto.longitude),
      lat: CesiumMath.toDegrees(carto.latitude),
      alt: carto.height,
    };
  }
}

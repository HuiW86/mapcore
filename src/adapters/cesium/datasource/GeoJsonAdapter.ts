import {
  GeoJsonDataSource,
  Color,
  PointPrimitiveCollection,
  Cartesian3,
  NearFarScalar,
} from "cesium";
import type { Viewer, DataSource } from "cesium";
import { DisposeBag } from "@core/map/utils/disposeBag";

export interface GeoJsonStyleOptions {
  stroke?: string;
  fill?: string;
  strokeWidth?: number;
  pointSize?: number;
  clampToGround?: boolean;
}

interface GeoJsonFeature {
  geometry?: { type: string; coordinates: number[] };
  properties?: Record<string, unknown>;
}

interface GeoJsonCollection {
  type: string;
  features?: GeoJsonFeature[];
}

/**
 * Adapter for loading GeoJSON with style mapping.
 * Automatically switches to PrimitiveCollection for large point datasets.
 */
export class GeoJsonAdapter {
  private viewer: Viewer;
  private disposeBag = new DisposeBag();

  constructor(viewer: Viewer) {
    this.viewer = viewer;
  }

  /** Load GeoJSON from URL or object, returning a DataSource or PrimitiveCollection */
  async load(
    data: string | object,
    style: GeoJsonStyleOptions = {},
    threshold = 10_000,
  ): Promise<{ dataSource?: DataSource; primitives?: PointPrimitiveCollection }> {
    let geojson: GeoJsonCollection;

    if (typeof data === "string") {
      const resp = await fetch(data);
      if (!resp.ok) throw new Error(`GeoJSON fetch failed: ${resp.status} ${resp.statusText}`);
      geojson = (await resp.json()) as GeoJsonCollection;
    } else {
      geojson = data as GeoJsonCollection;
    }

    const features = geojson.features ?? [];

    // Large point dataset → PrimitiveCollection path
    if (
      features.length > threshold &&
      features.every((f) => f.geometry?.type === "Point")
    ) {
      return { primitives: this.loadAsPrimitives(features, style) };
    }

    // Standard DataSource path
    const ds = await GeoJsonDataSource.load(geojson, {
      clampToGround: style.clampToGround ?? true,
      stroke: style.stroke
        ? Color.fromCssColorString(style.stroke)
        : Color.HOTPINK,
      fill: style.fill
        ? Color.fromCssColorString(style.fill).withAlpha(0.5)
        : Color.PINK.withAlpha(0.5),
      strokeWidth: style.strokeWidth ?? 2,
    });

    this.viewer.dataSources.add(ds);
    this.disposeBag.add(() => {
      if (!this.viewer.isDestroyed()) {
        this.viewer.dataSources.remove(ds, true);
      }
    });

    return { dataSource: ds };
  }

  private loadAsPrimitives(
    features: GeoJsonFeature[],
    style: GeoJsonStyleOptions,
  ): PointPrimitiveCollection {
    const collection = new PointPrimitiveCollection();
    const color = style.fill
      ? Color.fromCssColorString(style.fill)
      : Color.YELLOW;

    for (const feature of features) {
      const coords = feature.geometry?.coordinates;
      if (coords) {
        const [lng, lat, alt] = coords;
        collection.add({
          position: Cartesian3.fromDegrees(lng!, lat!, alt ?? 0),
          color,
          pixelSize: style.pointSize ?? 6,
          scaleByDistance: new NearFarScalar(1e3, 1.0, 1e6, 0.3),
        });
      }
    }

    this.viewer.scene.primitives.add(collection);
    this.disposeBag.add(() => {
      if (!this.viewer.isDestroyed()) {
        this.viewer.scene.primitives.remove(collection);
      }
    });

    return collection;
  }

  dispose(): void {
    this.disposeBag.dispose();
  }
}

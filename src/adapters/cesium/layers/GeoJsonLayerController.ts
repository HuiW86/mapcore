import {
  GeoJsonDataSource,
  PointPrimitiveCollection,
  Color,
  Cartesian3,
  NearFarScalar,
} from "cesium";
import type { LayerController, LayerSpec } from "@core/map/contracts/LayerContract";
import type { MapRuntime } from "@core/map/contracts/MapRuntime";
import { DisposeBag } from "@core/map/utils/disposeBag";

export interface GeoJsonOptions {
  /** URL or inline GeoJSON data */
  data: string | object;
  /** Whether to clamp to ground */
  clampToGround?: boolean;
  /** Stroke color (CSS color string) */
  stroke?: string;
  /** Fill color (CSS color string) */
  fill?: string;
  /** Stroke width */
  strokeWidth?: number;
  /** Point count threshold for automatic PointPrimitiveCollection downgrade */
  primitiveThreshold?: number;
}

const DEFAULT_PRIMITIVE_THRESHOLD = 10_000;

/**
 * GeoJSON layer with automatic degradation to PointPrimitiveCollection
 * for large point datasets (>10k points by default).
 */
export class GeoJsonLayerController implements LayerController {
  private runtime: MapRuntime;
  private dataSource: GeoJsonDataSource | null = null;
  private primitives: PointPrimitiveCollection | null = null;
  private disposeBag = new DisposeBag();

  constructor(runtime: MapRuntime) {
    this.runtime = runtime;
  }

  async mount(spec: LayerSpec<GeoJsonOptions>): Promise<void> {
    const viewer = this.runtime.getViewer();
    const opts = spec.options;
    const threshold = opts.primitiveThreshold ?? DEFAULT_PRIMITIVE_THRESHOLD;

    // If data is a URL string, fetch it to check point count
    let geojsonData: object;
    if (typeof opts.data === "string") {
      const resp = await fetch(opts.data);
      geojsonData = await resp.json();
    } else {
      geojsonData = opts.data;
    }

    // Check if dataset is large and point-only → use PrimitiveCollection
    const isLargePointSet = this.isLargePointDataset(geojsonData, threshold);

    if (isLargePointSet) {
      await this.mountAsPrimitives(viewer, geojsonData, opts);
    } else {
      await this.mountAsDataSource(viewer, geojsonData, opts, spec);
    }

    this.runtime.requestRender();
  }

  private async mountAsDataSource(
    viewer: InstanceType<typeof import("cesium").Viewer>,
    data: object,
    opts: GeoJsonOptions,
    spec: LayerSpec<GeoJsonOptions>,
  ): Promise<void> {
    const ds = await GeoJsonDataSource.load(data, {
      clampToGround: opts.clampToGround ?? true,
      stroke: opts.stroke ? Color.fromCssColorString(opts.stroke) : undefined,
      fill: opts.fill ? Color.fromCssColorString(opts.fill) : undefined,
      strokeWidth: opts.strokeWidth ?? 2,
    });

    ds.show = spec.visible;
    viewer.dataSources.add(ds);
    this.dataSource = ds;

    this.disposeBag.add(() => {
      if (!viewer.isDestroyed()) {
        viewer.dataSources.remove(ds, true);
      }
    });
  }

  private async mountAsPrimitives(
    viewer: InstanceType<typeof import("cesium").Viewer>,
    data: object,
    opts: GeoJsonOptions,
  ): Promise<void> {
    const collection = new PointPrimitiveCollection();
    const color = opts.fill
      ? Color.fromCssColorString(opts.fill)
      : Color.YELLOW;

    const features = (data as { features?: Array<{ geometry?: { type: string; coordinates: number[] } }> }).features ?? [];
    for (const feature of features) {
      const geom = feature.geometry;
      if (geom?.type === "Point") {
        const [lng, lat, alt] = geom.coordinates;
        collection.add({
          position: Cartesian3.fromDegrees(lng!, lat!, alt ?? 0),
          color,
          pixelSize: 6,
          scaleByDistance: new NearFarScalar(1e3, 1.0, 1e6, 0.3),
        });
      }
    }

    viewer.scene.primitives.add(collection);
    this.primitives = collection;

    this.disposeBag.add(() => {
      if (!viewer.isDestroyed()) {
        viewer.scene.primitives.remove(collection);
      }
    });
  }

  private isLargePointDataset(data: object, threshold: number): boolean {
    const features = (data as { features?: Array<{ geometry?: { type: string } }> }).features;
    if (!features) return false;
    if (features.length < threshold) return false;
    // Check if all features are points
    return features.every((f) => f.geometry?.type === "Point");
  }

  update(patch: Partial<LayerSpec<GeoJsonOptions>>): void {
    if (patch.visible !== undefined) {
      if (this.dataSource) {
        this.dataSource.show = patch.visible;
      }
      if (this.primitives) {
        this.primitives.show = patch.visible;
      }
      this.runtime.requestRender();
    }
  }

  async flyTo(duration = 2): Promise<void> {
    if (this.dataSource) {
      const viewer = this.runtime.getViewer();
      await viewer.flyTo(this.dataSource, { duration });
    }
  }

  unmount(): void {
    this.disposeBag.dispose();
    this.dataSource = null;
    this.primitives = null;
  }
}

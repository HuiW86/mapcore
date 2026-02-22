import { BoundingSphere, Cartesian3 } from "cesium";
import type { PointPrimitiveCollection, DataSource } from "cesium";
import type { LayerController, LayerSpec } from "@core/map/contracts/LayerContract";
import type { MapRuntime } from "@core/map/contracts/MapRuntime";
import { GeoJsonAdapter } from "../datasource/GeoJsonAdapter";
import type { GeoJsonStyleOptions } from "../datasource/GeoJsonAdapter";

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
  /** Point size for primitive mode */
  pointSize?: number;
  /** Point count threshold for automatic PointPrimitiveCollection downgrade */
  primitiveThreshold?: number;
}

const DEFAULT_PRIMITIVE_THRESHOLD = 10_000;

/**
 * GeoJSON layer with automatic degradation to PointPrimitiveCollection
 * for large point datasets (>10k points by default).
 * Delegates loading to GeoJsonAdapter.
 */
export class GeoJsonLayerController implements LayerController {
  private runtime: MapRuntime;
  private adapter: GeoJsonAdapter | null = null;
  private dataSource: DataSource | null = null;
  private primitives: PointPrimitiveCollection | null = null;

  constructor(runtime: MapRuntime) {
    this.runtime = runtime;
  }

  async mount(spec: LayerSpec<GeoJsonOptions>): Promise<void> {
    const viewer = this.runtime.getViewer();
    const opts = spec.options;
    const threshold = opts.primitiveThreshold ?? DEFAULT_PRIMITIVE_THRESHOLD;

    const style: GeoJsonStyleOptions = {
      stroke: opts.stroke,
      fill: opts.fill,
      strokeWidth: opts.strokeWidth,
      pointSize: opts.pointSize,
      clampToGround: opts.clampToGround,
    };

    this.adapter = new GeoJsonAdapter(viewer);
    const result = await this.adapter.load(opts.data, style, threshold);

    this.dataSource = result.dataSource ?? null;
    this.primitives = result.primitives ?? null;

    // Apply initial visibility
    if (this.dataSource) {
      this.dataSource.show = spec.visible;
    }
    if (this.primitives) {
      this.primitives.show = spec.visible;
    }

    this.runtime.requestRender();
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
    } else if (this.primitives) {
      const viewer = this.runtime.getViewer();
      const positions: Cartesian3[] = [];
      for (let i = 0; i < this.primitives.length; i++) {
        const p = this.primitives.get(i);
        if (p.position) {
          positions.push(p.position as Cartesian3);
        }
      }
      if (positions.length > 0) {
        const sphere = BoundingSphere.fromPoints(positions);
        await viewer.camera.flyToBoundingSphere(sphere, { duration });
      }
    }
  }

  unmount(): void {
    if (this.adapter) {
      this.adapter.dispose();
      this.adapter = null;
    }
    this.dataSource = null;
    this.primitives = null;
  }
}

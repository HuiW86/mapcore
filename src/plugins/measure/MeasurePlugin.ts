import {
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  Cartesian3,
  Cartographic,
  Color,
  Math as CesiumMath,
  PolylineCollection,
  EllipsoidGeodesic,
  LabelCollection,
  HorizontalOrigin,
  VerticalOrigin,
  Cartesian2,
} from "cesium";
import type { MapPlugin, PluginContext, PickConsumer, PickPayload } from "@core/map/contracts/PluginContract";
import { DisposeBag } from "@core/map/utils/disposeBag";

export type MeasureMode = "distance" | "area";

/**
 * Measurement plugin using Primitives (not Entity) for performance.
 * Exclusive group: "measure" — mutual exclusion with DrawPlugin.
 */
export class MeasurePlugin implements MapPlugin {
  readonly id = "measure";
  readonly priority = 100;
  readonly exclusiveGroup = "measure" as const;

  private ctx: PluginContext | null = null;
  private disposeBag = new DisposeBag();
  private handler: ScreenSpaceEventHandler | null = null;
  private mode: MeasureMode = "distance";

  private positions: Cartesian3[] = [];
  private polylines: PolylineCollection | null = null;
  private labels: LabelCollection | null = null;

  /** Consumer for the InteractionBroker */
  getPickConsumer(): PickConsumer {
    return {
      pluginId: this.id,
      priority: this.priority,
      onPick: (_payload: PickPayload) => {
        // Measure consumes picks when active
        return true;
      },
    };
  }

  setMode(mode: MeasureMode): void {
    this.mode = mode;
    this.clearMeasurements();
  }

  activate(ctx: PluginContext): void {
    this.ctx = ctx;
    const viewer = ctx.runtime.getViewer();

    this.polylines = new PolylineCollection();
    this.labels = new LabelCollection();
    viewer.scene.primitives.add(this.polylines);
    viewer.scene.primitives.add(this.labels);

    const handler = new ScreenSpaceEventHandler(viewer.scene.canvas);
    this.handler = handler;

    // LEFT_CLICK: add measurement point
    handler.setInputAction(
      (event: { position: Cartesian2 }) => {
        const ray = viewer.camera.getPickRay(event.position);
        if (!ray) return;
        const cartesian = viewer.scene.globe.pick(ray, viewer.scene);
        if (!cartesian) return;

        this.positions.push(cartesian);
        this.updateVisualization();
        ctx.runtime.requestRender();
      },
      ScreenSpaceEventType.LEFT_CLICK,
    );

    // RIGHT_CLICK: finish measurement
    handler.setInputAction(
      () => {
        if (this.mode === "area" && this.positions.length >= 3) {
          this.finishAreaMeasurement();
        }
        // Keep results visible, start new measurement
        this.positions = [];
        ctx.runtime.requestRender();
      },
      ScreenSpaceEventType.RIGHT_CLICK,
    );

    ctx.broker.register(this.getPickConsumer());

    this.disposeBag.add(() => {
      if (!viewer.isDestroyed()) {
        if (this.polylines) viewer.scene.primitives.remove(this.polylines);
        if (this.labels) viewer.scene.primitives.remove(this.labels);
      }
    });
  }

  deactivate(): void {
    this.ctx?.broker.unregister(this.id);
    this.clearMeasurements();
    if (this.handler) {
      this.handler.destroy();
      this.handler = null;
    }
  }

  dispose(): void {
    this.deactivate();
    this.disposeBag.dispose();
    this.ctx = null;
  }

  private updateVisualization(): void {
    if (!this.polylines || !this.labels) return;

    if (this.mode === "distance" && this.positions.length >= 2) {
      const last = this.positions.length;
      this.polylines.add({
        positions: [this.positions[last - 2]!, this.positions[last - 1]!],
        width: 3,
        material: undefined, // Uses default material
      });

      const distance = this.calculateSegmentDistance(
        this.positions[last - 2]!,
        this.positions[last - 1]!,
      );

      this.labels.add({
        position: this.positions[last - 1]!,
        text: this.formatDistance(distance),
        font: "14px sans-serif",
        fillColor: Color.WHITE,
        outlineColor: Color.BLACK,
        outlineWidth: 2,
        style: 2, // FILL_AND_OUTLINE
        horizontalOrigin: HorizontalOrigin.LEFT,
        verticalOrigin: VerticalOrigin.BOTTOM,
        pixelOffset: new Cartesian2(10, -10),
      });
    }
  }

  private finishAreaMeasurement(): void {
    if (this.positions.length < 3 || !this.labels) return;

    const area = this.calculateArea(this.positions);
    const center = this.calculateCentroid(this.positions);

    this.labels.add({
      position: center,
      text: this.formatArea(area),
      font: "16px sans-serif",
      fillColor: Color.YELLOW,
      outlineColor: Color.BLACK,
      outlineWidth: 2,
      style: 2,
      horizontalOrigin: HorizontalOrigin.CENTER,
      verticalOrigin: VerticalOrigin.CENTER,
    });
  }

  private calculateSegmentDistance(p1: Cartesian3, p2: Cartesian3): number {
    const c1 = Cartographic.fromCartesian(p1);
    const c2 = Cartographic.fromCartesian(p2);
    const geodesic = new EllipsoidGeodesic(c1, c2);
    return geodesic.surfaceDistance;
  }

  private calculateArea(positions: Cartesian3[]): number {
    // Spherical excess method for area on ellipsoid (simplified)
    const cartos = positions.map((p) => Cartographic.fromCartesian(p));
    let area = 0;
    const n = cartos.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const ci = cartos[i]!;
      const cj = cartos[j]!;
      area +=
        CesiumMath.toDegrees(cj.longitude - ci.longitude) *
        (2 + Math.sin(ci.latitude) + Math.sin(cj.latitude));
    }
    area = (Math.abs(area) * 6378137 * 6378137) / 2;
    return area;
  }

  private calculateCentroid(positions: Cartesian3[]): Cartesian3 {
    const cartos = positions.map((p) => Cartographic.fromCartesian(p));
    let lngSum = 0;
    let latSum = 0;
    for (const c of cartos) {
      lngSum += CesiumMath.toDegrees(c.longitude);
      latSum += CesiumMath.toDegrees(c.latitude);
    }
    return Cartesian3.fromDegrees(
      lngSum / cartos.length,
      latSum / cartos.length,
    );
  }

  private clearMeasurements(): void {
    this.positions = [];
    if (this.polylines) this.polylines.removeAll();
    if (this.labels) this.labels.removeAll();
    this.ctx?.runtime.requestRender();
  }

  private formatDistance(meters: number): string {
    if (meters >= 1000) return `${(meters / 1000).toFixed(2)} km`;
    return `${meters.toFixed(1)} m`;
  }

  private formatArea(sqMeters: number): string {
    if (sqMeters >= 1e6) return `${(sqMeters / 1e6).toFixed(3)} km²`;
    return `${sqMeters.toFixed(1)} m²`;
  }
}

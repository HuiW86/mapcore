import {
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  Cartesian3,
  Color,
  PolylineCollection,
  PointPrimitiveCollection,
  Cartesian2,
} from "cesium";
import type { Viewer } from "cesium";
import type { MapPlugin, PluginContext, PickConsumer, PickPayload } from "@core/map/contracts/PluginContract";
import { DisposeBag } from "@core/map/utils/disposeBag";

export type DrawMode = "point" | "polyline" | "polygon";

interface DrawnFeature {
  id: string;
  mode: DrawMode;
  positions: Cartesian3[];
}

/**
 * Draw plugin for point/polyline/polygon creation.
 * Exclusive group: "draw" — mutual exclusion with MeasurePlugin.
 * Uses Primitives (not Entities) for performance.
 */
export class DrawPlugin implements MapPlugin {
  readonly id = "draw";
  readonly priority = 100;
  readonly exclusiveGroup = "draw" as const;

  private ctx: PluginContext | null = null;
  private disposeBag = new DisposeBag();
  private handler: ScreenSpaceEventHandler | null = null;
  private mode: DrawMode = "point";

  private currentPositions: Cartesian3[] = [];
  private features: DrawnFeature[] = [];
  private points: PointPrimitiveCollection | null = null;
  private polylines: PolylineCollection | null = null;
  private featureCount = 0;

  getPickConsumer(): PickConsumer {
    return {
      pluginId: this.id,
      priority: this.priority,
      onPick: (_payload: PickPayload) => true, // Consume picks when active
    };
  }

  setMode(mode: DrawMode): void {
    this.finishCurrentFeature();
    this.mode = mode;
  }

  getFeatures(): DrawnFeature[] {
    return [...this.features];
  }

  activate(ctx: PluginContext): void {
    this.ctx = ctx;
    const viewer = ctx.runtime.getViewer();

    this.points = new PointPrimitiveCollection();
    this.polylines = new PolylineCollection();
    viewer.scene.primitives.add(this.points);
    viewer.scene.primitives.add(this.polylines);

    const handler = new ScreenSpaceEventHandler(viewer.scene.canvas);
    this.handler = handler;

    // LEFT_CLICK: add vertex
    handler.setInputAction(
      (event: { position: Cartesian2 }) => {
        const ray = viewer.camera.getPickRay(event.position);
        if (!ray) return;
        const cartesian = viewer.scene.globe.pick(ray, viewer.scene);
        if (!cartesian) return;

        if (this.mode === "point") {
          this.addPointFeature(cartesian);
        } else {
          this.currentPositions.push(cartesian);
          this.updatePreview(viewer);
        }
        ctx.runtime.requestRender();
      },
      ScreenSpaceEventType.LEFT_CLICK,
    );

    // RIGHT_CLICK: finish feature
    handler.setInputAction(
      () => {
        this.finishCurrentFeature();
        ctx.runtime.requestRender();
      },
      ScreenSpaceEventType.RIGHT_CLICK,
    );

    ctx.broker.register(this.getPickConsumer());

    this.disposeBag.add(() => {
      if (!viewer.isDestroyed()) {
        if (this.points) viewer.scene.primitives.remove(this.points);
        if (this.polylines) viewer.scene.primitives.remove(this.polylines);
      }
    });
  }

  deactivate(): void {
    this.ctx?.broker.unregister(this.id);
    this.finishCurrentFeature();
    if (this.handler) {
      this.handler.destroy();
      this.handler = null;
    }
  }

  dispose(): void {
    this.deactivate();
    this.disposeBag.dispose();
    this.features = [];
    this.ctx = null;
  }

  private addPointFeature(position: Cartesian3): void {
    if (!this.points) return;
    this.points.add({
      position,
      color: Color.LIME,
      pixelSize: 10,
    });
    this.featureCount++;
    this.features.push({
      id: `draw-${this.featureCount}`,
      mode: "point",
      positions: [position],
    });
  }

  private updatePreview(_viewer: Viewer): void {
    if (!this.polylines) return;

    // Redraw current polyline preview
    if (this.currentPositions.length >= 2) {
      const last = this.currentPositions.length;
      this.polylines.add({
        positions: [
          this.currentPositions[last - 2]!,
          this.currentPositions[last - 1]!,
        ],
        width: 2,
        material: undefined,
      });
    }

    // Add vertex marker
    if (this.points) {
      this.points.add({
        position: this.currentPositions[this.currentPositions.length - 1]!,
        color: Color.CYAN,
        pixelSize: 8,
      });
    }
  }

  private finishCurrentFeature(): void {
    if (this.currentPositions.length === 0) return;

    if (this.mode === "polygon" && this.currentPositions.length >= 3) {
      // Close the polygon visually
      if (this.polylines) {
        this.polylines.add({
          positions: [
            this.currentPositions[this.currentPositions.length - 1]!,
            this.currentPositions[0]!,
          ],
          width: 2,
          material: undefined,
        });
      }

      // Polygon fill could be added via GroundPrimitive if needed
    }

    this.ctx?.runtime.requestRender();
    this.featureCount++;
    this.features.push({
      id: `draw-${this.featureCount}`,
      mode: this.mode,
      positions: [...this.currentPositions],
    });

    this.currentPositions = [];
  }
}

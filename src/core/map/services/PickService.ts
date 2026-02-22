import {
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  defined,
  Cartesian2,
  Cartographic,
  Math as CesiumMath,
} from "cesium";
import type { MapRuntime } from "../contracts/MapRuntime";
import type { MapEvent } from "../contracts/EventContract";
import type { InteractionBroker, PickPayload } from "../contracts/PluginContract";
import { DisposeBag } from "../utils/disposeBag";

type EmitFn = (event: MapEvent) => void;

/**
 * Translates Cesium screen-space events into map pick events.
 * LEFT_CLICK dispatches immediately.
 * MOUSE_MOVE is throttled via requestAnimationFrame.
 */
export class PickService {
  private runtime: MapRuntime;
  private emit: EmitFn;
  private broker: InteractionBroker;
  private disposeBag = new DisposeBag();
  private rafId: number | null = null;

  constructor(runtime: MapRuntime, emit: EmitFn, broker: InteractionBroker) {
    this.runtime = runtime;
    this.emit = emit;
    this.broker = broker;
  }

  start(): void {
    const viewer = this.runtime.getViewer();
    const handler = new ScreenSpaceEventHandler(viewer.scene.canvas);

    // LEFT_CLICK: immediate dispatch
    handler.setInputAction(
      (event: { position: Cartesian2 }) => {
        this.handleClick(event.position);
      },
      ScreenSpaceEventType.LEFT_CLICK,
    );

    // MOUSE_MOVE: rAF-throttled dispatch
    handler.setInputAction(
      (event: { endPosition: Cartesian2 }) => {
        if (this.rafId !== null) return; // Already scheduled
        this.rafId = requestAnimationFrame(() => {
          this.rafId = null;
          this.handleMove(event.endPosition);
        });
      },
      ScreenSpaceEventType.MOUSE_MOVE,
    );

    this.disposeBag.add(() => {
      handler.destroy();
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    });
  }

  private handleClick(position: Cartesian2): void {
    const viewer = this.runtime.getViewer();
    const picked = viewer.scene.pick(position);

    if (defined(picked) && picked.id?.id) {
      const cartesian = viewer.scene.pickPosition(position);
      if (cartesian) {
        const carto = Cartographic.fromCartesian(cartesian);
        const payload = {
          id: picked.id.id as string,
          lng: CesiumMath.toDegrees(carto.longitude),
          lat: CesiumMath.toDegrees(carto.latitude),
        };

        // Try broker first (plugins); emit globally only if no plugin consumed it
        const consumed = this.broker.dispatch(payload);
        if (!consumed) {
          this.emit({ type: "pick.hit", payload });
        }
      }
    } else {
      // Click on empty space
      const ray = viewer.camera.getPickRay(position);
      if (ray) {
        const cartesian = viewer.scene.globe.pick(ray, viewer.scene);
        if (cartesian) {
          const carto = Cartographic.fromCartesian(cartesian);
          this.emit({
            type: "pick.miss",
            payload: {
              lng: CesiumMath.toDegrees(carto.longitude),
              lat: CesiumMath.toDegrees(carto.latitude),
            },
          });
        }
      }
    }
  }

  private handleMove(position: Cartesian2): void {
    const viewer = this.runtime.getViewer();
    const picked = viewer.scene.pick(position);

    if (defined(picked) && picked.id?.id) {
      const cartesian = viewer.scene.pickPosition(position);
      if (cartesian) {
        const carto = Cartographic.fromCartesian(cartesian);
        const hoverPayload: PickPayload = {
          id: picked.id.id as string,
          lng: CesiumMath.toDegrees(carto.longitude),
          lat: CesiumMath.toDegrees(carto.latitude),
        };
        this.broker.dispatch(hoverPayload);
        this.emit({ type: "entity.hover", payload: hoverPayload });
      }
    } else {
      this.emit({ type: "entity.hover", payload: null });
    }
  }

  dispose(): void {
    this.disposeBag.dispose();
  }
}

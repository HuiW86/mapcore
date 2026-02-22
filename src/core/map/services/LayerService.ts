import type {
  LayerSpec,
  LayerController,
  LayerType,
} from "../contracts/LayerContract";
import type { MapRuntime } from "../contracts/MapRuntime";
import type { MapEvent } from "../contracts/EventContract";
import { useMapStore } from "../store/mapStore";

type ControllerFactory = (runtime: MapRuntime) => LayerController;
type EmitFn = (event: MapEvent) => void;

/**
 * Manages layer registration, lifecycle, and status synchronization.
 * Uses requestId + AbortController for race-condition protection.
 */
export class LayerService {
  private runtime: MapRuntime;
  private emit: EmitFn;
  private factories = new Map<LayerType, ControllerFactory>();
  private controllers = new Map<string, LayerController>();
  private abortControllers = new Map<string, AbortController>();
  private requestIds = new Map<string, string>();

  constructor(runtime: MapRuntime, emit: EmitFn) {
    this.runtime = runtime;
    this.emit = emit;
  }

  /** Register a factory for a given layer type */
  registerFactory(type: LayerType, factory: ControllerFactory): void {
    this.factories.set(type, factory);
  }

  /** Load and mount a layer */
  async addLayer(spec: LayerSpec): Promise<void> {
    const factory = this.factories.get(spec.type);
    if (!factory) {
      throw new Error(`No factory registered for layer type: ${spec.type}`);
    }

    // Cancel any previous load for this layer
    this.cancelLayer(spec.id);

    const requestId = crypto.randomUUID();
    const abortController = new AbortController();
    this.requestIds.set(spec.id, requestId);
    this.abortControllers.set(spec.id, abortController);

    const controller = factory(this.runtime);
    this.controllers.set(spec.id, controller);

    // Mark loading in store
    useMapStore.getState().setLayerLoading(spec.id, true);

    try {
      await controller.mount({
        ...spec,
        requestId,
        status: "loading",
      });

      // Verify this is still the current request (race protection)
      if (this.requestIds.get(spec.id) !== requestId) return;

      useMapStore.getState().setLayerLoading(spec.id, false);
      useMapStore.getState().showLayer(spec.id);
      this.emit({ type: "layer.ready", payload: { layerId: spec.id } });
      this.runtime.requestRender();
    } catch (err) {
      // Verify request is still current
      if (this.requestIds.get(spec.id) !== requestId) return;

      useMapStore.getState().setLayerLoading(spec.id, false);

      const message = err instanceof Error ? err.message : String(err);
      const code = abortController.signal.aborted ? "ABORTED" as const : "NETWORK" as const;
      this.emit({
        type: "layer.error",
        payload: { layerId: spec.id, message, code },
      });
    }
  }

  /** Remove and unmount a layer */
  removeLayer(layerId: string): void {
    this.cancelLayer(layerId);
    const controller = this.controllers.get(layerId);
    if (controller) {
      controller.unmount();
      this.controllers.delete(layerId);
    }
    useMapStore.getState().hideLayer(layerId);
    useMapStore.getState().setLayerLoading(layerId, false);
    this.runtime.requestRender();
  }

  /** Retry a failed layer */
  async retryLayer(layerId: string, maxAttempts = 3): Promise<void> {
    const controller = this.controllers.get(layerId);
    if (controller?.retry) {
      await controller.retry(maxAttempts);
    }
  }

  /** Cancel an in-progress layer load */
  cancelLayer(layerId: string): void {
    const abort = this.abortControllers.get(layerId);
    if (abort) {
      abort.abort();
      this.abortControllers.delete(layerId);
    }
    this.requestIds.delete(layerId);
  }

  /** Fly to a layer's extent */
  async flyToLayer(layerId: string, duration?: number): Promise<void> {
    const controller = this.controllers.get(layerId);
    if (controller) {
      await controller.flyTo(duration);
    }
  }

  /** Update a layer's properties */
  updateLayer(layerId: string, patch: Partial<LayerSpec>): void {
    const controller = this.controllers.get(layerId);
    if (controller) {
      controller.update(patch);
      this.runtime.requestRender();
    }
  }

  /** Get a layer controller by ID */
  getController(layerId: string): LayerController | undefined {
    return this.controllers.get(layerId);
  }

  /** Dispose all layers */
  dispose(): void {
    for (const [layerId] of this.controllers) {
      this.removeLayer(layerId);
    }
  }
}

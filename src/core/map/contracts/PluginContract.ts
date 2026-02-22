import type { MapRuntime } from "./MapRuntime";
import type { MapEvent } from "./EventContract";

/** Context passed to plugins during activation */
export interface PluginContext {
  runtime: MapRuntime;
  emit: (e: MapEvent) => void;
}

/** Lifecycle interface for map plugins */
export interface MapPlugin {
  id: string;
  priority: number;
  exclusiveGroup?: "draw" | "measure" | "none";

  /** Activate the plugin with runtime context */
  activate(ctx: PluginContext): void;

  /** Deactivate the plugin (temporary pause) */
  deactivate(): void;

  /** Dispose all resources (permanent teardown) */
  dispose(): void;
}

/** Consumer that receives pick events from InteractionBroker */
export interface PickConsumer {
  pluginId: string;
  priority: number;
  /** Handle a pick event. Return true if consumed (stops propagation). */
  onPick(payload: unknown): boolean;
}

/** Broker that dispatches pick events to consumers by priority */
export interface InteractionBroker {
  register(consumer: PickConsumer): void;
  unregister(pluginId: string): void;
  dispatch(payload: unknown): void;
}

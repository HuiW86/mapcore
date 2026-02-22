import type { MapRuntime } from "./MapRuntime";
import type { MapEvent } from "./EventContract";
import type { MapStorePort } from "./StoreContract";
import type { ToolbarItem } from "@shared/types/map";

/** Typed payload for pick/hover interactions */
export interface PickPayload {
  id: string;
  lng: number;
  lat: number;
}

/** UI descriptor returned by plugins for toolbar/panel integration */
export interface PluginUIDescriptor {
  toolbarItems?: ToolbarItem[];
  panelId?: string;
}

/** Context passed to plugins during activation */
export interface PluginContext {
  runtime: MapRuntime;
  emit: (e: MapEvent) => void;
  store: MapStorePort;
  broker: InteractionBroker;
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

  /** Return UI descriptor for toolbar/panel integration */
  getUIDescriptor?(): PluginUIDescriptor;

  /** Apply runtime configuration to the plugin */
  configure?(config: Record<string, unknown>): void;
}

/** Consumer that receives pick events from InteractionBroker */
export interface PickConsumer {
  pluginId: string;
  priority: number;
  /** Handle a pick event. Return true if consumed (stops propagation). */
  onPick(payload: PickPayload): boolean;
}

/** Broker that dispatches pick events to consumers by priority */
export interface InteractionBroker {
  register(consumer: PickConsumer): void;
  unregister(pluginId: string): void;
  /** Dispatch a pick event. Returns true if a consumer handled it. */
  dispatch(payload: PickPayload): boolean;
}

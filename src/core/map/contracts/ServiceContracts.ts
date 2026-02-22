import type { LayerSpec, LayerController, LayerType } from "./LayerContract";
import type { MapRuntime } from "./MapRuntime";
import type { MapEvent } from "./EventContract";

/** Abstract interface for layer management */
export interface ILayerService {
  registerFactory(
    type: LayerType,
    factory: (runtime: MapRuntime) => LayerController,
  ): void;
  addLayer(spec: LayerSpec): Promise<void>;
  removeLayer(layerId: string): void;
  retryLayer(layerId: string, maxAttempts?: number): Promise<void>;
  cancelLayer(layerId: string): void;
  flyToLayer(layerId: string, duration?: number): Promise<void>;
  updateLayer(layerId: string, patch: Partial<LayerSpec>): void;
  reorderLayer(layerId: string, newIndex: number): void;
  getLayerOrder(): string[];
  getController(layerId: string): LayerController | undefined;
  dispose(): void;
}

/** Abstract interface for camera flight management */
export interface ICameraService {
  flyTo(target: Parameters<import("cesium").Viewer["camera"]["flyTo"]>[0], policy?: "enqueue" | "replace" | "drop"): Promise<void>;
  cancelCurrent(reason?: string): void;
  clearQueue(): void;
  dispose(): void;
}

/** Abstract interface for track playback */
export interface ITrackService {
  load(trackId: string, points: Array<{ lng: number; lat: number; alt?: number; ts: number }>): void;
  play(trackId: string): void;
  pause(trackId: string): void;
  seek(trackId: string, ts: number): void;
  setSpeed(multiplier: number): void;
  clear(trackId: string): void;
  dispose(): void;
}

/** Type for event bus emit function */
export type EmitFn = (event: MapEvent) => void;

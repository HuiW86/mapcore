/** Supported layer types */
export type LayerType = "imagery" | "terrain" | "geojson" | "3dtiles" | "czml";

/** Layer lifecycle status */
export type LayerStatus = "idle" | "loading" | "ready" | "error";

/** Standardized error codes for layer operations */
export type LayerErrorCode = "NETWORK" | "PARSE" | "TIMEOUT" | "ABORTED";

/** Specification describing a single layer */
export interface LayerSpec<T = unknown> {
  id: string;
  type: LayerType;
  visible: boolean;
  status: LayerStatus;
  requestId?: string;
  attempts?: number;
  options: T;
}

/** Controller interface that each layer adapter must implement */
export interface LayerController {
  /** Mount the layer onto the viewer */
  mount(spec: LayerSpec): Promise<void>;

  /** Apply incremental updates to the layer */
  update(patch: Partial<LayerSpec>): void;

  /** Fly the camera to this layer's extent */
  flyTo(duration?: number): Promise<void>;

  /** Retry a failed load (optional) */
  retry?(maxAttempts?: number): Promise<void>;

  /** Cancel an in-progress load (optional) */
  cancel?(): void;

  /** Unmount the layer and release all resources */
  unmount(): void;
}

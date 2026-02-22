# API Reference

## Contracts

### MapRuntime (`core/map/contracts/MapRuntime.ts`)

```typescript
interface MapRuntime {
  init(container: HTMLDivElement): Promise<void>;
  destroy(): void;
  requestRender(): void;
  getViewer(): Viewer;
}
```

### LayerContract (`core/map/contracts/LayerContract.ts`)

```typescript
type LayerType = "imagery" | "terrain" | "geojson" | "3dtiles" | "czml";
type LayerStatus = "idle" | "loading" | "ready" | "error";
type LayerErrorCode = "NETWORK" | "PARSE" | "TIMEOUT" | "ABORTED";

interface LayerSpec<T = unknown> {
  id: string;
  type: LayerType;
  visible: boolean;
  status: LayerStatus;
  requestId?: string;
  attempts?: number;
  options: T;
}

interface LayerController {
  mount(spec: LayerSpec): Promise<void>;
  update(patch: Partial<LayerSpec>): void;
  flyTo(duration?: number): Promise<void>;
  retry?(maxAttempts?: number): Promise<void>;
  cancel?(): void;
  unmount(): void;
}
```

### PluginContract (`core/map/contracts/PluginContract.ts`)

```typescript
interface PluginContext {
  runtime: MapRuntime;
  emit: (e: MapEvent) => void;
}

interface MapPlugin {
  id: string;
  priority: number;
  exclusiveGroup?: "draw" | "measure" | "none";
  activate(ctx: PluginContext): void;
  deactivate(): void;
  dispose(): void;
}

interface PickConsumer {
  pluginId: string;
  priority: number;
  onPick(payload: unknown): boolean;
}

interface InteractionBroker {
  register(consumer: PickConsumer): void;
  unregister(pluginId: string): void;
  dispatch(payload: unknown): void;
}
```

### EventContract (`core/map/contracts/EventContract.ts`)

```typescript
type MapEvent =
  | { type: "pick.hit"; payload: { id: string; lng: number; lat: number } }
  | { type: "pick.miss"; payload: { lng: number; lat: number } }
  | { type: "track.finished"; payload: { trackId: string } }
  | { type: "track.progress"; payload: { trackId: string; ts: number } }
  | { type: "layer.error"; payload: { layerId: string; message: string; code?: LayerErrorCode } }
  | { type: "layer.ready"; payload: { layerId: string } }
  | { type: "camera.moveEnd"; payload: Record<string, never> };
```

## Services

### LayerService

```typescript
class LayerService {
  registerFactory(type: LayerType, factory: (rt: MapRuntime) => LayerController): void;
  addLayer(spec: LayerSpec): Promise<void>;
  removeLayer(layerId: string): void;
  retryLayer(layerId: string, maxAttempts?: number): Promise<void>;
  cancelLayer(layerId: string): void;
  flyToLayer(layerId: string, duration?: number): Promise<void>;
  updateLayer(layerId: string, patch: Partial<LayerSpec>): void;
  getController(layerId: string): LayerController | undefined;
  dispose(): void;
}
```

### CameraService

```typescript
type FlyToPolicy = "enqueue" | "replace" | "drop";

class CameraServiceImpl {
  flyTo(target: FlyToParams, policy?: FlyToPolicy): Promise<void>;
  cancelCurrent(reason?: string): void;
  clearQueue(): void;
  dispose(): void;
}
```

### PickService

```typescript
class PickService {
  start(): void;   // Begin listening for screen-space events
  dispose(): void;  // Clean up all handlers
}
```

### TrackService

```typescript
interface TrackPoint { lng: number; lat: number; alt?: number; ts: number; }

class TrackServiceImpl {
  load(trackId: string, points: TrackPoint[]): void;
  play(trackId: string): void;
  pause(trackId: string): void;
  seek(trackId: string, ts: number): void;
  setSpeed(multiplier: number): void;
  clear(trackId: string): void;
  dispose(): void;
}
```

### CoordinateTransformer

```typescript
type HeightRef = "ELLIPSOID" | "MSL";

class DefaultCoordinateTransformer {
  wgs84ToCartesian(lng: number, lat: number, alt?: number, ref?: HeightRef): Cartesian3;
  cartesianToWgs84(pos: Cartesian3, ref?: HeightRef): { lng: number; lat: number; alt: number };
}
```

## Store

### mapStore

```typescript
interface MapStoreState {
  activeEntityId?: string;
  visibleLayerIds: string[];
  loadingLayerIds: string[];
  selectedTrackId?: string;
  toolMode: "none" | "measure" | "draw";
  cameraBookmarkId?: string;
}

// Actions
setActiveEntity(id: string | undefined): void;
showLayer(layerId: string): void;
hideLayer(layerId: string): void;
toggleLayer(layerId: string): void;
setLayerLoading(layerId: string, loading: boolean): void;
setSelectedTrack(trackId: string | undefined): void;
setToolMode(mode: ToolMode): void;
setCameraBookmark(id: string | undefined): void;
reset(): void;
```

## Utilities

### DisposeBag

```typescript
class DisposeBag {
  add(disposer: () => void): void;
  addEventHandler(target: EventTarget, event: string, handler: EventListener, options?: AddEventListenerOptions): void;
  addCesiumRemoval(removalFn: () => void): void;
  dispose(): void; // LIFO order
}
```

### MapEventBus

```typescript
class MapEventBus {
  on<T extends MapEventType>(type: T, handler: (payload: MapEventPayload<T>) => void): () => void;
  onAny(handler: (event: MapEvent) => void): () => void;
  emit(event: MapEvent): void;
  clear(type?: MapEventType | "*"): void;
}
```

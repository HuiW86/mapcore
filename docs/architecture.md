# Architecture Overview

## Layered Architecture

```
┌─────────────────────────────────────────────────┐
│  features/        Business Pages (React)         │
├─────────────────────────────────────────────────┤
│  plugins/         MeasurePlugin, DrawPlugin, ... │
├─────────────────────────────────────────────────┤
│  app/bootstrap    createMapApp() — DI assembly   │
├─────────────────────────────────────────────────┤
│  core/services    LayerService, CameraService,   │
│                   PickService, TrackService,      │
│                   SceneService, ExportService,    │
│                   ClusterService, SearchService   │
├─────────────────────────────────────────────────┤
│  core/contracts   MapRuntime, LayerContract,     │
│                   PluginContract, EventContract,  │
│                   StoreContract, ServiceContracts │
├─────────────────────────────────────────────────┤
│  core/store       mapStore (Zustand)             │
│  core/utils       DisposeBag, MapEventBus,       │
│                   Logger                          │
├─────────────────────────────────────────────────┤
│  adapters/cesium  Imagery, Terrain, GeoJSON,     │
│                   3DTiles, CZML controllers       │
│  adapters/geocode TiandituGeocoder               │
├─────────────────────────────────────────────────┤
│  shared/types     LngLat, BoundingBox, etc.      │
└─────────────────────────────────────────────────┘
```

## Key Principles

### 1. Business Depends on Contracts, Not Implementations

Business pages and plugins only import from `core/contracts` and `core/services`. They never import Cesium types directly.

### 2. Store Decoupling via MapStorePort

`LayerService` does **not** import the Zustand store directly. Instead, it accepts a `MapStorePort` interface via constructor injection. The bootstrap layer (`createMapApp`) creates an adapter that bridges `MapStorePort` to the real Zustand store. This enables unit testing services without a store dependency.

```typescript
// MapStorePort — the only store surface LayerService sees
interface MapStorePort {
  showLayer(layerId: string): void;
  hideLayer(layerId: string): void;
  setLayerLoading(layerId: string, loading: boolean): void;
}
```

### 3. State Boundaries

- **mapStore** (Zustand): serializable state — `activeEntityId`, `visibleLayerIds`, `toolMode`
- **eventBus**: one-shot events — `pick.hit`, `track.finished`, `layer.error`, `camera.zoomChange`, `entity.hover`, etc.
- **runtime**: Cesium Viewer/Scene/Clock lifecycle

### 4. Resource Management

Every `LayerController` and `Plugin` owns a `DisposeBag`. All subscriptions, primitives, and data sources are registered in the bag and cleaned up via `dispose()` in LIFO order.

### 5. Logger Injection

A `Logger` interface (`debug`, `warn`, `error`) is provided with two built-in implementations: `consoleLogger` (prefixed `[MapLib]`) and `noopLogger`. Services can accept a Logger for observability without hard-coding `console.*` calls.

### 6. Performance Defaults

- `requestRenderMode = true` globally — only render on state change
- `PickService` MOUSE_MOVE throttled via `requestAnimationFrame`
- Large point datasets (>10k) auto-degrade to `PointPrimitiveCollection`
- Track replay uses `SampledPositionProperty` + Cesium Clock (no React per-frame setState)
- `CameraService` caps the flyTo queue at 50 entries (`MAX_QUEUE_SIZE`)

## Data Flow

```
User Interaction
    │
    ▼
PickService (ScreenSpaceEventHandler)
    │
    ├── InteractionBroker.dispatch(PickPayload) → Plugins (by priority)
    │
    └── eventBus.emit("pick.hit") → Business listeners
                                         │
                                         ▼
                                    mapStore.setActiveEntity()
                                         │
                                         ▼
                                    React re-render (UI only)
```

## Initialization Flow

```
createMapApp()
    │
    ├── new CesiumRuntime()
    ├── new MapEventBus()
    ├── Create MapStorePort adapter (bridges to Zustand store)
    ├── new LayerService(runtime, emit, storeAdapter)
    │       └── registerFactory("imagery" | "terrain" | "geojson" | "3dtiles" | "czml")
    ├── new CameraServiceImpl(runtime)
    ├── new InteractionBrokerImpl()
    ├── new PickService(runtime, emit, broker)
    ├── new TrackServiceImpl(runtime, emit)
    ├── new DefaultCoordinateTransformer()
    ├── new SceneServiceImpl(runtime)
    ├── new ExportServiceImpl(runtime)
    └── new ClusterServiceImpl(runtime)

MapShell (React)
    │
    ├── runtime.init(container)
    ├── pickService.start()
    └── layerService.addLayer(spec) for each initial layer
```

## Barrel Exports

The library exposes a layered barrel-export structure:

```
src/index.ts              ← Top-level: re-exports everything + createMapApp
├── src/core/index.ts     ← Contracts, services, store, utils, runtime
├── src/adapters/index.ts ← Cesium layer controllers, data source adapters, geocoder
├── src/plugins/index.ts  ← Plugin implementations
└── src/shared/index.ts   ← Shared types and components
```

Consumers can import from the package root or from specific sub-paths:

```typescript
import { createMapApp, LayerService } from "cesium-map-skeleton";
import type { MapRuntime, MapStorePort } from "cesium-map-skeleton/core";
```

## Library Build

The project supports Vite library mode, producing:

- `dist/cesium-map-skeleton.js` — ESM bundle
- `dist/index.d.ts` — TypeScript declarations (via `tsconfig.build.json`)

Peer dependencies (`cesium`, `react`, `react-dom`) are externalized and must be provided by the consuming application.

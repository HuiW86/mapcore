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
│                   PickService, TrackService       │
├─────────────────────────────────────────────────┤
│  core/contracts   MapRuntime, LayerContract,     │
│                   PluginContract, EventContract   │
├─────────────────────────────────────────────────┤
│  core/store       mapStore (Zustand)             │
│  core/utils       DisposeBag, MapEventBus        │
├─────────────────────────────────────────────────┤
│  adapters/cesium  Imagery, Terrain, GeoJSON,     │
│                   3DTiles, CZML controllers       │
├─────────────────────────────────────────────────┤
│  shared/types     LngLat, BoundingBox, etc.      │
└─────────────────────────────────────────────────┘
```

## Key Principles

### 1. Business Depends on Contracts, Not Implementations

Business pages and plugins only import from `core/contracts` and `core/services`. They never import Cesium types directly.

### 2. State Boundaries

- **mapStore** (Zustand): serializable state — `activeEntityId`, `visibleLayerIds`, `toolMode`
- **eventBus**: one-shot events — `pick.hit`, `track.finished`, `layer.error`
- **runtime**: Cesium Viewer/Scene/Clock lifecycle

### 3. Resource Management

Every `LayerController` and `Plugin` owns a `DisposeBag`. All subscriptions, primitives, and data sources are registered in the bag and cleaned up via `dispose()` in LIFO order.

### 4. Performance Defaults

- `requestRenderMode = true` globally — only render on state change
- `PickService` MOUSE_MOVE throttled via `requestAnimationFrame`
- Large point datasets (>10k) auto-degrade to `PointPrimitiveCollection`
- Track replay uses `SampledPositionProperty` + Cesium Clock (no React per-frame setState)

## Data Flow

```
User Interaction
    │
    ▼
PickService (ScreenSpaceEventHandler)
    │
    ├── InteractionBroker.dispatch() → Plugins (by priority)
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
    ├── new LayerService(runtime, emit)
    │       └── registerFactory("imagery" | "terrain" | ...)
    ├── new CameraServiceImpl(runtime)
    ├── new InteractionBrokerImpl()
    ├── new PickService(runtime, emit, broker)
    ├── new TrackServiceImpl(runtime, emit)
    └── new DefaultCoordinateTransformer()

MapShell (React)
    │
    ├── runtime.init(container)
    ├── pickService.start()
    └── layerService.addLayer(spec) for each initial layer
```

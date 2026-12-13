# MapCore

基于 CesiumJS、Resium 和 React 的三维地图底座，为巡检与车队页面提供图层管理、点选交互和轨迹回放。

打开 `/inspection` 查看巡检影像图，打开 `/fleet` 查看车队矢量图。两个页面共享地图服务，业务工具通过插件接入。

## 本地运行

```sh
pnpm install
cp .env.example .env
pnpm dev
```

使用天地图图层时填写 `VITE_TIANDITU_TOKEN`。Cesium ion 地形与影像按需配置 `VITE_CESIUM_ION_TOKEN`。开发检查使用 `pnpm typecheck`、`pnpm test` 和 `pnpm build`。

## 将地图接入业务页面

`createMapApp()` 负责组装运行时、服务与事件总线。挂载容器后启动拾取服务，组件卸载时调用 `destroy()`。仓库以源码开发为入口，包清单标记为 `private`。

```typescript
import { createMapApp } from "cesium-map-skeleton";

const app = createMapApp();

// Initialize in a React component
await app.runtime.init(containerElement);
app.pickService.start();

// Add a layer
await app.layerService.addLayer({
  id: "satellite",
  type: "imagery",
  visible: true,
  status: "idle",
  options: { url: "https://..." },
});

// Listen to events
app.eventBus.on("pick.hit", (payload) => {
  console.log("Picked entity:", payload.id);
});

// Clean up
app.destroy();
```

## Available Services

| Service | Description |
|---------|-------------|
| `layerService` | Layer lifecycle management (add, remove, reorder, retry) |
| `cameraService` | Camera flyTo queue with enqueue/replace/drop policies |
| `pickService` | Screen-space pick/hover event handling |
| `interactionBroker` | Priority-based pick event routing to plugins |
| `trackService` | GPS track replay with play/pause/seek/speed |
| `coordinateTransformer` | WGS84 / Cartesian3 coordinate conversion |
| `sceneService` | Scene mode (2D/3D/Columbus) and atmosphere control |
| `exportService` | Screenshot capture and GeoJSON export |
| `clusterService` | Entity clustering on data sources |

`SearchService` is provided as an interface (`ISearchService`) with a `TiandituGeocoder` adapter.


## Project Structure

```
src/
├── app/                    # Application bootstrap & routing
│   ├── bootstrap/          # createMapApp() factory
│   └── routes/             # Route definitions
├── core/map/               # Core map abstractions
│   ├── contracts/          # MapRuntime, LayerContract, PluginContract, EventContract,
│   │                       # StoreContract, ServiceContracts
│   ├── runtime/            # CesiumRuntime implementation & React lifecycle hook
│   ├── services/           # LayerService, CameraService, PickService, TrackService,
│   │                       # SceneService, ExportService, ClusterService, SearchService
│   ├── store/              # Zustand mapStore
│   └── utils/              # DisposeBag, MapEventBus, Logger
├── adapters/               # Platform-specific implementations
│   ├── cesium/layers/      # Imagery, Terrain, GeoJSON, 3DTiles, CZML controllers
│   ├── cesium/datasource/  # GeoJSON & CZML data source adapters
│   └── geocode/            # TiandituGeocoder
├── plugins/                # Plugin system
│   ├── measure/            # Distance & area measurement
│   ├── draw/               # Point/polyline/polygon drawing
│   └── replay/             # Track replay wrapper
├── features/               # Business pages
│   ├── inspection/         # Inspection map page
│   └── fleet/              # Fleet map page
└── shared/                 # Shared types & components
    ├── types/              # geo.ts, map.ts
    └── components/         # MapShell container
```

## Routes

| Path | Page | Description |
|------|------|-------------|
| `/` | Redirect | Redirects to `/inspection` |
| `/inspection` | InspectionMapPage | Tianditu satellite imagery |
| `/fleet` | FleetMapPage | Tianditu vector tiles |

## Documentation

- [Architecture Overview](docs/architecture.md)
- [API Reference](docs/api-reference.md)
- [Layer Guide](docs/layer-guide.md)
- [Plugin Guide](docs/plugin-guide.md)
- [Research Report: UAV/Mobile Map Component (2026-02-22)](docs/uav-mobile-map-component-research-2026-02-22.md)
- [Technical Spec: Map Core](docs/mapcore-technical-spec.md)
- [Sprint Backlog: Map Core AI Development Plan (10 Weeks)](docs/mapcore-sprint-backlog.md)

## Author / 作者

**Eric Wang** — [GitHub](https://github.com/HuiW86)

Creator of [SkillNav](https://skillnav.dev), which helps Chinese developers discover, evaluate, and use AI Agent tools. More projects by the author: [skillnav.dev/works](https://skillnav.dev/works).

[SkillNav](https://skillnav.dev) 帮助中文开发者发现、评估和使用 AI Agent 工具。作者的其他作品见 [skillnav.dev/works](https://skillnav.dev/works)。

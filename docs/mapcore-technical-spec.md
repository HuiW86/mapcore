# 通用地图组件技术规格文档

## 1. 文档信息

- 文档名称：通用地图组件技术规格文档
- 适用范围：无人机管控、移动装备管控
- 版本：`v1.0.0`
- 基线日期：`2026-02-22`

## 2. 设计目标

1. 以 **MapLibre GL JS** 为 2D/2.5D 主引擎，覆盖绝大多数业务场景。
2. 支持百度/高德/腾讯及标准瓦片服务的统一接入。
3. **Cesium** 作为可选 3D 扩展模块，按需加载（3D Tiles / 地形）。
4. 统一接口定义与数据结构，降低业务接入成本。
5. 满足弱网/离线场景下可用性。

## 3. 架构边界

### 3.1 in-scope

1. 地图展示与图层管理。
2. 设备点位、轨迹、围栏、任务区、告警标绘。
3. Provider 抽象与切换。
4. 坐标转换服务。
5. 离线包管理与缓存策略。
6. 回放能力与事件订阅机制。

### 3.2 out-of-scope

1. 飞控协议细节实现（MAVLink 编解码）。
2. 业务审批流与组织权限模型。
3. 3D 深度分析算法实现（仅定义扩展接口）。

### 3.3 引擎策略

| 维度 | engine-2d (MapLibre) | engine-3d (Cesium) |
|---|---|---|
| 定位 | **主引擎**，承载全部 2D/2.5D 业务 | 可选扩展，仅 3D Tiles / 地形场景启用 |
| 加载方式 | 随主包加载 | `dynamic import` 按需懒加载 |
| 渲染模式 | WebGL 2D 矢量/栅格瓦片 | WebGL 3D 地球 |
| 覆盖场景 | 设备点位、轨迹、围栏、任务区、热力图、聚合 | 3D Tiles 模型浏览、地形分析 |
| 包体积 | ~200 KB gzip | ~800 KB gzip，不引入则零开销 |
| 离线支持 | PMTiles / MBTiles 直接集成 | 通过 CesiumIon 或自托管瓦片 |

**原则**：业务优先使用 `engine-2d`，仅在明确需要 3D 能力时引入 `engine-3d`。两个引擎共享 `@mapcore/contracts` 中的类型定义与事件机制，但运行时互相独立、互不依赖。

## 4. 模块拆分

1. `@mapcore/contracts`：统一接口、事件、错误码。
2. `@mapcore/coord`：WGS84/GCJ02/BD09 转换与校验。
3. `@mapcore/provider-*`：地图厂商适配器（高德 / 腾讯 / 百度 / 自定义瓦片）。
4. `@mapcore/engine-2d`：**MapLibre GL JS** 引擎适配器（主引擎）。
5. `@mapcore/offline`：离线包下载、校验、回滚（PMTiles / MBTiles）。
6. `@mapcore/domain`：任务、围栏、轨迹、设备模型。
7. `@mapcore/engine-3d`：**Cesium** 3D 可选扩展模块（懒加载，不使用则零开销）。

## 5. 接口定义（TypeScript）

```ts
// ===== 基础类型 =====
export type ProviderId = "amap" | "tencent" | "baidu" | "custom";
export type CoordCRS = "WGS84" | "GCJ02" | "BD09";

export interface LngLat {
  lng: number;
  lat: number;
}

export interface GeoPoint {
  id: string;
  coord: LngLat;
  altitude?: number;
  crs: CoordCRS;
  ts?: number;
}

// ===== Provider 能力声明 =====
export interface ProviderCapability {
  supportsTile: boolean;
  supportsGeocode: boolean;
  supportsReverseGeocode: boolean;
  supportsRoute: boolean;
  supportsOfflinePack: boolean;
  outputCRS: CoordCRS;
}

// ===== Provider 适配层 =====
export interface GeocodeReq {
  keyword: string;
  cityCode?: string;
}

export interface GeocodeItem {
  name: string;
  address?: string;
  coord: LngLat;
  crs: CoordCRS;
}

export interface GeocodeResp {
  items: GeocodeItem[];
  provider: ProviderId;
}

export interface ReverseReq {
  coord: LngLat;
  crs: CoordCRS;
}

export interface ReverseResp {
  address: string;
  poiName?: string;
  provider: ProviderId;
}

export interface RouteReq {
  origin: LngLat;
  destination: LngLat;
  waypoints?: LngLat[];
  crs: CoordCRS;
}

export interface RouteStep {
  distanceM: number;
  durationS: number;
  instruction?: string;
  path: LngLat[];
}

export interface RouteResp {
  distanceM: number;
  durationS: number;
  steps: RouteStep[];
  provider: ProviderId;
}

export interface TileSourceConfig {
  sourceId: string;
  type: "raster" | "vector";
  urlTemplate?: string;
  tiles?: string[];
  minZoom?: number;
  maxZoom?: number;
  attribution?: string;
}

export interface ProviderAdapter {
  readonly id: ProviderId;
  capability(): ProviderCapability;
  getTileSource(): Promise<TileSourceConfig>;
  geocode(req: GeocodeReq): Promise<GeocodeResp>;
  reverseGeocode(req: ReverseReq): Promise<ReverseResp>;
  route(req: RouteReq): Promise<RouteResp>;
  dispose(): void;
}

// ===== 坐标服务 =====
export interface CoordinateService {
  convert(coord: LngLat, from: CoordCRS, to: CoordCRS): LngLat;
  toProvider(coordWGS84: LngLat, provider: ProviderId): LngLat;
  fromProvider(coordProvider: LngLat, provider: ProviderId): LngLat;
  validate(coord: LngLat): boolean;
}

// ===== 地图引擎抽象（engine-2d，由 MapLibre GL JS 实现） =====
export interface MapInitOptions {
  container: HTMLElement;
  center: LngLat;
  zoom: number;
  pitch?: number;
  bearing?: number;
  /** MapLibre style spec URL or object */
  style?: string | Record<string, unknown>;
}

export interface MapLayerSpec {
  id: string;
  type: "symbol" | "line" | "fill" | "circle" | "heatmap" | "custom";
  sourceId: string;
  visible: boolean;
  zIndex?: number;
  /** MapLibre paint / layout properties */
  paint?: Record<string, unknown>;
  layout?: Record<string, unknown>;
}

export interface MapEngine {
  init(options: MapInitOptions): Promise<void>;
  setProvider(provider: ProviderAdapter): Promise<void>;
  addSource(sourceId: string, source: GeoJSONSourceSpec | RasterSourceSpec): void;
  removeSource(sourceId: string): void;
  addLayer(spec: MapLayerSpec): Promise<void>;
  updateLayer(spec: Partial<MapLayerSpec> & { id: string }): void;
  removeLayer(layerId: string): void;
  flyTo(coord: LngLat, zoom?: number): void;
  fitBounds(bounds: [LngLat, LngLat], padding?: number): void;
  on(event: string, handler: (...args: unknown[]) => void): void;
  off(event: string, handler: (...args: unknown[]) => void): void;
  /** Access the underlying maplibregl.Map instance for advanced usage */
  getMap(): unknown;
  destroy(): void;
}

/** MapLibre GeoJSON source config */
export interface GeoJSONSourceSpec {
  type: "geojson";
  data: GeoJSON.FeatureCollection | string;
  cluster?: boolean;
  clusterRadius?: number;
  clusterMaxZoom?: number;
}

/** MapLibre raster source config */
export interface RasterSourceSpec {
  type: "raster";
  tiles: string[];
  tileSize?: number;
  minzoom?: number;
  maxzoom?: number;
  attribution?: string;
}

// ===== 领域模型 =====
export interface Device {
  id: string;
  type: "uav" | "vehicle" | "usv" | "robot";
  name: string;
  coord: LngLat;
  altitude?: number;
  heading?: number;
  speedMps?: number;
  status: "online" | "offline" | "mission" | "warning";
  ts: number;
}

export interface Geofence {
  id: string;
  name: string;
  polygon: LngLat[];
  minAltitude?: number;
  maxAltitude?: number;
  enabled: boolean;
}

export interface Mission {
  id: string;
  name: string;
  vehicleId: string;
  waypoints: Array<{
    seq: number;
    coord: LngLat;
    altitude?: number;
    action?: string;
  }>;
  geofenceIds: string[];
  status: "draft" | "ready" | "running" | "paused" | "finished" | "failed";
  createdAt: number;
  updatedAt: number;
}

export interface TrackPoint {
  coord: LngLat;
  altitude?: number;
  speedMps?: number;
  heading?: number;
  ts: number;
}

export interface Track {
  id: string;
  vehicleId: string;
  points: TrackPoint[];
}

// ===== 离线包 =====
export interface OfflinePackManifest {
  id: string;
  version: string;
  provider: ProviderId | "generic";
  format: "pmtiles" | "mbtiles";
  bounds: [number, number, number, number];
  minZoom: number;
  maxZoom: number;
  checksum: string;
  sizeBytes: number;
  createdAt: string;
}

export interface VerifyResult {
  ok: boolean;
  errors: string[];
}

export interface OfflinePackService {
  install(manifest: OfflinePackManifest, localPath: string): Promise<void>;
  verify(packId: string): Promise<VerifyResult>;
  uninstall(packId: string): Promise<void>;
  rollback(packId: string, toVersion: string): Promise<void>;
  list(): Promise<OfflinePackManifest[]>;
}

// ===== 3D 扩展（engine-3d，由 Cesium 实现，dynamic import 按需加载） =====
// Usage: const { Cesium3DModule } = await import("@mapcore/engine-3d");
export interface Cesium3DModule {
  init(container: HTMLElement, options?: { ionToken?: string }): Promise<void>;
  loadTileset(tilesetUrl: string): Promise<string>;
  showTileset(tilesetId: string): void;
  hideTileset(tilesetId: string): void;
  unloadTileset(tilesetId: string): void;
  loadTerrain(terrainUrl: string): Promise<void>;
  syncCamera(center: LngLat, zoom: number, pitch?: number): void;
  destroy(): void;
}
```

## 6. 数据结构规范

### 6.1 坐标与时间

1. 服务端持久化统一为 `WGS84`。
2. 时间统一为 `UTC epoch milliseconds`。
3. 前端渲染前根据 Provider 做实时坐标转换。

### 6.2 设备状态枚举

1. `online`：在线待命。
2. `mission`：任务执行中。
3. `warning`：告警状态。
4. `offline`：离线或心跳超时。

### 6.3 图层命名规范

1. 命名模板：`{domain}.{entity}.{purpose}`。
2. 示例：`uav.device.realtime`、`mission.route.preview`、`alarm.event.hotspot`。

### 6.4 错误码建议

| 错误码 | 描述 |
|---|---|
| `MAP_PROVIDER_UNAVAILABLE` | 当前 Provider 服务不可用 |
| `MAP_COORD_INVALID` | 输入坐标非法 |
| `MAP_COORD_CONVERT_FAILED` | 坐标转换失败 |
| `MAP_OFFLINE_PACK_INVALID` | 离线包结构或元数据非法 |
| `MAP_OFFLINE_PACK_CHECKSUM_MISMATCH` | 离线包校验失败 |
| `MAP_ENGINE_INIT_FAILED` | 地图引擎初始化失败 |
| `MAP_LAYER_OPERATION_FAILED` | 图层操作失败 |
| `MAP_3D_TILESET_LOAD_FAILED` | 3D Tiles 加载失败 |

## 7. 非功能指标

1. 首屏加载目标：`<= 2s`（MapLibre 主包 ~200 KB gzip，常规网络）。
2. 交互帧率目标：常规场景保持流畅交互（MapLibre 矢量渲染）。
3. 实时目标规模：支持至少 `5000` 活跃对象的可操作展示。
4. 回放能力：单轨迹 `100000` 点可拖拽/倍速。
5. 离线可用：断网可查看底图、设备、轨迹、任务（PMTiles 本地协议）。
6. 3D 扩展按需加载：未使用 `engine-3d` 时 Cesium 包体积零开销。

## 8. 测试清单

### 8.1 单元测试

1. 坐标转换双向精度与边界值。
2. ProviderAdapter 正常返回与异常返回。
3. 图层增删改查行为一致性。
4. 离线包 manifest 解析与校验逻辑。
5. 错误码映射完整性。

### 8.2 集成测试

1. Provider 切换后图层状态保持。
2. 实时数据流与地图渲染同步。
3. 离线包安装后断网访问闭环。
4. 任务编辑到回放链路联通。
5. WGS84 入库与多 Provider 渲染一致性。

### 8.3 端到端测试

1. 设备接入 -> 实时展示 -> 告警触发 -> 回放复盘。
2. 围栏创建 -> 下发任务 -> 告警越界 -> 任务终止。
3. 弱网降级 -> 离线包命中 -> 在线恢复同步。

### 8.4 性能测试

1. `1k/5k/10k` 设备点位分级压测。
2. `10w` 轨迹点回放压测。
3. 高频更新场景下 CPU/内存/主线程占用。
4. 缩放、平移、聚合切换时交互延迟。

### 8.5 兼容与回归

1. 离线包版本兼容矩阵回归。
2. 浏览器版本兼容回归（Chrome/Edge）。
3. Provider SDK 升级回归。
4. 关键城市基准点坐标回归。

### 8.6 安全与稳定性

1. Provider key 泄露检测与权限最小化。
2. 请求限流、熔断、重试策略验证。
3. 离线包签名校验与篡改检测。
4. 遥测事件风暴下的队列保护策略。

## 9. 目录建议

```text
src/
  mapcore/
    contracts/          # 统一类型、接口、事件、错误码
    coord/              # WGS84/GCJ02/BD09 坐标转换
    provider/           # 地图厂商适配
      amap/
      tencent/
      baidu/
      custom/
    engine/
      maplibre/         # 主引擎：MapLibre GL JS 2D/2.5D
      cesium3d/         # 可选扩展：Cesium 3D（懒加载）
    offline/            # PMTiles/MBTiles 离线包管理
    domain/             # 设备、任务、围栏、轨迹领域模型
    tests/
```

## 10. 参考资料

1. QGC 设置（Provider）：https://docs.qgroundcontrol.com/master/en/qgc-user-guide/settings_view/general.html
2. QGC 离线地图：https://docs.qgroundcontrol.com/master/en/qgc-user-guide/settings_view/offline_maps.html
3. MAVLink Mission：https://mavlink.io/zh/services/mission.html
4. MapLibre 大数据指南：https://maplibre.org/maplibre-gl-js/docs/guides/large-data/
5. PMTiles 文档：https://docs.protomaps.com/pmtiles/
6. PMTiles + MapLibre：https://docs.protomaps.com/pmtiles/maplibre
7. MBTiles 规范：https://github.com/mapbox/mbtiles-spec
8. OGC 3D Tiles：https://www.ogc.org/standards/3dtiles/
9. Cesium Viewer 文档：https://cesium.com/learn/cesiumjs/ref-doc/Viewer.html
10. 高德坐标转换：https://lbs.amap.com/api/webservice/guide/api/convert
11. 腾讯 WebService 概述：https://lbs.qq.com/service/webService/webServiceGuide/webServiceOverview
12. 百度坐标体系：https://lbsyun.baidu.com/skins/MySkin/resources/iframs/coordinate.html

1. 目标

2. 用 CesiumJS + Resium 搭出可扩展地图底座，业务只依赖抽象接口。
3. 支持巡检/机队常见能力：图层、轨迹回放、拾取、插件化工具。
4. 把性能和资源回收作为底座默认能力，而不是业务补丁。

5. 目录结构

src/
app/
bootstrap/
initMapApp.ts
routes/
map.routes.tsx

core/
map/
contracts/
MapRuntime.ts
LayerContract.ts
PluginContract.ts
EventContract.ts
runtime/
CesiumRuntime.ts
ViewerLifecycle.ts
services/
CameraService.ts
LayerService.ts
TrackService.ts
PickService.ts
InteractionBroker.ts
CoordinateTransformer.ts
store/
mapStore.ts
utils/
eventBus.ts
disposeBag.ts

adapters/
cesium/
layers/
ImageryLayerController.ts
TerrainLayerController.ts
GeoJsonLayerController.ts
TilesetLayerController.ts
datasource/
GeoJsonAdapter.ts
CzmlAdapter.ts

plugins/
measure/
MeasurePlugin.ts
draw/
DrawPlugin.ts
replay/
TrackReplayPlugin.ts

features/
inspection/
InspectionMapPage.tsx
inspectionMapConfig.ts
fleet/
FleetMapPage.tsx
fleetMapConfig.ts

shared/
types/
geo.ts
map.ts

3. 分层与边界

4. mapStore 只存可序列化状态：activeEntityId、visibleLayerIds、toolMode。
5. eventBus 只发一次性事件：pick.hit、track.finished、layer.error。
6. runtime 负责 Viewer/Scene/Clock 生命周期。
7. services 负责业务能力编排，不直接耦合页面。
8. adapters 负责 Cesium 具体实现。
9. plugins 走统一生命周期与交互仲裁，不允许野生监听。

10. 核心接口（建议定稿）

// MapRuntime.ts
export interface MapRuntime {
init(container: HTMLDivElement): Promise<void>;
destroy(): void;
requestRender(): void;
getViewer(): import("cesium").Viewer;
}

// mapStore.ts
export type MapStoreState = {
activeEntityId?: string;
visibleLayerIds: string[];
loadingLayerIds: string[];
selectedTrackId?: string;
toolMode?: "none" | "measure" | "draw";
cameraBookmarkId?: string;
};

// EventContract.ts
export type MapEvent =
| { type: "pick.hit"; payload: { id: string; lng: number; lat: number } }
| { type: "track.finished"; payload: { trackId: string } }
| { type: "layer.error"; payload: { layerId: string; message: string; code?: string } }
| { type: "layer.ready"; payload: { layerId: string } };

// LayerContract.ts
export type LayerType = "imagery" | "terrain" | "geojson" | "3dtiles" | "czml";
export type LayerStatus = "idle" | "loading" | "ready" | "error";

export interface LayerSpec<T = unknown> {
id: string;
type: LayerType;
visible: boolean;
status: LayerStatus;
requestId?: string;
attempts?: number;
options: T;
}

export interface LayerController {
mount(spec: LayerSpec): Promise<void>;
update(patch: Partial<LayerSpec>): void;
flyTo(duration?: number): Promise<void>;
retry?(maxAttempts?: number): Promise<void>;
cancel?(): void;
unmount(): void;
}

// PluginContract.ts
export interface PluginContext {
runtime: import("./MapRuntime").MapRuntime;
emit: (e: import("./EventContract").MapEvent) => void;
}

export interface MapPlugin {
id: string;
priority: number;
exclusiveGroup?: "draw" | "measure" | "none";
activate(ctx: PluginContext): void;
deactivate(): void;
dispose(): void;
}

export interface PickConsumer {
pluginId: string;
priority: number;
onPick(payload: unknown): boolean; // true=已消费，停止冒泡
}

// CameraService.ts
export type FlyToPolicy = "enqueue" | "replace" | "drop";

export interface CameraService {
flyTo(target: unknown, policy?: FlyToPolicy): Promise<void>;
cancelCurrent(reason?: string): void;
clearQueue(): void;
}

// TrackService.ts
export interface TrackPoint { lng: number; lat: number; alt?: number; ts: number; }

export interface TrackService {
load(trackId: string, points: TrackPoint[]): void; // SampledPositionProperty
play(trackId: string): void; // clock.shouldAnimate = true
pause(trackId: string): void;// clock.shouldAnimate = false
seek(trackId: string, ts: number): void;
clear(trackId: string): void;
}

// CoordinateTransformer.ts
export type HeightRef = "ELLIPSOID" | "MSL";

export interface CoordinateTransformer {
wgs84ToCartesian(lng: number, lat: number, alt?: number, ref?: HeightRef): import("cesium").Cartesian3;
cartesianToWgs84(pos: import("cesium").Cartesian3, ref?: HeightRef): { lng: number; lat: number; alt: number };
}

5. 强制实现规范

 每个 LayerController 和 Plugin 内置 DisposeBag，unmount/dispose 一键回收事件、Primitive、DataSource。
 PickService 的 MOUSE_MOVE 必须用 requestAnimationFrame 节流。
 全局启用 requestRenderMode，任何状态变化后显式 scene.requestRender()。
 图层异步加载必须有 requestId/AbortController 防竞态。
 轨迹回放只用 SampledPositionProperty + Clock，禁止 React 逐帧 setState。
 万级点位优先 PointPrimitiveCollection/BillboardCollection，避免全量 Entity。
 所有 start/mount 必须对称 stop/unmount。

6. 2周 POC 里程碑（10工作日）

 Day 1：工程初始化，Runtime 与 Viewer 生命周期，mapStore/eventBus 边界。
 Day 2：LayerService 骨架，LayerStatus 与错误模型。
Day 3：Imagery/Terrain/GeoJSON。
 Day 4：3DTiles，异步竞态控制，flyTo 封装。
 Day 5：PickService（rAF 节流）+ InteractionBroker。
 Day 6：TrackService（SampledPositionProperty + Clock）。
 Day 7：MeasurePlugin。
 Day 8：DrawPlugin（与 Measure/Pick 冲突处理）。
 Day 9：性能优化 + 压测 + 修复（合并执行）。
 Day 10：验收演示、文档、二期拆分。

7. POC 验收线

 首屏可交互时间 < 3s。
 10 条轨迹并发回放 FPS >= 30。
 图层切换/选中反馈 < 150ms。
 连续运行 2 小时无明显内存泄漏、无监听器残留。


**InteractionBroker 的接口没展开**。它应该是 PluginContract 里 exclusiveGroup 和 PickConsumer 的实际调度者，建议补一个简单接口，哪怕只是 `register(consumer: PickConsumer)` / `unregister(pluginId: string)` / `dispatch(payload: unknown): void`，让职责显式化。

**layer.error 的 code 字段**建议定义一组枚举（如 `NETWORK` / `PARSE` / `TIMEOUT` / `ABORTED`），否则各 adapter 各写各的字符串，上层没法统一处理重试策略。
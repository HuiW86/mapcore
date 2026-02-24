# 无人机/移动装备通用地图组件调研报告（截至 2026-02-22）

## 1. 报告摘要

本报告面向“无人机管控 + 移动装备管控”的通用地图组件建设，重点评估如下问题：

1. 地图主路线应选择 2D/2.5D 还是 3D。
2. 是否需要统一接入百度、高德、腾讯等国内地图服务商。
3. 倾斜摄影（实景三维）如何与现有业务体系协同。
4. GitHub 与 Reddit 社区中可复用的最佳实践是什么。

结论：

1. 主链路采用 `2D/2.5D`，3D 作为按需扩展模块。
2. 采用 `ProviderAdapter` 抽象多厂商 SDK，避免业务层直接绑定某一厂商。
3. 数据底座统一使用 `WGS84`，渲染前做坐标转换到 `GCJ02/BD09`。
4. 倾斜摄影统一交付为 `3D Tiles 1.1`，在需要通视、遮挡、立面分析时启用 `Cesium` 模块。
5. 影响系统可用性的高频问题主要是：坐标混用、离线包兼容、海量数据渲染策略，而非单纯“选错引擎”。

## 2. 背景与目标

### 2.1 业务背景

当前业务覆盖无人机与地面移动装备，核心需求集中在：

1. 实时点位展示与跟踪。
2. 任务规划与执行（任务区、航线、围栏、告警）。
3. 轨迹回放与事件复盘。
4. 弱网/离线场景可用。
5. 对 3D 能力有阶段性需求，但不是所有业务的刚需。

### 2.2 目标定位

建设一个可复用的通用地图组件，支持：

1. 多地图服务商接入（百度、高德、腾讯及扩展）。
2. 2D/2.5D 作为默认运行模式。
3. 可插拔 3D 模块（Cesium + 3D Tiles）。
4. 统一接口、统一数据模型、统一测试与验收标准。

## 3. 调研方法与边界

### 3.1 信息来源

1. 官方文档：QGroundControl、MAVLink、MapLibre、PMTiles、MBTiles、OGC、Cesium、百度/高德/腾讯。
2. GitHub：MapLibre issues/discussions、QGIS MBTiles 问题与修复、QGC/Mission Planner 资料与源码说明。
3. Reddit：UAVmapping 等社区中关于离线地图、导入兼容、现场使用问题的讨论。

### 3.2 评估原则

1. 以官方规范与标准文档为主。
2. GitHub issue/discussion 作为工程风险与落地经验信号。
3. Reddit 仅作为现场经验补充，不作为规范依据。

## 4. 主流实现路线观察

### 4.1 无人机平台地图能力形态

1. 控制端通常采用 2D/2.5D 主链路，并支持多地图源切换与离线缓存。
2. 3D 多用于指挥展示、复盘和特定分析（如通视、遮挡）。
3. 成熟平台普遍采用“地图能力与业务能力解耦”的方式，避免地图 SDK 改动波及业务逻辑。

### 4.2 对本项目的启示

1. 优先把通用能力沉淀在中间层，而不是在页面中直接调用厂商 SDK。
2. 先解决“规模可用与工程可维护”，再扩展“高阶视觉表现”。
3. 3D 模块应是可选能力，不应成为基础业务依赖。

## 5. 社区最佳实践总结（GitHub + Reddit）

### 5.1 2D/2.5D 主链路最佳实践

1. 统一坐标底座使用 `WGS84`，避免不同厂商坐标直接混入业务存储。
2. 通过 `ProviderAdapter` 统一底图、检索、逆地理、路径规划能力。
3. 海量数据优先使用矢量切片和分层加载，而不是频繁全量 `setData`。
4. 低缩放级别聚合、高缩放级别解聚，保证交互流畅。
5. 使用离线包（`PMTiles/MBTiles`）与本地缓存策略覆盖弱网场景。

### 5.2 离线与兼容性最佳实践

1. 建立离线包规范校验流程（元数据、缩放级别、坐标系、完整性）。
2. 锁定导出工具版本，并维护“导出端版本 -> 客户端兼容矩阵”。
3. 导入失败必须可追踪到结构化错误码，便于运维与自动修复。

### 5.3 3D 能力最佳实践

1. 仅在确需场景启用 `Cesium`。
2. 倾斜摄影统一转换为 `3D Tiles`，配合 LOD 与流式加载。
3. 把 3D 做成插件，保持与 2D 主流程解耦。

## 6. 推荐总体架构

### 6.1 分层架构

1. `App Layer`：任务、告警、设备、回放等业务页面。
2. `Domain Layer`：任务模型、轨迹模型、设备模型、事件模型。
3. `Map Core`：统一地图接口、交互能力、图层能力。
4. `Provider Layer`：百度/高德/腾讯/标准瓦片服务适配器。
5. `Engine Layer`：2D 引擎（主）+ 3D 引擎（可选扩展）。
6. `Offline Layer`：离线包管理、缓存管理、版本与完整性管理。
7. `Data Plane`：遥测、任务、告警、地图瓦片服务接入。

### 6.2 能力分配原则

1. 默认业务全部可在 2D/2.5D 完成。
2. 3D 只承接高价值场景，不承接基础业务闭环。
3. 业务模型与地图厂商能力完全解耦。

## 7. 倾斜摄影技术路径

### 7.1 数据链路

1. 原始成果（OBJ/DAE/OSGB 等）进入 tiling 流程。
2. 统一发布为 `3D Tiles 1.1`。
3. 通过对象存储/CDN/私有服务分发。
4. 由 `Cesium3DModule` 按需加载与渲染。

### 7.2 适用场景

1. 指挥大屏实景展示。
2. 通视/遮挡分析。
3. 高程与立面判读。

### 7.3 非适用场景

1. 日常调度、任务编辑、常规监看，优先 2D/2.5D。

## 8. 实施路线（建议）

### 阶段 1：基础契约与适配层（2-3 周）

1. 冻结 `ProviderAdapter`、`CoordinateService`、`OfflinePackService` 接口。
2. 交付至少两家 Provider 的最小可用实现。
3. 完成坐标转换与校验服务。

### 阶段 2：2D/2.5D 业务闭环（4-6 周）

1. 设备点位、轨迹、围栏、任务区、告警全链路上线。
2. 实现聚合、分级渲染、回放能力。
3. 建立离线包下载与版本管理能力。

### 阶段 3：离线与规模化稳定性（2-3 周）

1. 建立离线包自动校验与回滚。
2. 建立兼容矩阵与回归测试基线。
3. 打通弱网/断网业务流程演练。

### 阶段 4：3D 扩展（按需）

1. 引入 `Cesium3DModule`。
2. 对接 `3D Tiles` 倾斜摄影数据。
3. 覆盖关键 3D 场景并做性能验收。

## 9. 风险与应对

1. 坐标偏移风险：统一 WGS84 存储 + 渲染转换 + 基准点回归。
2. 厂商配额与策略风险：多 Provider 兜底 + 限流/熔断。
3. 离线包兼容风险：自动校验、版本锁定、失败回滚。
4. 大数据性能风险：矢量切片、聚合、分级渲染、增量更新。
5. 3D 引入复杂度风险：插件化、按场景启用、避免侵入主流程。

## 10. 开发参考资料

### 10.1 官方与标准

1. QGC 设置（Map Provider）：https://docs.qgroundcontrol.com/master/en/qgc-user-guide/settings_view/general.html
2. QGC 离线地图：https://docs.qgroundcontrol.com/master/en/qgc-user-guide/settings_view/offline_maps.html
3. QGC Plan 文件格式：https://docs.qgroundcontrol.com/Stable_V4.4/en/qgc-dev-guide/file_formats/plan.html
4. MAVLink Mission Protocol：https://mavlink.io/zh/services/mission.html
5. MAVLink Message Signing：https://mavlink.io/zh/guide/message_signing.html
6. MapLibre Large Data 指南：https://maplibre.org/maplibre-gl-js/docs/guides/large-data/
7. PMTiles 文档：https://docs.protomaps.com/pmtiles/
8. PMTiles + MapLibre：https://docs.protomaps.com/pmtiles/maplibre
9. MBTiles 规范：https://github.com/mapbox/mbtiles-spec
10. OGC API Tiles：https://www.ogc.org/publications/standard/ogcapi-tiles/
11. OGC 3D Tiles：https://www.ogc.org/standards/3dtiles/
12. Cesium Viewer（requestRenderMode）：https://cesium.com/learn/cesiumjs/ref-doc/Viewer.html
13. Cesium Photogrammetry Tiler：https://cesium.com/platform/cesium-ion/3d-tiling-pipeline/photogrammetry/
14. 高德坐标转换：https://lbs.amap.com/api/webservice/guide/api/convert
15. 腾讯 WebService 概述：https://lbs.qq.com/service/webService/webServiceGuide/webServiceOverview
16. 腾讯 geocoder（返回 GCJ02）：https://lbs.qq.com/service/webService/webServiceGuide/webServiceGeocoder
17. 百度坐标体系说明：https://lbsyun.baidu.com/skins/MySkin/resources/iframs/coordinate.html
18. 百度坐标转换服务：https://lbsyun.baidu.com/faq/api?title=webapi%2Fguide%2Fchangeposition

### 10.2 GitHub 讨论与实现参考

1. MapLibre 大数据实践讨论：https://github.com/maplibre/maplibre-gl-js/discussions/2319
2. MapLibre `setData` 性能问题：https://github.com/maplibre/maplibre-gl-js/issues/106
3. QGIS MBTiles 兼容问题：https://github.com/qgis/QGIS/issues/59986
4. QGIS 修复 PR：https://github.com/qgis/QGIS/pull/60001
5. Martin 瓦片服务：https://github.com/maplibre/martin

### 10.3 Reddit 实战信号

1. MBTiles 导入失败经验：https://www.reddit.com/r/UAVmapping/comments/1c651ze/mbtiles_failed_to_import/
2. KML 与无人机控制端导入经验：https://www.reddit.com/r/UAVmapping/comments/1auutj9/getting_kmls_into_dji_pilot_2/
3. 离线地图组件需求讨论：https://www.reddit.com/r/reactjs/comments/1kc7otw/i_need_a_offline_map_component/

## 11. 附录：术语

1. `2.5D`：2D 地图基础上叠加高度视觉表达（如楼块拉伸、轨迹高度色带）。
2. `ProviderAdapter`：屏蔽地图厂商 SDK 差异的统一适配接口。
3. `3D Tiles`：面向海量三维地理数据的流式加载标准。
4. `WGS84/GCJ02/BD09`：常见地理坐标参考体系与国内地图坐标变换体系。

# AUDIT.md · MapCore 健康审计

- 审计日期：2026-12-08
- 范围：`src/`（core/map 运行时与服务、adapters、plugins、shared/components、features、app）
- 方法：风险模式扫描（空 `catch`、事件订阅/定时器/rAF 清理、异步竞态）+ 生命周期人工阅读 + 未使用依赖扫描；基线 `pnpm typecheck && pnpm test && pnpm build`
- 基线：通过（29 例）；但 `pnpm install --frozen-lockfile` 失败：`package.json` 已把 `cesium` / `resium` 移到 devDependencies，`pnpm-lock.yaml` 未同步

## 高危

无。

## 中危

| ID | 位置 | 问题 | 触发条件 | 状态 |
| --- | --- | --- | --- | --- |
| M1 | `src/shared/components/MapShell.tsx:38` | 初始化是 effect 里的异步 IIFE，清理函数只 `destroy()`，不通知仍在 `await` 的续体。组件在 `runtime.init` / `addLayer` 未完成时卸载，续体照样对已销毁的 app 调 `pickService.start()`、继续挂图层、`setReady(true)`、`onReady(已销毁的 app)`；`main.tsx` 开着 `React.StrictMode`，开发态每次挂载都会走一遍「挂载→卸载→挂载」，旧续体的 `setReady(true)` 可能让新 app 未就绪时就渲染覆盖层 | 图层加载中切换路由；开发态 StrictMode | ✅ 已修复：每次 effect 一个 `cancelled` 标志，清理时置位，每个 `await` 之后检查。测试 `src/shared/components/__tests__/MapShell.test.ts`（init 挂起时卸载再放行；改前 `pickService.start` 被调用，改后三项断言全过） |
| M2 | `pnpm-lock.yaml` | 与 `package.json` 不同步，CI 常用的 `pnpm install --frozen-lockfile` 失败 | 新环境安装 | ✅ 已修复：随阶段 3 删除依赖一并重新生成 |

## 低危

| ID | 位置 | 问题 | 状态 |
| --- | --- | --- | --- |
| L1 | `src/adapters/geocode/TiandituGeocoder.ts:29,47` | 网络错误、非 JSON 响应都被吞掉并返回空结果，`fetch` 无超时；用户看到「无结果」而非「服务不可用」 | 记录（需产品决定错误呈现方式） |
| L2 | `src/features/{inspection,fleet}/*MapPage.tsx` | `onReady` 里 `eventBus.on(...)` 不保存退订函数 | 记录（`app.destroy()` 会 `eventBus.clear()`，不泄漏） |
| L3 | `src/core/map/utils/eventBus.ts` | `emit` 中某个监听器抛错会中断后续监听器 | 记录 |

## 阶段 3：代码减负

删除 9 个在 `src/`、文档、配置中均无引用的运行时依赖（shadcn/ui 套件残留）：`@radix-ui/react-dialog`、`@radix-ui/react-dropdown-menu`、`@radix-ui/react-slot`、`@radix-ui/react-switch`、`@radix-ui/react-tooltip`、`class-variance-authority`、`clsx`、`lucide-react`、`tailwind-merge`。本包是库（`exports` 指向 `dist/`），这些依赖未被打包，删除不影响下游。

`postcss`（`postcss.config.js`）、`@vitest/coverage-v8`（`vitest.config.ts` 的 `coverage.provider`）有配置引用，保留。

### 待人工确认

- 无。

## 阶段 4：文档对齐

`README.md` 的命令（`pnpm install`、`cp .env.example .env`、`pnpm dev`、`pnpm typecheck/test/build`）、环境变量（`VITE_TIANDITU_TOKEN`、`VITE_CESIUM_ION_TOKEN`，与 `.env.example` 及代码中的 `import.meta.env` 一致）、路由（`/inspection`、`/fleet`）逐条核对一致，未修改。

## 验证

```bash
pnpm install --frozen-lockfile
pnpm typecheck && pnpm test && pnpm build   # 30 例
```

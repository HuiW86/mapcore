# Performance Specification

## Mandatory Rules

### 1. Request Render Mode

Global `requestRenderMode = true`. After any state change, call `runtime.requestRender()` explicitly.

**During track replay**: Temporarily disable requestRenderMode (`scene.requestRenderMode = false`) while the clock is animating, then re-enable when paused.

### 2. MOUSE_MOVE Throttling

`PickService` MOUSE_MOVE handler MUST use `requestAnimationFrame` throttling. Never process raw move events at full browser event rate.

```typescript
// Correct
handler.setInputAction((event) => {
  if (rafId !== null) return;
  rafId = requestAnimationFrame(() => {
    rafId = null;
    handleMove(event.endPosition);
  });
}, ScreenSpaceEventType.MOUSE_MOVE);
```

### 3. Large Dataset Rendering

For datasets with >10,000 points:
- Use `PointPrimitiveCollection` or `BillboardCollection`
- Never use Entity API for bulk data
- `GeoJsonLayerController` auto-detects and switches strategy

### 4. Track Replay

- Use `SampledPositionProperty` + Cesium `Clock` for animation
- **Never** call React `setState` per frame
- All position interpolation is handled by Cesium's native clock

### 5. Async Race Protection

Every async layer load MUST use:
- `requestId` (UUID) to detect stale responses
- `AbortController` to cancel in-flight requests
- Verify `requestId` matches after `await`

### 6. Resource Cleanup

- Every `LayerController` and `Plugin` owns a `DisposeBag`
- `dispose()` runs cleanups in LIFO order
- All `start`/`mount` have symmetric `stop`/`unmount`

## Prohibited Patterns

| Pattern | Why | Alternative |
|---------|-----|-------------|
| React `setState` per frame | Causes GC pressure, re-render overhead | Use `SampledPositionProperty` + Clock |
| Entity API for >1k objects | O(n) per-frame update cost | `PrimitiveCollection` |
| Unthrottled MOUSE_MOVE | 60+ events/sec causes pick overhead | `requestAnimationFrame` throttle |
| Missing `requestRender()` | Scene appears frozen in requestRenderMode | Always call after state change |
| Missing `AbortController` | Stale async responses corrupt state | `requestId` + `AbortController` |
| Unregistered event handlers | Memory leaks, ghost interactions | `DisposeBag` for all handlers |

## POC Performance Targets

| Metric | Target |
|--------|--------|
| First interactive | < 3s |
| 10 concurrent track replay FPS | ≥ 30 |
| Layer switch feedback | < 150ms |
| 2-hour continuous run | No memory leaks, no listener residue |

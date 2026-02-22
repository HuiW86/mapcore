# Layer Guide — Adding a New LayerController

## Overview

Each layer type (imagery, terrain, GeoJSON, 3DTiles, CZML) is managed by a `LayerController` implementation. To add a new layer type, implement the `LayerController` interface and register its factory with `LayerService`.

## Step-by-Step

### 1. Define Options Type

```typescript
// src/adapters/cesium/layers/MyLayerController.ts
export interface MyLayerOptions {
  url: string;
  // ... layer-specific options
}
```

### 2. Implement LayerController

```typescript
import type { LayerController, LayerSpec } from "@core/map/contracts/LayerContract";
import type { MapRuntime } from "@core/map/contracts/MapRuntime";
import { DisposeBag } from "@core/map/utils/disposeBag";

export class MyLayerController implements LayerController {
  private runtime: MapRuntime;
  private disposeBag = new DisposeBag();

  constructor(runtime: MapRuntime) {
    this.runtime = runtime;
  }

  async mount(spec: LayerSpec<MyLayerOptions>): Promise<void> {
    const viewer = this.runtime.getViewer();
    // Create and add your Cesium primitive/data source

    // Register cleanup in DisposeBag
    this.disposeBag.add(() => {
      // Remove primitive/data source from viewer
    });

    this.runtime.requestRender();
  }

  update(patch: Partial<LayerSpec<MyLayerOptions>>): void {
    // Apply visibility or style changes
    this.runtime.requestRender();
  }

  async flyTo(duration = 2): Promise<void> {
    // Fly camera to layer extent
  }

  unmount(): void {
    this.disposeBag.dispose();
  }
}
```

### 3. Register Factory

In `src/app/bootstrap/initMapApp.ts`:

```typescript
import { MyLayerController } from "@adapters/cesium/layers/MyLayerController";

// Inside createMapApp():
layerService.registerFactory("mytype", (rt) => new MyLayerController(rt));
```

### 4. Use in Config

```typescript
const layers: LayerSpec<MyLayerOptions>[] = [
  {
    id: "my-layer",
    type: "mytype",
    visible: true,
    status: "idle",
    options: { url: "https://..." },
  },
];
```

## Mandatory Rules

1. **DisposeBag**: Every controller MUST use DisposeBag for cleanup
2. **requestRender()**: Call after any visual state change
3. **Race protection**: For async loads, use `requestId` + `AbortController`
4. **Symmetric lifecycle**: Every `mount()` must have a corresponding `unmount()`
5. **Large datasets**: For >10k points, use `PointPrimitiveCollection` instead of Entity

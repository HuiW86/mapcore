import type { LayerController, LayerSpec } from "@core/map/contracts/LayerContract";
import type { MapRuntime } from "@core/map/contracts/MapRuntime";
import { CzmlAdapter } from "../datasource/CzmlAdapter";
import { DisposeBag } from "@core/map/utils/disposeBag";

export interface CzmlOptions {
  /** URL or CZML packets array */
  data: string | object[];
}

/**
 * LayerController for CZML data sources.
 * Delegates load/dispose to CzmlAdapter.
 */
export class CzmlLayerController implements LayerController {
  private runtime: MapRuntime;
  private adapter: CzmlAdapter | null = null;
  private disposeBag = new DisposeBag();

  constructor(runtime: MapRuntime) {
    this.runtime = runtime;
  }

  async mount(spec: LayerSpec<CzmlOptions>): Promise<void> {
    const viewer = this.runtime.getViewer();
    const opts = spec.options;

    const adapter = new CzmlAdapter(viewer);
    await adapter.load(opts.data);
    this.adapter = adapter;

    // Apply initial visibility
    const ds = adapter.getDataSource();
    if (ds) {
      ds.show = spec.visible;
    }

    this.disposeBag.add(() => adapter.dispose());
    this.runtime.requestRender();
  }

  update(patch: Partial<LayerSpec<CzmlOptions>>): void {
    if (patch.visible !== undefined && this.adapter) {
      const ds = this.adapter.getDataSource();
      if (ds) {
        ds.show = patch.visible;
      }
      this.runtime.requestRender();
    }
  }

  async flyTo(duration = 2): Promise<void> {
    if (this.adapter) {
      const ds = this.adapter.getDataSource();
      if (ds) {
        const viewer = this.runtime.getViewer();
        await viewer.flyTo(ds, { duration });
      }
    }
  }

  unmount(): void {
    this.disposeBag.dispose();
    this.adapter = null;
  }
}

import { CzmlDataSource } from "cesium";
import type { Viewer, DataSource } from "cesium";
import { DisposeBag } from "@core/map/utils/disposeBag";

/**
 * CZML data source adapter.
 * Supports initial load, incremental process, and Clock linkage.
 */
export class CzmlAdapter {
  private viewer: Viewer;
  private dataSource: CzmlDataSource | null = null;
  private disposeBag = new DisposeBag();

  constructor(viewer: Viewer) {
    this.viewer = viewer;
  }

  /** Load CZML from URL or array of CZML packets */
  async load(data: string | object[]): Promise<DataSource> {
    let ds: CzmlDataSource;

    if (typeof data === "string") {
      ds = await CzmlDataSource.load(data);
    } else {
      ds = await CzmlDataSource.load(data);
    }

    this.viewer.dataSources.add(ds);
    this.dataSource = ds;

    // Link clock if CZML contains clock data
    if (ds.clock) {
      this.viewer.clock.startTime = ds.clock.startTime;
      this.viewer.clock.stopTime = ds.clock.stopTime;
      this.viewer.clock.currentTime = ds.clock.currentTime;
      this.viewer.clock.clockRange = ds.clock.clockRange;
      this.viewer.clock.clockStep = ds.clock.clockStep;
      this.viewer.clock.multiplier = ds.clock.multiplier;
    }

    this.disposeBag.add(() => {
      if (!this.viewer.isDestroyed()) {
        this.viewer.dataSources.remove(ds, true);
      }
    });

    return ds;
  }

  /** Process incremental CZML packets into the existing data source */
  async processIncremental(packets: object[]): Promise<void> {
    if (!this.dataSource) {
      throw new Error("CzmlAdapter: no data source loaded. Call load() first.");
    }
    await this.dataSource.process(packets);
    this.viewer.scene.requestRender();
  }

  /** Get the underlying CzmlDataSource */
  getDataSource(): CzmlDataSource | null {
    return this.dataSource;
  }

  dispose(): void {
    this.disposeBag.dispose();
    this.dataSource = null;
  }
}

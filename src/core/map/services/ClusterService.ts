import type { MapRuntime } from "../contracts/MapRuntime";

export interface ClusterOptions {
  pixelRange?: number;
  minimumClusterSize?: number;
}

export interface IClusterService {
  enableClustering(dataSourceId: string, options?: ClusterOptions): void;
  disableClustering(dataSourceId: string): void;
}

export class ClusterServiceImpl implements IClusterService {
  private runtime: MapRuntime;

  constructor(runtime: MapRuntime) {
    this.runtime = runtime;
  }

  enableClustering(dataSourceId: string, options?: ClusterOptions): void {
    const ds = this.findDataSource(dataSourceId);
    if (!ds) return;

    ds.clustering.enabled = true;
    if (options?.pixelRange !== undefined) {
      ds.clustering.pixelRange = options.pixelRange;
    }
    if (options?.minimumClusterSize !== undefined) {
      ds.clustering.minimumClusterSize = options.minimumClusterSize;
    }
    this.runtime.requestRender();
  }

  disableClustering(dataSourceId: string): void {
    const ds = this.findDataSource(dataSourceId);
    if (!ds) return;

    ds.clustering.enabled = false;
    this.runtime.requestRender();
  }

  private findDataSource(id: string) {
    const viewer = this.runtime.getViewer();
    const dataSources = viewer.dataSources;
    for (let i = 0; i < dataSources.length; i++) {
      const ds = dataSources.get(i);
      if (ds.name === id) {
        return ds;
      }
    }
    return null;
  }
}

import {
  Cartographic,
  Math as CesiumMath,
} from "cesium";
import type { MapRuntime } from "../contracts/MapRuntime";

export interface IExportService {
  captureScreenshot(options?: {
    width?: number;
    height?: number;
  }): Promise<string>;
  exportAsGeoJson(layerId: string): object | null;
}

export class ExportServiceImpl implements IExportService {
  private runtime: MapRuntime;

  constructor(runtime: MapRuntime) {
    this.runtime = runtime;
  }

  async captureScreenshot(
    _options?: { width?: number; height?: number },
  ): Promise<string> {
    const viewer = this.runtime.getViewer();
    // Render the current frame to ensure canvas is up-to-date
    viewer.render();
    return viewer.scene.canvas.toDataURL("image/png");
  }

  exportAsGeoJson(layerId: string): object | null {
    const viewer = this.runtime.getViewer();
    const dataSources = viewer.dataSources;

    for (let i = 0; i < dataSources.length; i++) {
      const ds = dataSources.get(i);
      if (ds.name === layerId) {
        return this.entitiesToGeoJson(ds);
      }
    }
    return null;
  }

  private entitiesToGeoJson(
    dataSource: InstanceType<typeof import("cesium").CustomDataSource>,
  ): object {
    const features: object[] = [];
    const entities = dataSource.entities.values;

    for (const entity of entities) {
      if (entity.position) {
        const cartesian = entity.position.getValue(
          this.runtime.getViewer().clock.currentTime,
        );
        if (cartesian) {
          const carto = Cartographic.fromCartesian(cartesian);
          features.push({
            type: "Feature",
            properties: {
              id: entity.id,
              name: entity.name ?? null,
            },
            geometry: {
              type: "Point",
              coordinates: [
                CesiumMath.toDegrees(carto.longitude),
                CesiumMath.toDegrees(carto.latitude),
                carto.height,
              ],
            },
          });
        }
      }
    }

    return {
      type: "FeatureCollection",
      features,
    };
  }
}

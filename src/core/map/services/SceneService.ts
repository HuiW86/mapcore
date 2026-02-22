import { SceneMode } from "cesium";
import type { MapRuntime } from "../contracts/MapRuntime";

export type SceneViewMode = "2d" | "3d" | "columbus";

export interface ISceneService {
  setMode(mode: SceneViewMode): void;
  getMode(): SceneViewMode;
  enableSkyBox(enabled: boolean): void;
  enableAtmosphere(enabled: boolean): void;
}

export class SceneServiceImpl implements ISceneService {
  private runtime: MapRuntime;

  constructor(runtime: MapRuntime) {
    this.runtime = runtime;
  }

  setMode(mode: SceneViewMode): void {
    const viewer = this.runtime.getViewer();
    switch (mode) {
      case "2d":
        viewer.scene.morphTo2D(1.0);
        break;
      case "columbus":
        viewer.scene.morphToColumbusView(1.0);
        break;
      case "3d":
      default:
        viewer.scene.morphTo3D(1.0);
        break;
    }
    this.runtime.requestRender();
  }

  getMode(): SceneViewMode {
    const viewer = this.runtime.getViewer();
    switch (viewer.scene.mode) {
      case SceneMode.SCENE2D:
        return "2d";
      case SceneMode.COLUMBUS_VIEW:
        return "columbus";
      default:
        return "3d";
    }
  }

  enableSkyBox(enabled: boolean): void {
    const viewer = this.runtime.getViewer();
    const skyBox = viewer.scene.skyBox;
    if (skyBox) {
      skyBox.show = enabled;
    }
    this.runtime.requestRender();
  }

  enableAtmosphere(enabled: boolean): void {
    const viewer = this.runtime.getViewer();
    const skyAtmosphere = viewer.scene.skyAtmosphere;
    if (skyAtmosphere) {
      skyAtmosphere.show = enabled;
    }
    this.runtime.requestRender();
  }
}

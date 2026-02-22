import { CesiumRuntime } from "@core/map/runtime/CesiumRuntime";
import { MapEventBus } from "@core/map/utils/eventBus";
import { LayerService } from "@core/map/services/LayerService";
import { CameraServiceImpl } from "@core/map/services/CameraService";
import { PickService } from "@core/map/services/PickService";
import { InteractionBrokerImpl } from "@core/map/services/InteractionBroker";
import { TrackServiceImpl } from "@core/map/services/TrackService";
import { DefaultCoordinateTransformer } from "@core/map/services/CoordinateTransformer";
import { ImageryLayerController } from "@adapters/cesium/layers/ImageryLayerController";
import { TerrainLayerController } from "@adapters/cesium/layers/TerrainLayerController";
import { GeoJsonLayerController } from "@adapters/cesium/layers/GeoJsonLayerController";
import { TilesetLayerController } from "@adapters/cesium/layers/TilesetLayerController";
import type { MapPlugin } from "@core/map/contracts/PluginContract";

export interface MapApp {
  runtime: CesiumRuntime;
  eventBus: MapEventBus;
  layerService: LayerService;
  cameraService: CameraServiceImpl;
  pickService: PickService;
  interactionBroker: InteractionBrokerImpl;
  trackService: TrackServiceImpl;
  coordinateTransformer: DefaultCoordinateTransformer;
  activatePlugin: (plugin: MapPlugin) => void;
  deactivatePlugin: (pluginId: string) => void;
  destroy: () => void;
}

/**
 * Factory function that wires up all services via dependency injection.
 * Call destroy() to tear down everything cleanly.
 */
export function createMapApp(): MapApp {
  const runtime = new CesiumRuntime();
  const eventBus = new MapEventBus();
  const emit = eventBus.emit.bind(eventBus);

  const layerService = new LayerService(runtime, emit);
  const cameraService = new CameraServiceImpl(runtime);
  const interactionBroker = new InteractionBrokerImpl();
  const pickService = new PickService(runtime, emit, interactionBroker);
  const trackService = new TrackServiceImpl(runtime, emit);
  const coordinateTransformer = new DefaultCoordinateTransformer();

  // Register layer controller factories
  layerService.registerFactory("imagery", (rt) => new ImageryLayerController(rt));
  layerService.registerFactory("terrain", (rt) => new TerrainLayerController(rt));
  layerService.registerFactory("geojson", (rt) => new GeoJsonLayerController(rt));
  layerService.registerFactory("3dtiles", (rt) => new TilesetLayerController(rt));

  // Plugin management
  const activePlugins = new Map<string, MapPlugin>();

  function activatePlugin(plugin: MapPlugin): void {
    // Deactivate conflicting plugins in the same exclusive group
    if (plugin.exclusiveGroup && plugin.exclusiveGroup !== "none") {
      for (const [id, existing] of activePlugins) {
        if (existing.exclusiveGroup === plugin.exclusiveGroup && id !== plugin.id) {
          existing.deactivate();
          activePlugins.delete(id);
        }
      }
    }

    plugin.activate({ runtime, emit });
    activePlugins.set(plugin.id, plugin);
  }

  function deactivatePlugin(pluginId: string): void {
    const plugin = activePlugins.get(pluginId);
    if (plugin) {
      plugin.deactivate();
      activePlugins.delete(pluginId);
    }
  }

  function destroy(): void {
    for (const plugin of activePlugins.values()) {
      plugin.dispose();
    }
    activePlugins.clear();
    trackService.dispose();
    pickService.dispose();
    interactionBroker.dispose();
    cameraService.dispose();
    layerService.dispose();
    eventBus.clear();
    runtime.destroy();
  }

  return {
    runtime,
    eventBus,
    layerService,
    cameraService,
    pickService,
    interactionBroker,
    trackService,
    coordinateTransformer,
    activatePlugin,
    deactivatePlugin,
    destroy,
  };
}

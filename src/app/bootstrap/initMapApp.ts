import { CesiumRuntime } from "@core/map/runtime/CesiumRuntime";
import { MapEventBus } from "@core/map/utils/eventBus";
import { LayerService } from "@core/map/services/LayerService";
import { CameraServiceImpl } from "@core/map/services/CameraService";
import { PickService } from "@core/map/services/PickService";
import { InteractionBrokerImpl } from "@core/map/services/InteractionBroker";
import { TrackServiceImpl } from "@core/map/services/TrackService";
import { DefaultCoordinateTransformer } from "@core/map/services/CoordinateTransformer";
import { SceneServiceImpl } from "@core/map/services/SceneService";
import { ExportServiceImpl } from "@core/map/services/ExportService";
import { ClusterServiceImpl } from "@core/map/services/ClusterService";
import { ImageryLayerController } from "@adapters/cesium/layers/ImageryLayerController";
import { TerrainLayerController } from "@adapters/cesium/layers/TerrainLayerController";
import { GeoJsonLayerController } from "@adapters/cesium/layers/GeoJsonLayerController";
import { TilesetLayerController } from "@adapters/cesium/layers/TilesetLayerController";
import { CzmlLayerController } from "@adapters/cesium/layers/CzmlLayerController";
import { useMapStore } from "@core/map/store/mapStore";
import type { MapPlugin, InteractionBroker } from "@core/map/contracts/PluginContract";
import type { ITrackService } from "@core/map/contracts/ServiceContracts";
import type { ISceneService } from "@core/map/services/SceneService";
import type { IExportService } from "@core/map/services/ExportService";
import type { IClusterService } from "@core/map/services/ClusterService";
import type { CoordinateTransformer } from "@core/map/services/CoordinateTransformer";
import type { MapStorePort } from "@core/map/contracts/StoreContract";
import type { MapRuntime } from "@core/map/contracts/MapRuntime";

export interface MapApp {
  runtime: MapRuntime;
  eventBus: MapEventBus;
  layerService: LayerService;
  cameraService: CameraServiceImpl;
  pickService: PickService;
  interactionBroker: InteractionBroker;
  trackService: ITrackService;
  coordinateTransformer: CoordinateTransformer;
  sceneService: ISceneService;
  exportService: IExportService;
  clusterService: IClusterService;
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

  // Create MapStorePort adapter wrapping Zustand store
  const storeAdapter: MapStorePort = {
    showLayer: (layerId) => useMapStore.getState().showLayer(layerId),
    hideLayer: (layerId) => useMapStore.getState().hideLayer(layerId),
    setLayerLoading: (layerId, loading) =>
      useMapStore.getState().setLayerLoading(layerId, loading),
  };

  const layerService = new LayerService(runtime, emit, storeAdapter);
  const cameraService = new CameraServiceImpl(runtime, emit);
  const interactionBroker = new InteractionBrokerImpl();
  const pickService = new PickService(runtime, emit, interactionBroker);
  const trackService = new TrackServiceImpl(runtime, emit);
  const coordinateTransformer = new DefaultCoordinateTransformer();
  const sceneService = new SceneServiceImpl(runtime);
  const exportService = new ExportServiceImpl(runtime);
  const clusterService = new ClusterServiceImpl(runtime);

  // Register layer controller factories
  layerService.registerFactory("imagery", (rt) => new ImageryLayerController(rt));
  layerService.registerFactory("terrain", (rt) => new TerrainLayerController(rt));
  layerService.registerFactory("geojson", (rt) => new GeoJsonLayerController(rt));
  layerService.registerFactory("3dtiles", (rt) => new TilesetLayerController(rt));
  layerService.registerFactory("czml", (rt) => new CzmlLayerController(rt));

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

    plugin.activate({ runtime, emit, store: storeAdapter, broker: interactionBroker });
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
    sceneService,
    exportService,
    clusterService,
    activatePlugin,
    deactivatePlugin,
    destroy,
  };
}

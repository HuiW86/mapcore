import { useCallback } from "react";
import { MapShell } from "@shared/components/MapShell";
import { inspectionLayers } from "./inspectionMapConfig";
import type { MapApp } from "@app/bootstrap/initMapApp";
import type { LayerSpec } from "@core/map/contracts/LayerContract";

/**
 * Inspection map page — configured with Tianditu imagery
 * and inspection-specific tools.
 */
export default function InspectionMapPage() {
  const handleReady = useCallback((app: MapApp) => {
    // Listen for pick events
    app.eventBus.on("pick.hit", (payload) => {
      console.log("[Inspection] Entity picked:", payload);
    });

    // Listen for layer errors
    app.eventBus.on("layer.error", (payload) => {
      console.warn("[Inspection] Layer error:", payload);
    });
  }, []);

  return (
    <div className="w-full h-screen">
      <MapShell
        layers={inspectionLayers as LayerSpec[]}
        onReady={handleReady}
      >
        <div className="absolute top-4 left-4 bg-black/60 text-white px-3 py-2 rounded text-sm">
          Inspection Map
        </div>
      </MapShell>
    </div>
  );
}

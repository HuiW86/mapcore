import { useCallback } from "react";
import { MapShell } from "@shared/components/MapShell";
import { fleetLayers } from "./fleetMapConfig";
import type { MapApp } from "@app/bootstrap/initMapApp";
import type { LayerSpec } from "@core/map/contracts/LayerContract";

/**
 * Fleet map page — configured with Tianditu vector tiles
 * and fleet-specific tools (track replay, etc.).
 */
export default function FleetMapPage() {
  const handleReady = useCallback((app: MapApp) => {
    // Listen for track events
    app.eventBus.on("track.finished", (payload) => {
      console.log("[Fleet] Track finished:", payload);
    });

    // Listen for pick events
    app.eventBus.on("pick.hit", (payload) => {
      console.log("[Fleet] Entity picked:", payload);
    });
  }, []);

  return (
    <div className="w-full h-screen">
      <MapShell layers={fleetLayers as LayerSpec[]} onReady={handleReady}>
        <div className="absolute top-4 left-4 bg-black/60 text-white px-3 py-2 rounded text-sm">
          Fleet Map
        </div>
      </MapShell>
    </div>
  );
}

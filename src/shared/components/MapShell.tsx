import { useEffect, useRef, useState, createContext, useContext } from "react";
import { createMapApp, type MapApp } from "@app/bootstrap/initMapApp";
import type { LayerSpec } from "@core/map/contracts/LayerContract";

const MapAppContext = createContext<MapApp | null>(null);

export function useMapApp(): MapApp {
  const ctx = useContext(MapAppContext);
  if (!ctx) throw new Error("useMapApp must be used within <MapShell>");
  return ctx;
}

interface MapShellProps {
  /** Layer specs to mount on initialization */
  layers?: LayerSpec[];
  /** Called when the map app is ready */
  onReady?: (app: MapApp) => void;
  /** Toolbar / overlay UI rendered on top of the map */
  children?: React.ReactNode;
}

/**
 * Shared map container that initializes the full MapApp.
 * Business pages wrap their content in this shell.
 */
export function MapShell({ layers, onReady, children }: MapShellProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<MapApp | null>(null);
  const initedRef = useRef(false);
  const [ready, setReady] = useState(false);

  // Stabilize props via refs to avoid re-init on parent re-render
  const layersRef = useRef(layers);
  layersRef.current = layers;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    if (initedRef.current || !containerRef.current) return;
    initedRef.current = true;

    const app = createMapApp();
    appRef.current = app;
    // Cleanup can run while init is still awaiting (unmount, StrictMode's
    // mount-unmount-mount). The stale continuation must then stop instead of
    // starting services on, adding layers to, or announcing a destroyed app.
    let cancelled = false;

    (async () => {
      try {
        await app.runtime.init(containerRef.current!);
        if (cancelled) return;
        app.pickService.start();

        // Mount initial layers
        if (layersRef.current) {
          for (const spec of layersRef.current) {
            await app.layerService.addLayer(spec);
            if (cancelled) return;
          }
        }

        setReady(true);
        onReadyRef.current?.(app);
      } catch (err) {
        if (cancelled) return;
        console.error("MapShell: initialization failed", err);
      }
    })();

    return () => {
      cancelled = true;
      if (appRef.current) {
        appRef.current.destroy();
        appRef.current = null;
        initedRef.current = false;
        setReady(false);
      }
    };
  }, []);

  return (
    <MapAppContext.Provider value={appRef.current}>
      <div className="relative w-full h-full">
        <div ref={containerRef} className="absolute inset-0" />
        {ready && appRef.current && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="pointer-events-auto">{children}</div>
          </div>
        )}
      </div>
    </MapAppContext.Provider>
  );
}

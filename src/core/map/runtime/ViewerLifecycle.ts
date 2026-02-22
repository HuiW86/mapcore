import { useRef, useState, useEffect, useCallback } from "react";
import type { MapRuntime } from "../contracts/MapRuntime";
import { CesiumRuntime } from "./CesiumRuntime";

/**
 * React hook managing the CesiumRuntime lifecycle.
 * Safe for StrictMode (handles double-mount via ref tracking).
 */
export function useViewerLifecycle() {
  const containerRef = useRef<HTMLDivElement>(null);
  const runtimeRef = useRef<MapRuntime | null>(null);
  const initedRef = useRef(false);
  const [ready, setReady] = useState(false);

  const getRuntime = useCallback(() => runtimeRef.current, []);

  useEffect(() => {
    // Guard against StrictMode double-invoke
    if (initedRef.current) return;
    if (!containerRef.current) return;

    initedRef.current = true;
    const runtime = new CesiumRuntime();
    runtimeRef.current = runtime;

    runtime.init(containerRef.current).then(() => {
      setReady(true);
    });

    return () => {
      runtime.destroy();
      runtimeRef.current = null;
      initedRef.current = false;
      setReady(false);
    };
  }, []);

  return { containerRef, runtime: getRuntime, ready };
}

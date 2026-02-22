import type { Viewer } from "cesium";
import type { MapRuntime } from "../contracts/MapRuntime";

export type FlyToPolicy = "enqueue" | "replace" | "drop";

interface FlyToRequest {
  target: Parameters<Viewer["camera"]["flyTo"]>[0];
  resolve: () => void;
  reject: (reason?: unknown) => void;
}

/**
 * Camera flyTo queue with three strategies:
 * - enqueue: add to queue, wait in line
 * - replace: cancel current, clear queue, start new
 * - drop: if camera is busy, silently discard
 */
export class CameraServiceImpl {
  private runtime: MapRuntime;
  private queue: FlyToRequest[] = [];
  private flying = false;
  private currentReject: ((reason?: unknown) => void) | null = null;

  constructor(runtime: MapRuntime) {
    this.runtime = runtime;
  }

  async flyTo(
    target: Parameters<Viewer["camera"]["flyTo"]>[0],
    policy: FlyToPolicy = "enqueue",
  ): Promise<void> {
    if (policy === "drop" && this.flying) {
      return;
    }

    if (policy === "replace") {
      this.cancelCurrent("replaced");
      this.clearQueue();
    }

    return new Promise<void>((resolve, reject) => {
      this.queue.push({ target, resolve, reject });
      if (!this.flying) {
        this.processNext();
      }
    });
  }

  cancelCurrent(reason = "cancelled"): void {
    if (this.currentReject) {
      const viewer = this.runtime.getViewer();
      viewer.camera.cancelFlight();
      this.currentReject(new Error(reason));
      this.currentReject = null;
      this.flying = false;
    }
  }

  clearQueue(): void {
    for (const req of this.queue) {
      req.reject(new Error("queue cleared"));
    }
    this.queue = [];
  }

  private processNext(): void {
    if (this.queue.length === 0) {
      this.flying = false;
      return;
    }

    this.flying = true;
    const req = this.queue.shift()!;
    this.currentReject = req.reject;

    const viewer = this.runtime.getViewer();
    viewer.camera.flyTo({
      ...req.target,
      complete: () => {
        this.currentReject = null;
        req.resolve();
        this.runtime.requestRender();
        this.processNext();
      },
      cancel: () => {
        this.currentReject = null;
        this.flying = false;
        // Resolve silently on user cancel
        req.resolve();
      },
    });
  }

  dispose(): void {
    this.cancelCurrent("disposed");
    this.clearQueue();
  }
}

import { describe, it, expect, vi, beforeEach } from "vitest";
import { CameraServiceImpl } from "../CameraService";
import type { MapRuntime } from "../../contracts/MapRuntime";

// Helper to capture the flyTo complete callback
let flyToComplete: (() => void) | undefined;

function createMockRuntime(): MapRuntime {
  return {
    init: vi.fn(),
    destroy: vi.fn(),
    requestRender: vi.fn(),
    getViewer: () =>
      ({
        camera: {
          flyTo: vi.fn((opts: { complete?: () => void; cancel?: () => void }) => {
            flyToComplete = opts.complete;
          }),
          cancelFlight: vi.fn(),
        },
      }) as unknown as ReturnType<MapRuntime["getViewer"]>,
  };
}

describe("CameraServiceImpl", () => {
  let runtime: MapRuntime;
  let service: CameraServiceImpl;

  beforeEach(() => {
    flyToComplete = undefined;
    runtime = createMockRuntime();
    service = new CameraServiceImpl(runtime, vi.fn());
  });

  it("'drop' policy ignores when flying", async () => {
    // Start a flight with enqueue policy
    const first = service.flyTo({ destination: {} as never }, "enqueue");
    // Camera is now flying, drop should resolve immediately
    const dropResult = service.flyTo({ destination: {} as never }, "drop");

    // dropResult should resolve to undefined (silently discarded)
    await expect(dropResult).resolves.toBeUndefined();

    // Complete the first flight to clean up
    flyToComplete?.();
    await first;
  });

  it("'replace' policy cancels current and clears queue", async () => {
    const first = service.flyTo({ destination: {} as never }, "enqueue");

    // Replace should cancel the current flight
    const replacement = service.flyTo({ destination: {} as never }, "replace");

    // The first flight should be rejected
    await expect(first).rejects.toThrow("replaced");

    // Complete the replacement flight
    flyToComplete?.();
    await replacement;
  });

  it("rejects when queue is full (MAX_QUEUE_SIZE = 50)", async () => {
    // Start one flight to make the camera busy
    service.flyTo({ destination: {} as never }, "enqueue");

    // Fill the queue to 50
    for (let i = 0; i < 50; i++) {
      service.flyTo({ destination: {} as never }, "enqueue");
    }

    // The 51st should be rejected
    await expect(
      service.flyTo({ destination: {} as never }, "enqueue"),
    ).rejects.toThrow("Camera queue full");
  });

  it("dispose() cancels current and clears queue", async () => {
    const first = service.flyTo({ destination: {} as never }, "enqueue");
    const second = service.flyTo({ destination: {} as never }, "enqueue");

    service.dispose();

    await expect(first).rejects.toThrow("disposed");
    await expect(second).rejects.toThrow("queue cleared");
  });
});

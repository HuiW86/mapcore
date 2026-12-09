import { describe, it, expect, vi, beforeEach } from "vitest";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";

// A controllable fake MapApp: runtime.init resolves only when the test says so.
let resolveInit: () => void = () => {};
const created: Array<{
  destroyed: boolean;
  pickStart: ReturnType<typeof vi.fn>;
  addLayer: ReturnType<typeof vi.fn>;
}> = [];

vi.mock("@app/bootstrap/initMapApp", () => ({
  createMapApp: () => {
    const app = {
      destroyed: false,
      pickStart: vi.fn(),
      addLayer: vi.fn(async () => {}),
    };
    created.push(app);
    return {
      runtime: {
        init: () =>
          new Promise<void>((resolve) => {
            resolveInit = resolve;
          }),
      },
      pickService: { start: app.pickStart },
      layerService: { addLayer: app.addLayer },
      destroy: () => {
        app.destroyed = true;
      },
    };
  },
}));

const { MapShell } = await import("../MapShell");

// React 18 only runs act() without warnings when this flag is set.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("MapShell", () => {
  beforeEach(() => {
    created.length = 0;
  });

  it("does not finish initialization for an app destroyed while init was pending", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const onReady = vi.fn();

    await act(async () => {
      root.render(
        createElement(MapShell, {
          layers: [{ id: "a" } as never],
          onReady,
        }),
      );
    });
    expect(created).toHaveLength(1);

    // Unmount (route change, StrictMode double-invoke) before init settles.
    await act(async () => {
      root.unmount();
    });
    expect(created[0]!.destroyed).toBe(true);

    await act(async () => {
      resolveInit();
    });

    expect(created[0]!.pickStart).not.toHaveBeenCalled();
    expect(created[0]!.addLayer).not.toHaveBeenCalled();
    expect(onReady).not.toHaveBeenCalled();
  });
});

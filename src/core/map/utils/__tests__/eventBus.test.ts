import { describe, it, expect, vi } from "vitest";
import { MapEventBus } from "../eventBus";
import type { MapEvent } from "../../contracts/EventContract";

describe("MapEventBus", () => {
  it("on() subscribes to a specific event type and returns unsubscribe", () => {
    const bus = new MapEventBus();
    const handler = vi.fn();

    const unsub = bus.on("pick.hit", handler);

    bus.emit({ type: "pick.hit", payload: { id: "a", lng: 1, lat: 2 } });
    expect(handler).toHaveBeenCalledWith({ id: "a", lng: 1, lat: 2 });

    unsub();
    bus.emit({ type: "pick.hit", payload: { id: "b", lng: 3, lat: 4 } });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("emit() calls matching handlers with correct payload", () => {
    const bus = new MapEventBus();
    const pickHandler = vi.fn();
    const trackHandler = vi.fn();

    bus.on("pick.hit", pickHandler);
    bus.on("track.finished", trackHandler);

    bus.emit({ type: "pick.hit", payload: { id: "x", lng: 0, lat: 0 } });

    expect(pickHandler).toHaveBeenCalledWith({ id: "x", lng: 0, lat: 0 });
    expect(trackHandler).not.toHaveBeenCalled();
  });

  it("onAny() receives all events", () => {
    const bus = new MapEventBus();
    const anyHandler = vi.fn();

    bus.onAny(anyHandler);

    const event1: MapEvent = {
      type: "pick.hit",
      payload: { id: "a", lng: 1, lat: 2 },
    };
    const event2: MapEvent = {
      type: "track.finished",
      payload: { trackId: "t1" },
    };

    bus.emit(event1);
    bus.emit(event2);

    expect(anyHandler).toHaveBeenCalledTimes(2);
    expect(anyHandler).toHaveBeenCalledWith(event1);
    expect(anyHandler).toHaveBeenCalledWith(event2);
  });

  it("clear() with no argument clears all handlers", () => {
    const bus = new MapEventBus();
    const typed = vi.fn();
    const wild = vi.fn();

    bus.on("pick.hit", typed);
    bus.onAny(wild);

    bus.clear();

    bus.emit({ type: "pick.hit", payload: { id: "a", lng: 1, lat: 2 } });

    expect(typed).not.toHaveBeenCalled();
    expect(wild).not.toHaveBeenCalled();
  });

  it("clear() with specific type clears only that type", () => {
    const bus = new MapEventBus();
    const pickHandler = vi.fn();
    const trackHandler = vi.fn();

    bus.on("pick.hit", pickHandler);
    bus.on("track.finished", trackHandler);

    bus.clear("pick.hit");

    bus.emit({ type: "pick.hit", payload: { id: "a", lng: 1, lat: 2 } });
    bus.emit({ type: "track.finished", payload: { trackId: "t1" } });

    expect(pickHandler).not.toHaveBeenCalled();
    expect(trackHandler).toHaveBeenCalled();
  });

  it("clear('*') clears only wildcard handlers", () => {
    const bus = new MapEventBus();
    const typed = vi.fn();
    const wild = vi.fn();

    bus.on("pick.hit", typed);
    bus.onAny(wild);

    bus.clear("*" as Parameters<typeof bus.clear>[0]);

    bus.emit({ type: "pick.hit", payload: { id: "a", lng: 1, lat: 2 } });

    expect(typed).toHaveBeenCalled();
    expect(wild).not.toHaveBeenCalled();
  });

  it("unsubscribe function works correctly", () => {
    const bus = new MapEventBus();
    const handler = vi.fn();

    const unsub = bus.on("layer.ready", handler);
    unsub();

    bus.emit({ type: "layer.ready", payload: { layerId: "l1" } });

    expect(handler).not.toHaveBeenCalled();
  });
});

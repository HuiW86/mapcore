import { describe, it, expect, vi } from "vitest";
import { InteractionBrokerImpl } from "../InteractionBroker";
import type { PickConsumer, PickPayload } from "../../contracts/PluginContract";

const samplePayload: PickPayload = { id: "entity-1", lng: 120, lat: 30 };

function makeConsumer(
  pluginId: string,
  priority: number,
  onPick: (p: PickPayload) => boolean = () => false,
): PickConsumer {
  return { pluginId, priority, onPick };
}

describe("InteractionBrokerImpl", () => {
  it("register and dispatch calls consumer onPick", () => {
    const broker = new InteractionBrokerImpl();
    const onPick = vi.fn(() => false);

    broker.register(makeConsumer("p1", 10, onPick));
    broker.dispatch(samplePayload);

    expect(onPick).toHaveBeenCalledWith(samplePayload);
  });

  it("unregister removes consumer so it is no longer called", () => {
    const broker = new InteractionBrokerImpl();
    const onPick = vi.fn(() => false);

    broker.register(makeConsumer("p1", 10, onPick));
    broker.unregister("p1");
    broker.dispatch(samplePayload);

    expect(onPick).not.toHaveBeenCalled();
  });

  it("dispatches by descending priority", () => {
    const broker = new InteractionBrokerImpl();
    const order: string[] = [];

    broker.register(
      makeConsumer("low", 1, () => {
        order.push("low");
        return false;
      }),
    );
    broker.register(
      makeConsumer("high", 100, () => {
        order.push("high");
        return false;
      }),
    );
    broker.register(
      makeConsumer("mid", 50, () => {
        order.push("mid");
        return false;
      }),
    );

    broker.dispatch(samplePayload);

    expect(order).toEqual(["high", "mid", "low"]);
  });

  it("first consumer returning true stops propagation", () => {
    const broker = new InteractionBrokerImpl();
    const lowPick = vi.fn(() => false);

    broker.register(makeConsumer("high", 100, () => true));
    broker.register(makeConsumer("low", 1, lowPick));

    broker.dispatch(samplePayload);

    expect(lowPick).not.toHaveBeenCalled();
  });

  it("dispatch returns true when consumed, false otherwise", () => {
    const broker = new InteractionBrokerImpl();

    expect(broker.dispatch(samplePayload)).toBe(false);

    broker.register(makeConsumer("p1", 10, () => true));
    expect(broker.dispatch(samplePayload)).toBe(true);
  });

  it("dispose() clears all consumers", () => {
    const broker = new InteractionBrokerImpl();
    const onPick = vi.fn(() => false);

    broker.register(makeConsumer("p1", 10, onPick));
    broker.dispose();
    broker.dispatch(samplePayload);

    expect(onPick).not.toHaveBeenCalled();
  });
});

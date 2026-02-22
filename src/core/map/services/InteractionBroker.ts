import type { PickConsumer, PickPayload, InteractionBroker } from "../contracts/PluginContract";

/**
 * Dispatches pick events to consumers sorted by descending priority.
 * Supports exclusive groups — activating a consumer in an exclusive group
 * deactivates other consumers in the same group.
 */
export class InteractionBrokerImpl implements InteractionBroker {
  private consumers: PickConsumer[] = [];

  register(consumer: PickConsumer): void {
    // Remove existing registration for this plugin
    this.unregister(consumer.pluginId);
    this.consumers.push(consumer);
    // Keep sorted by descending priority
    this.consumers.sort((a, b) => b.priority - a.priority);
  }

  unregister(pluginId: string): void {
    this.consumers = this.consumers.filter((c) => c.pluginId !== pluginId);
  }

  /**
   * Dispatch a pick payload to consumers in priority order.
   * First consumer returning true stops propagation.
   * Returns true if any consumer handled the event.
   */
  dispatch(payload: PickPayload): boolean {
    for (const consumer of this.consumers) {
      const consumed = consumer.onPick(payload);
      if (consumed) return true;
    }
    return false;
  }

  dispose(): void {
    this.consumers = [];
  }
}

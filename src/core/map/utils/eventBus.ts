import type { MapEvent, MapEventType, MapEventPayload } from "../contracts/EventContract";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyHandler = (payload: any) => void;
type Handler<T extends MapEventType> = (payload: MapEventPayload<T>) => void;
type WildcardHandler = (event: MapEvent) => void;

const WILDCARD = "*" as const;

/**
 * Type-safe event bus for MapEvent.
 * Supports typed listeners per event type and wildcard listeners.
 */
export class MapEventBus {
  private handlers = new Map<string, Set<AnyHandler>>();
  private wildcardHandlers = new Set<WildcardHandler>();

  /** Subscribe to a specific event type */
  on<T extends MapEventType>(
    type: T,
    handler: Handler<T>,
  ): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    const set = this.handlers.get(type)!;
    set.add(handler as AnyHandler);

    return () => {
      set.delete(handler as AnyHandler);
    };
  }

  /** Subscribe to all events */
  onAny(handler: WildcardHandler): () => void {
    this.wildcardHandlers.add(handler);
    return () => {
      this.wildcardHandlers.delete(handler);
    };
  }

  /** Emit an event to typed and wildcard listeners */
  emit(event: MapEvent): void {
    const set = this.handlers.get(event.type);
    if (set) {
      for (const handler of set) {
        handler(event.payload);
      }
    }
    for (const handler of this.wildcardHandlers) {
      handler(event);
    }
  }

  /** Clear all handlers, optionally scoped to a specific type */
  clear(type?: MapEventType | typeof WILDCARD): void {
    if (type === undefined) {
      this.handlers.clear();
      this.wildcardHandlers.clear();
    } else if (type === WILDCARD) {
      this.wildcardHandlers.clear();
    } else {
      this.handlers.delete(type);
    }
  }
}

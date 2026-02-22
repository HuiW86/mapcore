/** Union type for all map events flowing through the event bus */
export type MapEvent =
  | { type: "pick.hit"; payload: { id: string; lng: number; lat: number } }
  | { type: "pick.miss"; payload: { lng: number; lat: number } }
  | { type: "track.finished"; payload: { trackId: string } }
  | { type: "track.progress"; payload: { trackId: string; ts: number } }
  | {
      type: "layer.error";
      payload: { layerId: string; message: string; code?: LayerErrorCode };
    }
  | { type: "layer.ready"; payload: { layerId: string } }
  | { type: "camera.moveEnd"; payload: Record<string, never> };

/** Standardized error codes for layer operations */
export type LayerErrorCode = "NETWORK" | "PARSE" | "TIMEOUT" | "ABORTED";

/** Extract event type string union */
export type MapEventType = MapEvent["type"];

/** Extract payload for a given event type */
export type MapEventPayload<T extends MapEventType> = Extract<
  MapEvent,
  { type: T }
>["payload"];

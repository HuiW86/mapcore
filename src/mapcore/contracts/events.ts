import type { Device, Geofence, Mission, Track } from "./domain";
import type { MapError } from "./errors";

export interface MapEventPayloadMap {
  "device.updated": Device;
  "mission.updated": Mission;
  "geofence.updated": Geofence;
  "track.updated": Track;
  "offline.pack.ready": { packId: string };
  "offline.pack.invalid": { packId: string; errors: string[] };
  "map.error": MapError;
}

export type MapEventName = keyof MapEventPayloadMap;

export type MapEventHandler<T extends MapEventName> = (
  payload: MapEventPayloadMap[T],
) => void;

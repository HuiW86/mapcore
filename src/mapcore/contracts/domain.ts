import type { LngLat, TimestampMs } from "./base";

export type DeviceType = "uav" | "vehicle" | "usv" | "robot";

export type DeviceStatus = "online" | "offline" | "mission" | "warning";

export interface Device {
  id: string;
  type: DeviceType;
  name: string;
  coord: LngLat;
  altitude?: number;
  heading?: number;
  speedMps?: number;
  status: DeviceStatus;
  ts: TimestampMs;
}

export interface Geofence {
  id: string;
  name: string;
  polygon: LngLat[];
  minAltitude?: number;
  maxAltitude?: number;
  enabled: boolean;
}

export type MissionStatus =
  | "draft"
  | "ready"
  | "running"
  | "paused"
  | "finished"
  | "failed";

export interface MissionWaypoint {
  seq: number;
  coord: LngLat;
  altitude?: number;
  action?: string;
}

export interface Mission {
  id: string;
  name: string;
  vehicleId: string;
  waypoints: MissionWaypoint[];
  geofenceIds: string[];
  status: MissionStatus;
  createdAt: TimestampMs;
  updatedAt: TimestampMs;
}

export interface TrackPoint {
  coord: LngLat;
  altitude?: number;
  speedMps?: number;
  heading?: number;
  ts: TimestampMs;
}

export interface Track {
  id: string;
  vehicleId: string;
  points: TrackPoint[];
}

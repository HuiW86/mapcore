export type MapErrorCode =
  | "MAP_PROVIDER_UNAVAILABLE"
  | "MAP_COORD_INVALID"
  | "MAP_COORD_CONVERT_FAILED"
  | "MAP_OFFLINE_PACK_INVALID"
  | "MAP_OFFLINE_PACK_CHECKSUM_MISMATCH"
  | "MAP_ENGINE_INIT_FAILED"
  | "MAP_LAYER_OPERATION_FAILED"
  | "MAP_3D_TILESET_LOAD_FAILED";

export interface MapError {
  code: MapErrorCode;
  message: string;
  detail?: unknown;
}

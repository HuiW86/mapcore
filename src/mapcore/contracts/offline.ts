import type { BoundingBox, ProviderId } from "./base";

export interface OfflinePackManifest {
  id: string;
  version: string;
  provider: ProviderId | "generic";
  format: "pmtiles" | "mbtiles";
  bounds: BoundingBox;
  minZoom: number;
  maxZoom: number;
  checksum: string;
  sizeBytes: number;
  createdAt: string;
}

export interface VerifyResult {
  ok: boolean;
  errors: string[];
}

export interface OfflinePackService {
  install(manifest: OfflinePackManifest, localPath: string): Promise<void>;
  verify(packId: string): Promise<VerifyResult>;
  uninstall(packId: string): Promise<void>;
  rollback(packId: string, toVersion: string): Promise<void>;
  list(): Promise<OfflinePackManifest[]>;
}

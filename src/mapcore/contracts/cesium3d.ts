export interface Cesium3DModule {
  init(container: HTMLElement): Promise<void>;
  loadTileset(tilesetUrl: string): Promise<string>;
  showTileset(tilesetId: string): void;
  hideTileset(tilesetId: string): void;
  unloadTileset(tilesetId: string): void;
  destroy(): void;
}

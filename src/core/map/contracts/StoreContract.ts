/** Port interface for store operations used by LayerService */
export interface MapStorePort {
  showLayer(layerId: string): void;
  hideLayer(layerId: string): void;
  setLayerLoading(layerId: string, loading: boolean): void;
}

import { create } from "zustand";
import { devtools } from "zustand/middleware";

export type ToolMode = "none" | "measure" | "draw";

export interface MapStoreState {
  activeEntityId?: string;
  visibleLayerIds: string[];
  loadingLayerIds: string[];
  selectedTrackId?: string;
  toolMode: ToolMode;
  cameraBookmarkId?: string;
}

export interface MapStoreActions {
  setActiveEntity: (id: string | undefined) => void;
  showLayer: (layerId: string) => void;
  hideLayer: (layerId: string) => void;
  toggleLayer: (layerId: string) => void;
  setLayerLoading: (layerId: string, loading: boolean) => void;
  setSelectedTrack: (trackId: string | undefined) => void;
  setToolMode: (mode: ToolMode) => void;
  setCameraBookmark: (id: string | undefined) => void;
  reset: () => void;
}

const initialState: MapStoreState = {
  activeEntityId: undefined,
  visibleLayerIds: [],
  loadingLayerIds: [],
  selectedTrackId: undefined,
  toolMode: "none",
  cameraBookmarkId: undefined,
};

export const useMapStore = create<MapStoreState & MapStoreActions>()(
  devtools(
    (set) => ({
      ...initialState,

      setActiveEntity: (id) => set({ activeEntityId: id }),

      showLayer: (layerId) =>
        set((s) => ({
          visibleLayerIds: s.visibleLayerIds.includes(layerId)
            ? s.visibleLayerIds
            : [...s.visibleLayerIds, layerId],
        })),

      hideLayer: (layerId) =>
        set((s) => ({
          visibleLayerIds: s.visibleLayerIds.filter((id) => id !== layerId),
        })),

      toggleLayer: (layerId) =>
        set((s) => ({
          visibleLayerIds: s.visibleLayerIds.includes(layerId)
            ? s.visibleLayerIds.filter((id) => id !== layerId)
            : [...s.visibleLayerIds, layerId],
        })),

      setLayerLoading: (layerId, loading) =>
        set((s) => ({
          loadingLayerIds: loading
            ? s.loadingLayerIds.includes(layerId)
              ? s.loadingLayerIds
              : [...s.loadingLayerIds, layerId]
            : s.loadingLayerIds.filter((id) => id !== layerId),
        })),

      setSelectedTrack: (trackId) => set({ selectedTrackId: trackId }),
      setToolMode: (mode) => set({ toolMode: mode }),
      setCameraBookmark: (id) => set({ cameraBookmarkId: id }),
      reset: () => set(initialState),
    }),
    { name: "MapStore" },
  ),
);

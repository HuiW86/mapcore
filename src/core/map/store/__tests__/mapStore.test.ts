import { describe, it, expect, beforeEach } from "vitest";
import { useMapStore } from "../mapStore";

describe("mapStore", () => {
  beforeEach(() => {
    // Reset store to initial state before each test
    useMapStore.getState().reset();
  });

  it("showLayer adds to visibleLayerIds", () => {
    useMapStore.getState().showLayer("layer-1");
    expect(useMapStore.getState().visibleLayerIds).toEqual(["layer-1"]);
  });

  it("showLayer does not duplicate existing layerId", () => {
    useMapStore.getState().showLayer("layer-1");
    useMapStore.getState().showLayer("layer-1");
    expect(useMapStore.getState().visibleLayerIds).toEqual(["layer-1"]);
  });

  it("hideLayer removes from visibleLayerIds", () => {
    useMapStore.getState().showLayer("layer-1");
    useMapStore.getState().showLayer("layer-2");
    useMapStore.getState().hideLayer("layer-1");
    expect(useMapStore.getState().visibleLayerIds).toEqual(["layer-2"]);
  });

  it("toggleLayer toggles visibility", () => {
    useMapStore.getState().toggleLayer("layer-1");
    expect(useMapStore.getState().visibleLayerIds).toEqual(["layer-1"]);

    useMapStore.getState().toggleLayer("layer-1");
    expect(useMapStore.getState().visibleLayerIds).toEqual([]);
  });

  it("setLayerLoading adds to loadingLayerIds when true", () => {
    useMapStore.getState().setLayerLoading("layer-1", true);
    expect(useMapStore.getState().loadingLayerIds).toEqual(["layer-1"]);
  });

  it("setLayerLoading removes from loadingLayerIds when false", () => {
    useMapStore.getState().setLayerLoading("layer-1", true);
    useMapStore.getState().setLayerLoading("layer-1", false);
    expect(useMapStore.getState().loadingLayerIds).toEqual([]);
  });

  it("setActiveEntity sets activeEntityId", () => {
    useMapStore.getState().setActiveEntity("entity-42");
    expect(useMapStore.getState().activeEntityId).toBe("entity-42");
  });

  it("reset returns to initial state", () => {
    useMapStore.getState().showLayer("layer-1");
    useMapStore.getState().setActiveEntity("entity-1");
    useMapStore.getState().setLayerLoading("layer-1", true);

    useMapStore.getState().reset();

    const state = useMapStore.getState();
    expect(state.visibleLayerIds).toEqual([]);
    expect(state.loadingLayerIds).toEqual([]);
    expect(state.activeEntityId).toBeUndefined();
  });
});

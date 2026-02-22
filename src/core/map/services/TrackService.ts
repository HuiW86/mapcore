import {
  SampledPositionProperty,
  JulianDate,
  ClockRange,
  ClockStep,
  Cartesian3,
  Color,
  PathGraphics,
  LagrangePolynomialApproximation,
} from "cesium";
import type { Entity } from "cesium";
import type { MapRuntime } from "../contracts/MapRuntime";
import type { MapEvent } from "../contracts/EventContract";
import { DisposeBag } from "../utils/disposeBag";
import type { ITrackService } from "../contracts/ServiceContracts";

export interface TrackPoint {
  lng: number;
  lat: number;
  alt?: number;
  ts: number;
}

type EmitFn = (event: MapEvent) => void;

interface TrackState {
  entity: Entity;
  startTime: JulianDate;
  stopTime: JulianDate;
}

/**
 * Track replay using SampledPositionProperty + Cesium Clock.
 * Avoids React per-frame setState — all animation is Cesium-native.
 */
export class TrackServiceImpl implements ITrackService {
  private runtime: MapRuntime;
  private emit: EmitFn;
  private tracks = new Map<string, TrackState>();
  private disposeBag = new DisposeBag();
  private playingTrackId: string | null = null;
  private stopListenerRemove: (() => void) | null = null;

  constructor(runtime: MapRuntime, emit: EmitFn) {
    this.runtime = runtime;
    this.emit = emit;
  }

  /** Load track data as SampledPositionProperty */
  load(trackId: string, points: TrackPoint[]): void {
    if (points.length === 0) return;

    const viewer = this.runtime.getViewer();

    // Build SampledPositionProperty
    const positionProperty = new SampledPositionProperty();
    positionProperty.setInterpolationOptions({
      interpolationDegree: 2,
      interpolationAlgorithm: LagrangePolynomialApproximation,
    });

    const sortedPoints = [...points].sort((a, b) => a.ts - b.ts);
    const startTime = JulianDate.fromIso8601(
      new Date(sortedPoints[0]!.ts).toISOString(),
    );
    const stopTime = JulianDate.fromIso8601(
      new Date(sortedPoints[sortedPoints.length - 1]!.ts).toISOString(),
    );

    for (const pt of sortedPoints) {
      const time = JulianDate.fromIso8601(new Date(pt.ts).toISOString());
      const position = Cartesian3.fromDegrees(pt.lng, pt.lat, pt.alt ?? 0);
      positionProperty.addSample(time, position);
    }

    // Create entity with path visualization
    const entity = viewer.entities.add({
      id: `track-${trackId}`,
      position: positionProperty,
      path: new PathGraphics({
        width: 3,
        material: Color.DODGERBLUE,
        leadTime: 0,
        trailTime: 60 * 60, // 1 hour trail
      }),
      point: {
        pixelSize: 10,
        color: Color.RED,
      },
      availability: undefined,
    });

    this.tracks.set(trackId, { entity, startTime, stopTime });
    this.disposeBag.add(() => this.clear(trackId));
    this.runtime.requestRender();
  }

  /** Start playback via Cesium Clock */
  play(trackId: string): void {
    const state = this.tracks.get(trackId);
    if (!state) return;

    // Skip if already playing the same track
    if (this.playingTrackId === trackId) return;

    // Stop previous track if playing a different one
    if (this.playingTrackId !== null && this.playingTrackId !== trackId) {
      this.pause(this.playingTrackId);
    }

    // Clean up old stop listener
    if (this.stopListenerRemove) {
      this.stopListenerRemove();
      this.stopListenerRemove = null;
    }

    const viewer = this.runtime.getViewer();
    const clock = viewer.clock;

    clock.startTime = state.startTime.clone();
    clock.stopTime = state.stopTime.clone();
    clock.currentTime = state.startTime.clone();
    clock.clockRange = ClockRange.LOOP_STOP;
    clock.clockStep = ClockStep.SYSTEM_CLOCK_MULTIPLIER;
    clock.multiplier = 1;
    clock.shouldAnimate = true;

    // Listen for track completion
    const removeListener = clock.onStop.addEventListener(() => {
      this.emit({ type: "track.finished", payload: { trackId } });
    });
    this.stopListenerRemove = removeListener;

    this.playingTrackId = trackId;

    // Exit requestRenderMode while animating
    viewer.scene.requestRenderMode = false;
  }

  /** Pause playback */
  pause(trackId: string): void {
    if (!this.tracks.has(trackId)) return;
    const viewer = this.runtime.getViewer();
    viewer.clock.shouldAnimate = false;
    // Re-enable requestRenderMode when paused
    viewer.scene.requestRenderMode = true;
    this.runtime.requestRender();

    if (this.playingTrackId === trackId) {
      this.playingTrackId = null;
      if (this.stopListenerRemove) {
        this.stopListenerRemove();
        this.stopListenerRemove = null;
      }
    }
  }

  /** Seek to a specific timestamp */
  seek(trackId: string, ts: number): void {
    if (!this.tracks.has(trackId)) return;
    const viewer = this.runtime.getViewer();
    viewer.clock.currentTime = JulianDate.fromIso8601(
      new Date(ts).toISOString(),
    );
    this.runtime.requestRender();
  }

  /** Set playback speed multiplier */
  setSpeed(multiplier: number): void {
    const viewer = this.runtime.getViewer();
    viewer.clock.multiplier = multiplier;
  }

  /** Remove a track */
  clear(trackId: string): void {
    const state = this.tracks.get(trackId);
    if (!state) return;

    // Clean up stop listener if this track is playing
    if (this.playingTrackId === trackId) {
      this.playingTrackId = null;
      if (this.stopListenerRemove) {
        this.stopListenerRemove();
        this.stopListenerRemove = null;
      }
    }

    const viewer = this.runtime.getViewer();
    viewer.entities.remove(state.entity);
    this.tracks.delete(trackId);

    // Restore requestRenderMode if no tracks are playing
    if (this.tracks.size === 0) {
      viewer.clock.shouldAnimate = false;
      viewer.scene.requestRenderMode = true;
    }
    this.runtime.requestRender();
  }

  dispose(): void {
    if (this.stopListenerRemove) {
      this.stopListenerRemove();
      this.stopListenerRemove = null;
    }
    this.playingTrackId = null;
    this.disposeBag.dispose();
    this.tracks.clear();
  }
}

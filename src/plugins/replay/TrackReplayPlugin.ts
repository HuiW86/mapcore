import type { MapPlugin, PluginContext } from "@core/map/contracts/PluginContract";
import { TrackServiceImpl, type TrackPoint } from "@core/map/services/TrackService";
import { DisposeBag } from "@core/map/utils/disposeBag";

/**
 * Plugin wrapping TrackService for track replay.
 * Exclusive group: "none" — can coexist with other plugins.
 */
export class TrackReplayPlugin implements MapPlugin {
  readonly id = "trackReplay";
  readonly priority = 50;
  readonly exclusiveGroup = "none" as const;

  private ctx: PluginContext | null = null;
  private trackService: TrackServiceImpl | null = null;
  private disposeBag = new DisposeBag();
  private followMode = false;
  private followTrackId: string | null = null;

  activate(ctx: PluginContext): void {
    this.ctx = ctx;
    this.trackService = new TrackServiceImpl(ctx.runtime, ctx.emit);
    this.disposeBag.add(() => {
      this.trackService?.dispose();
      this.trackService = null;
    });
  }

  deactivate(): void {
    this.followMode = false;
    this.followTrackId = null;
  }

  dispose(): void {
    this.deactivate();
    this.disposeBag.dispose();
    this.ctx = null;
  }

  /** Load track data */
  loadTrack(trackId: string, points: TrackPoint[]): void {
    this.trackService?.load(trackId, points);
  }

  /** Start playback */
  play(trackId: string): void {
    this.trackService?.play(trackId);
  }

  /** Pause playback */
  pause(trackId: string): void {
    this.trackService?.pause(trackId);
  }

  /** Seek to timestamp */
  seek(trackId: string, ts: number): void {
    this.trackService?.seek(trackId, ts);
  }

  /** Set playback speed */
  setSpeed(multiplier: number): void {
    this.trackService?.setSpeed(multiplier);
  }

  /** Check if camera is in follow mode */
  get isFollowing(): boolean {
    return this.followMode;
  }

  /** Enable camera follow mode for a track */
  enableFollow(trackId: string): void {
    this.followMode = true;
    this.followTrackId = trackId;

    if (this.ctx) {
      const viewer = this.ctx.runtime.getViewer();
      const entity = viewer.entities.getById(`track-${trackId}`);
      if (entity) {
        viewer.trackedEntity = entity;
      }
    }
  }

  /** Disable camera follow mode */
  disableFollow(): void {
    this.followMode = false;
    this.followTrackId = null;
    if (this.ctx) {
      this.ctx.runtime.getViewer().trackedEntity = undefined;
      this.ctx.runtime.requestRender();
    }
  }

  /** Clear a track */
  clearTrack(trackId: string): void {
    if (this.followTrackId === trackId) {
      this.disableFollow();
    }
    this.trackService?.clear(trackId);
  }
}

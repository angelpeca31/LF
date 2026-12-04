import {
  sessionMotions,
  sessionPose,
  motionFrames,
  peakProgress,
  type SessionMotionId,
} from "./sessionMotions";
import {
  catalogMotionDefinitions,
  catalogPose,
  catalogFrames,
  type CatalogMotionId,
} from "./catalogPoses";
export type PlaybackId = SessionMotionId | CatalogMotionId;
export const playbackMotions = [...sessionMotions, ...catalogMotionDefinitions];
export type PlaybackMotion = (typeof playbackMotions)[number];
export const playbackPose = (id: PlaybackId, p: number, error = false) =>
  id === "row" || id === "press"
    ? catalogPose(id, p, error)
    : sessionPose(id, p, error);
export const playbackFrame = (id: PlaybackId) =>
  id === "row" || id === "press" ? catalogFrames[id] : motionFrames[id];
export const playbackPeak = (id: PlaybackId) =>
  id === "row" || id === "press" ? 0.5 : peakProgress[id];

export interface AnimationReport {
  label: string;
  frames: number;
  elapsedMs: number;
  fps: number;
  meanFrameMs: number;
  p95FrameMs: number;
  meanScriptMs: number;
  reactCommits: number;
  reactRenderMs: number;
  cycles: number;
  meanCycleMs: number | null;
}
export class AnimationProbe {
  label = "";
  frames = 0;
  started: number | undefined;
  last: number | undefined;
  deltas: number[] = [];
  script = 0;
  commits = 0;
  render = 0;
  wraps: number[] = [];
  reset(label: string) {
    this.label = label;
    this.frames = 0;
    this.started = undefined;
    this.last = undefined;
    this.deltas = [];
    this.script = 0;
    this.commits = 0;
    this.render = 0;
    this.wraps = [];
  }
  sample(time: number, cost: number, wrapped = false) {
    this.started ??= time;
    if (this.last !== undefined) this.deltas.push(time - this.last);
    this.last = time;
    this.frames++;
    this.script += cost;
    if (wrapped) this.wraps.push(time - this.started);
  }
  react(duration: number) {
    this.commits++;
    this.render += duration;
  }
  elapsed() {
    return this.last !== undefined && this.started !== undefined
      ? this.last - this.started
      : 0;
  }
  report(): AnimationReport {
    const sorted = [...this.deltas].sort((a, b) => a - b);
    const elapsed = this.elapsed();
    return {
      label: this.label,
      frames: this.frames,
      elapsedMs: elapsed,
      fps: elapsed ? (this.deltas.length * 1000) / elapsed : 0,
      meanFrameMs: this.deltas.length ? elapsed / this.deltas.length : 0,
      p95FrameMs: sorted[Math.floor((sorted.length - 1) * 0.95)] ?? 0,
      meanScriptMs: this.frames ? this.script / this.frames : 0,
      reactCommits: this.commits,
      reactRenderMs: this.render,
      cycles: this.wraps.length,
      meanCycleMs: this.wraps.length
        ? this.wraps.at(-1)! / this.wraps.length
        : null,
    };
  }
}

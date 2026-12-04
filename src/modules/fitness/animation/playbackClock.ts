export function advanceProgress(
  progress: number,
  deltaMs: number,
  durationSeconds: number,
  speed: number,
  loop: boolean,
) {
  const next =
    progress + (Math.max(0, deltaMs) * speed) / (durationSeconds * 1000);
  const cycles = Math.floor(next);
  return {
    progress: next >= 1 ? (loop ? next % 1 : 1) : next,
    cycles,
    finished: !loop && next >= 1,
  };
}

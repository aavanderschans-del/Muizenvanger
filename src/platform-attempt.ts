import { platformCheckpointIndex, type PlatformLevel } from './platform.ts';

export const PLATFORM_ATTEMPT_VERSION = 2;
export const PLATFORM_LIVES = 3;
export interface PlatformAttempt {
  checkpoint: number;
  lives: number;
}
const keys = (id: number) => ({
  checkpoint: `checkpoint-${id}`,
  lives: `platform-lives-${id}`,
  version: `platform-rules-${id}`,
});
/** Old flags map to the sole remaining checkpoint; completed trials start a fresh replay. */
export function readPlatformAttempt(
  level: PlatformLevel,
  records: Record<string, number>,
  id: number,
  completed = false,
): PlatformAttempt {
  const key = keys(id),
    current = records[key.version] === PLATFORM_ATTEMPT_VERSION,
    middle = platformCheckpointIndex(level),
    saved = records[key.checkpoint],
    lives = records[key.lives];
  return {
    checkpoint:
      (current || !completed) && Number.isFinite(saved) && saved >= middle && middle > 0
        ? middle
        : 0,
    lives:
      current && Number.isInteger(lives) && lives >= 1 && lives <= PLATFORM_LIVES
        ? lives
        : PLATFORM_LIVES,
  };
}
/** The third loss discards the checkpoint immediately, before any retry dialog. */
export function losePlatformAttempt(attempt: PlatformAttempt) {
  const restart = attempt.lives <= 1;
  return {
    attempt: {
      checkpoint: restart ? 0 : attempt.checkpoint,
      lives: restart ? PLATFORM_LIVES : attempt.lives - 1,
    },
    restart,
  };
}
export function writePlatformAttempt(
  records: Record<string, number>,
  id: number,
  attempt: PlatformAttempt,
) {
  const key = keys(id);
  records[key.checkpoint] = attempt.checkpoint;
  records[key.lives] = attempt.lives;
  records[key.version] = PLATFORM_ATTEMPT_VERSION;
}
export function clearPlatformAttempt(records: Record<string, number>, id: number) {
  for (const key of Object.values(keys(id))) delete records[key];
}

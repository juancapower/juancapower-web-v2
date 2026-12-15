export const leanRelease = import.meta.env.GO_LIVE_LEAN === '1';
export const leanRehearsal = leanRelease && import.meta.env.LEAN_REHEARSAL === '1';
export const speakerLive = leanRelease && !leanRehearsal && import.meta.env.SPEAKER_REQUESTS_ENABLED === '1';
export const orientationLive = leanRelease && !leanRehearsal && import.meta.env.ORIENTATION_REQUESTS_ENABLED === '1';

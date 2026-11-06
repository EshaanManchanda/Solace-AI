import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from "expo-audio";

// Nature loops, synthesized by scripts/gen-loops.mjs. To use real recordings later, drop files in assets/sounds and change `file` here.
export const SOUNDS = [
  { id: "rain", label: "Rain", sub: "Soft steady rainfall", tint: 2, file: require("../../assets/sounds/loop-rain.wav") },
  { id: "ocean", label: "Ocean waves", sub: "Slow waves rolling in", tint: 2, file: require("../../assets/sounds/loop-ocean.wav") },
  { id: "forest", label: "Forest wind", sub: "Wind through the trees", tint: 4, file: require("../../assets/sounds/loop-forest.wav") },
  { id: "stream", label: "Stream", sub: "Water over stones", tint: 4, file: require("../../assets/sounds/loop-stream.wav") },
  { id: "crickets", label: "Night crickets", sub: "A warm summer night", tint: 1, file: require("../../assets/sounds/loop-crickets.wav") },
  { id: "campfire", label: "Campfire", sub: "Low crackle and glow", tint: 3, file: require("../../assets/sounds/loop-campfire.wav") },
] as const;
export type SoundId = (typeof SOUNDS)[number]["id"];

const players: Partial<Record<SoundId, AudioPlayer>> = {};
let current: SoundId | null = null;

const quiet = (r: unknown) => Promise.resolve(r).catch(() => {}); // web rejects play() without a gesture; sound is never worth a crash

/** Plays one loop at a time. A deliberate tap should be heard even with the iOS silent switch on. */
export function startAmbience(id: SoundId, volume: number) {
  stopAmbience();
  try {
    quiet(setAudioModeAsync({ playsInSilentMode: true }));
    const p = (players[id] ??= createAudioPlayer(SOUNDS.find((s) => s.id === id)!.file));
    p.loop = true;
    p.volume = volume;
    quiet(p.seekTo(0));
    quiet(p.play());
    current = id;
  } catch {
    current = null;
  }
}

export function stopAmbience() {
  if (!current) return;
  try {
    players[current]?.pause();
    quiet(setAudioModeAsync({ playsInSilentMode: false }));
  } catch {
    // ignore
  }
  current = null;
}

export function setAmbienceVolume(v: number) {
  if (!current) return;
  try {
    players[current]!.volume = v;
  } catch {
    // ignore
  }
}

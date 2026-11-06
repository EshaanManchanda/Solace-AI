import AsyncStorage from "@react-native-async-storage/async-storage";
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from "expo-audio";

const FILES = {
  tap: require("../../assets/sounds/tap.wav"),
  chime: require("../../assets/sounds/chime.wav"),
  streak: require("../../assets/sounds/streak.wav"),
  breathe: require("../../assets/sounds/breathe.wav"),
} as const;
export type SoundName = keyof typeof FILES;

export const K_SOUND = "solace.sound";
const VOLUME = 0.4;

let on = true;
const players: Partial<Record<SoundName, AudioPlayer>> = {};

// Calm app: stay silent when the phone is on silent; load the saved preference once.
setAudioModeAsync({ playsInSilentMode: false }).catch(() => {});
AsyncStorage.getItem(K_SOUND).then((v) => { on = v !== "0"; }).catch(() => {});

export function playSound(name: SoundName) {
  if (!on) return;
  try {
    const p = (players[name] ??= createAudioPlayer(FILES[name]));
    p.volume = VOLUME;
    // On web these return promises and play() rejects without a user gesture; swallow both.
    Promise.resolve(p.seekTo(0)).catch(() => {});
    Promise.resolve(p.play()).catch(() => {});
  } catch {
    // sound is decoration; never break a screen for it
  }
}

export const getSoundOn = () => AsyncStorage.getItem(K_SOUND).then((v) => v !== "0").catch(() => true);

export function setSoundOn(v: boolean) {
  on = v;
  return AsyncStorage.setItem(K_SOUND, v ? "1" : "0").catch(() => {});
}

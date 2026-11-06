import AsyncStorage from "@react-native-async-storage/async-storage";
import { getRandomBytes } from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { createVault, type KV } from "./vault-core";

// The private space on a real phone. The key lives in the OS keystore (this device only, excluded from backups and sync);
// sealed entries live in AsyncStorage. This module never imports the API client: nothing here can reach the network.
const secureOpts = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

// Dev-only stand-in so the screen can be tested in a browser. The key then sits in browser storage next to the data: NOT secure.
// __DEV__ is false in release builds, so this never reaches users.
export const vaultInsecureDev = __DEV__ && Platform.OS === "web";
export const vaultSupported = Platform.OS !== "web" || vaultInsecureDev; // a browser has no secure key storage

const asyncKV: KV = {
  get: (k) => AsyncStorage.getItem(k),
  set: (k, v) => AsyncStorage.setItem(k, v),
  del: (k) => AsyncStorage.removeItem(k),
};

export const vault = createVault({
  secure: vaultInsecureDev
    ? { get: (k) => AsyncStorage.getItem(`dev-key.${k}`), set: (k, v) => AsyncStorage.setItem(`dev-key.${k}`, v), del: (k) => AsyncStorage.removeItem(`dev-key.${k}`) }
    : {
        get: (k) => SecureStore.getItemAsync(k, secureOpts),
        set: (k, v) => SecureStore.setItemAsync(k, v, secureOpts),
        del: (k) => SecureStore.deleteItemAsync(k, secureOpts),
      },
  store: asyncKV,
  rand: (n) => getRandomBytes(n),
});

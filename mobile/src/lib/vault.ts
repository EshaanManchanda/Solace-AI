import AsyncStorage from "@react-native-async-storage/async-storage";
import { getRandomBytes } from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { createVault } from "./vault-core";

// The private space on a real phone. The key lives in the OS keystore (this device only, excluded from backups and sync);
// sealed entries live in AsyncStorage. This module never imports the API client: nothing here can reach the network.
const secureOpts = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const vaultSupported = Platform.OS !== "web"; // no secure key storage in a browser, so no private space there

export const vault = createVault({
  secure: {
    get: (k) => SecureStore.getItemAsync(k, secureOpts),
    set: (k, v) => SecureStore.setItemAsync(k, v, secureOpts),
    del: (k) => SecureStore.deleteItemAsync(k, secureOpts),
  },
  store: {
    get: (k) => AsyncStorage.getItem(k),
    set: (k, v) => AsyncStorage.setItem(k, v),
    del: (k) => AsyncStorage.removeItem(k),
  },
  rand: (n) => getRandomBytes(n),
});

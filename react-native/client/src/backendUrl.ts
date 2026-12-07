import { Platform } from "react-native";

// The app's only setting: where the demo company's backend runs.
//
// Expo inlines EXPO_PUBLIC_* variables at bundle time, so set it in .env and restart
// `npx expo start`. Without it: the Android emulator reaches the host machine at
// 10.0.2.2, and the iOS simulator shares the host's localhost. A physical phone
// needs the machine's LAN IP, e.g. http://192.168.1.20:3000.
const DEFAULT_BACKEND_URL =
  Platform.OS === "android" ? "http://10.0.2.2:3000" : "http://localhost:3000";

export const BACKEND_URL = (
  process.env.EXPO_PUBLIC_BACKEND_URL?.trim() || DEFAULT_BACKEND_URL
).replace(/\/+$/, "");

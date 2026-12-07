import { router } from "expo-router";
import { StyleSheet, Text } from "react-native";

import { colors } from "../theme";
import { Button } from "./Button";
import { Screen } from "./Screen";

/** Shown by signed-in screens when there is no session, e.g. after a reload. */
export function SignedOut() {
  return (
    <Screen>
      <Text style={styles.text}>You're signed out.</Text>
      <Button title="Sign up" onPress={() => router.replace("/signup")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.textMuted, fontSize: 16 },
});

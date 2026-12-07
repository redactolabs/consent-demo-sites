import { StyleSheet, Text, View } from "react-native";

import { colors, radius, space } from "../theme";

/** Shows why something failed, e.g. "Could not reach the backend at http://…". */
export function ErrorMessage({ error }: { error: Error }) {
  return (
    <View style={styles.box} accessibilityRole="alert">
      <Text style={styles.title}>{error.message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.dangerSurface,
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.md,
  },
  title: { color: colors.danger, fontSize: 15, fontWeight: "600" },
});

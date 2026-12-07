import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "../src/components/Button";
import { colors, radius, space } from "../src/theme";

const FEATURES = [
  { title: "Sign up", body: "A demo login: any name and email works, with no password." },
  { title: "Dashboard", body: "Your account, as the backend sees it." },
  { title: "Log out", body: "Ends your session on the backend too." },
];

// The landing page.
export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <View style={styles.hero}>
          <Text style={styles.brand}>Demo App</Text>
          <Text style={styles.title} accessibilityRole="header">
            Sign up, see your account, log out.
          </Text>
          <Text style={styles.subtitle}>
            This sample app stands in for a Redacto customer's product.
          </Text>
        </View>

        <View style={styles.features}>
          {FEATURES.map((feature) => (
            <View key={feature.title} style={styles.card}>
              <Text style={styles.cardTitle}>{feature.title}</Text>
              <Text style={styles.cardBody}>{feature.body}</Text>
            </View>
          ))}
        </View>

        <Button title="Sign up" onPress={() => router.push("/signup")} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, padding: space.lg, gap: space.lg, justifyContent: "center" },
  hero: { gap: space.sm },
  brand: { color: colors.accent, fontSize: 14, fontWeight: "700", letterSpacing: 1 },
  title: { color: colors.text, fontSize: 34, fontWeight: "800", lineHeight: 40 },
  subtitle: { color: colors.textMuted, fontSize: 16, lineHeight: 24 },
  features: { gap: space.sm },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.md,
    gap: space.xs,
  },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
  cardBody: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
});

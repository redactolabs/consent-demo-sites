import { useMutation } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import * as api from "../src/api";
import { Button } from "../src/components/Button";
import { ErrorMessage } from "../src/components/ErrorMessage";
import { Screen } from "../src/components/Screen";
import { type Session, useSession } from "../src/session";
import { colors, radius, space } from "../src/theme";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignUpScreen() {
  const { save } = useSession();
  // Set when another screen sent us here because the backend session was gone (401).
  const { ended } = useLocalSearchParams<{ ended?: string }>();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  // Sign in to our backend and keep the session straight away.
  const signUp = useMutation({
    mutationFn: async (): Promise<Session> => {
      const { session_token, user } = await api.login(email.trim(), name.trim());
      return { sessionToken: session_token, user };
    },
    onSuccess: (session) => {
      save(session);
      router.replace("/dashboard");
    },
  });

  return (
    <Screen>
      <View style={styles.heading}>
        <Text style={styles.title} accessibilityRole="header">
          Create your account
        </Text>
        <Text style={styles.muted}>
          Demo sign-up, no password. The backend signs you in with your email.
        </Text>
      </View>

      {ended === "1" ? (
        <Text style={styles.muted}>Your session ended (the backend restarted?). Sign up again.</Text>
      ) : null}

      <View style={styles.form}>
        <View style={styles.field}>
          <Text style={styles.label} nativeID="name-label">
            Name
          </Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={colors.textFaint}
            autoComplete="name"
            textContentType="name"
            accessibilityLabelledBy="name-label"
            selectionColor={colors.accent}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label} nativeID="email-label">
            Email
          </Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.textFaint}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            accessibilityLabelledBy="email-label"
            selectionColor={colors.accent}
          />
        </View>
        <Button
          title="Sign up"
          onPress={() => signUp.mutate()}
          loading={signUp.isPending}
          disabled={!EMAIL_PATTERN.test(email.trim())}
        />
      </View>

      {signUp.error ? <ErrorMessage error={signUp.error} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: space.sm },
  title: { color: colors.text, fontSize: 28, fontWeight: "800" },
  muted: { color: colors.textMuted, fontSize: 15, lineHeight: 22 },
  form: { gap: space.md },
  field: { gap: space.xs },
  label: { color: colors.text, fontSize: 14, fontWeight: "600" },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 16,
  },
});

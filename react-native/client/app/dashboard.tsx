import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";

import { BackendError, getMe } from "../src/api";
import { Button } from "../src/components/Button";
import { ErrorMessage } from "../src/components/ErrorMessage";
import { Loading, Screen } from "../src/components/Screen";
import { SignedOut } from "../src/components/SignedOut";
import { useSession } from "../src/session";
import { colors, radius, space } from "../src/theme";

export default function DashboardScreen() {
  const { session, signOut, forget } = useSession();
  const sessionToken = session?.sessionToken;

  // Asks the backend who this session belongs to, so a session it has forgotten
  // (it keeps them in memory) is caught here rather than on the next action.
  const me = useQuery({
    queryKey: ["me", sessionToken],
    queryFn: () => {
      if (!sessionToken) throw new BackendError(401, "Not signed in.");
      return getMe(sessionToken);
    },
    enabled: sessionToken !== undefined,
    retry: false,
  });

  const sessionGone = me.error instanceof BackendError && me.error.status === 401;
  useEffect(() => {
    if (!sessionGone) return;
    forget();
    router.replace({ pathname: "/signup", params: { ended: "1" } });
  }, [sessionGone, forget]);

  if (!session) return <SignedOut />;
  if (me.isPending || sessionGone) return <Loading label="Loading your account…" />;

  const logOut = (
    <Button
      title="Log out"
      variant="secondary"
      onPress={() => {
        router.replace("/");
        void signOut();
      }}
    />
  );

  if (me.isError) {
    return (
      <Screen>
        <ErrorMessage error={me.error} />
        <Button title="Try again" onPress={() => void me.refetch()} loading={me.isFetching} />
        {logOut}
      </Screen>
    );
  }

  const user = me.data;
  return (
    <Screen>
      <View style={styles.card}>
        <Text style={styles.muted}>Signed in as</Text>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.muted}>{user.email}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your account</Text>
        <Text style={styles.label}>User ID</Text>
        <Text style={styles.mono} selectable>
          {user.id}
        </Text>
      </View>

      {logOut}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.sm,
  },
  name: { color: colors.text, fontSize: 22, fontWeight: "800" },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: "700" },
  label: { color: colors.textFaint, fontSize: 13, fontWeight: "600" },
  mono: { color: colors.text, fontSize: 14, fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }) },
  muted: { color: colors.textMuted, fontSize: 15, lineHeight: 22 },
});

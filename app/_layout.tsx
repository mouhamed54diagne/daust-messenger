import { useEffect } from "react";
import { ActivityIndicator } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "../lib/auth";

function Gate() {
  const { user, ready } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  useEffect(() => {
    if (!ready) return;
    const onLogin = segments[0] === "login";
    if (!user && !onLogin) router.replace("/login");
    else if (user && onLogin) router.replace("/");
  }, [user, ready, segments]);
  if (!ready) return <ActivityIndicator style={{ flex: 1 }} />;
  return <Stack screenOptions={{ headerTitle: "DAUST Messenger" }} />;
}

export default function Layout() {
  return <SafeAreaProvider><AuthProvider><Gate /></AuthProvider></SafeAreaProvider>;
}

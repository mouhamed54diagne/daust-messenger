import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, FlatList, Image, Linking, Platform, ActivityIndicator, KeyboardAvoidingView, StyleSheet } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import { File, Paths } from "expo-file-system";
import { addDoc, collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { db } from "../../lib/firebase";
import { useAuth } from "../../lib/auth";
import type { Message } from "../../types/message";

type NewMessage = Message extends infer M ? (M extends any ? Omit<M, "id" | "senderId"> : never) : never;

// Protection : tant que personne n'est connecté, on n'affiche rien.
export default function ChatGate() {
  const { user } = useAuth();
  if (!user) return null;
  return <Chat />;
}

function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const uid = user!.uid;
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState("Conversation");
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [canOpenSettings, setCanOpenSettings] = useState(false);
  const [locating, setLocating] = useState(false);
  const convRef = doc(db, "conversations", id);
  const col = collection(db, "conversations", id, "messages");

  useEffect(() => {
    getDoc(convRef).then((d) => {
      const other = Object.entries(d.data()?.names ?? {}).find(([k]) => k !== uid)?.[1];
      if (other) setTitle(other as string);
    });
    return onSnapshot(query(col, orderBy("createdAt")), (snap) =>
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Message)));
  }, [id]);

  async function send(m: NewMessage) {
    await addDoc(col, { ...m, senderId: uid, createdAt: serverTimestamp() });
    const label = m.kind === "text" ? m.text : m.kind === "photo" ? "📷 Photo" : "📍 Position";
    await updateDoc(convRef, { lastMessage: label, lastSender: uid, updatedAt: serverTimestamp() });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function pickPhoto() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, quality: 0.7 });
    if (r.canceled) return;
    setNotice(null); setPhotoUri(r.assets[0].uri);
  }

  async function takePhoto() {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) {
      setCanOpenSettings(!p.canAskAgain);
      setNotice(p.canAskAgain
        ? "La caméra est nécessaire pour prendre une photo. Tu peux choisir une photo dans ta photothèque."
        : "L'accès à la caméra est bloqué. Active-le dans les Réglages.");
      return;
    }
    const r = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (r.canceled) return;
    setNotice(null); setPhotoUri(r.assets[0].uri);
  }

  function keepPhoto(tempUri: string): string {
    const ext = tempUri.split(".").pop() ?? "jpg";
    const dest = new File(Paths.document, `photo-${Date.now()}.${ext}`);
    new File(tempUri).copy(dest);
    return dest.uri;
  }

  async function sendAll() {
    try {
      if (photoUri) { await send({ kind: "photo", uri: keepPhoto(photoUri) }); setPhotoUri(null); }
      if (text.trim()) { const t = text.trim(); setText(""); await send({ kind: "text", text: t }); }
    } catch { setNotice("Envoi impossible. Vérifie ta connexion."); }
  }

  async function shareLocation() {
    const p = await Location.requestForegroundPermissionsAsync();
    if (!p.granted) {
      setCanOpenSettings(!p.canAskAgain);
      setNotice("La position est nécessaire pour la partager. Le reste fonctionne normalement.");
      return;
    }
    setLocating(true);
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const approximate = p.android?.accuracy === "coarse" || (Platform.OS === "ios" && (pos.coords.accuracy ?? 0) > 1000);
      await send({ kind: "location", latitude: pos.coords.latitude, longitude: pos.coords.longitude, approximate });
    } catch { setNotice("Impossible de trouver ta position. Vérifie que la localisation est activée."); }
    finally { setLocating(false); }
  }

  function openMaps(lat: number, lng: number) {
    Linking.openURL(Platform.select({ ios: `http://maps.apple.com/?ll=${lat},${lng}`, default: `geo:${lat},${lng}?q=${lat},${lng}` })!);
  }

  function renderItem({ item: m }: { item: Message }) {
    const mine = m.senderId === uid;
    const box = [s.bubble, mine ? s.mine : s.theirs];
    switch (m.kind) {
      case "text": return <View style={box}><Text style={mine && s.white}>{m.text}</Text></View>;
      case "photo": return <View style={box}><Image source={{ uri: m.uri }} style={s.photo} /></View>;
      case "location": return (
        <Pressable style={box} onPress={() => openMaps(m.latitude, m.longitude)}>
          <Text style={mine && s.white}>📍 Position{m.approximate ? " (approximative)" : ""}</Text>
        </Pressable>);
    }
  }

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>
      <Stack.Screen options={{ headerTitle: title }} />
      <FlatList data={messages} keyExtractor={(m) => m.id} renderItem={renderItem} contentContainerStyle={{ padding: 12, gap: 8 }} />
      {notice && (
        <View style={s.notice}>
          <Text>{notice}</Text>
          {canOpenSettings && <Pressable onPress={() => Linking.openSettings()}><Text style={s.link}>Ouvrir les Réglages</Text></Pressable>}
        </View>)}
      {photoUri && (
        <View style={s.preview}>
          <Image source={{ uri: photoUri }} style={s.thumb} />
          <Pressable onPress={() => setPhotoUri(null)}><Text style={s.link}>Retirer</Text></Pressable>
        </View>)}
      <View style={[s.bar, { paddingBottom: 8 + insets.bottom }]}>
        <Pressable onPress={pickPhoto}><Text style={s.icon}>📎</Text></Pressable>
        <Pressable onPress={takePhoto}><Text style={s.icon}>📷</Text></Pressable>
        <Pressable onPress={shareLocation} disabled={locating}>
          {locating ? <ActivityIndicator /> : <Text style={s.icon}>📍</Text>}
        </Pressable>
        <TextInput style={s.input} value={text} onChangeText={setText} placeholder="Message" />
        <Pressable onPress={sendAll}><Text style={s.link}>Envoyer</Text></Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  bubble: { maxWidth: "80%", padding: 10, borderRadius: 14 },
  mine: { alignSelf: "flex-end", backgroundColor: "#1f6feb" },
  theirs: { alignSelf: "flex-start", backgroundColor: "#eceff3" },
  white: { color: "#fff" },
  photo: { width: 200, height: 200, borderRadius: 10 },
  thumb: { width: 72, height: 72, borderRadius: 8 },
  preview: { flexDirection: "row", alignItems: "center", gap: 12, padding: 8 },
  notice: { backgroundColor: "#fff4d6", padding: 10, gap: 6 },
  bar: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 8, paddingHorizontal: 8, borderTopWidth: StyleSheet.hairlineWidth, backgroundColor: "#fff" },
  icon: { fontSize: 24 },
  input: { flex: 1, borderWidth: 1, borderColor: "#ccd", borderRadius: 18, paddingHorizontal: 12, height: 40 },
  link: { color: "#1f6feb", fontWeight: "600" },
});
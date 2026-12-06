import { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, FlatList, StyleSheet } from "react-native";
import { Stack, useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import { collection, doc, getDocs, limit, onSnapshot, query, setDoc, where } from "firebase/firestore";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { auth, db } from "../lib/firebase";
import { useAuth } from "../lib/auth";
import { notifyLocal } from "../lib/notifications";

type Person = { id: string; name: string };
type Conv = { id: string; other: string; lastMessage?: string };

// Protection : tant que personne n'est connecté, on n'affiche rien (la redirection vers /login se fait dans _layout).
export default function HomeGate() {
  const { user } = useAuth();
  if (!user) return null;
  return <Home />;
}

function Home() {
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Person[]>([]);
  const [convs, setConvs] = useState<Conv[]>([]);
  const first = useRef(true);
  const uid = user!.uid;
  const myName = user!.displayName ?? "Moi";

  // Mes conversations + notification locale quand un nouveau message arrive.
  useEffect(() => {
    return onSnapshot(query(collection(db, "conversations"), where("members", "array-contains", uid)), (snap) => {
      setConvs(snap.docs.map((d) => {
        const v = d.data();
        const other = Object.entries(v.names ?? {}).find(([k]) => k !== uid)?.[1] as string;
        return { id: d.id, other: other ?? "Contact", lastMessage: v.lastMessage };
      }));
      if (!first.current) snap.docChanges().forEach((c) => {
        const v = c.doc.data();
        if (c.type === "modified" && v.lastSender && v.lastSender !== uid) {
          notifyLocal(v.names?.[v.lastSender] ?? "Nouveau message", v.lastMessage ?? "");
        }
      });
      first.current = false;
    });
  }, [uid]);

  // Recherche de contacts par nom (début du nom).
  useEffect(() => {
    const t = q.trim().toLowerCase();
    if (!t) { setResults([]); return; }
    const h = setTimeout(async () => {
      const snap = await getDocs(query(collection(db, "users"),
        where("nameLower", ">=", t), where("nameLower", "<=", t + "\uf8ff"), limit(20)));
      setResults(snap.docs.filter((d) => d.id !== uid).map((d) => ({ id: d.id, name: d.data().name })));
    }, 300);
    return () => clearTimeout(h);
  }, [q, uid]);

  async function openChat(p: Person) {
    const cid = [uid, p.id].sort().join("_");
    await setDoc(doc(db, "conversations", cid), {
      members: [uid, p.id], names: { [uid]: myName, [p.id]: p.name },
    }, { merge: true });
    setQ("");
    router.push(`/chat/${cid}`);
  }

  const searching = q.trim().length > 0;
  return (
    <View style={[s.screen, { paddingBottom: insets.bottom }]}>
      <Stack.Screen options={{ headerRight: () => (
        <Pressable onPress={() => signOut(auth)}><Text style={s.link}>Déconnexion</Text></Pressable>) }} />
      <TextInput style={s.search} placeholder="🔍 Rechercher un contact par nom" value={q} onChangeText={setQ} />
      <FlatList
        data={searching ? results : convs}
        keyExtractor={(i: any) => i.id}
        ListEmptyComponent={<Text style={s.empty}>{searching ? "Aucun contact trouvé." : "Aucune conversation. Recherche un contact pour commencer."}</Text>}
        renderItem={({ item }: any) => (
          <Pressable style={s.row} onPress={() => searching ? openChat(item) : router.push(`/chat/${item.id}`)}>
            <Text style={s.name}>{searching ? item.name : item.other}</Text>
            {!searching && !!item.lastMessage && <Text style={s.last} numberOfLines={1}>{item.lastMessage}</Text>}
          </Pressable>)}
      />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  search: { margin: 12, borderWidth: 1, borderColor: "#ccd", borderRadius: 20, paddingHorizontal: 14, height: 44 },
  row: { padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#ddd" },
  name: { fontSize: 16, fontWeight: "600" },
  last: { color: "#666", marginTop: 2 },
  empty: { textAlign: "center", color: "#888", marginTop: 40, paddingHorizontal: 24 },
  link: { color: "#1f6feb", fontWeight: "600" },
});
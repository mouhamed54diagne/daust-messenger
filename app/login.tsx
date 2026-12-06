import { useState } from "react";
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, db } from "../lib/firebase";

export default function Login() {
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(""); setBusy(true);
    try {
      if (signup) {
        if (!name.trim()) throw { code: "name" };
        const c = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(c.user, { displayName: name.trim() });
        await setDoc(doc(db, "users", c.user.uid), {
          name: name.trim(), nameLower: name.trim().toLowerCase(), email: email.trim().toLowerCase(),
        }, { merge: true });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (e: any) {
      const m: Record<string, string> = {
        name: "Entre ton nom.",
        "auth/invalid-email": "Adresse email invalide.",
        "auth/email-already-in-use": "Cet email est déjà utilisé.",
        "auth/weak-password": "Mot de passe trop court (6 caractères minimum).",
        "auth/invalid-credential": "Email ou mot de passe incorrect.",
        "auth/operation-not-allowed": "Active Email/Mot de passe dans Firebase > Authentication.",
      };
      setError(m[e.code] ?? "Erreur : " + (e.code ?? e.message));
    } finally { setBusy(false); }
  }

  return (
    <SafeAreaView style={s.screen}>
      <Text style={s.title}>{signup ? "Créer un compte" : "Connexion"}</Text>
      {signup && <TextInput style={s.input} placeholder="Nom" value={name} onChangeText={setName} />}
      <TextInput style={s.input} placeholder="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={s.input} placeholder="Mot de passe" secureTextEntry value={password} onChangeText={setPassword} />
      {!!error && <Text style={s.error}>{error}</Text>}
      <Pressable style={s.btn} onPress={submit} disabled={busy}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>{signup ? "S'inscrire" : "Se connecter"}</Text>}
      </Pressable>
      <Pressable onPress={() => { setSignup(!signup); setError(""); }}>
        <Text style={s.link}>{signup ? "J'ai déjà un compte" : "Pas de compte ? S'inscrire"}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, padding: 24, justifyContent: "center", gap: 12, backgroundColor: "#fff" },
  title: { fontSize: 26, fontWeight: "700", marginBottom: 8 },
  input: { borderWidth: 1, borderColor: "#ccd", borderRadius: 10, padding: 12 },
  btn: { backgroundColor: "#1f6feb", padding: 14, borderRadius: 10, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "600" },
  link: { color: "#1f6feb", textAlign: "center", marginTop: 8 },
  error: { color: "#c62828" },
});

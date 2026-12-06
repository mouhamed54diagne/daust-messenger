import * as Notifications from "expo-notifications";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";
import { doc, setDoc } from "firebase/firestore";
import { db } from "./firebase";

// Dans Expo Go, le push et les canaux Android ne marchent pas : on saute tout.
const inExpoGo =
  Constants.appOwnership === "expo" ||
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

if (!inExpoGo) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
    }),
  });
}

async function createChannel() {
  if (Platform.OS !== "android") return;
  try {
    await Notifications.setNotificationChannelAsync("messages", {
      name: "Messages",
      importance: Notifications.AndroidImportance.HIGH,
      sound: "default",
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#1f6feb",
      enableVibrate: true,
      showBadge: true,
    });
  } catch (e) {
    console.warn("Canal de notification non créé :", e);
  }
}

export async function registerForPush(uid: string) {
  if (inExpoGo) {
    console.log("Expo Go : notifications ignorées. Utilise le build de développement.");
    return;
  }
  try {
    await createChannel();
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== "granted") return;
    const { data: token } = await Notifications.getDevicePushTokenAsync();
    await setDoc(doc(db, "users", uid), { fcmToken: token }, { merge: true });
  } catch (e) {
    console.warn("Enregistrement push impossible :", e);
  }
}

export async function notifyLocal(title: string, body: string) {
  if (inExpoGo) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: Platform.OS === "android" ? { channelId: "messages" } : null,
    });
  } catch (e) {
    console.warn("Notification locale impossible :", e);
  }
}
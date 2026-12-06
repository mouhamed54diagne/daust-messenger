const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");
admin.initializeApp();

// Push FCM au destinataire de la conversation à chaque nouveau message.
exports.pushOnMessage = onDocumentCreated("conversations/{cid}/messages/{mid}", async (event) => {
  const m = event.data.data();
  const db = admin.firestore();
  const conv = (await db.doc(`conversations/${event.params.cid}`).get()).data();
  if (!conv) return;
  const recipients = conv.members.filter((u) => u !== m.senderId);
  const tokens = [];
  for (const r of recipients) {
    const t = (await db.doc(`users/${r}`).get()).data()?.fcmToken;
    if (t) tokens.push(t);
  }
  if (!tokens.length) return;
  const body = m.kind === "text" ? m.text : m.kind === "photo" ? "📷 Photo" : "📍 Position";
  await admin.messaging().sendEachForMulticast({
    tokens,
    notification: { title: conv.names?.[m.senderId] ?? "DAUST Messenger", body },
    android: { notification: { channelId: "messages" } },
  });
});

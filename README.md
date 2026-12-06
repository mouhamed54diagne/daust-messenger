# DAUST Messenger — mise en route

## 0. Le nom du package (UN SEUL endroit)
`app.json` > `android.package` = `edu.daust.messengers`.
Doit être IDENTIQUE au nom du package de l'app Android dans Firebase (pas de tiret, pas de majuscule).

## 1. Firebase (console)
1. Authentication > Sign-in method > **Anonyme** > activer.
2. Firestore Database > créer (mode production) > onglet Règles > coller `firestore.rules` > Publier.
3. Paramètres du projet > Général > ajouter une **app Android** (package ci-dessus) > télécharger `google-services.json` > le mettre **à la racine** de ce dossier.
4. Même page > ajouter une **app Web** > copier `firebaseConfig` dans `lib/firebase.ts` (remplacer les TODO).
5. Plan **Blaze** (obligatoire pour déployer la Cloud Function).

## 2. Installer
```
npm install
npx expo install --fix
```

## 3. Déployer le backend
```
npm i -g firebase-tools
firebase login
firebase use --add          # choisis ton projet
cd functions && npm install && cd ..
firebase deploy --only functions,firestore:rules
```

## 4. Lancer sur ton téléphone Android (USB, débogage USB activé)
```
npx expo prebuild
npx expo run:android
```
(Expo Go ne convient pas : build de développement obligatoire.)

## 5. Tester
- App ouverte sur l'autre téléphone : notification **locale**.
- App fermée : notification **push** FCM (Cloud Function `pushOnMessage`).
- Puis le tableau de l'étape 9 du lab.

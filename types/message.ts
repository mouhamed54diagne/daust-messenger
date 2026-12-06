export type Message =
  | { id: string; kind: "text"; text: string; senderId: string }
  | { id: string; kind: "photo"; uri: string; senderId: string }
  | { id: string; kind: "location"; latitude: number; longitude: number; approximate: boolean; senderId: string };

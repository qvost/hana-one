export const editions = {
  sakura: {
    name: "Sakura",
    description: "A blush pink ceramic glaze",
    light: "#f9e1e3",
    body: "#ddb1bc",
    shade: "#ac788b",
    grille: "#7b4b5d",
    led: "#e6b875",
  },
  chalk: {
    name: "Chalk",
    description: "A soft white ceramic glaze",
    light: "#fffefa",
    body: "#e7e2da",
    shade: "#aca69e",
    grille: "#79736c",
    led: "#d6a970",
  },
  dusk: {
    name: "Dusk",
    description: "A deep plum ceramic glaze",
    light: "#80717d",
    body: "#51424f",
    shade: "#2d222d",
    grille: "#211a23",
    led: "#f0b8bc",
  },
};
export type Edition = keyof typeof editions;
export const tracks = {
  morning: {
    name: "Morning light",
    caption: "Soft keys. An open window.",
    tempo: 92,
    notes: [72, 76, 79, 83, 79, 76, 74, 71],
    bass: [48, 53, 45, 55],
  },
  afternoon: {
    name: "Slow afternoon",
    caption: "Warm chords. Nothing urgent.",
    tempo: 76,
    notes: [69, 72, 76, 79, 76, 72, 67, 64],
    bass: [45, 50, 53, 48],
  },
  afterhours: {
    name: "After hours",
    caption: "Low light. A little more bass.",
    tempo: 108,
    notes: [62, 69, 72, 74, 77, 74, 69, 65],
    bass: [38, 43, 41, 45],
  },
};
export type Track = keyof typeof tracks;
export type BagItem = { edition: Edition; quantity: number };
export type AppState = {
  edition: Edition;
  track: Track;
  volume: number;
  sound: boolean;
  reduced: boolean;
  playing: boolean;
  bag: BagItem[];
};
export const price = 189;
export function isEdition(value: unknown): value is Edition {
  return typeof value === "string" && Object.hasOwn(editions, value);
}
export function isTrack(value: unknown): value is Track {
  return typeof value === "string" && Object.hasOwn(tracks, value);
}
export function createState(): AppState {
  return {
    edition: "sakura",
    track: "morning",
    volume: 45,
    sound: false,
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    playing: false,
    bag: [],
  };
}
export function readBag(): BagItem[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem("hana-bag") ?? "[]",
    );
    if (!Array.isArray(stored)) return [];
    const result: BagItem[] = [];
    for (const item of stored) {
      if (
        typeof item !== "object" ||
        item === null ||
        !("edition" in item) ||
        !("quantity" in item) ||
        !isEdition(item.edition) ||
        typeof item.quantity !== "number" ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 9 ||
        result.some((row) => row.edition === item.edition)
      )
        return [];
      result.push({ edition: item.edition, quantity: item.quantity });
    }
    return result;
  } catch {
    return [];
  }
}

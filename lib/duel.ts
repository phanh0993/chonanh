import duelPhotos from "@/data/duel-photos.json";

export type DuelPhoto = {
  code: string;
  id: string;
  name: string;
};

export const duelPhotosCatalog: DuelPhoto[] = duelPhotos;

export type DuelMatch = {
  left: DuelPhoto;
  right: DuelPhoto;
  queue: DuelPhoto[];
};

export type EliminateResult =
  | { type: "next"; match: DuelMatch }
  | { type: "champion"; photo: DuelPhoto };

export const shufflePhotos = (
  items: DuelPhoto[],
  random: () => number = Math.random,
): DuelPhoto[] => {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = next[index];
    next[index] = next[swapIndex];
    next[swapIndex] = current;
  }
  return next;
};

export const startDuel = (
  photos: DuelPhoto[] = duelPhotosCatalog,
  random: () => number = Math.random,
): DuelMatch => {
  const queue = shufflePhotos(photos, random);
  const left = queue.shift();
  const right = queue.shift();
  if (!left || !right) {
    throw new Error("Cần ít nhất hai ảnh để đấu.");
  }
  return { left, right, queue };
};

export const photosLeft = (match: DuelMatch): number => match.queue.length + 2;

export const eliminateSide = (
  match: DuelMatch,
  side: "left" | "right",
): EliminateResult => {
  const survivor = side === "left" ? match.right : match.left;
  const [nextPhoto, ...queue] = match.queue;
  if (!nextPhoto) return { type: "champion", photo: survivor };
  if (side === "left") return { type: "next", match: { left: nextPhoto, right: survivor, queue } };
  return { type: "next", match: { left: survivor, right: nextPhoto, queue } };
};

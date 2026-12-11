import duelPhotos from "@/data/duel-photos.json";

export type DuelPhoto = {
  code: string;
  id: string;
  name: string;
};

export const duelPhotosCatalog: DuelPhoto[] = duelPhotos;

export type Bracket = {
  field: DuelPhoto[];
  pairIndex: number;
  winners: DuelPhoto[];
  round: number;
  bye: DuelPhoto | null;
};

export type Advance =
  | { type: "next"; bracket: Bracket }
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

export const openRound = (
  field: DuelPhoto[],
  round: number,
  random: () => number = Math.random,
): Bracket => {
  const shuffled = shufflePhotos(field, random);
  if (shuffled.length % 2 === 1) {
    const bye = shuffled[shuffled.length - 1];
    return {
      field: shuffled.slice(0, -1),
      pairIndex: 0,
      winners: [bye],
      round,
      bye,
    };
  }
  return {
    field: shuffled,
    pairIndex: 0,
    winners: [],
    round,
    bye: null,
  };
};

export const currentPair = (
  bracket: Bracket,
): [DuelPhoto, DuelPhoto] | null => {
  const left = bracket.field[bracket.pairIndex];
  const right = bracket.field[bracket.pairIndex + 1];
  if (!left || !right) return null;
  return [left, right];
};

export const matchesInRound = (bracket: Bracket): number =>
  bracket.field.length / 2;

export const matchNumber = (bracket: Bracket): number =>
  bracket.pairIndex / 2 + 1;

export const pickWinner = (
  bracket: Bracket,
  winner: DuelPhoto,
  random: () => number = Math.random,
): Advance => {
  const winners = [...bracket.winners, winner];
  const pairIndex = bracket.pairIndex + 2;
  if (pairIndex < bracket.field.length) {
    return {
      type: "next",
      bracket: { ...bracket, winners, pairIndex, bye: null },
    };
  }
  if (winners.length === 1) {
    return { type: "champion", photo: winners[0] };
  }
  return {
    type: "next",
    bracket: openRound(winners, bracket.round + 1, random),
  };
};

"use client";

import { Crown, RotateCcw, Trophy } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  currentPair,
  duelPhotosCatalog,
  matchNumber,
  matchesInRound,
  openRound,
  pickWinner,
  type Bracket,
  type DuelPhoto,
} from "@/lib/duel";
import { photoSrc } from "@/lib/photos";
import { cn } from "@/lib/utils";

type Phase =
  | { kind: "lobby" }
  | { kind: "play"; bracket: Bracket; wins: Record<string, number> }
  | { kind: "champion"; photo: DuelPhoto; wins: number };

export const PhotoDuel = ({ onExit }: { onExit: () => void }) => {
  const [phase, setPhase] = useState<Phase>({ kind: "lobby" });
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);

  const handleStart = () => {
    setPickedId(null);
    setLocked(false);
    setPhase({
      kind: "play",
      bracket: openRound(duelPhotosCatalog, 1),
      wins: {},
    });
  };

  const handlePick = useCallback(
    (winner: DuelPhoto) => {
      if (phase.kind !== "play" || locked) return;
      setLocked(true);
      setPickedId(winner.id);
      const snapshot = phase;
      window.setTimeout(() => {
        const wins = {
          ...snapshot.wins,
          [winner.code]: (snapshot.wins[winner.code] ?? 0) + 1,
        };
        const advance = pickWinner(snapshot.bracket, winner);
        if (advance.type === "champion") {
          setPhase({
            kind: "champion",
            photo: advance.photo,
            wins: wins[advance.photo.code] ?? 0,
          });
        } else {
          setPhase({ kind: "play", bracket: advance.bracket, wins });
        }
        setPickedId(null);
        setLocked(false);
      }, 280);
    },
    [locked, phase],
  );

  useEffect(() => {
    if (phase.kind !== "play" || locked) return;
    const pair = currentPair(phase.bracket);
    if (!pair) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") handlePick(pair[0]);
      if (event.key === "ArrowRight") handlePick(pair[1]);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [phase, locked, handlePick]);

  if (phase.kind === "lobby") {
    return <DuelLobby total={duelPhotosCatalog.length} onStart={handleStart} onExit={onExit} />;
  }

  if (phase.kind === "champion") {
    return (
      <ChampionScreen
        photo={phase.photo}
        wins={phase.wins}
        onReplay={handleStart}
        onExit={onExit}
      />
    );
  }

  const pair = currentPair(phase.bracket);
  if (!pair) return null;

  return (
    <DuelArena
      left={pair[0]}
      right={pair[1]}
      round={phase.bracket.round}
      match={matchNumber(phase.bracket)}
      totalMatches={matchesInRound(phase.bracket)}
      stillIn={phase.bracket.winners.length + (phase.bracket.field.length - phase.bracket.pairIndex)}
      bye={phase.bracket.bye}
      pickedId={pickedId}
      onPick={handlePick}
      onExit={onExit}
    />
  );
};

const DuelLobby = ({
  total,
  onStart,
  onExit,
}: {
  total: number;
  onStart: () => void;
  onExit: () => void;
}) => (
  <div className="flex min-h-dvh flex-col bg-[#14110e] text-[#f6f0e6]">
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-xs font-medium tracking-[0.22em] text-[#d4af37] uppercase">
        Mini game
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">
        Đấu ảnh
      </h1>
      <p className="mt-4 max-w-xl text-base leading-7 text-[#f6f0e6]/75">
        {total} ảnh được xáo ngẫu nhiên và xếp thành hai bên. Mỗi lượt chọn một
        tấm. Ảnh thua bị loại, ảnh thắng đi tiếp, cho đến khi còn tấm vô địch.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button
          type="button"
          onClick={onStart}
          className="h-12 rounded-full bg-[#d4af37] px-6 text-base text-[#1a1408] hover:bg-[#e4c25a]"
        >
          <Trophy />
          Bắt đầu
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onExit}
          className="h-12 rounded-full border-white/20 bg-transparent px-5 text-[#f6f0e6] hover:bg-white/10 hover:text-[#f6f0e6]"
        >
          Về danh sách
        </Button>
      </div>
    </div>
  </div>
);

const DuelArena = ({
  left,
  right,
  round,
  match,
  totalMatches,
  stillIn,
  bye,
  pickedId,
  onPick,
  onExit,
}: {
  left: DuelPhoto;
  right: DuelPhoto;
  round: number;
  match: number;
  totalMatches: number;
  stillIn: number;
  bye: DuelPhoto | null;
  pickedId: string | null;
  onPick: (photo: DuelPhoto) => void;
  onExit: () => void;
}) => {
  const handlePickLeft = () => onPick(left);
  const handlePickRight = () => onPick(right);

  return (
    <div className="flex min-h-dvh flex-col bg-[#14110e] text-[#f6f0e6]">
      <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div>
          <p className="text-xs tracking-[0.16em] text-[#d4af37] uppercase">
            Vòng {round}
          </p>
          <p className="text-sm text-[#f6f0e6]/70 tabular-nums">
            Trận {match}/{totalMatches} · còn {stillIn} ảnh
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          onClick={onExit}
          className="h-9 rounded-full text-[#f6f0e6] hover:bg-white/10 hover:text-[#f6f0e6]"
        >
          Dừng
        </Button>
      </header>
      {bye ? (
        <p className="px-4 pb-2 text-center text-xs text-[#f6f0e6]/55 sm:px-6">
          Mã {bye.code} được vào thẳng vòng sau.
        </p>
      ) : null}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 px-3 pb-4 md:grid-cols-[1fr_auto_1fr] md:items-stretch md:px-6">
        <DuelSide
          key={left.id}
          photo={left}
          side="Trái"
          hotkey="←"
          picked={pickedId === left.id}
          dimmed={pickedId !== null && pickedId !== left.id}
          onPick={handlePickLeft}
        />
        <div className="flex items-center justify-center">
          <span className="rounded-full border border-[#d4af37]/50 px-3 py-1 text-xs font-semibold tracking-[0.2em] text-[#d4af37]">
            VS
          </span>
        </div>
        <DuelSide
          key={right.id}
          photo={right}
          side="Phải"
          hotkey="→"
          picked={pickedId === right.id}
          dimmed={pickedId !== null && pickedId !== right.id}
          onPick={handlePickRight}
        />
      </div>
    </div>
  );
};

const DuelSide = ({
  photo,
  side,
  hotkey,
  picked,
  dimmed,
  onPick,
}: {
  photo: DuelPhoto;
  side: string;
  hotkey: string;
  picked: boolean;
  dimmed: boolean;
  onPick: () => void;
}) => {
  const [broken, setBroken] = useState(false);
  const handleError = () => setBroken(true);

  return (
    <button
      type="button"
      onClick={onPick}
      aria-label={`Chọn ảnh ${photo.code} bên ${side}`}
      className={cn(
        "group relative flex h-full min-h-[38vh] cursor-pointer flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#1d1915] text-left transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4af37] md:min-h-0",
        picked && "border-[#d4af37] ring-2 ring-[#d4af37]",
        dimmed && "scale-[0.98] opacity-40",
      )}
      style={{ animation: "duel-in 280ms ease" }}
    >
      {broken ? (
        <span className="flex flex-1 items-center justify-center px-4 text-sm">
          Không tải được ảnh {photo.code}
        </span>
      ) : (
        // Ảnh public trên Drive, trình duyệt tự tải.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoSrc(photo.id, 1400)}
          alt=""
          onError={handleError}
          className="absolute inset-0 size-full object-contain"
        />
      )}
      <span className="relative z-10 m-3 w-fit rounded-full bg-black/70 px-3 py-1 text-sm font-semibold tabular-nums">
        {photo.code}
      </span>
      <span className="relative z-10 mt-auto flex items-end justify-between gap-3 bg-gradient-to-t from-black/80 to-transparent px-4 py-4">
        <span>
          <span className="block text-xs tracking-[0.16em] text-white/70 uppercase">
            {side}
          </span>
          <span className="mt-1 block text-sm">{photo.name}</span>
        </span>
        <span className="hidden rounded-full border border-white/30 px-2 py-1 text-xs text-white/80 sm:inline">
          {hotkey}
        </span>
      </span>
    </button>
  );
};

const ChampionScreen = ({
  photo,
  wins,
  onReplay,
  onExit,
}: {
  photo: DuelPhoto;
  wins: number;
  onReplay: () => void;
  onExit: () => void;
}) => {
  const [broken, setBroken] = useState(false);
  const handleError = () => setBroken(true);

  return (
    <div className="relative flex h-dvh flex-col items-center overflow-hidden bg-[#100e0b] px-4 py-3 text-[#f6f0e6]">
      <Confetti />
      <div
        className="relative z-10 flex h-full w-full max-w-3xl flex-col items-center"
        style={{ animation: "champion-rise 700ms ease" }}
      >
        <Crown
          className="size-8 shrink-0 text-[#d4af37]"
          style={{ animation: "crown-float 2.4s ease-in-out infinite" }}
          aria-hidden
        />
        <p className="mt-1 shrink-0 text-xs font-medium tracking-[0.28em] text-[#d4af37] uppercase">
          Tấm vip nhất
        </p>
        <h1 className="mt-1 shrink-0 text-4xl font-semibold tracking-tight sm:text-5xl">
          Vô địch
        </h1>
        <div
          className="relative mt-3 min-h-0 w-full max-w-md flex-1 overflow-hidden rounded-[2rem] bg-[#1d1915]"
          style={{ animation: "champion-glow 2.2s ease-in-out infinite" }}
        >
          {broken ? (
            <p className="flex size-full items-center justify-center px-6 text-center">
              Không tải được ảnh {photo.code}
            </p>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoSrc(photo.id, 2000)}
              alt={`Ảnh vô địch ${photo.code}`}
              onError={handleError}
              className="size-full object-contain"
            />
          )}
          <span className="absolute top-4 left-4 rounded-full bg-black/70 px-3 py-1 text-sm font-semibold tabular-nums">
            {photo.code}
          </span>
        </div>
        <p className="mt-3 shrink-0 text-sm text-[#f6f0e6]/75">
          {photo.name} · thắng {wins} trận
        </p>
        <div className="mt-3 flex shrink-0 flex-wrap justify-center gap-3 pb-1">
          <Button
            type="button"
            onClick={onReplay}
            className="h-12 rounded-full bg-[#d4af37] px-6 text-[#1a1408] hover:bg-[#e4c25a]"
          >
            <RotateCcw />
            Chơi lại
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onExit}
            className="h-12 rounded-full border-white/20 bg-transparent px-5 text-[#f6f0e6] hover:bg-white/10 hover:text-[#f6f0e6]"
          >
            Về danh sách
          </Button>
        </div>
      </div>
    </div>
  );
};

const Confetti = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const colors = ["#d4af37", "#fff4cc", "#f6f0e6", "#e8b4b8", "#f3d27a"];
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const pieces = Array.from({ length: 120 }, () => ({
      x: Math.random() * window.innerWidth,
      y: -20 - Math.random() * window.innerHeight,
      size: 5 + Math.random() * 7,
      color: colors[Math.floor(Math.random() * colors.length)],
      vy: 1.6 + Math.random() * 2.8,
      vx: -1.4 + Math.random() * 2.8,
      rot: Math.random() * Math.PI,
      vr: -0.08 + Math.random() * 0.16,
    }));

    let frame = 0;
    const draw = () => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      for (const piece of pieces) {
        piece.x += piece.vx;
        piece.y += piece.vy;
        piece.rot += piece.vr;
        if (piece.y > canvas.height + 20) {
          piece.y = -20;
          piece.x = Math.random() * canvas.width;
        }
        context.save();
        context.translate(piece.x, piece.y);
        context.rotate(piece.rot);
        context.fillStyle = piece.color;
        context.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
        context.restore();
      }
      frame = window.requestAnimationFrame(draw);
    };
    frame = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    />
  );
};

"use client";

import { Crown, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  duelPhotosCatalog,
  eliminateSide,
  photosLeft,
  startDuel,
  type DuelMatch,
  type DuelPhoto,
} from "@/lib/duel";
import { photoSrc } from "@/lib/photos";
import { cn } from "@/lib/utils";

type Side = "left" | "right";

export const PhotoDuel = () => {
  const [match, setMatch] = useState<DuelMatch | null>(null);
  const [champion, setChampion] = useState<DuelPhoto | null>(null);
  const [eliminating, setEliminating] = useState<Side | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setMatch(startDuel(duelPhotosCatalog));
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const handleReplay = () => {
    setChampion(null);
    setEliminating(null);
    setMatch(startDuel(duelPhotosCatalog));
  };

  const handleEliminate = useCallback(
    (side: Side) => {
      if (!match || eliminating) return;
      setEliminating(side);
      const snapshot = match;
      window.setTimeout(() => {
        const result = eliminateSide(snapshot, side);
        if (result.type === "champion") {
          setChampion(result.photo);
          setMatch(null);
        } else {
          setMatch(result.match);
        }
        setEliminating(null);
      }, 320);
    },
    [eliminating, match],
  );

  useEffect(() => {
    if (!match) return;
    for (const photo of match.queue.slice(0, 2)) {
      const image = new Image();
      image.src = photoSrc(photo.id, 1400);
    }
  }, [match]);

  useEffect(() => {
    if (!match || eliminating) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") handleEliminate("left");
      if (event.key === "ArrowRight") handleEliminate("right");
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [match, eliminating, handleEliminate]);

  if (champion) {
    return <ChampionScreen photo={champion} onReplay={handleReplay} />;
  }

  return (
    <div className="flex h-dvh flex-col bg-[#14110e] text-[#f6f0e6]">
      <header className="shrink-0 px-4 pt-4 pb-2 text-center sm:pt-6">
        <h1 className="text-4xl leading-none font-semibold tracking-tight sm:text-6xl md:text-7xl">
          Ấn vào tấm bạn <span className="text-[#d4af37]">LOẠI</span>
        </h1>
        <p className="mt-2 text-sm text-[#f6f0e6]/65 tabular-nums">
          {match ? `Còn ${photosLeft(match)} ảnh` : "Đang xáo ảnh…"}
        </p>
      </header>
      {match ? (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 px-3 pb-3 md:grid-cols-[1fr_auto_1fr] md:px-6 md:pb-6">
          <DuelSide
            key={match.left.id}
            photo={match.left}
            side="Trái"
            hotkey="←"
            eliminating={eliminating === "left"}
            onEliminate={() => handleEliminate("left")}
          />
          <div className="flex items-center justify-center">
            <span className="rounded-full border border-[#d4af37]/50 px-3 py-1 text-xs font-semibold tracking-[0.2em] text-[#d4af37]">
              VS
            </span>
          </div>
          <DuelSide
            key={match.right.id}
            photo={match.right}
            side="Phải"
            hotkey="→"
            eliminating={eliminating === "right"}
            onEliminate={() => handleEliminate("right")}
          />
        </div>
      ) : (
        <div className="flex-1" />
      )}
    </div>
  );
};

const DuelSide = ({
  photo,
  side,
  hotkey,
  eliminating,
  onEliminate,
}: {
  photo: DuelPhoto;
  side: string;
  hotkey: string;
  eliminating: boolean;
  onEliminate: () => void;
}) => {
  const [broken, setBroken] = useState(false);
  const handleError = () => setBroken(true);

  return (
    <button
      type="button"
      onClick={onEliminate}
      disabled={eliminating}
      aria-label={`Loại ảnh ${photo.code} bên ${side}`}
      className={cn(
        "group relative flex h-full min-h-[30vh] cursor-pointer flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#1d1915] text-left transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4af37] md:min-h-0",
        eliminating && "scale-95 opacity-0",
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
        <span className="rounded-full bg-[#d4af37] px-3 py-1 text-xs font-semibold text-[#1a1408]">
          Loại <span className="hidden sm:inline">{hotkey}</span>
        </span>
      </span>
    </button>
  );
};

const ChampionScreen = ({
  photo,
  onReplay,
}: {
  photo: DuelPhoto;
  onReplay: () => void;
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
          Tấm không bị loại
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
        <p className="mt-3 shrink-0 text-sm text-[#f6f0e6]/75">{photo.name}</p>
        <Button
          type="button"
          onClick={onReplay}
          className="mt-3 mb-1 h-12 shrink-0 rounded-full bg-[#d4af37] px-6 text-[#1a1408] hover:bg-[#e4c25a]"
        >
          <RotateCcw />
          Chơi lại
        </Button>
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
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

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
      color: colors[Math.floor(Math.random() * colors.length)] ?? "#d4af37",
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

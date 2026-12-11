"use client";

import { useState } from "react";

import { PhotoBoard } from "@/components/photo-board";
import { PhotoDuel } from "@/components/photo-duel";

export const AppHome = () => {
  const [mode, setMode] = useState<"list" | "duel">("list");
  const handlePlay = () => setMode("duel");
  const handleExit = () => setMode("list");

  if (mode === "duel") return <PhotoDuel onExit={handleExit} />;
  return <PhotoBoard onPlay={handlePlay} />;
};

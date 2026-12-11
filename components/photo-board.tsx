"use client";

import { ChevronLeft, ChevronRight, Download, RotateCcw, Trophy, X, ZoomIn } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { photos, photoSrc, type Photo } from "@/lib/photos";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "chon-anh:removed";

type View = "kept" | "removed" | "all";

type Notice = {
  code: string;
  action: "remove" | "restore";
};

const emptyRemoved: string[] = [];
let removedSnapshot = emptyRemoved;

const parseRemoved = (raw: string | null): string[] => {
  if (!raw) return emptyRemoved;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return emptyRemoved;
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return emptyRemoved;
  }
};

const sameCodes = (left: string[], right: string[]): boolean =>
  left.length === right.length && left.every((code, index) => code === right[index]);

const subscribeRemoved = (onChange: () => void) => {
  window.addEventListener("chon-anh-removed", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("chon-anh-removed", onChange);
    window.removeEventListener("storage", onChange);
  };
};

const getRemovedSnapshot = (): string[] => {
  const next = parseRemoved(localStorage.getItem(STORAGE_KEY));
  if (sameCodes(next, removedSnapshot)) return removedSnapshot;
  removedSnapshot = next;
  return removedSnapshot;
};

const getRemovedServerSnapshot = (): string[] => emptyRemoved;

const writeRemoved = (codes: string[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(codes));
  removedSnapshot = codes;
  window.dispatchEvent(new Event("chon-anh-removed"));
};

const viewLabel: Record<View, string> = {
  kept: "Đang giữ",
  removed: "Đã bỏ",
  all: "Tất cả",
};

export const PhotoBoard = ({ onPlay }: { onPlay: () => void }) => {
  const removedList = useSyncExternalStore(
    subscribeRemoved,
    getRemovedSnapshot,
    getRemovedServerSnapshot,
  );
  const removed = useMemo(() => new Set(removedList), [removedList]);
  const [view, setView] = useState<View>("kept");
  const [activeCode, setActiveCode] = useState<string | null>(null);
  const [broken, setBroken] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const keptPhotos = useMemo(
    () => photos.filter((photo) => !removed.has(photo.code)),
    [removed],
  );
  const removedPhotos = useMemo(
    () => photos.filter((photo) => removed.has(photo.code)),
    [removed],
  );
  const visiblePhotos =
    view === "kept" ? keptPhotos : view === "removed" ? removedPhotos : photos;

  const activeIndex = visiblePhotos.findIndex((photo) => photo.code === activeCode);
  const activePhoto = activeIndex >= 0 ? visiblePhotos[activeIndex] : null;

  const updateRemoved = (code: string, shouldRemove: boolean) => {
    const next = new Set(removed);
    if (shouldRemove) next.add(code);
    else next.delete(code);
    writeRemoved([...next]);
    setNotice({ code, action: shouldRemove ? "remove" : "restore" });
  };

  const handleToggle = (code: string) => {
    updateRemoved(code, !removed.has(code));
  };

  const handleUndo = () => {
    if (!notice) return;
    updateRemoved(notice.code, notice.action === "restore");
    setNotice(null);
  };

  const handleRestoreAll = () => {
    writeRemoved([]);
    setNotice(null);
    setView("kept");
  };

  const handleSave = () => {
    const lines = keptPhotos.map((photo) => photo.code);
    const blob = new Blob([`${lines.join("\n")}\n`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "danh-sach-anh.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleOpen = (code: string) => {
    setActiveCode(code);
  };

  const handleClose = () => {
    setActiveCode(null);
  };

  const handleStep = (direction: -1 | 1) => {
    if (activeIndex < 0) return;
    const next = visiblePhotos[activeIndex + direction];
    if (!next) return;
    setActiveCode(next.code);
  };

  const handleLightboxToggle = () => {
    if (!activePhoto) return;
    const willRemove = !removed.has(activePhoto.code);
    const leavingView =
      (view === "kept" && willRemove) || (view === "removed" && !willRemove);
    if (leavingView) {
      const neighbor =
        visiblePhotos[activeIndex + 1] ?? visiblePhotos[activeIndex - 1];
      setActiveCode(neighbor ? neighbor.code : null);
    }
    updateRemoved(activePhoto.code, willRemove);
  };

  return (
    <div className="min-h-full bg-background pb-36">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
                Danh sách đã chọn
              </p>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Chọn ảnh
              </h1>
            </div>
            <p className="text-sm text-muted-foreground tabular-nums">
              Còn{" "}
              <span className="font-semibold text-foreground">
                {keptPhotos.length}
              </span>{" "}
              / {photos.length}
            </p>
          </div>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Bấm vào ảnh để bỏ. Nút{" "}
            <span className="font-medium text-foreground">Lưu danh sách</span>{" "}
            tải về các mã còn lại, mỗi mã một dòng.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(viewLabel) as View[]).map((item) => {
              const count =
                item === "kept"
                  ? keptPhotos.length
                  : item === "removed"
                    ? removedPhotos.length
                    : photos.length;
              const selected = view === item;
              return (
                <Button
                  key={item}
                  type="button"
                  variant={selected ? "default" : "outline"}
                  aria-pressed={selected}
                  onClick={() => setView(item)}
                  className="h-9 rounded-full px-3"
                >
                  {viewLabel[item]}
                  <span className="tabular-nums opacity-80">{count}</span>
                </Button>
              );
            })}
            <Button
              type="button"
              onClick={onPlay}
              className="h-9 rounded-full px-3"
            >
              <Trophy />
              Đấu ảnh
            </Button>
            {removed.size > 0 ? (
              <Button
                type="button"
                variant="ghost"
                onClick={handleRestoreAll}
                className="h-9 rounded-full px-3"
              >
                <RotateCcw />
                Khôi phục tất cả
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        {visiblePhotos.length === 0 ? (
          <EmptyState view={view} onShowKept={() => setView("kept")} />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {visiblePhotos.map((photo, index) => (
              <li key={photo.code}>
                <PhotoCard
                  photo={photo}
                  removed={removed.has(photo.code)}
                  broken={broken.has(photo.code)}
                  eager={index < 6}
                  onToggle={handleToggle}
                  onOpen={handleOpen}
                  onBroken={(code) =>
                    setBroken((current) => new Set(current).add(code))
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </main>

      <Button
        type="button"
        onClick={handleSave}
        aria-label={`Lưu danh sách, còn ${keptPhotos.length} ảnh`}
        className="fixed right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 h-12 rounded-full px-4 text-sm shadow-xl sm:right-4 sm:h-14 sm:px-5 sm:text-base"
      >
        <Download />
        <span className="sm:hidden">Lưu list</span>
        <span className="hidden sm:inline">Lưu danh sách</span>
        <span className="rounded-full bg-primary-foreground/15 px-2 py-0.5 text-sm tabular-nums">
          {keptPhotos.length}
        </span>
      </Button>

      {notice ? (
        <div className="fixed top-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-border bg-card px-4 py-2 text-sm shadow-lg">
          <p>
            {notice.action === "remove" ? "Đã bỏ" : "Đã giữ lại"}{" "}
            <span className="font-semibold tabular-nums">{notice.code}</span>
          </p>
          <Button
            type="button"
            variant="ghost"
            onClick={handleUndo}
            className="h-8 rounded-full px-2"
          >
            Hoàn tác
          </Button>
        </div>
      ) : null}

      {activePhoto ? (
        <Lightbox
          photo={activePhoto}
          removed={removed.has(activePhoto.code)}
          index={activeIndex}
          total={visiblePhotos.length}
          broken={broken.has(activePhoto.code)}
          onClose={handleClose}
          onToggle={handleLightboxToggle}
          onStep={handleStep}
          onBroken={(code) =>
            setBroken((current) => new Set(current).add(code))
          }
        />
      ) : null}
    </div>
  );
};

const EmptyState = ({
  view,
  onShowKept,
}: {
  view: View;
  onShowKept: () => void;
}) => {
  if (view === "removed") {
    return (
      <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
        Chưa bỏ ảnh nào.
      </p>
    );
  }

  return (
    <div className="rounded-2xl border border-dashed border-border px-4 py-10 text-center">
      <p className="text-sm text-muted-foreground">
        Không còn ảnh nào trong danh sách giữ.
      </p>
      <Button
        type="button"
        variant="outline"
        onClick={onShowKept}
        className="mt-4 h-9 rounded-full px-3"
      >
        Xem ảnh đang giữ
      </Button>
    </div>
  );
};

const PhotoCard = ({
  photo,
  removed,
  broken,
  eager,
  onToggle,
  onOpen,
  onBroken,
}: {
  photo: Photo;
  removed: boolean;
  broken: boolean;
  eager: boolean;
  onToggle: (code: string) => void;
  onOpen: (code: string) => void;
  onBroken: (code: string) => void;
}) => {
  const handleToggle = () => onToggle(photo.code);
  const handleOpen = () => onOpen(photo.code);
  const handleError = () => onBroken(photo.code);

  return (
    <article
      className={cn(
        "group overflow-hidden rounded-2xl border border-border bg-card shadow-sm",
        removed && "opacity-70",
      )}
    >
      <div className="relative aspect-[4/5] bg-[#ebe6df]">
        {broken ? (
          <BrokenPhoto photo={photo} />
        ) : (
          // Ảnh public trên Drive, trình duyệt tự tải — không qua máy chủ.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoSrc(photo.id, 1000)}
            alt={`Ảnh ${photo.code}`}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            onError={handleError}
            className="size-full object-contain"
          />
        )}
        <button
          type="button"
          onClick={handleToggle}
          aria-label={
            removed ? `Khôi phục ảnh ${photo.code}` : `Bỏ ảnh ${photo.code}`
          }
          className="absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
        <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white tabular-nums">
          {photo.code}
        </span>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          aria-label={`Xem lớn ảnh ${photo.code}`}
          onClick={handleOpen}
          className="absolute top-2 right-2 z-10 rounded-full bg-white/90 shadow-sm"
        >
          <ZoomIn />
        </Button>
        <span className="pointer-events-none absolute inset-x-2 bottom-2 rounded-full bg-black/65 px-3 py-1 text-center text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
          {removed ? "Bấm để giữ lại" : "Bấm để bỏ"}
        </span>
        {removed ? (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35 text-sm font-medium text-white">
            Đã bỏ
          </span>
        ) : null}
      </div>
      <div className="px-3 py-2.5">
        <p className="text-xs font-medium sm:text-sm">{photo.name}</p>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant={removed ? "secondary" : "outline"}
            onClick={handleToggle}
            className="h-8 rounded-full px-3"
          >
            {removed ? "Giữ" : "Bỏ"}
          </Button>
          <p className="text-xs text-muted-foreground">{photo.folder}</p>
        </div>
      </div>
    </article>
  );
};

const BrokenPhoto = ({ photo }: { photo: Photo }) => (
  <div className="flex size-full flex-col items-center justify-center gap-2 px-4 text-center">
    <p className="text-sm font-medium">Không tải được ảnh {photo.code}</p>
    <a
      href={`https://drive.google.com/file/d/${photo.id}/view`}
      target="_blank"
      rel="noreferrer"
      className="relative z-10 text-xs underline"
    >
      Mở trên Drive
    </a>
  </div>
);

const Lightbox = ({
  photo,
  removed,
  index,
  total,
  broken,
  onClose,
  onToggle,
  onStep,
  onBroken,
}: {
  photo: Photo;
  removed: boolean;
  index: number;
  total: number;
  broken: boolean;
  onClose: () => void;
  onToggle: (code: string) => void;
  onStep: (direction: -1 | 1) => void;
  onBroken: (code: string) => void;
}) => {
  const handleToggle = () => onToggle(photo.code);
  const handlePrevious = () => onStep(-1);
  const handleNext = () => onStep(1);
  const handleError = () => onBroken(photo.code);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") onStep(1);
      if (event.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, onStep]);

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-black/90 text-white">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div>
          <p className="text-lg font-semibold tabular-nums">{photo.code}</p>
          <p className="text-xs text-white/70">
            {photo.name} · {index + 1}/{total}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={removed ? "secondary" : "destructive"}
            onClick={handleToggle}
            className="h-10 rounded-full px-4"
          >
            {removed ? "Giữ lại" : "Bỏ ảnh này"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label="Đóng"
            onClick={onClose}
            className="rounded-full"
          >
            <X />
          </Button>
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6">
        {broken ? (
          <BrokenPhoto photo={photo} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoSrc(photo.id, 2000)}
            alt={`Ảnh ${photo.code}`}
            onError={handleError}
            className="max-h-full max-w-full object-contain"
          />
        )}
        <Button
          type="button"
          variant="secondary"
          size="icon"
          aria-label="Ảnh trước"
          onClick={handlePrevious}
          disabled={index <= 0}
          className="absolute left-3 rounded-full"
        >
          <ChevronLeft />
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          aria-label="Ảnh sau"
          onClick={handleNext}
          disabled={index >= total - 1}
          className="absolute right-3 rounded-full"
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
};

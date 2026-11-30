"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  PanoramaStage,
  ViewerModeControls,
} from "@/components/properties/PanoramaViewport";
import { detectCapabilitySignals } from "@/lib/capability";

let cachedBaseFallback: boolean | null = null;

const PANORAMA_MAP: Record<string, string> = {
  "/images/properties/bathroom.webp": "/images/properties/360/bathroom-360.webp",
  "/images/properties/bedroom.webp": "/images/properties/360/bedroom-360.webp",
  "/images/properties/kitchen.webp": "/images/properties/360/kitchen-360.webp",
  "/images/properties/pool.webp": "/images/properties/360/pool-360.webp",
  "/images/properties/prop-01.webp": "/images/properties/360/prop-01-360.webp",
  "/images/properties/prop-02.webp": "/images/properties/360/prop-02-360.webp",
  "/images/properties/prop-03.webp": "/images/properties/360/prop-03-360.webp",
  "/images/properties/prop-04.webp": "/images/properties/360/prop-04-360.webp",
  "/images/properties/prop-05.webp": "/images/properties/360/prop-05-360.webp",
  "/images/properties/prop-06.webp": "/images/properties/360/prop-06-360.webp",
};

function getPanoramaFallback(contextLost: boolean): boolean {
  if (contextLost) return true;
  if (cachedBaseFallback === null) {
    const sig = detectCapabilitySignals(false);
    cachedBaseFallback = !sig.webgl2;
  }
  return cachedBaseFallback;
}

export interface PropertyLightboxModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  images: string[];
  panoramaImages?: string[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  propertyHref?: string;
}

/**
 * Fullscreen property image lightbox supporting standard Photo view and interactive 360° view.
 */
export function PropertyLightboxModal({
  open,
  onClose,
  title,
  images,
  panoramaImages,
  activeIndex,
  onChangeIndex,
  propertyHref,
}: PropertyLightboxModalProps) {
  const [viewMode, setViewMode] = useState<"photo" | "360">("photo");
  const [lon, setLon] = useState(0);
  const [lat, setLat] = useState(0);
  const [fov, setFov] = useState(75);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  const safeImages = images.length > 0 ? images : ["/images/properties/prop-01.webp"];
  const safeIndex = ((activeIndex % safeImages.length) + safeImages.length) % safeImages.length;
  const flatSrc = safeImages[safeIndex];
  const panoramaSrc =
    panoramaImages?.[safeIndex] ?? PANORAMA_MAP[flatSrc] ?? flatSrc;
  const hasMultiple = safeImages.length > 1;

  const useFallback = useSyncExternalStore(
    () => () => {},
    () => getPanoramaFallback(contextLost),
    () => true
  );

  const resetCamera = useCallback(() => {
    setLon(0);
    setLat(0);
    setFov(75);
    if (stripRef.current) {
      stripRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  }, []);

  const prevImage = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      resetCamera();
      onChangeIndex((safeIndex - 1 + safeImages.length) % safeImages.length);
    },
    [onChangeIndex, resetCamera, safeImages.length, safeIndex]
  );

  const nextImage = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      resetCamera();
      onChangeIndex((safeIndex + 1) % safeImages.length);
    },
    [onChangeIndex, resetCamera, safeImages.length, safeIndex]
  );

  const pan = useCallback((dLon: number, dLat: number) => {
    setLon((v) => v + dLon);
    setLat((v) => Math.max(-85, Math.min(85, v + dLat)));
    if (stripRef.current) {
      stripRef.current.scrollBy({ left: dLon * 4, behavior: "smooth" });
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (viewMode === "360") {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          pan(-15, 0);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          pan(15, 0);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          pan(0, 10);
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          pan(0, -10);
        }
      } else if (hasMultiple) {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          prevImage();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          nextImage();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, viewMode, hasMultiple, onClose, pan, prevImage, nextImage]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (viewMode === "360") return;
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (viewMode === "360" || touchStartX.current === null || !hasMultiple) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta > 0) {
      prevImage();
    } else {
      nextImage();
    }
  };

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} photo gallery`}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-basalt/90 p-2 backdrop-blur-sm sm:p-5"
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="relative flex h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-ivory/15 bg-basalt text-ivory shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
      {/* Top header bar (compact floating HUD overlay in 360° mode) */}
      <div
        className={[
          "z-20 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 sm:px-5 sm:py-3.5",
          viewMode === "360"
            ? "pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-basalt/85 via-basalt/45 to-transparent"
            : "relative shrink-0 border-b border-ivory/10",
        ].join(" ")}
      >
        <div className="pointer-events-auto min-w-0">
          <p className="truncate font-display text-base text-ivory sm:text-xl">
            {title}
          </p>
          {hasMultiple && (
            <p className="text-[11px] text-ivory/75 sm:text-xs">
              Photo {safeIndex + 1} of {safeImages.length}
            </p>
          )}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          <ViewerModeControls
            is3D={viewMode === "360"}
            label3D="360°"
            autoOrbit={autoOrbit}
            onSelectPhoto={() => setViewMode("photo")}
            onSelect3D={() => {
              resetCamera();
              setViewMode("360");
            }}
            onToggleAutoOrbit={() => setAutoOrbit((v) => !v)}
          />

          {propertyHref && (
            <Link
              href={propertyHref}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-ember px-3 text-xs font-medium text-basalt sm:px-3.5"
            >
              <span>View property</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-full border border-ivory/20 bg-basalt/80 text-ivory backdrop-blur-sm hover:border-ember"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main viewport stage */}
      <div
        className={[
          "flex min-h-0 w-full items-center justify-center overflow-hidden",
          viewMode === "360" ? "absolute inset-0" : "relative flex-1",
        ].join(" ")}
        onClick={(e) => e.stopPropagation()}
      >
        {viewMode === "photo" ? (
          <div className="relative flex h-full w-full items-center justify-center gap-3 px-2 py-3 sm:px-6 sm:py-5">
            {hasMultiple && (
              <button
                type="button"
                onClick={prevImage}
                aria-label="Previous image"
                className="absolute top-1/2 left-3 z-20 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full border border-ivory/20 bg-basalt/70 text-ivory backdrop-blur-sm hover:border-ember sm:static sm:shrink-0 sm:translate-y-0 sm:bg-basalt/80"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            )}

            <div className="relative h-full min-h-0 w-full min-w-0 flex-1 overflow-hidden">
              <Image
                src={flatSrc}
                alt={`${title} — full view ${safeIndex + 1}`}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>

            {hasMultiple && (
              <button
                type="button"
                onClick={nextImage}
                aria-label="Next image"
                className="absolute top-1/2 right-3 z-20 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full border border-ivory/20 bg-basalt/70 text-ivory backdrop-blur-sm hover:border-ember sm:static sm:shrink-0 sm:translate-y-0 sm:bg-basalt/80"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        ) : (
          <div className="h-full w-full">
            <PanoramaStage
              src={panoramaSrc}
              lon={lon}
              lat={lat}
              fov={fov}
              autoOrbit={autoOrbit}
              isDragging={isDragging}
              ariaLabel={`360 degree view of ${title}`}
              useFallback={useFallback}
              onDragStart={() => setIsDragging(true)}
              onDragMove={(dx, dy) => {
                setLon((v) => v - dx * 0.25);
                setLat((v) => Math.max(-85, Math.min(85, v + dy * 0.25)));
              }}
              onDragEnd={() => setIsDragging(false)}
              onZoomDelta={(d) => setFov((v) => Math.max(35, Math.min(90, v + d)))}
              onContextLost={() => setContextLost(true)}
              fallbackContent={
                <div
                  ref={stripRef}
                  className="flex h-full w-full items-center justify-center overflow-hidden"
                >
                  <div
                    className="relative h-[180%] w-[180%] transition-transform duration-150 ease-out"
                    style={{
                      transform: `scale(${Math.max(1, 65 / fov)}) translate(${-((lon % 360) * 0.15)}%, ${lat * 0.35}%)`,
                    }}
                  >
                    <Image
                      src={panoramaSrc}
                      alt={`${title} panoramic view`}
                      fill
                      sizes="180vw"
                      className="object-cover"
                    />
                  </div>
                </div>
              }
            />
          </div>
        )}
      </div>

      {/* Bottom 360° controls bar (floating HUD overlay) */}
      {viewMode === "360" && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-center justify-center gap-2 bg-gradient-to-t from-basalt/85 via-basalt/45 to-transparent px-4 py-3 sm:justify-between sm:px-6 sm:py-4"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="pointer-events-auto hidden text-xs text-ivory/80 md:block">
            {useFallback
              ? "Lightweight panorama strip · Drag or use arrow keys"
              : "360° view · Drag or use arrow keys to look around"}
          </p>

          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            <button
              type="button"
              aria-pressed={autoOrbit}
              onClick={() => setAutoOrbit((v) => !v)}
              className={[
                "inline-flex min-h-[36px] items-center rounded-full px-3 text-xs font-medium transition-colors sm:min-h-[40px]",
                autoOrbit
                  ? "bg-ivory text-basalt"
                  : "border border-ivory/20 bg-basalt/60 text-ivory hover:border-ember",
              ].join(" ")}
            >
              <span>{autoOrbit ? "Auto Orbit: On" : "Auto Orbit: Off"}</span>
            </button>
            <button
              type="button"
              onClick={() => pan(-20, 0)}
              aria-label="Pan left"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-ivory/20 bg-basalt/60 text-ivory hover:border-ember sm:min-h-[40px] sm:min-w-[40px]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => pan(0, 15)}
              aria-label="Look up"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-ivory/20 bg-basalt/60 text-ivory hover:border-ember sm:min-h-[40px] sm:min-w-[40px]"
            >
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => pan(0, -15)}
              aria-label="Look down"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-ivory/20 bg-basalt/60 text-ivory hover:border-ember sm:min-h-[40px] sm:min-w-[40px]"
            >
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => pan(20, 0)}
              aria-label="Pan right"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-ivory/20 bg-basalt/60 text-ivory hover:border-ember sm:min-h-[40px] sm:min-w-[40px]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setFov((f) => Math.max(40, f - 10))}
              aria-label="Zoom in"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-ivory/20 bg-basalt/60 text-ivory hover:border-ember sm:min-h-[40px] sm:min-w-[40px]"
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setFov((f) => Math.min(95, f + 10))}
              aria-label="Zoom out"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-ivory/20 bg-basalt/60 text-ivory hover:border-ember sm:min-h-[40px] sm:min-w-[40px]"
            >
              <ZoomOut className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={resetCamera}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-ivory/20 bg-basalt/60 px-3 text-xs font-medium text-ivory hover:border-ember sm:min-h-[40px]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      )}
      </div>
    </div>,
    document.body
  );
}

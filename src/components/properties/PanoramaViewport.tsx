"use client";

import dynamic from "next/dynamic";
import { useRef, type ReactNode } from "react";
import { Compass, Image as ImageIcon } from "lucide-react";

const Panorama3D = dynamic(
  () =>
    import("@/components/properties/Panorama3D").then((m) => m.Panorama3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center text-sm text-stone">
        Loading 360° environment…
      </div>
    ),
  }
);

interface ViewerModeControlsProps {
  is3D: boolean;
  label3D?: string;
  autoOrbit: boolean;
  onSelectPhoto: () => void;
  onSelect3D: () => void;
  onToggleAutoOrbit: () => void;
}

/**
 * Shared Photo / 360° mode switcher and Auto Orbit toggle for property lightboxes.
 */
export function ViewerModeControls({
  is3D,
  label3D = "360° view",
  autoOrbit,
  onSelectPhoto,
  onSelect3D,
  onToggleAutoOrbit,
}: ViewerModeControlsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="group"
        aria-label="Viewer mode"
        className="inline-flex items-center rounded-full border border-ivory/20 bg-basalt/80 p-0.5"
      >
        <button
          type="button"
          aria-pressed={!is3D}
          onClick={onSelectPhoto}
          className={[
            "inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-[44px] sm:text-sm",
            !is3D
              ? "bg-ember text-basalt"
              : "text-ivory/80 hover:text-ivory",
          ].join(" ")}
        >
          <ImageIcon className="h-4 w-4" aria-hidden="true" />
          <span>Photo view</span>
        </button>
        <button
          type="button"
          aria-pressed={is3D}
          onClick={onSelect3D}
          className={[
            "inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-[44px] sm:text-sm",
            is3D
              ? "bg-ember text-basalt"
              : "text-ivory/80 hover:text-ivory",
          ].join(" ")}
        >
          <Compass className="h-4 w-4" aria-hidden="true" />
          <span>{label3D}</span>
        </button>
      </div>

      {is3D && (
        <button
          type="button"
          aria-pressed={autoOrbit}
          onClick={onToggleAutoOrbit}
          className={[
            "inline-flex min-h-[40px] min-w-[44px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors sm:min-h-[44px] sm:text-sm",
            autoOrbit
              ? "bg-ivory text-basalt"
              : "border border-ivory/25 text-ivory hover:border-ember",
          ].join(" ")}
        >
          <span>{autoOrbit ? "Auto Orbit: On" : "Auto Orbit: Off"}</span>
        </button>
      )}
    </div>
  );
}

interface PanoramaStageProps {
  src: string;
  lon: number;
  lat: number;
  fov: number;
  autoOrbit: boolean;
  isDragging: boolean;
  ariaLabel: string;
  useFallback?: boolean;
  fallbackContent?: ReactNode;
  onDragStart: () => void;
  onDragMove: (dx: number, dy: number) => void;
  onDragEnd: () => void;
  onZoomDelta: (deltaFov: number) => void;
  onContextLost: () => void;
  className?: string;
}

/**
 * Interactive 360° spherical panorama stage with pointer-capture drag and wheel zoom.
 */
export function PanoramaStage({
  src,
  lon,
  lat,
  fov,
  autoOrbit,
  isDragging,
  ariaLabel,
  useFallback = false,
  fallbackContent,
  onDragStart,
  onDragMove,
  onDragEnd,
  onZoomDelta,
  onContextLost,
  className = "h-full w-full",
}: PanoramaStageProps) {
  const draggingRef = useRef<{ x: number; y: number } | null>(null);

  const endDrag = (el: HTMLDivElement, pointerId: number) => {
    draggingRef.current = null;
    onDragEnd();
    try {
      if (el.hasPointerCapture(pointerId)) {
        el.releasePointerCapture(pointerId);
      }
    } catch {
      // Ignore synthetic pointer events
    }
  };

  return (
    <div
      className={[
        "relative touch-none select-none overflow-hidden cursor-grab active:cursor-grabbing",
        className,
      ].join(" ")}
      onPointerDown={(e) => {
        draggingRef.current = { x: e.clientX, y: e.clientY };
        onDragStart();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic pointer events
        }
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        const dx = e.clientX - draggingRef.current.x;
        const dy = e.clientY - draggingRef.current.y;
        draggingRef.current = { x: e.clientX, y: e.clientY };
        onDragMove(dx, dy);
      }}
      onPointerUp={(e) => endDrag(e.currentTarget, e.pointerId)}
      onPointerCancel={(e) => endDrag(e.currentTarget, e.pointerId)}
      onWheel={(e) => {
        e.preventDefault();
        onZoomDelta(e.deltaY * 0.04);
      }}
    >
      {useFallback && fallbackContent ? (
        fallbackContent
      ) : (
        <Panorama3D
          src={src}
          lon={lon}
          lat={lat}
          fov={fov}
          autoOrbit={autoOrbit}
          isDragging={isDragging}
          ariaLabel={ariaLabel}
          onContextLost={onContextLost}
        />
      )}
    </div>
  );
}

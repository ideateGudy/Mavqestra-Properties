"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Compass, Expand, X } from "lucide-react";
import type { PropertyGallerySection } from "@/types";
import { PropertyLightboxModal } from "@/components/properties/PropertyLightboxModal";

interface PropertyGalleryProps {
  images: string[];
  sections?: PropertyGallerySection[];
  title: string;
}

export function PropertyGallery({
  images,
  sections = [],
  title,
}: PropertyGalleryProps) {
  const safeImages = useMemo(
    () => (images.length > 0 ? images : ["/images/properties/prop-01.webp"]),
    [images]
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<string[]>(safeImages);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const allSectionImages = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const s of sections) {
      for (const img of s.images) {
        if (!seen.has(img)) {
          seen.add(img);
          list.push(img);
        }
      }
    }
    return list.length > 0 ? list : safeImages;
  }, [sections, safeImages]);

  const visibleSections = useMemo(() => {
    if (selectedCategory === "All") return sections;
    return sections.filter((s) => s.label === selectedCategory);
  }, [sections, selectedCategory]);

  const openMainLightbox = (idx: number) => {
    setLightboxImages(safeImages);
    setActiveIndex(idx);
    setLightboxOpen(true);
  };

  const openSectionImageInLightbox = (src: string) => {
    const idx = allSectionImages.indexOf(src);
    setLightboxImages(allSectionImages);
    setActiveIndex(idx >= 0 ? idx : 0);
    setExploreOpen(false);
    setLightboxOpen(true);
  };

  useEffect(() => {
    if (!exploreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExploreOpen(false);
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [exploreOpen]);

  return (
    <div className="space-y-4">
      {/* Mobile swipeable gallery */}
      <div className="space-y-3 md:hidden">
        <div className="-mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2">
          {safeImages.map((src, idx) => (
            <button
              key={`${src}-${idx}`}
              type="button"
              onClick={() => openMainLightbox(idx)}
              className="relative aspect-[4/3] w-[88vw] shrink-0 snap-center overflow-hidden rounded-[20px] bg-graphite"
            >
              <Image
                src={src}
                alt={`${title} — image ${idx + 1}`}
                fill
                sizes="88vw"
                className="object-cover"
              />
            </button>
          ))}
        </div>

        {sections.length > 0 && (
          <button
            type="button"
            onClick={() => setExploreOpen(true)}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-ember px-5 text-sm font-medium text-basalt"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Explore property spaces ({allSectionImages.length})</span>
          </button>
        )}
      </div>

      {/* Desktop primary frame + Explore & Lightbox triggers */}
      <div className="hidden md:block">
        <div className="group relative aspect-[16/9] w-full overflow-hidden rounded-[28px] bg-graphite">
          <Image
            src={safeImages[activeIndex % safeImages.length]}
            alt={`${title} — image ${(activeIndex % safeImages.length) + 1}`}
            fill
            priority
            sizes="(max-width: 1280px) 92vw, 1200px"
            className="object-cover"
          />
          <div className="absolute right-5 bottom-5 flex items-center gap-3">
            {sections.length > 0 && (
              <button
                type="button"
                onClick={() => setExploreOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-ember px-5 text-xs font-medium text-basalt shadow-md transition-transform duration-200 hover:-translate-y-0.5"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Explore property</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openMainLightbox(activeIndex % safeImages.length)}
              aria-label="Open full-screen image viewer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-ivory/25 bg-basalt/70 px-4 text-xs font-medium text-ivory backdrop-blur-md transition-colors hover:border-ember hover:text-ember"
            >
              <Expand className="h-4 w-4" aria-hidden="true" />
              <span>View gallery ({safeImages.length})</span>
            </button>
          </div>
        </div>

        {safeImages.length > 1 && (
          <div className="mt-4 flex gap-3">
            {safeImages.map((src, idx) => (
              <button
                key={`${src}-thumb-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Show image ${idx + 1}`}
                aria-current={idx === activeIndex ? "true" : undefined}
                className={`relative aspect-[16/10] w-28 overflow-hidden rounded-xl border-2 transition-opacity ${
                  idx === activeIndex
                    ? "border-ember opacity-100"
                    : "border-transparent opacity-65 hover:opacity-100"
                }`}
              >
                <Image
                  src={src}
                  alt={`${title} thumbnail ${idx + 1}`}
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Explore Property Modal (categorized sections: Exterior, Living, Bedrooms, Bathrooms, Kitchen) */}
      {exploreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="explore-property-title"
          className="fixed inset-0 z-[90] flex flex-col bg-surface text-ink"
          onClick={() => setExploreOpen(false)}
        >
          <div
            className="flex h-full w-full flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 border-b border-border px-4 py-4 sm:px-8 sm:py-5">
              <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-[0.2em] text-dusk-ink">
                    Property Tour
                  </p>
                  <h2
                    id="explore-property-title"
                    className="truncate font-display text-2xl tracking-tight text-ink sm:text-3xl"
                  >
                    {title}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setExploreOpen(false)}
                  aria-label="Close property tour"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-border text-ink hover:border-ink"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Category filter tabs */}
            <div className="shrink-0 border-b border-border px-4 pt-3.5 pb-1 sm:px-8 sm:py-3.5">
              <div className="mx-auto flex w-full max-w-7xl gap-2 overflow-x-auto pb-2.5 sm:pb-0">
                {["All", ...sections.map((s) => s.label)].map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`min-h-[38px] shrink-0 rounded-full border px-4 text-xs font-medium transition-colors ${
                        active
                          ? "border-ember bg-ember text-basalt"
                          : "border-border bg-surface-elevated text-ink hover:border-ink"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grouped photo sections */}
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
              <div className="mx-auto w-full max-w-7xl space-y-10">
                {visibleSections.map((section) => (
                  <section key={section.label} className="space-y-4">
                    <div className="flex items-baseline justify-between border-b border-border pb-2">
                      <h3 className="font-display text-2xl tracking-tight text-ink">
                        {section.label}
                      </h3>
                      <span className="text-xs text-stone">
                        {section.images.length}{" "}
                        {section.images.length === 1 ? "photo" : "photos"}
                      </span>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {section.images.map((src, idx) => (
                        <button
                          key={`${section.label}-${src}-${idx}`}
                          type="button"
                          onClick={() => openSectionImageInLightbox(src)}
                          className="group relative aspect-[16/10] w-full cursor-zoom-in overflow-hidden rounded-[20px] border border-border bg-graphite text-left"
                        >
                          <Image
                            src={src}
                            alt={`${title} — ${section.label} ${idx + 1}`}
                            fill
                            sizes="(max-width: 640px) 94vw, (max-width: 1024px) 46vw, 31vw"
                            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                          />
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox modal with Photo / 360° view toggle */}
      <PropertyLightboxModal
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={title}
        images={lightboxImages}
        activeIndex={activeIndex}
        onChangeIndex={setActiveIndex}
      />
    </div>
  );
}

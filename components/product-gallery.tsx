"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import type { ProductImage } from "./site-data";
import { useModalDismiss } from "./use-modal-dismiss";

interface ProductGalleryProps {
  images: ProductImage[];
  title: string;
}

const isVideo = (item: ProductImage) => item.kind === "video";

export function ProductGallery({ images, title }: ProductGalleryProps) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const activeImage = images[selectedImage] ?? images[0];

  const zoomableIndices = useMemo(
    () => images.reduce<number[]>((acc, item, index) => {
      if (!isVideo(item)) {
        acc.push(index);
      }
      return acc;
    }, []),
    [images],
  );

  // Reset the play overlay whenever a different gallery item is selected.
  useEffect(() => {
    setIsPlaying(false);
  }, [selectedImage]);

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
  }, []);

  useModalDismiss(lightboxOpen, closeLightbox);

  const stepLightbox = useCallback(
    (delta: number) => {
      if (zoomableIndices.length <= 1) {
        return;
      }

      const currentPos = zoomableIndices.indexOf(selectedImage);
      const basePos = currentPos === -1 ? 0 : currentPos;
      const nextPos = (basePos + delta + zoomableIndices.length) % zoomableIndices.length;
      setSelectedImage(zoomableIndices[nextPos]);
    },
    [selectedImage, zoomableIndices],
  );

  useEffect(() => {
    if (!lightboxOpen) {
      return;
    }

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        stepLightbox(1);
      } else if (event.key === "ArrowLeft") {
        stepLightbox(-1);
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxOpen, stepLightbox]);

  if (!activeImage) {
    return null;
  }

  const startVideo = () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    void video.play().catch(() => {
      /* ผู้ใช้ยังกดเล่นจากปุ่มควบคุมของวิดีโอได้ */
    });
  };

  const openLightbox = () => {
    if (!isVideo(activeImage)) {
      setLightboxOpen(true);
    }
  };

  const currentZoomPosition = zoomableIndices.indexOf(selectedImage);

  return (
    <div className="lg:col-span-7 flex flex-col gap-stack-sm relative">
      <div
        className="w-full bg-surface-container-low aspect-[4/3] sm:aspect-square md:aspect-[4/5] lg:aspect-square flex items-center justify-center overflow-hidden border border-transparent hover:border-outline-variant transition-colors duration-500 group relative"
      >
        {isVideo(activeImage) ? (
          <>
            <video
              key={activeImage.src}
              ref={videoRef}
              className="h-full w-full object-contain p-4"
              controls
              playsInline
              preload="metadata"
              poster={activeImage.poster}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
            >
              <source src={activeImage.src} type="video/mp4" />
            </video>
            {isPlaying ? null : (
              <button
                type="button"
                aria-label={`เล่นวิดีโอ ${title}`}
                onClick={startVideo}
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-dim/35 text-on-surface transition-colors hover:bg-surface-dim/20"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-dim/80 text-on-surface">
                  <Icon name="play-circle" size={40} />
                </span>
                <span className="font-label-caps text-label-caps">เล่นวิดีโอ</span>
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            aria-label={`ขยายภาพ ${title}: ${activeImage.alt}`}
            onClick={openLightbox}
            className="relative h-full w-full cursor-zoom-in text-left"
          >
            <Image
              priority
              fill
              className="object-contain w-full h-full p-4 group-hover:scale-105 transition-transform duration-700 ease-out"
              sizes="(min-width: 1024px) 58vw, 100vw"
              src={activeImage.src}
              alt={`${title}: ${activeImage.alt}`}
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
            <span className="absolute bottom-4 right-4 flex items-center gap-2 bg-surface-dim/85 text-on-surface px-3 py-2 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100 transition-opacity duration-300">
              <Icon name="search" size={16} />
              <span className="font-label-caps text-label-caps">ขยายภาพ</span>
            </span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-5 gap-stack-sm" aria-label="เลือกรูปภาพและวิดีโอสินค้า">
        {images.map((image, index) => (
          <button
            key={image.id}
            aria-label={`${isVideo(image) ? "ดูวิดีโอที่" : "ดูรูปที่"} ${index + 1}`}
            aria-pressed={selectedImage === index}
            className={`relative bg-surface-container-low aspect-square border ${selectedImage === index ? "border-primary" : "border-transparent hover:border-outline-variant"} cursor-pointer overflow-hidden group`}
            onClick={() => setSelectedImage(index)}
            type="button"
          >
            <Image
              priority={index === 0}
              fill
              className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
              sizes="(min-width: 1024px) 12vw, 20vw"
              src={isVideo(image) ? image.poster ?? image.src : image.src}
              alt={image.alt}
            />
            {isVideo(image) ? (
              <span className="absolute inset-0 flex items-center justify-center bg-surface-dim/30 text-on-surface">
                <Icon name="play-circle" size={26} />
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {lightboxOpen && !isVideo(activeImage) ? (
        <div
          aria-label={`ภาพขยาย ${title}`}
          aria-modal="true"
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-black/90 p-4 md:p-8"
          onClick={closeLightbox}
          role="dialog"
        >
          <div className="flex w-full max-w-5xl items-center justify-between gap-4 pb-3" onClick={(event) => event.stopPropagation()}>
            <p className="font-label-caps text-label-caps text-on-surface-variant">
              {zoomableIndices.length > 1 && currentZoomPosition >= 0
                ? `${currentZoomPosition + 1} / ${zoomableIndices.length} · `
                : ""}
              {activeImage.alt}
            </p>
            <button
              aria-label="ปิดภาพขยาย"
              className="flex h-11 w-11 shrink-0 items-center justify-center border border-outline-variant bg-surface-container-lowest text-on-surface transition-colors hover:border-primary hover:text-primary"
              onClick={closeLightbox}
              type="button"
            >
              <Icon name="close" />
            </button>
          </div>

          <div
            className="relative flex h-[75vh] w-full max-w-5xl items-center justify-center border border-outline-variant bg-surface-container-lowest"
            onClick={(event) => event.stopPropagation()}
          >
            <Image
              fill
              className="object-contain p-3 md:p-6"
              sizes="100vw"
              src={activeImage.src}
              alt={`${title}: ${activeImage.alt}`}
            />
            {zoomableIndices.length > 1 ? (
              <>
                <button
                  aria-label="ภาพก่อนหน้า"
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center border border-outline-variant bg-surface-dim/85 text-on-surface transition-colors hover:border-primary hover:text-primary"
                  onClick={() => stepLightbox(-1)}
                  type="button"
                >
                  <Icon name="chevron-right" className="rotate-180" size={20} />
                </button>
                <button
                  aria-label="ภาพถัดไป"
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center border border-outline-variant bg-surface-dim/85 text-on-surface transition-colors hover:border-primary hover:text-primary"
                  onClick={() => stepLightbox(1)}
                  type="button"
                >
                  <Icon name="chevron-right" size={20} />
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import { useState } from "react";
import { Icon } from "./icons";
import { shopContact } from "./site-data";

export function ShopMap() {
  const [interactive, setInteractive] = useState(false);

  return (
    <div className="relative mt-5 border border-outline-variant bg-surface-container">
      <iframe
        className={`block h-[18rem] w-full sm:h-64 ${interactive ? "" : "pointer-events-none"}`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        src={shopContact.mapEmbedUrl}
        title={`แผนที่ร้าน KORN & COINS ${shopContact.addressPlace}`}
      />

      {interactive ? (
        <button
          className="absolute right-3 top-3 inline-flex min-h-11 items-center gap-1.5 border border-outline-variant bg-surface-container-lowest/95 px-3 text-xs font-medium text-on-surface transition-colors hover:border-primary hover:text-primary"
          onClick={() => setInteractive(false)}
          type="button"
        >
          <Icon name="close" size={14} /> ล็อกแผนที่
        </button>
      ) : (
        <button
          aria-label="เปิดให้เลื่อนแผนที่ในหน้านี้"
          className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-surface/55 text-on-surface transition-colors hover:bg-surface/35"
          onClick={() => setInteractive(true)}
          type="button"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-primary">
            <Icon name="map-pin" size={19} />
          </span>
          <span className="bg-surface-container-lowest/95 px-3 py-1 text-xs font-medium text-on-surface">
            แตะเพื่อเลื่อนแผนที่
          </span>
        </button>
      )}

      <a
        className="absolute inset-x-3 bottom-3 inline-flex min-h-11 items-center justify-center gap-2 bg-primary px-4 text-xs font-medium text-on-primary transition-colors hover:bg-primary-container sm:inset-x-auto sm:left-3"
        href={shopContact.mapDirectionsUrl}
        rel="noreferrer"
        target="_blank"
      >
        <Icon name="map-pin" size={15} /> นำทางไปที่ร้าน
      </a>
    </div>
  );
}

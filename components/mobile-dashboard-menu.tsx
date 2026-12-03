"use client";

import Image from "next/image";
import { useState } from "react";
import { Icon, type IconName } from "./icons";

export type AdminSection = "overview" | "add-item" | "inventory" | "sales" | "settings";

const items: Array<{ label: string; section: AdminSection; icon: IconName }> = [
  { label: "ภาพรวม", section: "overview", icon: "dashboard" },
  { label: "เพิ่มรายการใหม่", section: "add-item", icon: "add-circle" },
  { label: "รายการสินค้า", section: "inventory", icon: "inventory" },
  { label: "การขาย", section: "sales", icon: "receipt" },
  { label: "ตั้งค่า", section: "settings", icon: "settings" },
];

interface MobileDashboardMenuProps {
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
}

export function MobileDashboardMenu({ activeSection, onSelectSection }: MobileDashboardMenuProps) {
  const [open, setOpen] = useState(false);

  const handleSelect = (section: AdminSection) => {
    onSelectSection(section);
    setOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 flex items-center justify-between border-b border-outline-variant bg-surface-container-low px-gutter py-3 md:hidden">
      <div className="flex items-center gap-2.5">
        <span className="relative h-8 w-8 overflow-hidden rounded-full border border-outline-variant bg-surface-dim shrink-0">
          <Image fill sizes="32px" className="object-cover" src="/images/brand-logo.jpg" alt="ตรา KORN & COINS" />
        </span>
        <h1 className="font-latin-serif text-xl font-semibold tracking-[0.04em] text-on-surface">KORN &amp; COINS</h1>
      </div>
      <button
        aria-expanded={open}
        aria-label={open ? "ปิดเมนู" : "เปิดเมนู"}
        className="-mr-2 flex h-11 w-11 items-center justify-center text-on-surface transition-colors hover:text-primary"
        onClick={() => setOpen((currentOpen) => !currentOpen)}
        type="button"
      >
        <Icon name={open ? "close" : "menu"} />
      </button>
      {open ? (
        <nav aria-label="เมนูผู้ดูแลมือถือ" className="absolute left-0 right-0 top-full border-b border-outline-variant bg-surface-container-lowest p-gutter">
          <div className="divide-y divide-outline-variant/60">
            {items.map((item) => {
              const isActive = activeSection === item.section;

              return (
                <button
                  key={item.section}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-h-11 w-full items-center gap-3 py-2 text-left font-body-md text-sm transition-colors ${
                    isActive ? "font-semibold text-primary" : "text-on-surface-variant hover:text-primary"
                  }`}
                  onClick={() => handleSelect(item.section)}
                  type="button"
                >
                  <Icon name={item.icon} size={18} className={isActive ? "text-primary" : undefined} />
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      ) : null}
    </header>
  );
}

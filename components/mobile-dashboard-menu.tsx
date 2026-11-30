"use client";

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
    <header className="md:hidden flex justify-between items-center px-gutter py-3 border-b border-outline-variant bg-surface-container-low sticky top-0 z-50">
      <h1 className="font-display-lg-mobile text-headline-md text-primary tracking-tight">KORN &amp; COINS</h1>
      <button
        aria-expanded={open}
        aria-label={open ? "ปิดเมนู" : "เปิดเมนู"}
        className="-mr-2 flex h-11 w-11 items-center justify-center text-on-surface hover:text-primary"
        onClick={() => setOpen((currentOpen) => !currentOpen)}
        type="button"
      >
        <Icon name={open ? "close" : "menu"} />
      </button>
      {open ? (
        <nav aria-label="เมนูผู้ดูแลมือถือ" className="absolute top-full left-0 right-0 bg-surface-container-lowest border-b border-outline-variant p-gutter shadow-lg">
          <div className="divide-y divide-outline-variant/40">
            {items.map((item) => {
              const isActive = activeSection === item.section;

              return (
                <button
                  key={item.section}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-h-11 w-full items-center gap-3 py-2 text-left font-body-md text-body-md transition-colors ${
                    isActive ? "font-semibold text-primary" : "text-on-surface-variant hover:text-primary"
                  }`}
                  onClick={() => handleSelect(item.section)}
                  type="button"
                >
                  <Icon name={item.icon} size={20} className={isActive ? "text-primary" : undefined} />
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

"use client";

import Link, { useLinkStatus } from "next/link";

interface CatalogFilterProps {
  href: string;
  label: string;
  active: boolean;
  count?: number;
}

/**
 * แถบหมวดหมู่สไตล์เส้นขีดล่าง (Editorial Underline Tabs)
 * ใช้เส้นสีแดงกำมะหยี่ใต้รายการที่เลือก แทนปุ่มกรอบสี่เหลี่ยมแข็งๆ
 */
export function CatalogFilter({ href, label, active, count }: CatalogFilterProps) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={`-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-1 pb-2.5 pt-2 font-body-md text-sm transition-colors ${
        active
          ? "border-primary font-semibold text-primary"
          : "border-transparent text-on-surface-variant hover:border-outline hover:text-on-surface"
      }`}
      href={href}
    >
      <CatalogFilterLabel active={active} count={count} label={label} />
    </Link>
  );
}

function CatalogFilterLabel({ label, active, count }: { label: string; active: boolean; count?: number }) {
  const { pending } = useLinkStatus();

  return (
    <>
      <span>{label}</span>
      {count !== undefined ? (
        <span className={`text-xs tabular-nums ${active ? "text-primary/80" : "text-ink-faint"}`}>
          ({count})
        </span>
      ) : null}
      {pending ? (
        <span
          aria-label="กำลังโหลด"
          className="inline-block h-3 w-3 shrink-0 animate-spin rounded-full border border-primary border-t-transparent"
          role="status"
        />
      ) : null}
    </>
  );
}

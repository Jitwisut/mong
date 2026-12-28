"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icons";

interface DashboardActionsProps {
  title?: string;
  description?: string;
  showListingActions?: boolean;
  isSubmitting?: boolean;
  isUploading?: boolean;
  databaseConfigured?: boolean;
  publishLabel?: string;
  onPublish?: () => void;
  onAddNew?: () => void;
}

export function DashboardActions({
  title = "ลงรายการใหม่",
  description,
  showListingActions = true,
  isSubmitting = false,
  isUploading = false,
  databaseConfigured = true,
  publishLabel = "ลงสินค้าบนเว็บ",
  onPublish,
  onAddNew,
}: DashboardActionsProps) {
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    setStatus(null);
  }, [title]);

  const publishListing = () => {
    if (isSubmitting || isUploading || !databaseConfigured) {
      return;
    }

    onPublish?.();
  };

  const logout = async () => {
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      window.location.replace("/");
    } catch {
      setStatus("ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง");
    }
  };

  const publishDisabled = isSubmitting || isUploading || !databaseConfigured;
  const buttonLabel = isSubmitting
    ? "กำลังบันทึก..."
    : isUploading
      ? "กำลังอัปโหลดรูป..."
      : publishLabel;

  return (
    <div className="static z-40 flex flex-shrink-0 flex-col items-start gap-3 border-b border-outline-variant bg-surface-container-lowest px-gutter py-4 sm:flex-row sm:items-center sm:justify-between md:sticky md:top-0">
      <div>
        <h2 className="font-headline-md text-[22px] text-on-surface">{title}</h2>
        <p className={`mt-0.5 text-sm ${status ? "font-medium text-primary" : "text-on-surface-variant"}`} role="status">
          {status ?? description}
        </p>
      </div>
      <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
        <button
          className="order-last inline-flex min-h-11 items-center px-3 py-2 text-xs font-medium text-on-surface-variant transition-colors hover:text-primary sm:order-none"
          onClick={logout}
          type="button"
        >
          ออกจากระบบ
        </button>
        {showListingActions ? (
          <button
            className="btn-primary max-sm:hidden flex-1 min-h-11 whitespace-nowrap px-5 py-2.5 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
            disabled={publishDisabled}
            onClick={publishListing}
            type="button"
          >
            {buttonLabel} <Icon name="arrow-right" size={16} />
          </button>
        ) : (
          <button
            className="btn-primary min-h-11 w-full whitespace-nowrap px-5 py-2.5 sm:w-auto"
            onClick={onAddNew}
            type="button"
          >
            เพิ่มรายการใหม่ <Icon name="arrow-right" size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

"use client";

import Image from "next/image";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./icons";

interface UploadAreaProps {
  className?: string;
  icon?: IconName;
  label: string;
  detail?: string;
  large?: boolean;
  name: string;
  value?: string;
  disabled?: boolean;
  onChange?: (url: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

const MAX_EDGE = 1600;

async function resizeImage(file: File): Promise<{ blob: Blob; filename: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (!context) {
    bitmap.close();
    throw new Error("CANVAS_UNAVAILABLE");
  }

  const keepAlpha = file.type === "image/png" || file.type === "image/webp";

  if (!keepAlpha) {
    context.fillStyle = "#e7e0d3";
    context.fillRect(0, 0, width, height);
  }

  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  if (keepAlpha) {
    const webpBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
    if (webpBlob && webpBlob.type === "image/webp") {
      return { blob: webpBlob, filename: "upload.webp" };
    }

    const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (pngBlob) {
      return { blob: pngBlob, filename: "upload.png" };
    }
  }

  const jpegBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));

  if (!jpegBlob) {
    throw new Error("RESIZE_FAILED");
  }

  return { blob: jpegBlob, filename: "upload.jpg" };
}

export function UploadArea({
  className = "",
  icon = "add-circle",
  label,
  detail,
  large = false,
  name,
  value = "",
  disabled = false,
  onChange,
  onUploadingChange,
}: UploadAreaProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState(value);
  const [status, setStatus] = useState<"idle" | "uploading" | "done" | "error">(value ? "done" : "idle");
  const [errorMessage, setErrorMessage] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);
  const requestSeqRef = useRef(0);
  const previewUrlRef = useRef<string | null>(null);
  const lastInternalUrlRef = useRef(value);
  const onUploadingChangeRef = useRef(onUploadingChange);

  useEffect(() => {
    onUploadingChangeRef.current = onUploadingChange;
  }, [onUploadingChange]);

  const replacePreview = (nextUrl: string | null) => {
    if (previewUrlRef.current && previewUrlRef.current !== nextUrl) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    previewUrlRef.current = nextUrl;
    setPreviewUrl(nextUrl);
  };

  useEffect(() => {
    if (value === lastInternalUrlRef.current) {
      return;
    }

    lastInternalUrlRef.current = value;
    setUploadedUrl(value);

    if (!value) {
      requestSeqRef.current += 1;
      onUploadingChangeRef.current?.(false);
      replacePreview(null);
      setStatus("idle");
      setErrorMessage("");
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } else {
      replacePreview(null);
      setStatus("done");
      setErrorMessage("");
    }
  }, [value]);

  useEffect(() => {
    return () => {
      requestSeqRef.current += 1;
      onUploadingChangeRef.current?.(false);
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const clearImage = () => {
    requestSeqRef.current += 1;
    onUploadingChangeRef.current?.(false);
    replacePreview(null);
    lastInternalUrlRef.current = "";
    setUploadedUrl("");
    setErrorMessage("");
    setStatus("idle");
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    onChange?.("");
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const seq = ++requestSeqRef.current;
    const objectUrl = URL.createObjectURL(file);

    replacePreview(objectUrl);
    lastInternalUrlRef.current = "";
    setUploadedUrl("");
    onChange?.("");
    setErrorMessage("");
    setStatus("uploading");
    onUploadingChangeRef.current?.(true);

    try {
      const { blob, filename } = await resizeImage(file);

      if (seq !== requestSeqRef.current) {
        return;
      }

      const body = new FormData();
      body.append("file", blob, filename);

      const response = await fetch("/api/admin/uploads", { method: "POST", body });
      const result: unknown = await response.json().catch(() => null);

      if (seq !== requestSeqRef.current) {
        return;
      }

      if (!response.ok) {
        const message = typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
          ? result.error
          : "อัปโหลดรูปภาพไม่สำเร็จ";
        replacePreview(null);
        setErrorMessage(message);
        setStatus("error");
        return;
      }

      const url = typeof result === "object" && result !== null && "url" in result && typeof result.url === "string"
        ? result.url
        : "";

      if (!url) {
        replacePreview(null);
        setErrorMessage("ไม่ได้รับลิงก์รูปภาพจากเซิร์ฟเวอร์");
        setStatus("error");
        return;
      }

      lastInternalUrlRef.current = url;
      setUploadedUrl(url);
      setStatus("done");
      onChange?.(url);
    } catch {
      if (seq !== requestSeqRef.current) {
        return;
      }

      replacePreview(null);
      setErrorMessage("อ่านไฟล์รูปไม่สำเร็จ กรุณาลองไฟล์ JPEG, PNG หรือ WebP");
      setStatus("error");
    } finally {
      if (seq === requestSeqRef.current) {
        onUploadingChangeRef.current?.(false);
      }
    }
  };

  const activePreview = previewUrl ?? (uploadedUrl || null);
  const statusLabel = status === "uploading"
    ? "กำลังอัปโหลด..."
    : status === "done"
      ? "อัปโหลดแล้ว"
      : status === "error"
        ? errorMessage
        : label;

  return (
    <div
      className={`${className} group/upload relative flex flex-col items-center justify-center overflow-hidden border border-dashed ${
        status === "error" ? "border-error bg-error-container/40" : "border-outline bg-surface-container-low hover:border-primary hover:bg-surface-container"
      } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"} transition-colors`}
    >
      {activePreview ? (
        <Image
          fill
          unoptimized={Boolean(previewUrl)}
          className="object-cover"
          sizes="(min-width: 768px) 30vw, 100vw"
          src={activePreview}
          alt="ภาพที่เลือกสำหรับอัปโหลด"
        />
      ) : null}

      <input
        ref={inputRef}
        accept="image/jpeg,image/png,image/webp"
        aria-label={label}
        className="absolute inset-0 z-20 cursor-pointer opacity-0 disabled:cursor-not-allowed"
        disabled={disabled}
        onChange={handleFileChange}
        type="file"
      />
      <input name={name} type="hidden" value={uploadedUrl} />

      {activePreview && status !== "uploading" ? (
        <button
          aria-label={`ลบ${label}`}
          className="absolute right-2 top-2 z-30 flex h-10 w-10 items-center justify-center border border-outline-variant bg-surface-container-lowest/95 text-on-surface transition-colors hover:border-error hover:text-error"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            clearImage();
          }}
          type="button"
        >
          <Icon name="close" size={16} />
        </button>
      ) : null}

      <div
        className={`pointer-events-none relative z-10 flex flex-col items-center px-3 text-center ${
          activePreview ? "border border-outline-variant bg-surface-container-lowest/92 px-3.5 py-2" : ""
        }`}
      >
        <Icon
          name={status === "done" ? "check" : icon}
          size={large && !activePreview ? 34 : 20}
          className={`${large && !activePreview ? "mb-2.5" : "mb-1"} ${
            status === "done" ? "text-tertiary" : "text-ink-faint"
          } transition-colors group-hover/upload:text-primary`}
        />
        <p className={`font-body-md text-xs sm:text-sm ${large ? "font-medium" : ""} ${status === "error" ? "text-error" : "text-on-surface"}`}>
          {statusLabel}
        </p>
        {detail && status === "idle" ? <p className="mt-1 text-xs text-ink-faint">{detail}</p> : null}
      </div>
    </div>
  );
}

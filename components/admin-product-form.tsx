"use client";

import { useEffect, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import type { CatalogProduct } from "./catalog-data";
import { Icon } from "./icons";
import {
  askPrice, fieldKeys, fieldLabels, formatPrice, hasAutoSummary, isProductType, photoSlots, productTypeOf,
  productTypes, readField, type FieldKey, type PhotoSlots,
} from "./product-fields";
import { UploadArea } from "./upload-area";

const DRAFT_STORAGE_KEY = "korn-coins-draft";

interface Draft {
  type: string;
  photos: PhotoSlots;
  name: string;
  price: string;
  fields: Partial<Record<FieldKey, string>>;
  description: string;
  shortDescription: string;
}

type ErrorKey = "type" | "photos" | "name" | "price" | "weight";

const emptyDraft: Draft = {
  type: "", photos: ["", "", ""], name: "", price: "", fields: {}, description: "", shortDescription: "",
};

const hasContent = (draft: Draft) => Boolean(
  draft.type || draft.name || draft.price || draft.description || draft.photos.some(Boolean) || Object.values(draft.fields).some(Boolean),
);

function readStoredDraft(): Draft {
  try {
    const data: unknown = JSON.parse(window.localStorage.getItem(DRAFT_STORAGE_KEY) ?? "null");
    if (typeof data !== "object" || data === null) return emptyDraft;
    const record = data as Record<string, unknown>;
    const text = (source: Record<string, unknown>, key: string) => typeof source[key] === "string" ? source[key] : "";
    const photo = (value: unknown) =>
      typeof value === "string" && (value.startsWith("/images/") || value.startsWith("/api/images/")) ? value : "";
    // ร่างที่บันทึกจากฟอร์มรุ่นก่อนใช้ชื่อช่องคนละชุด (category, title, image, galleryOne, galleryTwo)
    const photos = Array.isArray(record.photos) ? record.photos : [record.image, record.galleryOne, record.galleryTwo];
    const fields = typeof record.fields === "object" && record.fields !== null ? record.fields as Record<string, unknown> : record;
    const type = text(record, "type") || text(record, "category");
    return {
      type: isProductType(type) ? type : "",
      photos: [photo(photos[0]), photo(photos[1]), photo(photos[2])],
      name: text(record, "name") || text(record, "title"),
      price: text(record, "price"),
      fields: Object.fromEntries(fieldKeys.map(key => [key, text(fields, key)])),
      description: text(record, "description"),
      shortDescription: "",
    };
  } catch {
    return emptyDraft;
  }
}

function storeDraft(draft: Draft | null) {
  try {
    if (draft && hasContent(draft)) window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    else window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    /* เบราว์เซอร์บล็อก storage ฟอร์มยังใช้งานได้ตามปกติ */
  }
}

function productToDraft(product: CatalogProduct): Draft {
  return {
    type: productTypeOf(product),
    photos: photoSlots(product),
    name: product.name,
    price: product.price === askPrice ? "" : product.price.replace(/^฿\s*/, ""),
    fields: Object.fromEntries(fieldKeys.map(key => [key, readField(product, key)])),
    description: product.description,
    shortDescription: hasAutoSummary(product) ? "" : product.shortDescription,
  };
}

/** ตอนแก้ไขส่งเฉพาะช่องที่เปลี่ยนจริง เพื่อไม่ให้ทับข้อมูลเดิมที่ฟอร์มไม่ได้แสดง */
function changedFrom(initial: Draft, draft: Draft) {
  const fields = Object.fromEntries(
    fieldKeys.filter(key => (draft.fields[key] ?? "") !== (initial.fields[key] ?? "")).map(key => [key, draft.fields[key] ?? ""]),
  );
  return {
    ...(draft.type !== initial.type && { type: draft.type }),
    ...(draft.name !== initial.name && { name: draft.name }),
    ...(draft.price !== initial.price && { price: draft.price }),
    ...(draft.description !== initial.description && { description: draft.description }),
    ...(draft.shortDescription !== initial.shortDescription && { shortDescription: draft.shortDescription }),
    ...(draft.photos.some((src, slot) => src !== initial.photos[slot]) && { photos: draft.photos }),
    fields,
  };
}

const isBareNumber = (value: string) => /^[\d.,/]+$/.test(value.trim());

export function AdminProductForm({
  product,
  databaseConfigured,
  formRef,
  onSaved,
  onCancel,
  onSubmittingChange,
  onUploadingChange,
}: {
  /** มีค่าเมื่อกำลังแก้ไขสินค้าเดิม */
  product: CatalogProduct | null;
  databaseConfigured: boolean;
  formRef: RefObject<HTMLFormElement | null>;
  onSaved: (product: CatalogProduct) => void;
  onCancel: () => void;
  onSubmittingChange: (submitting: boolean) => void;
  onUploadingChange: (uploading: boolean) => void;
}) {
  const [initial] = useState(() => product ? productToDraft(product) : readStoredDraft());
  const [draft, setDraft] = useState(initial);
  const [restored, setRestored] = useState(!product && hasContent(initial));
  const [errors, setErrors] = useState<Partial<Record<ErrorKey, string>>>({});
  const [failure, setFailure] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploading, setUploading] = useState([false, false, false]);
  const isUploading = uploading.some(Boolean);

  useEffect(() => {
    if (!product) storeDraft(draft);
  }, [draft, product]);

  useEffect(() => {
    onUploadingChange(isUploading);
    return () => onUploadingChange(false);
  }, [isUploading, onUploadingChange]);

  useEffect(() => {
    onSubmittingChange(isSubmitting);
    return () => onSubmittingChange(false);
  }, [isSubmitting, onSubmittingChange]);

  const update = (patch: Partial<Draft>, cleared?: ErrorKey) => {
    setDraft(current => ({ ...current, ...patch }));
    if (cleared) setErrors(current => ({ ...current, [cleared]: undefined }));
  };
  const updateField = (key: FieldKey, value: string) => {
    setDraft(current => ({ ...current, fields: { ...current.fields, [key]: value } }));
    if (key === "weight") setErrors(current => ({ ...current, weight: undefined }));
  };
  const updatePhoto = (slot: number, src: string) => {
    setDraft(current => ({ ...current, photos: current.photos.map((old, index) => index === slot ? src : old) as PhotoSlots }));
    if (slot === 0 && src) setErrors(current => ({ ...current, photos: undefined }));
  };

  const type = isProductType(draft.type) ? productTypes[draft.type] : null;
  // สินค้าเดิมอาจมีข้อมูลในช่องที่ประเภทนี้ไม่ได้ถาม ต้องแสดงด้วย ไม่งั้นร้านจะแก้ข้อความที่ลูกค้าเห็นอยู่ไม่ได้
  const visibleFields = type ? [
    ...type.fields,
    ...fieldKeys
      .filter(key => product && initial.fields[key] && !type.fields.some(field => field.key === key))
      .map(key => ({ key, label: fieldLabels[key], placeholder: "", suggestions: undefined })),
  ] : [];

  const priceUnchanged = product !== null && draft.price === initial.price;
  const shownPrice = priceUnchanged ? product.price : formatPrice(draft.price);

  const validate = () => {
    const found: Partial<Record<ErrorKey, string>> = {};
    const weight = draft.fields.weight ?? "";
    if (!type) found.type = "เลือกประเภทสินค้าก่อน";
    if (!draft.photos[0]) found.photos = "ใส่รูปหลักอย่างน้อย 1 รูป";
    if (!draft.name.trim()) found.name = "ใส่ชื่อสินค้า";
    if (!shownPrice) found.price = "ใส่ราคาเป็นตัวเลข เช่น 20,200 หรือเว้นว่างไว้";
    if (visibleFields.some(field => field.key === "weight") && isBareNumber(weight)) found.weight = "เลือกหน่วยน้ำหนักด้วย";
    setErrors(found);
    const first = Object.keys(found)[0];
    if (!first) return true;
    const target = document.getElementById(`product-${first}`);
    target?.scrollIntoView({ block: "center" });
    (target?.matches("input") ? target : target?.querySelector<HTMLElement>("input"))?.focus({ preventScroll: true });
    return false;
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || isUploading || !databaseConfigured || !validate() || !type) return;

    setIsSubmitting(true);
    setFailure("");
    const body = product
      ? changedFrom(initial, draft)
      : { ...draft, shortDescription: undefined, fields: Object.fromEntries(type.fields.map(({ key }) => [key, draft.fields[key] ?? ""])) };

    try {
      const response = await fetch(product ? `/api/admin/products/${encodeURIComponent(product.id)}` : "/api/admin/products", {
        method: product ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => null) as { product?: CatalogProduct; error?: string } | null;

      if (response.status === 401) {
        setFailure(product
          ? "หมดเวลาเข้าสู่ระบบ กรุณารีเฟรชหน้านี้ ใส่ PIN แล้วแก้ไขอีกครั้ง"
          : "หมดเวลาเข้าสู่ระบบ กรุณารีเฟรชหน้านี้แล้วใส่ PIN ข้อมูลที่กรอกไว้จะยังอยู่");
      } else if (!response.ok || !result?.product) {
        setFailure(result?.error ?? "บันทึกไม่สำเร็จ กรุณาลองใหม่");
      } else {
        if (!product) storeDraft(null);
        onSaved(result.product);
      }
    } catch {
      setFailure("เชื่อมต่ออินเทอร์เน็ตไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setIsSubmitting(false);
    }
  };

  const reset = () => {
    setDraft(emptyDraft);
    setRestored(false);
    setErrors({});
    setFailure("");
  };

  const extraMedia = product ? product.gallery.filter(item => item.kind === "video" || !initial.photos.includes(item.src)) : [];

  return (
    <section className="space-y-6" id="add-item">
      {!databaseConfigured ? (
        <p className="border-l-2 border-error bg-error-container px-4 py-3 text-sm text-on-error-container" role="alert">
          ยังไม่ได้เชื่อมต่อฐานข้อมูล จึงยังบันทึกสินค้าไม่ได้
        </p>
      ) : null}

      {restored ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-outline bg-surface-container-lowest px-4 py-3" role="status">
          <p className="text-sm text-on-surface">นำข้อมูลที่กรอกค้างไว้กลับมาให้แล้ว</p>
          <button className="inline-flex min-h-11 items-center border border-outline px-4 text-sm text-on-surface transition-colors hover:border-error hover:text-error" onClick={reset} type="button">
            ล้างแล้วเริ่มใหม่
          </button>
        </div>
      ) : null}

      <form ref={formRef} className="space-y-9 border border-outline-variant bg-surface-container-lowest p-5 md:p-9" noValidate onSubmit={submit}>
        <fieldset aria-describedby={errors.type ? "product-type-error" : undefined} id="product-type">
          <legend className="font-headline-md text-headline-md text-on-surface">สินค้าประเภทไหน</legend>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {Object.keys(productTypes).map(name => (
              <label className="cursor-pointer" key={name}>
                <input checked={draft.type === name} className="peer sr-only" name="product-type" onChange={() => update({ type: name }, "type")} type="radio" value={name} />
                <span className="flex min-h-12 items-center justify-center border border-outline-variant bg-surface px-3 text-center text-sm font-medium text-on-surface transition-colors hover:border-outline peer-checked:border-primary peer-checked:bg-primary peer-checked:text-on-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">
                  {name}
                </span>
              </label>
            ))}
          </div>
          <ErrorText id="product-type-error" message={errors.type} />
          {!type ? <p className="mt-4 text-sm text-on-surface-variant">เลือกแล้วจะแสดงเฉพาะช่องที่จำเป็นสำหรับสินค้านั้น</p> : null}
        </fieldset>

        {type ? (
          <>
            <div id="product-photos">
              <Heading note="รูปหลักจำเป็นต้องมี">รูปสินค้า</Heading>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:h-[340px] sm:grid-cols-3">
                {["เลือกรูปหลัก", "รูปที่ 2", "รูปที่ 3"].map((label, slot) => (
                  <UploadArea
                    className={slot === 0 ? "col-span-2 min-h-[220px] sm:row-span-2 sm:min-h-0" : "min-h-[130px] sm:min-h-0"}
                    detail={slot === 0 ? "แตะเพื่อถ่ายหรือเลือกรูป" : undefined}
                    disabled={!databaseConfigured}
                    icon={slot === 0 ? "image-plus" : undefined}
                    key={slot}
                    label={label}
                    large={slot === 0}
                    name={`photo-${slot}`}
                    onChange={src => updatePhoto(slot, src)}
                    onUploadingChange={busy => setUploading(current => current.map((old, index) => index === slot ? busy : old))}
                    value={draft.photos[slot]}
                  />
                ))}
              </div>
              <ErrorText message={errors.photos} />
              {extraMedia.length > 0 ? (
                <p className="mt-3 text-sm text-on-surface-variant">สินค้านี้มีรูปหรือคลิปอื่นอีก {extraMedia.length} รายการ ระบบเก็บไว้ให้เหมือนเดิม</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Field error={errors.name} id="product-name" label="ชื่อสินค้า" maxLength={200} onChange={name => update({ name }, "name")} placeholder={type.namePlaceholder} required value={draft.name} />
              <Field
                error={errors.price}
                hint={shownPrice ? `บนเว็บจะแสดง: ${shownPrice}` : undefined}
                id="product-price"
                inputMode="decimal"
                label="ราคา (บาท)"
                onChange={price => update({ price }, "price")}
                placeholder="เว้นว่างได้ ถ้าให้ลูกค้าสอบถาม"
                value={draft.price}
              />
            </div>

            <div>
              <Heading note="เว้นว่างได้ทุกช่อง">ข้อมูล{draft.type}</Heading>
              <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
                {visibleFields.map(field => {
                  const value = draft.fields[field.key] ?? "";
                  const units = field.key === "weight" && isBareNumber(value) ? ["บาท", "สลึง", "กรัม"].map(unit => `${value.trim()} ${unit}`) : null;
                  return (
                    <Field
                      error={field.key === "weight" ? errors.weight : undefined}
                      id={`product-${field.key}`}
                      key={field.key}
                      label={field.label}
                      maxLength={200}
                      onChange={next => updateField(field.key, next)}
                      placeholder={field.placeholder}
                      suggestions={units ?? field.suggestions}
                      value={value}
                    />
                  );
                })}
              </div>
            </div>

            <div className="space-y-6">
              {product && initial.shortDescription ? (
                <TextArea hint="ถ้าลบออก ระบบจะสรุปจากข้อมูลสินค้าให้เอง" id="product-short" label="ข้อความสั้นใต้ชื่อสินค้า" maxLength={500} onChange={shortDescription => update({ shortDescription })} rows={2} value={draft.shortDescription} />
              ) : null}
              <TextArea id="product-description" label="รายละเอียดเพิ่มเติม (เว้นว่างได้)" maxLength={5000} onChange={description => update({ description })} placeholder="เช่น จุดเด่น ที่มา หรือตำหนิที่ลูกค้าควรรู้" rows={4} value={draft.description} />
            </div>

            {failure ? <p className="border-l-2 border-error bg-error-container px-4 py-3 text-sm text-on-error-container" role="alert">{failure}</p> : null}

            <div className="flex flex-col gap-3 sm:flex-row">
              <button className="btn-primary min-h-12 disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting || isUploading || !databaseConfigured} type="submit">
                {isSubmitting ? "กำลังบันทึก..." : isUploading ? "กำลังอัปโหลดรูป..." : product ? "บันทึกการแก้ไข" : "ลงสินค้าบนเว็บ"} <Icon name="arrow-right" size={16} />
              </button>
              {product ? <button className="btn-ghost min-h-12" onClick={onCancel} type="button">ยกเลิก</button> : null}
            </div>
          </>
        ) : null}
      </form>
    </section>
  );
}

function Heading({ children, note }: { children: ReactNode; note: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
      <h3 className="font-headline-md text-headline-md text-on-surface">{children}</h3>
      <span className="text-xs text-on-surface-variant">{note}</span>
    </div>
  );
}

function ErrorText({ id, message }: { id?: string; message?: string }) {
  return message ? <p className="mt-2 text-sm text-error" id={id} role="alert">{message}</p> : null;
}

const controlClass = "mt-2 w-full border bg-surface px-3.5 text-base text-on-surface placeholder:text-ink-faint focus:border-primary focus:ring-0";

function Field({
  id, label, value, onChange, placeholder, hint, error, suggestions = [], required = false, inputMode, maxLength,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  hint?: string;
  error?: string;
  suggestions?: string[];
  required?: boolean;
  inputMode?: "decimal";
  maxLength?: number;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-on-surface" htmlFor={id}>
        {label}{required ? <span className="ml-2 text-xs font-normal text-primary">จำเป็น</span> : null}
      </label>
      <input
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        aria-invalid={Boolean(error)}
        aria-required={required}
        autoComplete="off"
        className={`${controlClass} min-h-12 ${error ? "border-error" : "border-outline-variant"}`}
        id={id}
        inputMode={inputMode}
        maxLength={maxLength}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        type="text"
        value={value}
      />
      {suggestions.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {suggestions.map(option => (
            <button
              aria-pressed={value === option}
              className={`min-h-10 border px-3 text-sm transition-colors ${
                value === option ? "border-primary text-primary" : "border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary"
              }`}
              key={option}
              onClick={() => onChange(value === option ? "" : option)}
              type="button"
            >
              {option}
            </button>
          ))}
        </div>
      ) : null}
      <ErrorText id={`${id}-error`} message={error} />
      {hint && !error ? <p className="mt-2 text-sm text-on-surface-variant" id={`${id}-hint`}>{hint}</p> : null}
    </div>
  );
}

function TextArea({
  id, label, value, onChange, rows, placeholder, hint, maxLength,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows: number;
  placeholder?: string;
  hint?: string;
  maxLength: number;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-on-surface" htmlFor={id}>{label}</label>
      <textarea
        className={`${controlClass} resize-y border-outline-variant py-3`}
        id={id}
        maxLength={maxLength}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
        value={value}
      />
      {hint ? <p className="mt-2 text-sm text-on-surface-variant">{hint}</p> : null}
    </div>
  );
}

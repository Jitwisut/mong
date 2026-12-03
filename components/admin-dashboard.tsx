"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { categoryLabels, type CatalogProduct, type ProductCategory } from "./catalog-data";
import { DashboardActions } from "./dashboard-actions";
import { Icon, type IconName } from "./icons";
import { MobileDashboardMenu, type AdminSection } from "./mobile-dashboard-menu";
import { shopContact } from "./site-data";
import { UploadArea } from "./upload-area";
import type { Inquiry, InquiryCounts, InquiryStatus } from "../lib/inquiry-repository";

const DRAFT_STORAGE_KEY = "korn-coins-draft";

const inquiryKindLabels: Record<Inquiry["kind"], string> = {
  contact: "ติดต่อทั่วไป",
  purchase: "สอบถามเพื่อสั่งซื้อ",
  offer: "ขอประเมินราคา",
};

const inquiryTopicLabels: Record<string, string> = {
  buy: "สอบถามการซื้อ",
  sell: "ต้องการขาย/ฝากขาย",
  appraisal: "ขอประเมินราคา",
  visit: "นัดหมายเข้าชมร้าน",
  general: "สอบถามทั่วไป",
};

const inquiryStatusLabels: Record<InquiryStatus, string> = {
  new: "ใหม่",
  read: "อ่านแล้ว",
  done: "ดำเนินการแล้ว",
};

const sectionLabels: Record<AdminSection, string> = {
  overview: "ภาพรวมผู้ดูแล",
  "add-item": "เพิ่มรายการใหม่",
  inventory: "รายการสินค้า",
  sales: "การขาย",
  settings: "ตั้งค่า",
};

const sectionDescriptions: Record<AdminSection, string> = {
  overview: "จัดการแคตตาล็อกและตรวจสอบข้อความลูกค้าจากพื้นที่เดียว",
  "add-item": "เพิ่มข้อมูลของสะสมเข้าสู่แคตตาล็อกหน้าร้าน",
  inventory: "ตรวจสอบและจัดการรายการสินค้าที่แสดงอยู่บนเว็บ",
  sales: "ติดตามข้อความสอบถามและการนัดหมายเข้าชมหน้าร้าน",
  settings: "ดูและเตรียมข้อมูลติดต่อประจำร้าน",
};

const sidebarItems: Array<{ label: string; section: AdminSection; icon: IconName }> = [
  { label: "ภาพรวม", section: "overview", icon: "dashboard" },
  { label: "เพิ่มรายการใหม่", section: "add-item", icon: "add-circle" },
  { label: "รายการสินค้า", section: "inventory", icon: "inventory" },
  { label: "การขาย", section: "sales", icon: "receipt" },
  { label: "ตั้งค่า", section: "settings", icon: "settings" },
];

const subcategoriesByCategory: Record<string, string[]> = {
  ทองคำ: ["ทองคำแท่ง", "ทองรูปพรรณ", "ทองโบราณ"],
  เหรียญ: ["เหรียญทอง", "เหรียญเงิน", "เหรียญที่ระลึก", "เหรียญเกรดดิ้ง NGC / PCGS"],
  ธนบัตร: ["ธนบัตรที่ระลึก", "ธนบัตรเก่าหายาก", "ธนบัตรเลขสวย"],
  พระเครื่อง: ["พระเนื้อผง", "พระเนื้อดิน", "พระเนื้อโลหะ", "เหรียญพระเกจิ"],
  วัตถุมงคล: ["เครื่องราง", "พระบูชา", "วัตถุมงคลเลี่ยมทอง"],
  เครื่องประดับ: ["เพชรและอัญมณี", "เครื่องประดับทองโบราณ", "เครื่องเงินโบราณ", "ของสะสมวินเทจ"],
  นาฬิกา: ["นาฬิกาหรูบุรุษ", "นาฬิกาหรูสุภาพสตรี", "นาฬิกาวินเทจ"],
};

const defaultSubcategories = [
  "ทองคำแท่ง",
  "เหรียญทอง",
  "เหรียญที่ระลึก",
  "พระเนื้อผง",
  "พระเนื้อโลหะ",
  "เพชรและอัญมณี",
  "นาฬิกาหรูบุรุษ",
];

interface AddItemDraft {
  category: string;
  subcategory: string;
  title: string;
  slug: string;
  shortDescription: string;
  year: string;
  material: string;
  condition: string;
  description: string;
  listingType: "fixed" | "auction";
  price: string;
  image: string;
  galleryOne: string;
  galleryTwo: string;
  savedAt: string;
}

const emptyDraft: AddItemDraft = {
  category: "",
  subcategory: "",
  title: "",
  slug: "",
  shortDescription: "",
  year: "",
  material: "",
  condition: "",
  description: "",
  listingType: "fixed",
  price: "",
  image: "",
  galleryOne: "",
  galleryTwo: "",
  savedAt: "",
};

function readStoredDraft(): AddItemDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }

    const data = parsed as Record<string, unknown>;
    const str = (key: string) => (typeof data[key] === "string" ? data[key] : "");
    const listingType = data.listingType === "auction" ? "auction" : "fixed";
    const safeUrl = (val: string) => (val.startsWith("/images/") || val.startsWith("/api/images/") ? val : "");

    const restored: AddItemDraft = {
      category: str("category"),
      subcategory: str("subcategory"),
      title: str("title"),
      slug: str("slug"),
      shortDescription: str("shortDescription"),
      year: str("year"),
      material: str("material"),
      condition: str("condition"),
      description: str("description"),
      listingType,
      price: str("price"),
      image: safeUrl(str("image")),
      galleryOne: safeUrl(str("galleryOne")),
      galleryTwo: safeUrl(str("galleryTwo")),
      savedAt: str("savedAt"),
    };

    const hasAnyContent = Boolean(
      restored.category ||
      restored.title ||
      restored.slug ||
      restored.shortDescription ||
      restored.description ||
      restored.price ||
      restored.image ||
      restored.galleryOne ||
      restored.galleryTwo,
    );

    return hasAnyContent ? restored : null;
  } catch {
    return null;
  }
}

function clearStoredDraft() {
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    /* ข้ามหากเบราว์เซอร์บล็อก storage */
  }
}

function formatThaiTimestamp(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("th-TH", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  });
}

function isAdminSection(value: string): value is AdminSection {
  return value in sectionLabels;
}

interface AdminDashboardProps {
  products: CatalogProduct[];
  databaseConfigured: boolean;
  inquiries: Inquiry[];
  inquiryCounts: InquiryCounts;
}

export function AdminDashboard({ products, databaseConfigured, inquiries, inquiryCounts }: AdminDashboardProps) {
  const [activeSection, setActiveSection] = useState<AdminSection>("overview");
  const [catalogItems, setCatalogItems] = useState<CatalogProduct[]>(products);
  const [isSubmittingItem, setIsSubmittingItem] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [inventoryNotice, setInventoryNotice] = useState<string | null>(null);
  const addItemFormRef = useRef<HTMLFormElement>(null);
  const saveDraftHandlerRef = useRef<(() => { ok: boolean; message: string }) | null>(null);
  const router = useRouter();

  useEffect(() => {
    setCatalogItems(products);
  }, [products]);

  useEffect(() => {
    const syncSectionFromHash = () => {
      const hash = window.location.hash.slice(1);
      if (isAdminSection(hash)) {
        setActiveSection(hash);
      }
    };

    syncSectionFromHash();
    window.addEventListener("hashchange", syncSectionFromHash);
    return () => window.removeEventListener("hashchange", syncSectionFromHash);
  }, []);

  const selectSection = useCallback((section: AdminSection) => {
    setActiveSection(section);
    if (section !== "inventory") {
      setInventoryNotice(null);
    }
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${section}`);
    }
  }, []);

  const submitAddItem = () => {
    addItemFormRef.current?.requestSubmit();
  };

  const handleSaveDraft = () => {
    if (saveDraftHandlerRef.current) {
      return saveDraftHandlerRef.current();
    }

    return { ok: false, message: "ไม่พบฟอร์มสำหรับบันทึกร่าง" };
  };

  const handleProductCreated = (product: CatalogProduct) => {
    setCatalogItems((current) => [product, ...current.filter((item) => item.id !== product.id)]);
    setInventoryNotice(`เพิ่ม "${product.name}" เข้าสู่แคตตาล็อกเรียบร้อยแล้ว`);
    setActiveSection("inventory");
    window.history.replaceState(null, "", "#inventory");
    router.refresh();
  };

  const handleProductDeleted = (deletedId: string) => {
    setCatalogItems((current) => current.filter((item) => item.id !== deletedId));
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col bg-background font-body-md text-on-background antialiased md:flex-row">
      <aside className="hidden w-64 flex-shrink-0 flex-col border-r border-outline-variant bg-surface-container-low md:flex">
        <div className="border-b border-outline-variant px-5 py-5">
          <Link href="/" className="flex items-center gap-3">
            <span className="relative h-9 w-9 overflow-hidden rounded-full border border-outline-variant bg-surface-dim shrink-0">
              <Image fill sizes="36px" className="object-cover" src="/images/brand-logo.jpg" alt="ตรา KORN & COINS" />
            </span>
            <span>
              <span className="block font-latin-serif text-lg font-semibold tracking-[0.04em] text-on-surface">
                KORN &amp; COINS
              </span>
              <span className="block text-[11px] text-ink-faint">ระบบจัดการหน้าร้าน</span>
            </span>
          </Link>
        </div>
        <nav aria-label="เมนูผู้ดูแล" className="flex-1 space-y-0.5 p-3">
          {sidebarItems.map((item) => {
            const isActive = activeSection === item.section;

            return (
              <button
                key={item.section}
                aria-current={isActive ? "page" : undefined}
                className={`group flex min-h-11 w-full items-center gap-3 border-l-2 py-2.5 pl-4 pr-3 text-left text-sm transition-colors ${
                  isActive
                    ? "border-primary bg-surface-container-lowest font-semibold text-primary"
                    : "border-transparent text-on-surface-variant hover:border-outline hover:bg-surface-container hover:text-on-surface"
                }`}
                onClick={() => selectSection(item.section)}
                type="button"
              >
                <Icon name={item.icon} className={isActive ? "text-primary" : "text-ink-faint transition-colors group-hover:text-on-surface"} size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-outline-variant p-5">
          <div className="flex items-center gap-3">
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-outline-variant bg-surface-container">
              <Image fill className="object-cover" sizes="40px" src="/images/shop-owner.jpg" alt="เจ้าของร้าน KORN & COINS" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-on-surface">ทีมงาน กร เหรียญทองคำ</p>
              <Link className="text-xs text-primary hover:underline underline-offset-4" href="/">เปิดดูหน้าร้าน →</Link>
            </div>
          </div>
        </div>
      </aside>

      <MobileDashboardMenu activeSection={activeSection} onSelectSection={selectSection} />

      <main className="flex min-h-0 flex-1 flex-col bg-background">
        <DashboardActions
          databaseConfigured={databaseConfigured}
          description={sectionDescriptions[activeSection]}
          isSubmitting={isSubmittingItem}
          isUploading={isUploadingImage}
          onAddNew={() => selectSection("add-item")}
          onPublish={activeSection === "add-item" ? submitAddItem : undefined}
          onSaveDraft={activeSection === "add-item" ? handleSaveDraft : undefined}
          showListingActions={activeSection === "add-item"}
          title={sectionLabels[activeSection]}
        />
        <div className="flex-1 overflow-y-auto p-gutter md:p-10">
          <div className="mx-auto max-w-5xl pb-16">
            {activeSection === "overview" ? <AdminOverview onSelect={selectSection} products={catalogItems} databaseConfigured={databaseConfigured} /> : null}
            {activeSection === "add-item" ? (
              <AdminAddItemPanel
                databaseConfigured={databaseConfigured}
                formRef={addItemFormRef}
                onCreated={handleProductCreated}
                onSubmittingChange={setIsSubmittingItem}
                onUploadingChange={setIsUploadingImage}
                saveDraftRef={saveDraftHandlerRef}
              />
            ) : null}
            {activeSection === "inventory" ? (
              <AdminInventory
                databaseConfigured={databaseConfigured}
                initialNotice={inventoryNotice}
                onDeleted={handleProductDeleted}
                products={catalogItems}
              />
            ) : null}
            {activeSection === "sales" ? <AdminSales counts={inquiryCounts} databaseConfigured={databaseConfigured} inquiries={inquiries} /> : null}
            {activeSection === "settings" ? <AdminSettings /> : null}
          </div>
        </div>
      </main>
    </div>
  );
}

function AdminOverview({
  onSelect,
  products,
  databaseConfigured,
}: {
  onSelect: (section: AdminSection) => void;
  products: CatalogProduct[];
  databaseConfigured: boolean;
}) {
  const goldCount = products.filter((product) => product.category === "gold").length;
  const coinCount = products.filter((product) => product.category === "coins").length;
  const amuletCount = products.filter((product) => product.category === "amulets").length;
  const jewelryCount = products.filter((product) => product.category === "jewelry").length;
  const watchCount = products.filter((product) => product.category === "watches").length;

  return (
    <section className="space-y-8" id="overview">
      <div className="border-b border-outline-variant pb-5">
        <p className="text-xs font-medium text-primary">สรุปข้อมูลร้าน</p>
        <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">ภาพรวมร้านค้า</h2>
        <p className="mt-2 max-w-2xl text-sm text-on-surface-variant">เลือกเมนูด้านซ้ายเพื่อเพิ่มสินค้า จัดการคลังแคตตาล็อก หรือดูแลข้อความสอบถามจากลูกค้า</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <AdminStat icon="inventory" label="ทั้งหมด" value={products.length} detail="รายการในเว็บ" />
        <AdminStat icon="shield" label="ทองคำ" value={goldCount} detail="พร้อมชม" />
        <AdminStat icon="tag" label="เหรียญ,ธนบัตร" value={coinCount} detail="พร้อมชม" />
        <AdminStat icon="landmark" label="พระเครื่อง" value={amuletCount} detail="พร้อมชม" />
        <AdminStat icon="images" label="เครื่องประดับ" value={jewelryCount} detail="พร้อมชม" />
        <AdminStat icon="history" label="นาฬิกา" value={watchCount} detail="พร้อมชม" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="border border-outline-variant bg-surface-container-lowest p-6">
          <h3 className="font-headline-md text-headline-md text-on-surface">ทางลัดใช้งานบ่อย</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button
              className="flex min-h-11 items-center justify-between border border-outline-variant bg-surface px-4 py-3 text-left text-sm font-medium text-on-surface transition-colors hover:border-primary hover:text-primary"
              onClick={() => onSelect("add-item")}
              type="button"
            >
              เพิ่มสินค้าใหม่ <Icon name="arrow-right" size={16} />
            </button>
            <button
              className="flex min-h-11 items-center justify-between border border-outline-variant bg-surface px-4 py-3 text-left text-sm font-medium text-on-surface transition-colors hover:border-primary hover:text-primary"
              onClick={() => onSelect("inventory")}
              type="button"
            >
              เปิดรายการสินค้า <Icon name="arrow-right" size={16} />
            </button>
          </div>
        </div>

        <div className="border border-outline-variant bg-surface-container-lowest p-6">
          <h3 className="font-headline-md text-headline-md text-on-surface">สถานะการทำงาน</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-on-surface-variant">
            <li className="flex items-center gap-2.5"><Icon name="check" className="text-tertiary shrink-0" size={16} /> ระบบยืนยันตัวตนด้วย PIN ทำงานปกติ</li>
            <li className="flex items-center gap-2.5"><Icon name="check" className="text-tertiary shrink-0" size={16} /> หน้าแคตตาล็อกสาธารณะพร้อมแสดงผล</li>
            <li className="flex items-center gap-2.5">
              <Icon name="check" className={databaseConfigured ? "text-tertiary shrink-0" : "text-primary-fixed-dim shrink-0"} size={16} />
              {databaseConfigured ? "เชื่อมต่อฐานข้อมูล PostgreSQL แล้ว" : "แสดงข้อมูลตัวอย่าง (ยังไม่ได้ตั้งค่า PostgreSQL)"}
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function AdminStat({ icon, label, value, detail }: { icon: IconName; label: string; value: number; detail: string }) {
  return (
    <div className="border border-outline-variant bg-surface-container-lowest p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-on-surface-variant">{label}</p>
        <Icon name={icon} size={15} className="text-primary-fixed-dim shrink-0" />
      </div>
      <p className="mt-2 font-latin-serif text-3xl font-semibold text-on-surface tabular-nums">{value}</p>
      <p className="mt-0.5 text-xs text-ink-faint">{detail}</p>
    </div>
  );
}

function AdminAddItemPanel({
  databaseConfigured,
  formRef,
  onCreated,
  onSubmittingChange,
  onUploadingChange,
  saveDraftRef,
}: {
  databaseConfigured: boolean;
  formRef: RefObject<HTMLFormElement | null>;
  onCreated: (product: CatalogProduct) => void;
  onSubmittingChange: (submitting: boolean) => void;
  onUploadingChange: (uploading: boolean) => void;
  saveDraftRef: RefObject<(() => { ok: boolean; message: string }) | null>;
}) {
  const [draft, setDraft] = useState<AddItemDraft>(emptyDraft);
  const [restoredFromTime, setRestoredFromTime] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingSlots, setUploadingSlots] = useState<{ image: boolean; galleryOne: boolean; galleryTwo: boolean }>({
    image: false,
    galleryOne: false,
    galleryTwo: false,
  });
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; message: string } | null>(null);

  const isUploading = uploadingSlots.image || uploadingSlots.galleryOne || uploadingSlots.galleryTwo;

  useEffect(() => {
    onUploadingChange(isUploading);
    return () => onUploadingChange(false);
  }, [isUploading, onUploadingChange]);

  useEffect(() => {
    onSubmittingChange(isSubmitting);
    return () => onSubmittingChange(false);
  }, [isSubmitting, onSubmittingChange]);

  useEffect(() => {
    const stored = readStoredDraft();
    if (stored) {
      setDraft(stored);
      setRestoredFromTime(stored.savedAt ? formatThaiTimestamp(stored.savedAt) : "ก่อนหน้านี้");
    }
  }, []);

  const draftRef = useRef(draft);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    saveDraftRef.current = () => {
      try {
        const snapshot: AddItemDraft = { ...draftRef.current, savedAt: new Date().toISOString() };
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(snapshot));
        setRestoredFromTime(formatThaiTimestamp(snapshot.savedAt));
        return { ok: true, message: "บันทึกร่างเรียบร้อยแล้ว — ข้อมูลจะถูกกู้คืนเมื่อกลับมาหน้านี้" };
      } catch {
        return { ok: false, message: "บันทึกร่างไม่สำเร็จ เบราว์เซอร์ไม่อนุญาตให้เก็บข้อมูล" };
      }
    };

    return () => {
      saveDraftRef.current = null;
    };
  }, [saveDraftRef]);

  const updateField = <K extends keyof AddItemDraft>(key: K, value: AddItemDraft[K]) => {
    setDraft((current) => {
      if (key === "category") {
        const nextCategory = String(value);
        const allowedSubs = subcategoriesByCategory[nextCategory] ?? defaultSubcategories;
        const nextSub = allowedSubs.includes(current.subcategory) ? current.subcategory : "";
        return { ...current, category: nextCategory, subcategory: nextSub };
      }
      return { ...current, [key]: value };
    });
  };

  const resetDraft = () => {
    clearStoredDraft();
    setDraft(emptyDraft);
    setRestoredFromTime(null);
    setFeedback(null);
  };

  const subcategoryOptions = subcategoriesByCategory[draft.category] ?? defaultSubcategories;

  const submitProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    if (!databaseConfigured) {
      setFeedback({ tone: "error", message: "ยังไม่ได้ตั้งค่า DATABASE_URL จึงไม่สามารถบันทึกสินค้าได้" });
      return;
    }

    if (isUploading) {
      setFeedback({ tone: "error", message: "กรุณารอให้การอัปโหลดรูปภาพเสร็จสิ้นก่อนบันทึก" });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    const categoryMap: Record<string, ProductCategory> = {
      ทองคำ: "gold",
      เหรียญ: "coins",
      ธนบัตร: "coins",
      พระเครื่อง: "amulets",
      วัตถุมงคล: "amulets",
      เครื่องประดับ: "jewelry",
      นาฬิกา: "watches",
    };

    const categoryLabel = draft.category.trim();
    const name = draft.title.trim();
    const description = draft.description.trim();
    const category = categoryMap[categoryLabel] ?? categoryLabel;
    const subcategory = draft.subcategory.trim();
    const rawPrice = draft.price.trim();
    const priceNumber = Number(rawPrice);
    const price = rawPrice && Number.isFinite(priceNumber) && priceNumber > 0
      ? `฿${new Intl.NumberFormat("th-TH").format(priceNumber)}`
      : "สอบถามราคา";
    const image = draft.image.trim();
    const gallery = [image, draft.galleryOne.trim(), draft.galleryTwo.trim()]
      .filter(Boolean)
      .map((src, index) => ({ id: index, src, alt: name }));

    if (!image) {
      setFeedback({ tone: "error", message: "กรุณาอัปโหลดภาพหลักก่อนบันทึกสินค้า" });
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: draft.slug.trim(),
          category,
          name,
          eyebrow: [categoryLabel, subcategory].filter(Boolean).join(" · "),
          shortDescription: draft.shortDescription.trim(),
          description,
          image,
          gallery,
          year: draft.year.trim(),
          material: draft.material.trim(),
          condition: draft.condition.trim(),
          status: draft.listingType === "auction" ? "เปิดประมูล" : "ราคาคงที่",
          price,
        }),
      });
      const result: unknown = await response.json().catch(() => null);
      const resultMessage = typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
        ? result.error
        : "บันทึกสินค้าไม่สำเร็จ";

      if (!response.ok) {
        setFeedback({ tone: "error", message: resultMessage });
        return;
      }

      clearStoredDraft();
      setDraft(emptyDraft);
      setRestoredFromTime(null);
      if (typeof result === "object" && result !== null && "product" in result) {
        onCreated((result as { product: CatalogProduct }).product);
      }
    } catch {
      setFeedback({ tone: "error", message: "เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="space-y-8" id="add-item">
      <div className="border-b border-outline-variant pb-5">
        <p className="text-xs font-medium text-primary">ลงรายการสะสมใหม่</p>
        <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">เพิ่มข้อมูลของสะสม</h2>
        <p className="mt-2 max-w-2xl text-sm text-on-surface-variant">กรอกข้อมูลและแนบรูปภาพสินค้า จากนั้นกดบันทึกเพื่อเผยแพร่ลงแคตตาล็อกหน้าร้าน</p>
      </div>

      {!databaseConfigured ? (
        <p className="border-l-2 border-error bg-error-container px-4 py-3 text-sm text-on-error-container" role="alert">
          ยังไม่ได้ตั้งค่า <code>DATABASE_URL</code> ระบบจึงยังอัปโหลดรูปและบันทึกสินค้าใหม่ไม่ได้
        </p>
      ) : null}

      {restoredFromTime ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-outline bg-surface-container-lowest px-4 py-3" role="status">
          <p className="text-sm text-on-surface">
            กำลังใช้งานข้อมูลร่างที่บันทึกไว้เมื่อ <span className="font-semibold text-primary tabular-nums">{restoredFromTime}</span>
          </p>
          <button
            className="inline-flex min-h-10 items-center border border-outline px-3 py-1 text-xs font-medium text-on-surface transition-colors hover:border-error hover:text-error"
            onClick={resetDraft}
            type="button"
          >
            ล้างร่าง
          </button>
        </div>
      ) : null}

      <form ref={formRef} className="space-y-10 border border-outline-variant bg-surface-container-lowest p-6 md:p-10" onSubmit={submitProduct}>
        <FormSection icon="category" title="01. การจัดหมวดหมู่">
          <div className="grid grid-cols-1 gap-6 pt-2 md:grid-cols-2">
            <SelectField
              id="category"
              label="หมวดหมู่หลัก"
              onChange={(value) => updateField("category", value)}
              options={["ทองคำ", "เหรียญ", "ธนบัตร", "พระเครื่อง", "วัตถุมงคล", "เครื่องประดับ", "นาฬิกา"]}
              placeholder="เลือกหมวดหมู่..."
              required
              value={draft.category}
            />
            <SelectField
              id="subcategory"
              label="หมวดหมู่ย่อย"
              onChange={(value) => updateField("subcategory", value)}
              options={subcategoryOptions}
              placeholder="เลือกหมวดหมู่ย่อย..."
              value={draft.subcategory}
            />
          </div>
        </FormSection>

        <FormSection icon="images" title="02. รูปภาพสินค้า" aside="ภาพหลักจำเป็นต้องมี">
          <div className="grid grid-cols-2 gap-4 pt-2 sm:h-[380px] sm:grid-cols-3">
            <UploadArea
              className="col-span-2 min-h-[220px] sm:row-span-2 sm:min-h-0"
              detail="JPEG, PNG หรือ WebP"
              disabled={!databaseConfigured}
              icon="image-plus"
              label="อัปโหลดภาพหลัก"
              large
              name="image"
              onChange={(url) => updateField("image", url)}
              onUploadingChange={(uploading) => setUploadingSlots((prev) => ({ ...prev, image: uploading }))}
              value={draft.image}
            />
            <UploadArea
              className="min-h-[140px] sm:min-h-0"
              disabled={!databaseConfigured}
              label="ภาพรายละเอียด"
              name="galleryOne"
              onChange={(url) => updateField("galleryOne", url)}
              onUploadingChange={(uploading) => setUploadingSlots((prev) => ({ ...prev, galleryOne: uploading }))}
              value={draft.galleryOne}
            />
            <UploadArea
              className="min-h-[140px] sm:min-h-0"
              disabled={!databaseConfigured}
              label="ภาพประกอบ"
              name="galleryTwo"
              onChange={(url) => updateField("galleryTwo", url)}
              onUploadingChange={(uploading) => setUploadingSlots((prev) => ({ ...prev, galleryTwo: uploading }))}
              value={draft.galleryTwo}
            />
          </div>
          <p className="mt-3 text-xs leading-6 text-ink-faint">กดที่กรอบเพื่อเลือกไฟล์ ระบบจะย่อขนาดให้อัตโนมัติแล้วอัปโหลดทันที รอจนขึ้นว่า &ldquo;อัปโหลดแล้ว&rdquo; ก่อนกดบันทึก</p>
        </FormSection>

        <FormSection icon="info" title="03. รายละเอียดวัตถุสะสม">
          <div className="space-y-6 pt-2">
            <TextField id="title" label="ชื่อรายการ" large onChange={(value) => updateField("title", value)} placeholder="เช่น เหรียญทองคำรุ่นหายาก" required value={draft.title} />
            <TextField id="slug" label="Slug สำหรับ URL" onChange={(value) => updateField("slug", value)} placeholder="เช่น phra-somdej-รุ่นพิเศษ" required value={draft.slug} />
            <TextField id="shortDescription" label="คำอธิบายสั้น" onChange={(value) => updateField("shortDescription", value)} placeholder="ข้อความสั้นสำหรับแสดงในแคตตาล็อก" value={draft.shortDescription} />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <TextField id="year" label="ยุค / ปี" onChange={(value) => updateField("year", value)} placeholder="เช่น พ.ศ. 2500" value={draft.year} />
              <TextField id="material" label="วัสดุหลัก" onChange={(value) => updateField("material", value)} placeholder="เช่น ทองคำ 96.5%" value={draft.material} />
              <SelectField id="condition" label="สภาพสินค้า" onChange={(value) => updateField("condition", value)} options={["ใหม่ / ไม่ผ่านการใช้งาน", "ดีเยี่ยม", "ดีตามอายุ", "ต้องบูรณะ"]} placeholder="เลือกสภาพสินค้า..." value={draft.condition} />
            </div>
          </div>
        </FormSection>

        <FormSection icon="history" title="04. ที่มาและประวัติ">
          <div className="pt-2">
            <label className="block text-xs font-medium text-on-surface-variant" htmlFor="description">รายละเอียดและเรื่องราวของชิ้นงาน</label>
            <textarea
              className="mt-2.5 w-full resize-y border border-outline-variant bg-surface p-4 font-body-md text-body-md text-on-surface placeholder:text-ink-faint focus:border-primary focus:ring-0"
              id="description"
              name="description"
              onChange={(event) => updateField("description", event.target.value)}
              placeholder="เล่าที่มา ประวัติการครอบครอง และจุดเด่นของชิ้นงาน เพื่อช่วยให้นักสะสมตัดสินใจได้อย่างมั่นใจ"
              rows={5}
              value={draft.description}
            />
          </div>
        </FormSection>

        <FormSection icon="landmark" title="05. รูปแบบการขาย">
          <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
            <ListingType
              checked={draft.listingType === "fixed"}
              description="กำหนดราคาที่ชัดเจน เหมาะสำหรับชิ้นงานที่มีมูลค่าอ้างอิง"
              icon="tag"
              onChange={() => updateField("listingType", "fixed")}
              title="ราคาคงที่"
              value="fixed"
            />
            <ListingType
              checked={draft.listingType === "auction"}
              description="ให้ตลาดเป็นผู้กำหนดราคา พร้อมนัดหมายรอบประมูล"
              icon="gavel"
              onChange={() => updateField("listingType", "auction")}
              title="เปิดประมูล"
              value="auction"
            />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-on-surface-variant" htmlFor="price">ราคาประเมิน / ราคาที่ต้องการ (บาท)</label>
              <div className="mt-2 flex items-center border-b border-outline-variant focus-within:border-primary">
                <span aria-hidden="true" className="shrink-0 font-headline-lg text-headline-lg text-ink-faint">฿</span>
                <input
                  className="admin-price-input w-full border-0 bg-transparent py-2 pl-3 font-headline-lg text-headline-lg text-on-surface tabular-nums focus:border-0 focus:ring-0"
                  id="price"
                  min="0"
                  name="price"
                  onChange={(event) => updateField("price", event.target.value)}
                  placeholder="0.00"
                  step="0.01"
                  type="number"
                  value={draft.price}
                />
              </div>
            </div>
          </div>
        </FormSection>

        {feedback ? (
          <p
            className={`border-l-2 px-4 py-3 text-sm ${
              feedback.tone === "success" ? "border-tertiary bg-tertiary-container text-on-tertiary-container" : "border-error bg-error-container text-on-error-container"
            }`}
            role="status"
          >
            {feedback.message}
          </p>
        ) : null}

        <button
          className="btn-primary min-h-11 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting || isUploading || !databaseConfigured}
          type="submit"
        >
          {isSubmitting ? "กำลังบันทึก..." : isUploading ? "กำลังอัปโหลดรูป..." : "บันทึกสินค้า"} <Icon name="arrow-right" size={16} />
        </button>
      </form>
    </section>
  );
}

function AdminInventory({
  products,
  databaseConfigured,
  initialNotice,
  onDeleted,
}: {
  products: CatalogProduct[];
  databaseConfigured: boolean;
  initialNotice: string | null;
  onDeleted: (deletedId: string) => void;
}) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; message: string } | null>(
    initialNotice ? { tone: "success", message: initialNotice } : null,
  );

  useEffect(() => {
    if (initialNotice) {
      setFeedback({ tone: "success", message: initialNotice });
    }
  }, [initialNotice]);

  const deleteProduct = async (product: CatalogProduct) => {
    if (!databaseConfigured) {
      return;
    }

    if (!window.confirm(`ลบ "${product.name}" ออกจากแคตตาล็อกถาวรหรือไม่? การลบนี้ย้อนกลับไม่ได้`)) {
      return;
    }

    setPendingId(product.id);
    setFeedback(null);

    try {
      const response = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, { method: "DELETE" });
      const result: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const message = typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
          ? result.error
          : "ลบสินค้าไม่สำเร็จ";
        setFeedback({ tone: "error", message });
        return;
      }

      setFeedback({ tone: "success", message: `ลบ "${product.name}" แล้ว` });
      onDeleted(product.id);
    } catch {
      setFeedback({ tone: "error", message: "เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่" });
    } finally {
      setPendingId(null);
    }
  };

  return (
    <section className="space-y-6" id="inventory">
      <div className="border-b border-outline-variant pb-5">
        <p className="text-xs font-medium text-primary">คลังสินค้าหน้าร้าน</p>
        <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">รายการสินค้าปัจจุบัน</h2>
        <p className="mt-2 max-w-2xl text-sm text-on-surface-variant">กดชื่อรายการเพื่อเปิดดูหน้าสินค้าสาธารณะ หรือกดลบเพื่อเอาออกจากแคตตาล็อก</p>
      </div>

      {!databaseConfigured ? (
        <p className="border-l-2 border-error bg-error-container px-4 py-3 text-sm text-on-error-container" role="alert">
          ยังไม่ได้ตั้งค่า <code>DATABASE_URL</code> รายการด้านล่างเป็นข้อมูลตัวอย่างในโค้ด จึงยังไม่สามารถลบรายการได้
        </p>
      ) : null}

      {feedback ? (
        <p
          className={`border-l-2 px-4 py-3 text-sm ${
            feedback.tone === "success" ? "border-tertiary bg-tertiary-container text-on-tertiary-container" : "border-error bg-error-container text-on-error-container"
          }`}
          role="status"
        >
          {feedback.message}
        </p>
      ) : null}

      <div className="overflow-x-auto border border-outline-variant bg-surface-container-lowest">
        <table className="min-w-full text-left">
          <thead className="border-b border-outline-variant bg-surface-container-low">
            <tr className="text-xs font-medium text-on-surface-variant">
              <th className="px-5 py-3.5">รายการ</th>
              <th className="px-5 py-3.5">หมวดหมู่</th>
              <th className="px-5 py-3.5">สถานะ</th>
              <th className="px-5 py-3.5 text-right">ราคา</th>
              <th className="px-5 py-3.5 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/70">
            {products.map((product) => (
              <tr className="transition-colors hover:bg-surface" key={product.id}>
                <td className="px-5 py-4">
                  <Link className="font-headline-md text-[16px] font-medium text-on-surface transition-colors hover:text-primary" href={`/products/${product.slug}`}>
                    {product.name}
                  </Link>
                  <p className="mt-0.5 max-w-md text-xs text-on-surface-variant">{product.shortDescription}</p>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-sm text-on-surface-variant">{categoryLabels[product.category]}</td>
                <td className="whitespace-nowrap px-5 py-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
                    {product.status}
                  </span>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold text-on-surface tabular-nums">{product.price}</td>
                <td className="whitespace-nowrap px-5 py-4 text-right">
                  <button
                    className="inline-flex min-h-11 items-center gap-1.5 border border-outline-variant px-3 py-2 text-xs font-medium text-on-surface-variant transition-colors hover:border-error hover:text-error disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={!databaseConfigured || pendingId === product.id}
                    onClick={() => deleteProduct(product)}
                    title={!databaseConfigured ? "ต้องตั้งค่า DATABASE_URL ก่อนจึงจะลบได้" : undefined}
                    type="button"
                  >
                    <Icon name="close" size={14} />
                    {pendingId === product.id ? "กำลังลบ..." : "ลบ"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function AdminSales({
  counts: initialCounts,
  inquiries: initialInquiries,
  databaseConfigured,
}: {
  counts: InquiryCounts;
  inquiries: Inquiry[];
  databaseConfigured: boolean;
}) {
  const [rows, setRows] = useState<Inquiry[]>(initialInquiries);
  const [counts, setCounts] = useState<InquiryCounts>(initialCounts);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    setRows(initialInquiries);
    setCounts(initialCounts);
  }, [initialInquiries, initialCounts]);

  const updateStatus = async (inquiryId: string, nextStatus: InquiryStatus) => {
    setUpdatingId(inquiryId);
    setFeedback(null);

    try {
      const response = await fetch(`/api/admin/inquiries/${encodeURIComponent(inquiryId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const result: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const message = typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
          ? result.error
          : "อัปเดตสถานะไม่สำเร็จ";
        setFeedback({ tone: "error", message });
        return;
      }

      const data = result as { inquiry: Inquiry; counts: InquiryCounts };
      setRows((current) => current.map((item) => (item.id === inquiryId ? data.inquiry : item)));
      setCounts(data.counts);
      setFeedback({ tone: "success", message: `อัปเดตสถานะเป็น "${inquiryStatusLabels[nextStatus]}" แล้ว` });
    } catch {
      setFeedback({ tone: "error", message: "เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่" });
    } finally {
      setUpdatingId(null);
    }
  };

  const loadMore = async () => {
    if (loadingMore) {
      return;
    }

    setLoadingMore(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/admin/inquiries?limit=25&offset=${rows.length}`);
      const result: unknown = await response.json().catch(() => null);

      if (!response.ok || typeof result !== "object" || result === null || !("inquiries" in result)) {
        setFeedback({ tone: "error", message: "โหลดข้อความเพิ่มเติมไม่สำเร็จ" });
        return;
      }

      const data = result as { inquiries: Inquiry[]; counts: InquiryCounts };
      setRows((current) => {
        const existingIds = new Set(current.map((item) => item.id));
        const additions = data.inquiries.filter((item) => !existingIds.has(item.id));
        return [...current, ...additions];
      });
      setCounts(data.counts);
    } catch {
      setFeedback({ tone: "error", message: "เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่" });
    } finally {
      setLoadingMore(false);
    }
  };

  const hasMore = rows.length < counts.total;

  return (
    <section className="space-y-6" id="sales">
      <div className="border-b border-outline-variant pb-5">
        <p className="text-xs font-medium text-primary">ข้อความและการนัดหมาย</p>
        <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">การขายและการติดต่อ</h2>
        <p className="mt-2 max-w-2xl text-sm text-on-surface-variant">ข้อความที่ลูกค้าส่งจากหน้าติดต่อและหน้าสินค้าจะรวมอยู่ที่นี่</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <AdminStat icon="mail" label="สอบถามใหม่" value={counts.new} detail="รอตอบกลับ" />
        <AdminStat icon="receipt" label="ข้อความทั้งหมด" value={counts.total} detail="ตั้งแต่เริ่มใช้งาน" />
        <AdminStat icon="map-pin" label="นัดหมายเข้าชม" value={counts.appointments} detail="รอยืนยันเวลา" />
      </div>

      {!databaseConfigured ? (
        <p className="border-l-2 border-error bg-error-container px-4 py-3 text-sm text-on-error-container" role="alert">
          ยังไม่ได้ตั้งค่า <code>DATABASE_URL</code> ระบบจึงยังรับข้อความจากลูกค้าไม่ได้ — หน้าเว็บจะแจ้งลูกค้าให้ติดต่อร้านโดยตรงแทน
        </p>
      ) : null}

      {feedback ? (
        <p
          className={`border-l-2 px-4 py-3 text-sm ${
            feedback.tone === "success" ? "border-tertiary bg-tertiary-container text-on-tertiary-container" : "border-error bg-error-container text-on-error-container"
          }`}
          role="status"
        >
          {feedback.message}
        </p>
      ) : null}

      <div className="overflow-x-auto border border-outline-variant bg-surface-container-lowest">
        <table className="min-w-full text-left">
          <thead className="border-b border-outline-variant bg-surface-container-low">
            <tr className="text-xs font-medium text-on-surface-variant">
              <th className="px-5 py-3.5">ผู้ติดต่อ</th>
              <th className="px-5 py-3.5">ประเภท / หัวข้อ</th>
              <th className="px-5 py-3.5">รายการที่สนใจ</th>
              <th className="px-5 py-3.5">สถานะ</th>
              <th className="whitespace-nowrap px-5 py-3.5 text-right">เมื่อ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/70">
            {rows.length === 0 ? (
              <tr>
                <td className="px-5 py-10 text-center text-sm text-on-surface-variant" colSpan={5}>ยังไม่มีข้อความจากลูกค้า</td>
              </tr>
            ) : rows.map((inquiry) => {
              const topicLabel = inquiry.topic ? inquiryTopicLabels[inquiry.topic] ?? inquiry.topic : "";

              return (
                <tr className="transition-colors hover:bg-surface" key={inquiry.id}>
                  <td className="px-5 py-4">
                    <p className="font-medium text-on-surface">{inquiry.name}</p>
                    <p className="mt-0.5 text-xs text-on-surface-variant tabular-nums">
                      {[inquiry.phone, inquiry.email].filter(Boolean).join(" · ") || "ไม่ได้ระบุช่องทางติดต่อ"}
                    </p>
                    {inquiry.message ? <p className="mt-2 max-w-md text-sm text-on-surface-variant">{inquiry.message}</p> : null}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-sm text-on-surface-variant">
                    <span className="block">{inquiryKindLabels[inquiry.kind]}</span>
                    {topicLabel ? (
                      <span className="mt-1 inline-block border border-primary/30 bg-primary/5 px-2 py-0.5 text-xs font-medium text-primary">
                        {topicLabel}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-4 text-sm text-on-surface-variant">
                    {inquiry.productSlug
                      ? <Link className="font-medium text-primary hover:underline underline-offset-4" href={`/products/${inquiry.productSlug}`}>{inquiry.productName}</Link>
                      : inquiry.productName || "—"}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <select
                      aria-label={`เปลี่ยนสถานะข้อความของ ${inquiry.name}`}
                      className="min-h-10 cursor-pointer border border-outline bg-surface px-2.5 py-1 text-xs font-medium text-on-surface focus:border-primary disabled:opacity-50"
                      disabled={!databaseConfigured || updatingId === inquiry.id}
                      onChange={(event) => updateStatus(inquiry.id, event.target.value as InquiryStatus)}
                      value={inquiry.status}
                    >
                      <option value="new">{inquiryStatusLabels.new}</option>
                      <option value="read">{inquiryStatusLabels.read}</option>
                      <option value="done">{inquiryStatusLabels.done}</option>
                    </select>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right text-xs text-ink-faint tabular-nums">
                    {formatThaiTimestamp(inquiry.createdAt)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {hasMore ? (
        <div className="flex justify-center">
          <button
            className="btn-ghost min-h-11 disabled:opacity-50"
            disabled={loadingMore}
            onClick={loadMore}
            type="button"
          >
            {loadingMore ? "กำลังโหลด..." : `โหลดข้อความเพิ่มเติม (${rows.length}/${counts.total})`}
          </button>
        </div>
      ) : null}
    </section>
  );
}

function AdminSettings() {
  const [saved, setSaved] = useState(false);

  return (
    <section className="space-y-6" id="settings">
      <div className="border-b border-outline-variant pb-5">
        <p className="text-xs font-medium text-primary">ข้อมูลประจำร้าน</p>
        <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">ตั้งค่าข้อมูลร้าน</h2>
        <p className="mt-2 max-w-2xl text-sm text-on-surface-variant">เตรียมข้อมูลติดต่อสำหรับเชื่อมเข้าฐานข้อมูลร้านค้าในขั้นถัดไป</p>
      </div>
      <form
        className="max-w-2xl space-y-6 border border-outline-variant bg-surface-container-lowest p-6 md:p-8"
        onSubmit={(event) => {
          event.preventDefault();
          setSaved(true);
        }}
      >
        <TextField id="store-name" label="ชื่อร้าน" placeholder="KORN & COINS · กร เหรียญทองคำ" />
        <TextField id="store-phone" label="เบอร์โทรศัพท์" placeholder={shopContact.phone} />
        <TextField id="store-email" label="อีเมล" placeholder={shopContact.email} />
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn-primary" type="submit">บันทึกการตั้งค่า</button>
          {saved ? <p className="text-sm font-medium text-tertiary" role="status">บันทึกข้อมูลในหน้าจอนี้แล้ว</p> : null}
        </div>
        <p className="border-l-2 border-primary-fixed bg-surface-container-low px-4 py-3 text-xs leading-6 text-on-surface-variant">
          หมายเหตุ: ปุ่มนี้เป็นการทำงานระดับหน้าจอเท่านั้น หากต้องการให้ข้อมูลคงอยู่ทุกเครื่อง ต้องเชื่อมฐานข้อมูล
        </p>
      </form>
    </section>
  );
}

function FormSection({ icon, title, aside, children }: { icon: IconName; title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between border-b border-outline-variant pb-2.5">
        <h3 className="flex items-center gap-2.5 font-headline-md text-headline-md text-on-surface">
          <Icon name={icon} size={18} className="text-primary" />
          {title}
        </h3>
        {aside ? <span className="text-xs text-ink-faint">{aside}</span> : null}
      </div>
      {children}
    </section>
  );
}

function SelectField({
  id,
  label,
  placeholder,
  options,
  required = false,
  value,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  options: string[];
  required?: boolean;
  value?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <div className="relative">
      <label className="block text-xs font-medium text-on-surface-variant" htmlFor={id}>{label}</label>
      <select
        required={required}
        className="mt-1.5 w-full cursor-pointer appearance-none border-b border-outline-variant bg-transparent py-2 pr-7 font-body-md text-body-md text-on-surface focus:border-primary focus:ring-0"
        id={id}
        name={id}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        value={value ?? ""}
      >
        <option disabled value="">{placeholder}</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
      <Icon name="chevron-down" size={16} className="pointer-events-none absolute bottom-2.5 right-0 text-ink-faint" />
    </div>
  );
}

function TextField({
  id,
  label,
  placeholder,
  large = false,
  defaultValue,
  value,
  onChange,
  required = false,
}: {
  id: string;
  label: string;
  placeholder: string;
  large?: boolean;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  required?: boolean;
}) {
  const controlledProps = value !== undefined
    ? { value, onChange: onChange ? (event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value) : undefined }
    : { defaultValue };

  return (
    <div>
      <label className="block text-xs font-medium text-on-surface-variant" htmlFor={id}>{label}</label>
      <input
        required={required}
        {...controlledProps}
        className={`mt-1.5 w-full border-b border-outline-variant bg-transparent py-2 text-on-surface placeholder:text-ink-faint focus:border-primary focus:ring-0 ${
          large ? "font-headline-lg text-[24px] placeholder:font-body-md placeholder:text-base" : "font-body-md text-body-md"
        }`}
        id={id}
        name={id}
        placeholder={placeholder}
        type="text"
      />
    </div>
  );
}

function ListingType({
  value,
  title,
  icon,
  description,
  checked,
  onChange,
}: {
  value: string;
  title: string;
  icon: IconName;
  description: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="cursor-pointer">
      <input checked={checked} className="peer sr-only" name="listing_type" onChange={onChange} type="radio" value={value} />
      <div className="flex h-full flex-col gap-2.5 border border-outline-variant bg-surface p-5 transition-colors peer-checked:border-primary peer-checked:bg-surface-container-lowest">
        <div className="flex items-center justify-between">
          <span className="font-body-md text-sm font-semibold text-on-surface">{title}</span>
          <Icon name={icon} size={17} className="text-primary-fixed-dim" />
        </div>
        <p className="text-xs leading-relaxed text-on-surface-variant">{description}</p>
      </div>
    </label>
  );
}

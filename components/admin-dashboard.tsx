"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AdminProductForm } from "./admin-product-form";
import { categoryLabels, type CatalogProduct } from "./catalog-data";
import { DashboardActions } from "./dashboard-actions";
import { Icon, type IconName } from "./icons";
import { MobileDashboardMenu, type AdminSection } from "./mobile-dashboard-menu";
import { shopContact } from "./site-data";
import type { AdminPinSource } from "../lib/admin-auth";
import type { Inquiry, InquiryCounts, InquiryStatus } from "../lib/inquiry-repository";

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
  "add-item": "เลือกประเภท ใส่รูป ชื่อ และราคา ก็ลงขายได้เลย",
  inventory: "ตรวจสอบและจัดการรายการสินค้าที่แสดงอยู่บนเว็บ",
  sales: "ติดตามข้อความสอบถามและการนัดหมายเข้าชมหน้าร้าน",
  settings: "จัดการลิงก์ตั้งรหัส PIN ส่วนตัวสำหรับเจ้าของร้าน และดูข้อมูลติดต่อประจำร้าน",
};

const sidebarItems: Array<{ label: string; section: AdminSection; icon: IconName }> = [
  { label: "ภาพรวม", section: "overview", icon: "dashboard" },
  { label: "เพิ่มรายการใหม่", section: "add-item", icon: "add-circle" },
  { label: "รายการสินค้า", section: "inventory", icon: "inventory" },
  { label: "การขาย", section: "sales", icon: "receipt" },
  { label: "ตั้งค่า", section: "settings", icon: "settings" },
];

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
  pinSource?: AdminPinSource;
  pinUpdatedAt?: string | null;
}

export function AdminDashboard({
  products,
  databaseConfigured,
  inquiries,
  inquiryCounts,
  pinSource = "env",
  pinUpdatedAt = null,
}: AdminDashboardProps) {
  const [activeSection, setActiveSection] = useState<AdminSection>("overview");
  const [catalogItems, setCatalogItems] = useState<CatalogProduct[]>(products);
  const [isSubmittingItem, setIsSubmittingItem] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [editingProduct, setEditingProduct] = useState<CatalogProduct | null>(null);
  const [inventoryNotice, setInventoryNotice] = useState<string | null>(null);
  const addItemFormRef = useRef<HTMLFormElement>(null);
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
    setEditingProduct(null);
    if (section !== "inventory") {
      setInventoryNotice(null);
    }
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${section}`);
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, []);

  const submitAddItem = () => {
    addItemFormRef.current?.requestSubmit();
  };

  const editProduct = (product: CatalogProduct) => {
    selectSection("add-item");
    setEditingProduct(product);
  };

  const handleProductSaved = (product: CatalogProduct) => {
    setCatalogItems((current) => editingProduct
      ? current.map((item) => item.id === product.id ? product : item)
      : [product, ...current]);
    setInventoryNotice(editingProduct ? `บันทึกการแก้ไข "${product.name}" แล้ว` : `ลงสินค้า "${product.name}" บนเว็บแล้ว`);
    setEditingProduct(null);
    setActiveSection("inventory");
    window.history.replaceState(null, "", "#inventory");
    window.scrollTo({ top: 0, behavior: "instant" });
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
              <Image fill className="object-cover" sizes="40px" src="/images/shop-owner-front.jpg" alt="เจ้าของร้าน KORN & COINS" />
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
          description={editingProduct ? editingProduct.name : sectionDescriptions[activeSection]}
          isSubmitting={isSubmittingItem}
          isUploading={isUploadingImage}
          onAddNew={() => selectSection("add-item")}
          onPublish={activeSection === "add-item" ? submitAddItem : undefined}
          publishLabel={editingProduct ? "บันทึกการแก้ไข" : "ลงสินค้าบนเว็บ"}
          showListingActions={activeSection === "add-item"}
          title={editingProduct ? "แก้ไขสินค้า" : sectionLabels[activeSection]}
        />
        <div className="flex-1 overflow-y-auto p-gutter md:p-10">
          <div className="mx-auto max-w-5xl pb-16">
            {activeSection === "overview" ? (
              <AdminOverview
                databaseConfigured={databaseConfigured}
                onSelect={selectSection}
                pinSource={pinSource}
                products={catalogItems}
              />
            ) : null}
            {activeSection === "add-item" ? (
              <AdminProductForm
                databaseConfigured={databaseConfigured}
                formRef={addItemFormRef}
                key={editingProduct?.id ?? "new"}
                onCancel={() => selectSection("inventory")}
                onSaved={handleProductSaved}
                onSubmittingChange={setIsSubmittingItem}
                onUploadingChange={setIsUploadingImage}
                product={editingProduct}
              />
            ) : null}
            {activeSection === "inventory" ? (
              <AdminInventory
                databaseConfigured={databaseConfigured}
                initialNotice={inventoryNotice}
                onDeleted={handleProductDeleted}
                onEdit={editProduct}
                products={catalogItems}
              />
            ) : null}
            {activeSection === "sales" ? <AdminSales counts={inquiryCounts} databaseConfigured={databaseConfigured} inquiries={inquiries} /> : null}
            {activeSection === "settings" ? (
              <AdminSettings
                databaseConfigured={databaseConfigured}
                pinSource={pinSource}
                pinUpdatedAt={pinUpdatedAt}
              />
            ) : null}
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
  pinSource,
}: {
  onSelect: (section: AdminSection) => void;
  products: CatalogProduct[];
  databaseConfigured: boolean;
  pinSource: AdminPinSource;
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
            <li className="flex items-center gap-2.5">
              <Icon name="check" className={pinSource === "database" ? "text-tertiary shrink-0" : "text-primary-fixed-dim shrink-0"} size={16} />
              {pinSource === "database"
                ? "เจ้าของร้านตั้งรหัส PIN ส่วนตัวแบบเข้ารหัสแล้ว"
                : "กำลังใช้ PIN เริ่มต้นจากระบบ (สามารถส่งลิงก์ให้เจ้าของร้านตั้ง PIN ส่วนตัวได้ในหน้าตั้งค่า)"}
            </li>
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

function AdminInventory({
  products,
  databaseConfigured,
  initialNotice,
  onDeleted,
  onEdit,
}: {
  products: CatalogProduct[];
  databaseConfigured: boolean;
  initialNotice: string | null;
  onDeleted: (deletedId: string) => void;
  onEdit: (product: CatalogProduct) => void;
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
        <p className="mt-2 max-w-2xl text-sm text-on-surface-variant">กดชื่อรายการเพื่อเปิดดูหน้าสินค้าสาธารณะ กดแก้ไขเพื่อเปลี่ยนราคาหรือข้อมูล หรือกดลบเพื่อเอาออกจากเว็บ</p>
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
              <th className="hidden px-5 py-3.5 sm:table-cell">หมวดหมู่</th>
              <th className="hidden px-5 py-3.5 sm:table-cell">สถานะ</th>
              <th className="hidden px-5 py-3.5 text-right sm:table-cell">ราคา</th>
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
                  <p className="mt-1 text-sm font-semibold text-on-surface tabular-nums sm:hidden">{product.price}</p>
                </td>
                <td className="hidden whitespace-nowrap px-5 py-4 text-sm sm:table-cell text-on-surface-variant">{categoryLabels[product.category]}</td>
                <td className="hidden whitespace-nowrap px-5 py-4 sm:table-cell">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
                    {product.status}
                  </span>
                </td>
                <td className="hidden whitespace-nowrap px-5 py-4 text-right text-sm sm:table-cell font-semibold text-on-surface tabular-nums">{product.price}</td>
                <td className="px-5 py-4 text-right sm:whitespace-nowrap">
                  <button
                    className="mb-2 inline-flex min-h-11 items-center sm:mb-0 sm:mr-2 border border-outline-variant px-3 py-2 text-xs font-medium text-on-surface transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={!databaseConfigured || pendingId === product.id}
                    onClick={() => onEdit(product)}
                    type="button"
                  >
                    แก้ไข
                  </button>
                  <button
                    className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap border border-outline-variant px-3 py-2 text-xs font-medium text-on-surface-variant transition-colors hover:border-error hover:text-error disabled:cursor-not-allowed disabled:opacity-50"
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
                    {inquiry.message ? <p className="mt-2 max-w-md whitespace-pre-wrap break-words text-sm text-on-surface-variant">{inquiry.message}</p> : null}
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

const RESET_LINK_TTL_OPTIONS = [
  { minutes: 30, label: "30 นาที" },
  { minutes: 60, label: "1 ชั่วโมง" },
  { minutes: 24 * 60, label: "24 ชั่วโมง" },
] as const;

function AdminSettings({
  databaseConfigured,
  pinSource,
  pinUpdatedAt,
}: {
  databaseConfigured: boolean;
  pinSource: AdminPinSource;
  pinUpdatedAt: string | null;
}) {
  const [ttlMinutes, setTtlMinutes] = useState<number>(60);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [error, setError] = useState("");

  const handleGenerateLink = async () => {
    if (isGenerating || !databaseConfigured) {
      return;
    }

    setError("");
    setCopyStatus("idle");
    setIsGenerating(true);

    try {
      const response = await fetch("/api/admin/pin-reset-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ttlMinutes }),
      });

      const result: unknown = await response.json().catch(() => null);
      const record = typeof result === "object" && result !== null ? (result as Record<string, unknown>) : null;

      if (!response.ok) {
        const message =
          record && typeof record.message === "string"
            ? record.message
            : "ไม่สามารถสร้างลิงก์รีเซ็ต PIN ได้ กรุณาลองใหม่";
        setError(message);
        return;
      }

      const path = record && typeof record.path === "string" ? record.path : "";
      const canonicalOrigin = record && typeof record.origin === "string" ? record.origin : "";
      const expiresAt = record && typeof record.expiresAt === "string" ? record.expiresAt : "";

      if (!path) {
        setError("ไม่ได้รับลิงก์จากระบบ กรุณาลองใหม่");
        return;
      }

      const baseOrigin = canonicalOrigin || window.location.origin;
      setGeneratedLink({ url: `${baseOrigin}${path}`, expiresAt });
    } catch {
      setError("เชื่อมต่อระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyLink = async () => {
    if (!generatedLink) {
      return;
    }

    try {
      await navigator.clipboard.writeText(generatedLink.url);
      setCopyStatus("copied");
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = generatedLink.url;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        setCopyStatus("copied");
      } catch {
        setCopyStatus("failed");
      }
    }
  };

  return (
    <section className="space-y-6" id="settings">
      <div className="border border-outline-variant bg-surface-container-lowest p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-variant pb-5">
          <div>
            <p className="flex items-center gap-2 text-xs font-medium text-primary">
              <Icon name="key" size={14} />
              ความปลอดภัยและความเป็นส่วนตัว
            </p>
            <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">
              ลิงก์รีเซ็ต PIN สำหรับเจ้าของร้าน
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-on-surface-variant">
              สร้างลิงก์แบบใช้ครั้งเดียวเพื่อส่งให้เจ้าของร้านกรอกรหัส PIN ใหม่ด้วยตนเอง โดยไม่มีใครทราบรหัสของเจ้าของร้าน
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium ${
              pinSource === "database"
                ? "border-tertiary/40 bg-tertiary-container text-tertiary"
                : "border-primary/40 bg-surface-container-low text-primary"
            }`}
          >
            <Icon name={pinSource === "database" ? "shield-check" : "shield"} size={14} />
            {pinSource === "database" ? "เจ้าของร้านตั้ง PIN ส่วนตัวแล้ว" : "กำลังใช้ PIN เริ่มต้นจากระบบ"}
          </span>
        </div>

        <div className="mt-6 space-y-5">
          <div className="border-l-2 border-primary/70 bg-surface-container-low px-4 py-3 text-sm leading-relaxed text-on-surface-variant">
            {pinSource === "database" ? (
              <p>
                รหัส PIN ปัจจุบันถูกจัดเก็บแบบเข้ารหัสทางเดียวในฐานข้อมูล ไม่มีใครเปิดดูย้อนหลังได้
                {pinUpdatedAt ? ` (อัปเดตล่าสุด ${formatThaiTimestamp(pinUpdatedAt)} น.)` : ""}
              </p>
            ) : (
              <p>
                ขณะนี้ยังใช้รหัส PIN เริ่มต้นจาก <code>ADMIN_PIN</code> เมื่อเจ้าของร้านตั้ง PIN ส่วนตัวผ่านลิงก์ด้านล่างแล้ว รหัสเริ่มต้นจะถูกยกเลิกอัตโนมัติ
              </p>
            )}
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="sm:w-56">
              <label className="mb-2 block text-xs font-medium text-on-surface-variant" htmlFor="reset-link-ttl">
                อายุการใช้งานของลิงก์
              </label>
              <div className="relative">
                <select
                  className="pin-box-input min-h-11 w-full cursor-pointer appearance-none pr-9 text-sm text-on-surface"
                  disabled={!databaseConfigured || isGenerating}
                  id="reset-link-ttl"
                  onChange={(event) => setTtlMinutes(Number(event.target.value))}
                  value={ttlMinutes}
                >
                  {RESET_LINK_TTL_OPTIONS.map((option) => (
                    <option key={option.minutes} className="bg-surface text-on-surface" value={option.minutes}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <Icon
                  name="chevron-down"
                  size={16}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint"
                />
              </div>
            </div>

            <button
              className="btn-primary min-h-11 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!databaseConfigured || isGenerating}
              onClick={handleGenerateLink}
              type="button"
            >
              <Icon name="link" size={16} />
              {isGenerating ? "กำลังสร้างลิงก์..." : "สร้างลิงก์ตั้งรหัส PIN ใหม่"}
            </button>
          </div>

          {!databaseConfigured ? (
            <p className="border-l-2 border-error bg-error-container px-4 py-3 text-sm text-on-error-container" role="alert">
              ต้องเชื่อมต่อฐานข้อมูล PostgreSQL ก่อนจึงจะสร้างลิงก์รีเซ็ต PIN ได้
            </p>
          ) : null}

          {error ? (
            <p className="border-l-2 border-error bg-error-container px-4 py-3 text-sm text-on-error-container" role="alert">
              {error}
            </p>
          ) : null}

          {generatedLink ? (
            <div className="space-y-4 border border-primary/40 bg-surface-container-low p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-primary">ลิงก์รีเซ็ต PIN พร้อมส่งให้เจ้าของร้าน</p>
                {generatedLink.expiresAt ? (
                  <p className="text-xs text-on-surface-variant">
                    หมดอายุ {formatThaiTimestamp(generatedLink.expiresAt)} น.
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  aria-label="ลิงก์รีเซ็ต PIN สำหรับเจ้าของร้าน"
                  className="pin-box-input min-h-11 flex-1 font-mono text-xs text-on-surface select-all"
                  onFocus={(event) => event.currentTarget.select()}
                  readOnly
                  type="text"
                  value={generatedLink.url}
                />
                <button
                  className="btn-ghost min-h-11 shrink-0 whitespace-nowrap px-5 py-2.5"
                  onClick={handleCopyLink}
                  type="button"
                >
                  <Icon name={copyStatus === "copied" ? "check" : "copy"} size={16} />
                  {copyStatus === "copied" ? "คัดลอกแล้ว" : "คัดลอกลิงก์"}
                </button>
              </div>

              {copyStatus === "failed" ? (
                <p className="text-xs text-error" role="status">
                  เบราว์เซอร์ไม่อนุญาตคัดลอกอัตโนมัติ กรุณาแตะที่ช่องลิงก์เพื่อคัดลอกด้วยตนเอง
                </p>
              ) : null}

              <ul className="space-y-1.5 text-xs leading-relaxed text-on-surface-variant">
                <li>• ส่งลิงก์นี้ให้เจ้าของร้านผ่านช่องทางส่วนตัว (เช่น LINE) เพื่อให้เจ้าของร้านตั้งรหัส PIN เอง</li>
                <li>• ลิงก์นี้ใช้ได้เพียงครั้งเดียว และการสร้างลิงก์ใหม่จะยกเลิกลิงก์เก่าที่ยังไม่ถูกใช้ทันที</li>
                <li>• เมื่อเจ้าของร้านบันทึกรหัส PIN ใหม่แล้ว ระบบจะออกจากระบบทุกอุปกรณ์ที่ล็อกอินค้างไว้โดยอัตโนมัติ</li>
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      <div className="border border-outline-variant bg-surface-container-lowest p-6 md:p-8">
        <h2 className="font-headline-lg text-headline-lg text-on-surface">ข้อมูลประจำร้าน</h2>
        <p className="mt-1 text-sm text-on-surface-variant">ข้อมูลที่แสดงบนเว็บไซต์ (อ่านอย่างเดียว)</p>
        <div className="mt-4 space-y-1.5 text-sm text-on-surface">
          <p className="font-medium">KORN &amp; COINS · กร เหรียญทองคำ</p>
          <p className="text-on-surface-variant">{shopContact.phone} · {shopContact.email}</p>
          <p className="text-on-surface-variant">{shopContact.addressPlace} {shopContact.addressFloor}</p>
        </div>
      </div>
    </section>
  );
}

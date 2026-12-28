import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AdminDashboard } from "../../components/admin-dashboard";
import { AdminPinGate } from "../../components/admin-pin-gate";
import {
  ADMIN_SESSION_COOKIE,
  getAdminAuthStatus,
  verifyAdminSession,
} from "../../lib/admin-auth";
import { getCatalogProducts } from "../../lib/catalog-repository";
import { getInquiries, getInquiryCounts } from "../../lib/inquiry-repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin | KORN & COINS",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  const [isAuthenticated, authStatus] = await Promise.all([
    verifyAdminSession(sessionToken),
    getAdminAuthStatus(),
  ]);

  if (isAuthenticated) {
    const [products, inquiries, inquiryCounts] = await Promise.all([
      getCatalogProducts(),
      getInquiries(),
      getInquiryCounts(),
    ]);

    return (
      <AdminDashboard
        databaseConfigured={authStatus.databaseConfigured}
        inquiries={inquiries}
        inquiryCounts={inquiryCounts}
        pinSource={authStatus.pinSource}
        pinUpdatedAt={authStatus.pinUpdatedAt}
        products={products}
      />
    );
  }

  return (
    <AdminPinGate
      configured={authStatus.configured}
      databaseConfigured={authStatus.databaseConfigured}
      sessionSecretConfigured={authStatus.sessionSecretConfigured}
      storageUnavailable={authStatus.storageUnavailable}
    />
  );
}

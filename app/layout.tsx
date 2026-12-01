import type { Metadata } from "next";
import { Cormorant_Garamond, IBM_Plex_Sans_Thai, Noto_Serif_Thai } from "next/font/google";
import { ScrollReset } from "../components/scroll-reset";
import { WishlistProvider } from "../components/wishlist";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const notoSerifThai = Noto_Serif_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-serif-thai",
  display: "swap",
});

const ibmPlexSansThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-thai",
  display: "swap",
});

function getMetadataBase() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (!raw) {
    return new URL("http://localhost:3000");
  }

  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  title: "KORN & COINS · กร เหรียญทองคำ | ทองคำ เหรียญ พระเครื่อง เครื่องประดับ และนาฬิกา",
  description: "ร้าน KORN & COINS (กร เหรียญทองคำ) พันธุ์ทิพย์ งามวงศ์วาน ชั้น 7 รับซื้อ ขาย ประเมิน และตรวจสอบทองคำ เหรียญ ธนบัตร พระเครื่อง เครื่องประดับ และนาฬิกาหรู",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" data-scroll-behavior="smooth">
      <body className={`${cormorant.variable} ${notoSerifThai.variable} ${ibmPlexSansThai.variable}`}>
        <ScrollReset />
        <WishlistProvider>{children}</WishlistProvider>
      </body>
    </html>
  );
}

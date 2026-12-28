import type { Metadata, Viewport } from "next";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/noto-serif-thai";
import "@fontsource/ibm-plex-sans-thai/400.css";
import "@fontsource/ibm-plex-sans-thai/500.css";
import "@fontsource/ibm-plex-sans-thai/600.css";
import "@fontsource/ibm-plex-sans-thai/700.css";
import { ScrollReset } from "../components/scroll-reset";
import { WishlistProvider } from "../components/wishlist";
import "./globals.css";

export const metadata: Metadata = {
  title: "KORN & COINS · กร เหรียญทองคำ | ทองคำ เหรียญ พระเครื่อง เครื่องประดับ และนาฬิกา",
  description: "ร้าน KORN & COINS (กร เหรียญทองคำ) พันธุ์ทิพย์ งามวงศ์วาน ชั้น 7 รับซื้อ ขาย ประเมิน และตรวจสอบทองคำ เหรียญ ธนบัตร พระเครื่อง เครื่องประดับ และนาฬิกาหรู",
  verification: { google: "obpkL2dt9IcP0O72PoLV5XC4lnLBHmOUnvSgrcY0F2w" },
};

export const viewport: Viewport = { themeColor: "#14110F", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" data-scroll-behavior="smooth">
      <body>
        <ScrollReset />
        <WishlistProvider>{children}</WishlistProvider>
      </body>
    </html>
  );
}

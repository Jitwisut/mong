import type { Metadata } from "next";
import Link from "next/link";
import { shopContact } from "../components/site-data";

export const metadata: Metadata = { title: "ไม่พบหน้านี้ | KORN & COINS" };

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-xl px-gutter py-24">
      <h1 className="font-headline-lg text-headline-lg">ไม่พบหน้าที่คุณต้องการ</h1>
      <p className="my-6">
        หน้านี้อาจถูกย้ายหรือสินค้าออกจากแคตตาล็อกแล้ว สอบถามร้านได้ที่{" "}
        <a className="underline" href={shopContact.phoneHref}>{shopContact.phone}</a>
      </p>
      <Link className="btn-primary" href="/products">ดูแคตตาล็อก</Link>
      <Link className="btn-ghost ml-2" href="/">กลับหน้าแรก</Link>
    </main>
  );
}

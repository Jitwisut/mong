"use client";

import { shopContact } from "../components/site-data";

export default function ErrorPage() {
  return (
    <main className="mx-auto max-w-xl px-gutter py-24">
      <h1 className="font-headline-lg text-headline-lg" role="alert">โหลดข้อมูลไม่สำเร็จ</h1>
      <p className="my-6">กรุณาลองอีกครั้ง หรือติดต่อร้านโดยตรงที่ <a className="underline" href={shopContact.phoneHref}>{shopContact.phone}</a></p>
      <button type="button" className="btn-primary" onClick={() => window.location.reload()}>ลองอีกครั้ง</button>
      <a className="btn-ghost ml-2" href="/contact">ติดต่อร้าน</a>
    </main>
  );
}

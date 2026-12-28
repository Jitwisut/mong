import { breadcrumbs, pageMeta, store, StructuredData } from "../../lib/seo";
import Image from "next/image";
import Link from "next/link";
import { ContactForm } from "../../components/contact-form";
import { Icon, type IconName } from "../../components/icons";
import { PublicNav } from "../../components/public-nav";
import { ShopMap } from "../../components/shop-map";
import { SiteFooter } from "../../components/site-footer";
import { shopContact, shopFullAddress, socialLinks } from "../../components/site-data";

export const dynamic = "force-dynamic";
export const metadata = pageMeta("/contact", "ติดต่อ KORN & COINS | กร เหรียญทองคำ",
  `นัดประเมินหรือชมสินค้าที่${shopContact.addressPlace} ${shopContact.addressFloor} ${shopContact.hoursLabel} โทร ${shopContact.phone}`);

const faqs = [
  {
    question: "ร้านกร เหรียญทองคำอยู่ที่ไหน?",
    answer: `ร้าน KORN & COINS (กร เหรียญทองคำ) อยู่ที่${shopFullAddress}`,
  },
  {
    question: "ร้านเปิดวันไหน กี่โมง?",
    answer: `${shopContact.hoursLabel} แนะนำให้โทร ${shopContact.phone} นัดล่วงหน้าก่อนเดินทาง`,
  },
  {
    question: "ร้านรับประเมินอะไรบ้าง?",
    answer: "คุณกรและทีมงานรับตรวจสอบทองคำ เหรียญ ธนบัตร พระเครื่อง เครื่องประดับ และนาฬิกา โดยตรวจของจริงก่อนตกลงราคา",
  },
  {
    question: "ต้องเตรียมอะไรเมื่อนัดประเมิน?",
    answer: "เลือกหัวข้อขอประเมินราคาในแบบฟอร์ม ระบุประเภท รุ่น และสภาพสินค้า หากมีกล่องหรือใบรับประกัน ให้แจ้งทีมงานเพื่อนัดตรวจพร้อมตัวสินค้า",
  },
];

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background font-body-md text-on-background">
      <StructuredData nodes={[
        store,
        breadcrumbs(["หน้าแรก", "/"], ["หน้าร้านและติดต่อ", "/contact"]),
        { "@type": "FAQPage", mainEntity: faqs.map(({ question, answer }) => ({
          "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
        })) },
      ]} />
      <PublicNav active="services" variant="contact" mobileMenu />

      <main className="flex-grow w-full">
        <section className="border-b border-outline-variant bg-surface">
          <div className="mx-auto max-w-container px-gutter pt-10 pb-10 md:pt-14 md:pb-12">
            <nav aria-label="ตำแหน่งหน้าปัจจุบัน" className="mb-4 flex items-center gap-2 text-xs text-ink-faint">
              <Link className="transition-colors hover:text-primary" href="/">หน้าแรก</Link>
              <span aria-hidden="true">/</span>
              <span className="text-on-surface">หน้าร้านและติดต่อ</span>
            </nav>
            <h1 className="font-display-lg text-display-lg-mobile text-on-surface md:text-display-lg">
              หน้าร้านและการติดต่อ
            </h1>
            <p className="mt-3 max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
              สอบถามราคา ขอประเมิน ฝากขาย หรือนัดหมายเข้าชมองค์จริงที่พันธุ์ทิพย์ งามวงศ์วาน ชั้น 7 คุยตรงกับคุณกรและทีมงานได้เลย
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-container px-gutter py-12 md:py-16">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
            <ContactForm />

            <div className="flex flex-col gap-8 lg:col-span-5 lg:sticky lg:top-24">
              <section className="border border-outline-variant bg-surface-container-lowest p-6 md:p-8">
                <p className="text-xs font-medium text-primary">ที่ตั้งหน้าร้าน</p>
                <h2 className="mt-1 font-headline-md text-headline-md text-on-surface">
                  นัดหมายและแวะชมของจริง
                </h2>
                <p className="mt-2 text-sm text-on-surface-variant">
                  แนะนำให้นัดล่วงหน้า เพื่อให้ทีมงานเตรียมรายการที่คุณสนใจไว้ให้ชมอย่างเต็มที่
                </p>

                <div className="mt-5 border-l-2 border-primary pl-4">
                  <p className="text-sm font-semibold text-on-surface">KORN &amp; COINS · กร เหรียญทองคำ</p>
                  <p className="mt-0.5 text-sm text-on-surface-variant">
                    {shopFullAddress}
                  </p>
                  <p className="mt-0.5 text-sm text-on-surface-variant">{shopContact.hoursLabel}</p>
                  <a
                    className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary-container"
                    href={shopContact.mapUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    เปิดใน Google Maps <Icon name="external-link" size={13} />
                  </a>
                </div>

                <ShopMap />
              </section>

              <section className="border border-outline-variant bg-surface-container-lowest p-6 md:p-8">
                <p className="text-xs font-medium text-primary-fixed-dim">ช่องทางติดต่อโดยตรง</p>
                <h2 className="mt-1 font-headline-md text-headline-md text-on-surface">พูดคุยกับทีมงาน</h2>

                <ul className="mt-4 divide-y divide-outline-variant/70">
                  <Channel icon="phone" label="เบอร์โทรศัพท์" value={shopContact.phone} href={shopContact.phoneHref} />
                  <Channel icon="mail" label="อีเมล" value={shopContact.email} href={shopContact.emailHref} />
                  {socialLinks.map((social) => (
                    <Channel
                      external
                      href={social.href}
                      icon={social.key as IconName}
                      key={social.key}
                      label={social.label}
                      value={social.handle}
                    />
                  ))}
                </ul>
              </section>
            </div>
          </div>
        </div>

        <section className="border-t border-outline-variant bg-surface-container-low">
          <div className="mx-auto grid max-w-container grid-cols-1 items-center gap-10 px-gutter py-14 lg:grid-cols-12 lg:py-16">
            <div className="order-2 flex flex-col gap-4 lg:order-1 lg:col-span-5">
              <p className="text-xs font-medium text-primary">ยินดีต้อนรับวันอังคาร–อาทิตย์</p>
              <h2 className="font-headline-lg text-headline-lg text-on-surface">
                แวะมาพูดคุยเรื่องของสะสมกับเรา
              </h2>
              <p className="font-body-md text-on-surface-variant">
                ไม่ว่าจะเพิ่งเริ่มเก็บเหรียญ อยากตรวจเช็กพระเครื่องที่บ้าน หรือมองหานาฬิกาเรือนพิเศษ แวะมานั่งคุยแลกเปลี่ยนความรู้กันที่หน้าร้านได้เสมอ
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                <a className="btn-primary tabular-nums" href={shopContact.phoneHref}>โทร {shopContact.phone}</a>
                <a className="btn-ghost" href={shopContact.emailHref}>{shopContact.email}</a>
              </div>
            </div>
            <div className="order-1 lg:order-2 lg:col-span-7">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-container">
                <Image
                  fill
                  className="object-cover object-center"
                  sizes="(min-width: 1024px) 58vw, 100vw"
                  src="/images/shop-counter.jpg"
                  alt="บรรยากาศร้าน KORN & COINS และป้ายบริการรับซื้อขายเหรียญ"
                />
              </div>
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-container px-gutter py-12">
          <h2 className="font-headline-lg text-headline-lg">คำถามก่อนเข้าร้าน</h2>
          <dl className="mt-6 space-y-6">
            {faqs.map(({ question, answer }) => (
              <div key={question}>
                <dt className="font-semibold">{question}</dt>
                <dd>{answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <SiteFooter variant="contact" />
    </div>
  );
}

function Channel({
  icon,
  label,
  value,
  href,
  external = false,
}: {
  icon: IconName;
  label: string;
  value: string;
  href: string;
  external?: boolean;
}) {
  return (
    <li>
      <a
        className="group flex min-h-11 items-center justify-between gap-3 py-2.5 text-sm transition-colors hover:text-primary"
        href={href}
        {...(external ? { rel: "noreferrer", target: "_blank" } : {})}
      >
        <span className="flex items-center gap-2.5 font-medium text-on-surface">
          <Icon name={icon} size={16} className="text-ink-faint group-hover:text-primary" />
          {label}
        </span>
        <span className="inline-flex items-center gap-1.5 text-on-surface-variant group-hover:text-primary tabular-nums">
          {value}
          {external ? <Icon name="external-link" size={13} /> : null}
        </span>
      </a>
    </li>
  );
}

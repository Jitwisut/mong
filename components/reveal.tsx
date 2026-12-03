import { createElement, type CSSProperties, type ElementType } from "react";

interface RevealProps {
  as?: ElementType;
  children: React.ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * แสดงเนื้อหาทันทีอย่างคมชัดแบบหน้าหนังสือพิมพ์/แคตตาล็อก
 * ไม่หน่วงด้วย fade-in-up ทีละบล็อกเพื่อให้การเลื่อนอ่านลื่นและเป็นธรรมชาติ
 */
export function Reveal({ as = "div", children, className = "", style }: RevealProps) {
  return createElement(as, { className: className || undefined, style }, children);
}

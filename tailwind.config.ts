import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // โทนดำอมน้ำตาล ตัวหนังสือครีม ทองเหรียญสำหรับลิงก์/ราคา และแดงกำมะหยี่สำหรับปุ่มหลัก
        // พื้นที่ยกขึ้นมาจากหน้าหลักจะสว่างขึ้นทีละขั้น
        background: "#14110F",
        surface: "#14110F",
        "surface-container-lowest": "#1D1916",
        "surface-container-low": "#1A1613",
        "surface-container": "#241F1B",
        "surface-container-high": "#2E2823",
        "surface-container-highest": "#39322B",
        "surface-bright": "#2A241F",
        "surface-variant": "#241F1B",
        "surface-dim": "#0A0807",

        "on-background": "#F3ECDD",
        "on-surface": "#F3ECDD",
        "on-surface-variant": "#B8AD9C",
        "ink-faint": "#A09483",

        // ทองเหรียญ — ลิงก์ ราคา เส้นเน้น และสถานะที่เลือก
        primary: "#D4B16A",
        "on-primary": "#14110F",
        "primary-container": "#E8CF98",
        "on-primary-container": "#14110F",

        // แดงกำมะหยี่ (Velvet Tray Crimson) — พื้นปุ่มหลัก ห้ามใช้เป็นสีตัวหนังสือบนพื้นเข้ม
        brand: "#942833",
        "brand-hover": "#AB3440",
        "on-brand": "#FBF9F4",

        "primary-fixed": "#B98F45",
        "primary-fixed-dim": "#C9A45C",
        "on-primary-fixed": "#14110F",
        "on-primary-fixed-variant": "#E8CF98",
        "inverse-primary": "#7B591D",
        "surface-tint": "#D4B16A",

        secondary: "#2E2823",
        "on-secondary": "#E3D9C8",
        "secondary-container": "#39322B",
        "on-secondary-container": "#EAE2D3",
        "secondary-fixed": "#39322B",
        "secondary-fixed-dim": "#463D34",
        "on-secondary-fixed": "#F3ECDD",
        "on-secondary-fixed-variant": "#B8AD9C",

        tertiary: "#8FBFA3",
        "on-tertiary": "#14110F",
        "tertiary-container": "#1B2C23",
        "on-tertiary-container": "#CBE3D5",
        "tertiary-fixed": "#6F9F84",
        "tertiary-fixed-dim": "#8FBFA3",
        "on-tertiary-fixed": "#14110F",
        "on-tertiary-fixed-variant": "#CBE3D5",

        outline: "#7D7161",
        "outline-variant": "#3A332C",

        error: "#EE8780",
        "on-error": "#14110F",
        "error-container": "#3A1917",
        "on-error-container": "#FAD4D0",

        "inverse-surface": "#F3ECDD",
        "inverse-on-surface": "#14110F",
      },
      borderRadius: {
        DEFAULT: "0.125rem",
        lg: "0.25rem",
        xl: "0.5rem",
        full: "9999px",
      },
      spacing: {
        "container-max": "1360px",
        gutter: "24px",
        "stack-sm": "8px",
        "stack-md": "16px",
        "stack-lg": "32px",
        "stack-xl": "64px",
        "margin-desktop": "64px",
        "margin-mobile": "20px",
      },
      maxWidth: {
        container: "1360px",
      },
      fontFamily: {
        "display-lg": ["var(--font-noto-serif-thai)", "var(--font-cormorant)", "Georgia", "serif"],
        "display-lg-mobile": ["var(--font-noto-serif-thai)", "var(--font-cormorant)", "Georgia", "serif"],
        "headline-lg": ["var(--font-noto-serif-thai)", "var(--font-cormorant)", "Georgia", "serif"],
        "headline-md": ["var(--font-noto-serif-thai)", "var(--font-cormorant)", "Georgia", "serif"],
        "latin-serif": ["var(--font-cormorant)", "var(--font-noto-serif-thai)", "Georgia", "serif"],
        "body-lg": ["var(--font-ibm-thai)", "sans-serif"],
        "body-md": ["var(--font-ibm-thai)", "sans-serif"],
        "thai-support": ["var(--font-ibm-thai)", "sans-serif"],
        "label-caps": ["var(--font-ibm-thai)", "sans-serif"],
      },
      fontSize: {
        "display-lg": ["52px", { lineHeight: "1.18", letterSpacing: "-0.015em", fontWeight: "600" }],
        "display-lg-mobile": ["34px", { lineHeight: "1.24", letterSpacing: "-0.01em", fontWeight: "600" }],
        "headline-lg": ["30px", { lineHeight: "1.3", letterSpacing: "-0.01em", fontWeight: "600" }],
        "headline-md": ["21px", { lineHeight: "1.4", fontWeight: "600" }],
        "headline-sm": ["18px", { lineHeight: "1.45", fontWeight: "600" }],
        "body-lg": ["17px", { lineHeight: "1.72", fontWeight: "400" }],
        "body-md": ["15px", { lineHeight: "1.7", fontWeight: "400" }],
        "thai-support": ["15px", { lineHeight: "1.7", fontWeight: "400" }],
        "label-caps": ["12px", { lineHeight: "1.4", letterSpacing: "0.03em", fontWeight: "500" }],
      },
    },
  },
  plugins: [],
};

export default config;

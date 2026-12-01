import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // โทนกระดาษอาร์ตงาช้างอุ่น หมึกดำนุ่ม และแดงกำมะหยี่จากถาดเหรียญหน้าร้านจริง
        background: "#F6F2EA",
        surface: "#F6F2EA",
        "surface-container-lowest": "#FBF9F4",
        "surface-container-low": "#EFEAE0",
        "surface-container": "#E7E0D3",
        "surface-container-high": "#DDD4C4",
        "surface-container-highest": "#D3C8B5",
        "surface-bright": "#FDFBF7",
        "surface-variant": "#E7E0D3",
        "surface-dim": "#1A1715",

        "on-background": "#1C1917",
        "on-surface": "#1C1917",
        "on-surface-variant": "#5B544B",
        "ink-faint": "#7B7368",

        // แดงกำมะหยี่ (Velvet Tray Crimson) — สีหลักประจำแบรนด์
        primary: "#7D1F27",
        "on-primary": "#FBF9F4",
        "primary-container": "#5D141B",
        "on-primary-container": "#FBF9F4",

        // ทองเหรียญโบราณ (Antique Tarnished Gold) — ใช้แต่งเส้นและตัวเลขอย่างประณีต
        "primary-fixed": "#9A7228",
        "primary-fixed-dim": "#7B591D",
        "on-primary-fixed": "#1C1917",
        "on-primary-fixed-variant": "#5C4212",
        "inverse-primary": "#D4B16A",
        "surface-tint": "#7D1F27",

        // สีพื้นป้ายประทับและสีสถานะยืนยันแบบงานสิ่งพิมพ์
        secondary: "#EAE2D3",
        "on-secondary": "#433A30",
        "secondary-container": "#E3D9C8",
        "on-secondary-container": "#3A3229",
        "secondary-fixed": "#DFD4C1",
        "secondary-fixed-dim": "#D1C4AD",
        "on-secondary-fixed": "#2E2720",
        "on-secondary-fixed-variant": "#5B544B",

        tertiary: "#2E5341",
        "on-tertiary": "#FBF9F4",
        "tertiary-container": "#E5EFE9",
        "on-tertiary-container": "#203D2F",
        "tertiary-fixed": "#3E6B55",
        "tertiary-fixed-dim": "#2E5341",
        "on-tertiary-fixed": "#FBF9F4",
        "on-tertiary-fixed-variant": "#D8E8DF",

        outline: "#A89D8B",
        "outline-variant": "#D9D0C1",

        error: "#A32020",
        "on-error": "#FBF9F4",
        "error-container": "#FBECEB",
        "on-error-container": "#7A1616",

        "inverse-surface": "#1C1917",
        "inverse-on-surface": "#F6F2EA",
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

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["pg"],
  // ส่ง title, description และ canonical ใน <head> ให้ทุกบอท รวมถึงบอท AI ที่ไม่รัน JavaScript
  htmlLimitedBots: /.*/,
  async headers() {
    const resetHeaders = [
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "Cache-Control", value: "no-store, max-age=0" },
      { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
    ];

    return [
      { source: "/admin/reset-pin", headers: resetHeaders },
      { source: "/api/admin/pin-reset", headers: resetHeaders },
      { source: "/api/admin/pin-reset-link", headers: resetHeaders },
    ];
  },
};

export default nextConfig;

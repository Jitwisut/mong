import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["pg"],
  // ส่ง title, description และ canonical ใน <head> ให้ทุกบอท รวมถึงบอท AI ที่ไม่รัน JavaScript
  htmlLimitedBots: /.*/,
};

export default nextConfig;

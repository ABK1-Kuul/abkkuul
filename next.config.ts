import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets phones on the owner's hotspot use `npm run dev`. No effect on the
  // published site. Other networks need their own entry.
  allowedDevOrigins: ["192.168.43.*"],
};

export default nextConfig;

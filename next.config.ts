import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PDF and Word parsers run on the server only
  serverExternalPackages: ["unpdf", "mammoth"],
};

export default nextConfig;

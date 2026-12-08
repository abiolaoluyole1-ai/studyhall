import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PDF and Word parsers run on the server only
  serverExternalPackages: ["unpdf", "mammoth"],
  // fonts for the share-card (Open Graph) images
  outputFileTracingIncludes: { "/**": ["./assets/og/**"] },
};

export default nextConfig;

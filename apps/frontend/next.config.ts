import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Shared workspace package ships TypeScript source.
  transpilePackages: ["@repo/common"],
};

export default nextConfig;

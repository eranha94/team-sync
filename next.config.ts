import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      // Public tactics board, a standalone page in public/tactics
      { source: "/tactics", destination: "/tactics/index.html" },
    ];
  },
};

export default nextConfig;

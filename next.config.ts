import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The pages are standalone files in public/
  async rewrites() {
    return [
      { source: "/", destination: "/tactics/index.html" },
      { source: "/tactics", destination: "/tactics/index.html" },
      { source: "/guide", destination: "/tactics/guide.html" },
      { source: "/login", destination: "/login.html" },
    ];
  },
  // Pages of the previous site
  async redirects() {
    return ["polls", "members", "statistics", "settings", "calendar", "register"].map(
      (page) => ({
        source: `/${page}/:path*`,
        destination: "/",
        permanent: false,
      })
    );
  },
};

export default nextConfig;

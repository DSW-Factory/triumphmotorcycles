import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/landing",
  poweredByHeader: false,
  async redirects() {
    return [
      {
        source: "/",
        destination: "/landing",
        permanent: false,
        basePath: false,
      },
    ];
  },
};

export default nextConfig;

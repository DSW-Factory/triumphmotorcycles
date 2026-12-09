import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  async redirects() {
    return [
      {
        source: "/landing",
        destination: "/",
        permanent: true,
        basePath: false,
      },
      {
        source: "/landing/:path*",
        destination: "/:path*",
        permanent: true,
        basePath: false,
      },
    ];
  },
};

export default nextConfig;
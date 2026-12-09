import type { NextConfig } from "next";
import { BASE_PATH } from "./src/config/site";

const nextConfig: NextConfig = {
  basePath: BASE_PATH,
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;

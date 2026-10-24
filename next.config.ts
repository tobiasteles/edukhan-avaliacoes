import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "utfs.io",
        port: "",
        pathname: "/f/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/api/(.*)",
        headers: [{ key: "Content-Range", value: "byte : 0-9/*" }],
      },
    ];
  },
};

export default nextConfig;

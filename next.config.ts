import type { NextConfig } from "next";
import withPWA from "next-pwa";

const isDev = process.env.NODE_ENV === "development";
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const apiHost = apiUrl ? new URL(apiUrl).hostname : undefined;
const apiProtocol = apiUrl ? (new URL(apiUrl).protocol.replace(":", "") as "http" | "https") : undefined;
const apiPort = apiUrl ? new URL(apiUrl).port : undefined;

const nextConfig: NextConfig = {
  output: "export",
  turbopack: {},
  allowedDevOrigins: ["192.168.0.110", "192.168.0.196", "localhost", "127.0.0.1"],
  images: { 
    unoptimized: true,
    dangerouslyAllowLocalIP: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "5000",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "5000",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      ...(apiHost && apiProtocol
        ? [
            {
              protocol: apiProtocol,
              hostname: apiHost,
              ...(apiPort ? { port: apiPort } : {}),
            },
          ]
        : []),
    ],
  },
};

export default withPWA({
  dest: "public",
  disable: isDev,
  register: true,
  skipWaiting: true,
})(nextConfig);


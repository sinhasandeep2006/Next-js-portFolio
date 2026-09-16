import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // This project has no backend: deploy logs are a scripted replay, so the
  // whole site ships as a static bundle with no server to keep alive.
  output: 'export',
  images: { unoptimized: true },
  reactStrictMode: true,
  // The dev overlay sits on top of the loader's bottom-left corner; hiding it
  // means what we screenshot in development is what actually ships.
  devIndicators: false,
}

export default nextConfig

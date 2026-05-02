import path from "node:path";
import type { NextConfig } from "next";

const projectRoot = path.resolve(__dirname);

const nextConfig: NextConfig = {
    turbopack: {
        root: projectRoot,
    },
    outputFileTracingRoot: projectRoot,

    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "**.r2.dev",
            },
        ],
    },
};

export default nextConfig;

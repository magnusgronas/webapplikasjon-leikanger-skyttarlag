import path from "node:path";
import type { NextConfig } from "next";

const projectRoot = path.resolve(__dirname);

const nextConfig: NextConfig = {
    turbopack: {
        root: projectRoot,
    },
    outputFileTracingRoot: projectRoot,
    async rewrites() {
        return [
            {
                source: "/atoms/:path*",
                destination: "https://api.cal.com/v2/atoms/:path*"
            },
        ];
    },
};

export default nextConfig;

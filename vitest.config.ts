import { defineConfig } from "vitest/config";
import path from "path";

const projectAlias = { "@": path.resolve(__dirname, ".") };

export default defineConfig({
    resolve: { alias: projectAlias },
    test: {
        projects: [
            {
                resolve: { alias: projectAlias },
                test: {
                    name: "unit",
                    globals: true,
                    environment: "node",
                    include: ["test/**/*.test.ts"],
                    exclude: ["test/integration/**"],
                },
            },
            {
                resolve: { alias: projectAlias },
                test: {
                    name: "integration",
                    globals: true,
                    environment: "node",
                    include: ["test/integration/**/*.test.ts"],
                    testTimeout: 60_000,
                    hookTimeout: 120_000,
                },
            },
        ],
    },
});

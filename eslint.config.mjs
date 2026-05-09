import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import pluginSecurity from "eslint-plugin-security";
import noSecrets from "eslint-plugin-no-secrets";
import sonarjs from "eslint-plugin-sonarjs";

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    pluginSecurity.configs.recommended,
    sonarjs.configs.recommended,
    {
        plugins: {
            "no-secrets": noSecrets,
        },
        rules: {
            "no-secrets/no-secrets": "error",

            // High false-positive rate on dynamic property access (obj[key])
            "security/detect-object-injection": "off",

            // Conflicts with existing code style — not security-related
            "sonarjs/no-nested-conditional": "off",
            "sonarjs/void-use": "off",
            "sonarjs/cognitive-complexity": "warn",
            // React hooks naturally nest functions (callbacks, effects)
            "sonarjs/no-nested-functions": "off",
            // Math.random() used for UI IDs, not security
            "sonarjs/pseudo-random": "off",
        },
    },
    {
        files: ["test/**/*.ts"],
        rules: {
            "no-secrets/no-secrets": "off",
            "sonarjs/no-os-command-from-path": "off",
            "sonarjs/sql-queries": "off",
            "sonarjs/slow-regex": "off",
        },
    },
    // Override default ignores of eslint-config-next.
    globalIgnores([
        // Default ignores of eslint-config-next:
        ".next/**",
        "out/**",
        "build/**",
        "next-env.d.ts",
    ]),
]);

export default eslintConfig;

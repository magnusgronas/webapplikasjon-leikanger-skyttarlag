import { describe, it, expect, beforeEach } from "vitest";
import {
    OTP_IP_BUCKET_CAPACITY,
    checkOtpRateLimit,
    resetOtpBucket,
} from "@/lib/security/rate-limit-config";

beforeEach(() => {
    resetOtpBucket();
});

describe("checkOtpRateLimit", () => {
    it("blocks delivery to rotating recipient addresses from one IP", async () => {
        const ip = "203.0.113.40";

        for (let attempt = 0; attempt < OTP_IP_BUCKET_CAPACITY; attempt += 1) {
            const result = checkOtpRateLimit(ip, `recipient-${attempt}@example.com`);
            expect(result).toBeNull();
        }

        const blocked = checkOtpRateLimit(ip, "next@example.com");

        expect(blocked).not.toBeNull();
        const body = await blocked!.json();
        expect(body.status).toBe("RATE_LIMITED");
    });
});

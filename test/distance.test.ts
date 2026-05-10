import { describe, it, expect } from "vitest";
import { haversineKm } from "@/lib/utils/distance";

describe("haversineKm", () => {
    it("returns 0 for two identical points", () => {
        const a = { lat: 61.18, lng: 6.85 };
        expect(haversineKm(a, a)).toBe(0);
    });

    it("computes the Oslo - Bergen great-circle distance (~308 km)", () => {
        const oslo = { lat: 59.9139, lng: 10.7522 };
        const bergen = { lat: 60.3913, lng: 5.3221 };

        const km = haversineKm(oslo, bergen);

        expect(km).toBeGreaterThan(305);
        expect(km).toBeLessThan(312);
    });

    it("computes a Leikanger - Sogndal short-range distance (~14 km)", () => {
        const leikanger = { lat: 61.1844, lng: 6.8517 };
        const sogndal = { lat: 61.2293, lng: 7.1003 };

        const km = haversineKm(leikanger, sogndal);

        expect(km).toBeGreaterThan(13);
        expect(km).toBeLessThan(15);
    });

    it("is symmetric across the argument order", () => {
        const a = { lat: 59.9139, lng: 10.7522 };
        const b = { lat: 63.4305, lng: 10.3951 };

        expect(haversineKm(a, b)).toBeCloseTo(haversineKm(b, a), 6);
    });
});

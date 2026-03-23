interface Coord {
    lat: number;
    lng: number;
}

const R_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Returns distance in km between two coordinates using the Haversine formula. */
export const haversineKm = (a: Coord, b: Coord): number => {
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return R_KM * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

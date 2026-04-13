// app/api/profile/image/route.ts
import { NextResponse } from "next/server";
import { getAuthIdentity } from "@/lib/auth/identity";
import { getAuthenticatedRouteClient } from "@/lib/auth/route-session";
import { dfs } from "@/lib/dfs/client";

export async function GET(req: Request) {
    const routeClient = await getAuthenticatedRouteClient(req);
    if (!routeClient) {
        return new NextResponse("Ikke logget inn", { status: 401 });
    }

    const identity = await getAuthIdentity(routeClient.authUserId);
    if (!identity?.member_id) {
        return new NextResponse("Fant ikke skytter", { status: 404 });
    }

    try {
        const imageRes = await dfs(`/api/shooterData/ActorImage?actorId=${identity.member_id}`, {
            cookies: req.headers.get("cookie") || "",
        });

        const contentLength = imageRes.headers.get("content-length");

        // Sjekk at bildet faktisk finnes og ikke er tomt
        if (!imageRes.ok || contentLength === "0") {
            return new NextResponse("Ingen bilde", { status: 404 });
        }

        // Hent rådataene og send dem direkte tilbake som et bilde
        const arrayBuffer = await imageRes.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        return new NextResponse(buffer, {
            headers: {
                "Content-Type": "image/jpeg",
                "Cache-Control": "public, max-age=3600", 
            },
        });
    } catch {
        return new NextResponse("Feil ved henting av bilde", { status: 500 });
    }
}

import { NextResponse } from "next/server";
import { getAuthenticatedRouteClient } from "@/lib/auth/route-session";
import { getAuthIdentity } from "@/lib/auth/identity";

export async function GET(request: Request) {
    try {
        const routeClient = await getAuthenticatedRouteClient(request);
        if (!routeClient) {
            return NextResponse.json({ error: "Uautorisert" }, { status: 401 });
        }

        const identity = await getAuthIdentity(routeClient.authUserId);
        if (!identity?.member_id) {
            return NextResponse.json(
                { error: "Ingen tilknyttet medlemsprofil funnet" },
                { status: 403 },
            );
        }

        const res = await fetch(
            `https://mittdfs.no/api/shooterData/GetResults?actorId=${identity.member_id}`,
            {
                next: { revalidate: 3600 },
            },
        );

        if (!res.ok) {
            throw new Error("Kunne ikke hente data fra DFS");
        }

        const data = await res.json();

        return NextResponse.json(data);
    } catch (error) {
        console.error("Feil ved henting av resultater:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

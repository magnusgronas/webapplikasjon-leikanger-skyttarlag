import { buildAuthenticatedJson } from "@/lib/auth/route-session";
import { trainingGroupAdminHandler } from "@/lib/admin/training-group-route";
import {
    addTrainingGroupMember,
    removeTrainingGroupMember,
} from "@/lib/admin/training-group-mutation";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
    return trainingGroupAdminHandler(req, params, async (g) => {
        const { member_id: mId } = await req.json();
        const { error: err } = await addTrainingGroupMember(g, mId);
        if (err) throw err;
        return buildAuthenticatedJson(req, g.routeClient.applyCookies, { success: true });
    });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
    return trainingGroupAdminHandler(req, params, async (g) => {
        const { searchParams: sParams } = new URL(req.url);
        const memberId = sParams.get("memberId");
        if (!memberId) {
            return buildAuthenticatedJson(
                req,
                g.routeClient.applyCookies,
                { error: "Mangler medlems-ID" },
                { status: 400 },
            );
        }
        const { error: err } = await removeTrainingGroupMember(g, memberId);
        if (err) throw err;
        return buildAuthenticatedJson(req, g.routeClient.applyCookies, { success: true });
    });
}

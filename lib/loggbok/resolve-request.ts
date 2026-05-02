import { NextResponse } from "next/server";
import { resolveCurrentMember } from "@/lib/dugnad/current-member";

export const resolveRequest = async (
    request: Request,
    context: { params: Promise<{ id: string }> }
) => {
    const member = await resolveCurrentMember(request);

    if (!member.ok) {
        return {
            ok: false as const,
            response: NextResponse.json(
                { error: member.error },
                { status: member.status }
            ),
        };
    }

    const { id } = await context.params;

    return {
        ok: true as const,
        member,
        id,
    };
};
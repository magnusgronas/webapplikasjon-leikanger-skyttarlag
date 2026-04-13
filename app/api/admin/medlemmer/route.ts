import { NextResponse } from "next/server";
import { requireDugnadAdmin } from "@/lib/dugnad/route-auth";
import { createAdminClient } from "@/lib/supabase/admin";

type ClubJoin = { name: string } | { name: string }[] | null;

type MemberListRow = {
    id: string;
    name: string;
    is_admin: boolean;
    shooting_club_id: number;
    klasse: string | null;
    member_type: string | null;
    dob: string | null;
    address: string | null;
    shooting_club: ClubJoin;
};
const readClubName = (club: ClubJoin): string =>
    Array.isArray(club) ? (club[0]?.name ?? "") : (club?.name ?? "");


export async function GET(req: Request) {
    const guard = await requireDugnadAdmin(req);
    if (!guard.ok) return guard.response;
    const { searchParams } = new URL(req.url);
    const query = (searchParams.get("query") ?? "").trim();
    const admin = createAdminClient();
    let q = admin
        .from("member")
        .select(
            "id, name, is_admin, shooting_club_id, klasse, member_type, dob, address, shooting_club(name)",
        )
        .eq("shooting_club_id", guard.currentMember.clubId)
        .order("name", { ascending: true })
        .limit(200);
    if (query) {
        q = q.or(`id.ilike.%${query}%,name.ilike.%${query}%`);
    }
    const result = await q;
    if (result.error) {
        return NextResponse.json({ error: "db_error" }, { status: 500 });
    }
    const data = (result.data ?? []) as MemberListRow[];
    const rows = data.map((m) => ({
        id: String(m.id),
        name: String(m.name),
        isAdmin: Boolean(m.is_admin),
        clubId: Number(m.shooting_club_id),
        clubName: readClubName(m.shooting_club),
        klasse: m.klasse ?? null,
        memberType: m.member_type ?? null,
        dob: m.dob ?? null,
        address: m.address ?? null,
    }));
    return NextResponse.json({ rows });
}

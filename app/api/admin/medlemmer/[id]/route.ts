import { NextResponse } from "next/server";
import { requireDugnadAdmin, buildDugnadJson } from "@/lib/dugnad/route-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { MemberCard } from "@/app/profil/data";

type ClubJoin = { name: string } | { name: string }[] | null;

const readClubName = (club: ClubJoin): string => {
    if (!club) return "Ukjent";
    if (Array.isArray(club)) return club[0]?.name ?? "Ukjent";
    return club.name ?? "Ukjent";
};

const formatIsoDateToNorwegian = (value: string | null): string => {
    if (!value) return "-";
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return value;
    const [, yyyy, mm, dd] = match;
    return `${dd}.${mm}.${yyyy}`;
};

type MemberRow = {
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

type CompletedTaskRow = {
    completed_at: string | null;
    volunteer_task:
        | { title: string; deadline: string }
        | { title: string; deadline: string }[]
        | null;
};

const readCompletedTask = (task: CompletedTaskRow["volunteer_task"]) => {
    if (!task) return null;
    if (Array.isArray(task)) return task[0] ?? null;
    return task;
};

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const guard = await requireDugnadAdmin(req);
    if (!guard.ok) return guard.response;

    const admin = createAdminClient();

    const memberResult = await admin
        .from("member")
        .select(
            "id, name, is_admin, shooting_club_id, klasse, member_type, dob, address, shooting_club(name)",
        )
        .eq("id", id)
        .maybeSingle();

    if (memberResult.error || !memberResult.data) {
        return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    const member = memberResult.data as MemberRow;

    if (Number(member.shooting_club_id) !== guard.currentMember.clubId) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }

    const completedResult = await admin
        .from("member_volunteer_task")
        .select("completed_at, volunteer_task!inner(title, deadline)")
        .eq("member_id", member.id)
        .not("completed_at", "is", null)
        .order("completed_at", { ascending: false });

    if (completedResult.error) {
        return NextResponse.json({ error: "db_error" }, { status: 500 });
    }

    const completedDugnadTasks = ((completedResult.data ?? []) as CompletedTaskRow[])
        .map((row) => {
            const task = readCompletedTask(row.volunteer_task);
            if (!task || !row.completed_at) return null;
            return {
                name: String(task.title),
                completedAt: formatIsoDateToNorwegian(row.completed_at),
            };
        })
        .filter((t): t is { name: string; completedAt: string } => t !== null);

    const payload: MemberCard = {
        skytterId: String(member.id),
        name: String(member.name),
        club: readClubName(member.shooting_club),
        klasse: member.klasse ?? "Ukjent",
        memberType: member.member_type ?? "Ukjent",
        dob: formatIsoDateToNorwegian(member.dob),
        address: member.address ?? "-",
        completedDugnadCount: completedDugnadTasks.length,
        completedDugnadTasks,
        isAdmin: Boolean(member.is_admin),
    };

    return NextResponse.json(payload);
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
    const { id } = await ctx.params;

    const guard = await requireDugnadAdmin(req);
    if (!guard.ok) return guard.response;

    const body = (await req.json().catch(() => null)) as { isAdmin?: unknown } | null;
    if (body?.isAdmin !== true) {
        return buildDugnadJson(
            req,
            guard.routeClient.applyCookies,
            { error: "invalid_input" },
            { status: 400 },
        );
    }
    
    const admin = createAdminClient();

    const memberResult = await admin
        .from("member")
        .select("id, shooting_club_id, is_admin")
        .eq("id", id)
        .maybeSingle();

    if (memberResult.error || !memberResult.data) {
        return buildDugnadJson(
            req,
            guard.routeClient.applyCookies,
            { error: "not_found" },
            { status: 404 },
        );
    }

    const row = memberResult.data as {
        id: string;
        shooting_club_id: number;
        is_admin: boolean;
    };

    if (Number(row.shooting_club_id) !== guard.currentMember.clubId) {
        return buildDugnadJson(
            req,
            guard.routeClient.applyCookies,
            { error: "forbidden" },
            { status: 403 },
        );
    }

    if (row.is_admin) {
        return buildDugnadJson(req, guard.routeClient.applyCookies, {
            ok: true,
            isAdmin: true,
        });
    }

    const upd = await admin.from("member").update({ is_admin: true }).eq("id", id);

    if (upd.error) {
        return buildDugnadJson(
            req,
            guard.routeClient.applyCookies,
            { error: "update_failed" },
            { status: 500 },
        );
    }

    return buildDugnadJson(req, guard.routeClient.applyCookies, {
        ok: true,
        isAdmin: true,
    });
}

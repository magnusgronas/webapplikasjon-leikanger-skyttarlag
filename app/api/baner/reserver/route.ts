import { getAuthIdentity } from "@/lib/auth/identity";
import { getAuthenticatedRouteClient } from "@/lib/auth/route-session";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

interface Updates {
    target_number?: number;
    start_time?: string;
    end_time?: string;
}

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const formatTime = (start_time: string) => {
    const formattedStartTime = `${start_time.substring(0, 5)}:00`;
    const startHour = parseInt(start_time.split(":")[0], 10);
    const formattedEndTime = `${String(startHour + 1).padStart(2, "0")}:00:00`;
    return { formattedStartTime, formattedEndTime };
};

const checkUserCreds = async (request: Request) => {
    const routeClient = await getAuthenticatedRouteClient(request);

    if (!routeClient) {
        return {
            ok: false as const,
            response: NextResponse.json(
                { error: "Uautorisert. Du må være logget inn." },
                { status: 401 },
            ),
        };
    }

    const identity = await getAuthIdentity(routeClient.authUserId);
    if (!identity?.member_id) {
        return {
            ok: false as const,
            response: NextResponse.json(
                { error: "Ingen tilknyttet medlemsprofil funnet" },
                { status: 403 },
            ),
        };
    }
    const currentMemberId = identity.member_id;

    const { data: member } = await routeClient.supabase
        .from("member")
        .select("is_admin")
        .eq("id", currentMemberId)
        .single();

    const isAdmin = member?.is_admin === true;

    return {
        ok: true as const,
        routeClient,
        currentMemberId,
        isAdmin,
    };
};

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { lane_id, date, target_number, start_time, end_time, member_id } = body;

        const routeClient = await getAuthenticatedRouteClient(request);
        if (!routeClient)
            return NextResponse.json(
                { error: "Uautorisert. Du må være logget inn." },
                { status: 401 },
            );

        if (!lane_id || !date || !target_number || !start_time || !end_time || !member_id) {
            return NextResponse.json(
                { error: "Mangler påkrevde felt for å fullføre bookingen." },
                { status: 400 },
            );
        }

        const { data: overlappingBookings, error: overlapError } = await supabase
            .from("reservation")
            .select("id")
            .eq("lane_id", lane_id)
            .eq("reservation_date", date)
            .eq("target_number", target_number)
            .lt("start_time", end_time)
            .gt("end_time", start_time);

        if (overlapError) throw overlapError;

        if (overlappingBookings && overlappingBookings.length > 0) {
            return NextResponse.json(
                { error: "Den valgte skiven er allerede booket i dette tidsrommet" },
                { status: 409 },
            );
        }

        // Check for overlap with training group schedules (Priority)
        const dateObj = new Date(date);
        const dayOfWeek = dateObj.getDay() === 0 ? 7 : dateObj.getDay();

        const { data: priorityOverlap, error: priorityError } = await supabase
            .from("training_group_schedule")
            .select("id")
            .eq("lane_id", lane_id)
            .eq("day_of_week", dayOfWeek)
            .lte("target_start", target_number)
            .gte("target_end", target_number)
            .lt("start_time", end_time)
            .gt("end_time", start_time);

        if (priorityError) throw priorityError;

        if (priorityOverlap && priorityOverlap.length > 0) {
            return NextResponse.json(
                {
                    error: "Dette tidsrommet er reservert for en treningsgruppe på denne skiven.",
                },
                { status: 409 },
            );
        }

        const { data, error } = await supabase
            .from("reservation")
            .insert([
                {
                    lane_id: lane_id,
                    reservation_date: date,
                    target_number: target_number,
                    start_time: start_time,
                    end_time: end_time,
                    member_id: member_id,
                },
            ])
            .select()
            .single();

        if (error) {
            if (error.code === "23505") {
                return NextResponse.json({ error: "Duplikat booking" }, { status: 409 });
            }
            throw error;
        }
        return NextResponse.json({ success: true, booking: data });
    } catch {
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const body = await request.json();
        const { id, target_number, start_time } = body;

        if (!id)
            return NextResponse.json(
                { error: "Mangler reservasjons-ID for å kunne oppdatere" },
                { status: 400 },
            );

        if (!target_number && !start_time) {
            return NextResponse.json({ error: "Ingen endringer ble sendt med." }, { status: 400 });
        }

        const authCheck = await checkUserCreds(request);

        if (!authCheck.ok) {
            return authCheck.response;
        }

        const { currentMemberId, isAdmin } = authCheck;

        const { data: reservation, error: fetchError } = await supabase
            .from("reservation")
            .select("*")
            .eq("id", id)
            .single();

        if (fetchError || !reservation) {
            return NextResponse.json({ error: "Fant ikke reservasjonen" }, { status: 404 });
        }

        if (reservation.member_id !== currentMemberId && !isAdmin) {
            return NextResponse.json(
                { error: "Du har ikke tilgang til å endre denne reservasjonen." },
                { status: 403 },
            );
        }

        const updates: Updates = {};

        if (target_number) updates.target_number = target_number;

        if (start_time) {
            const { formattedStartTime, formattedEndTime } = formatTime(start_time);
            updates.start_time = formattedStartTime;
            updates.end_time = formattedEndTime;
        }

        const { data, error: updateError } = await supabase
            .from("reservation")
            .update(updates)
            .eq("id", id)
            .select()
            .single();

        if (updateError) {
            if (updateError.code === "23505") {
                return NextResponse.json(
                    { error: "Den valgte tiden eller skiven er allerede booket." },
                    { status: 409 },
                );
            }
            throw updateError;
        }

        return NextResponse.json({ success: true, booking: data });
    } catch {
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

/**
 *  Admin endepunkt for å slette en gitt reservasjon
 */
export async function DELETE(request: Request) {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
        return NextResponse.json(
            { error: "Kan ikke slette reservasjon uten reservasjons-ID" },
            { status: 400 },
        );
    }

    try {
        const authCheck = await checkUserCreds(request);

        if (!authCheck.ok) {
            return authCheck.response;
        }

        const { routeClient, isAdmin } = authCheck;

        if (!isAdmin) {
            return NextResponse.json(
                { error: "Du må være admin for å slette denne reservasjonen" },
                { status: 403 },
            );
        }

        const { error: deleteError } = await routeClient.supabase
            .from("reservation")
            .delete()
            .eq("id", id);

        if (deleteError) throw deleteError;

        return NextResponse.json({ success: true, message: "Reservasjon slettet" });
    } catch {
        return NextResponse.json({ error: "Kunne ikke slette" }, { status: 500 });
    }
}

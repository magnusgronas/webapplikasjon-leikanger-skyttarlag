import { NextResponse } from "next/server";
import { resolveCurrentMember } from "@/lib/dugnad/current-member";
import { Reservation, loadLogs, getReservasjons, createLog } from "@/lib/loggbok/helper_functions";

//fetch all logs and unlogged reservations
export async function GET(request: Request) {
    const member = await resolveCurrentMember(request);
    if (!member.ok) return NextResponse.json({ error: member.error }, { status: member.status });

    try {
        const memberId = member.context.memberId;
        const logs = await loadLogs(memberId);
        const reservations = await getReservasjons(memberId);

        return NextResponse.json({ logs, reservations });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

//create a new log entry
export async function POST(request: Request) {
    const member = await resolveCurrentMember(request);
    if (!member.ok) return NextResponse.json({ error: member.error }, { status: member.status });

    try {
        const { reservation }: { reservation: Reservation } = await request.json();
        const memberId = member.context.memberId;

        const data = await createLog(reservation, memberId);

        return NextResponse.json(data);
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

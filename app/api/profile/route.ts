import { NextResponse } from "next/server";
import { dfs, forwardCookies } from "@/lib/dfs/client";
import { parseMemberCard } from "@/lib/dfs/parse-member-card";

export async function GET(req: Request) {
    const cookies = forwardCookies(req);
    console.warn(`[profile] cookies received: ${cookies || "(none)"}`);
    if (!cookies.includes(".EPiServerLogin")) {
        return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
    }

    const res = await dfs("/hovedside/mitt-dfs/medlemskort/", { cookies });

    if (!res.ok) {
        return NextResponse.json({ error: "fetch_failed" }, { status: 502 });
    }

    const html = await res.text();
    console.warn(`[profile] html length: ${html.length}`);
    console.warn(`[profile] html snippet: ${html.substring(0, 2000)}`);
    const card = parseMemberCard(html);
    console.warn(`[profile] parsed card: ${JSON.stringify(card)}`);

    if (!card) {
        return NextResponse.json({ error: "parse_failed" }, { status: 502 });
    }

    return NextResponse.json(card);
}
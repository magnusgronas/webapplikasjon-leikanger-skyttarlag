import Link from "next/link";
import { cn } from "@/lib/utils/clsx";

export const Sidebar = () => {
    return (
        <aside className={cn("w-64 flex flex-col p-6 space-y-6 bg-nav h-full")}>
            <div className="text-2xl font-title">Leikanger Skytterlag</div>
            <nav className={cn("flex flex-col gap-y-1")}>
                <Link href="/">Home</Link>
                <Link href="/dugnad">Dugnad</Link>
            </nav>
        </aside>
    );
};

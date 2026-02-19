import Link from "next/link";
import { cn } from "@/lib/utils/tw";

export const Sidebar = () => {
    return (
        <aside className={cn("hidden h-full w-64 flex-col space-y-6 bg-nav p-6 md:flex")}>
            <div className="text-2xl font-title">Leikanger Skytterlag</div>
            <nav className={cn("flex flex-col gap-y-1")}>
                <Link href="/">Hjem</Link>
                <Link href="/dugnad">Dugnad</Link>
            </nav>
        </aside>
    );
};

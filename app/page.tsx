import { cn } from "@/lib/utils/tw";

export default function Home() {
    return (
        <main
            className={cn("-m-4 flex min-h-[calc(100%+2rem)] items-center justify-center app-bg")}
        >
            <h1 className="text-6xl text-t-text">Leikanger skytterlag</h1>
        </main>
    );
}

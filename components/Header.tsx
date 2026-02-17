import { cn } from "@/lib/utils/clsx";

export const Header = () => {
    return (
        <header className={cn("h-16 flex items-center justify-between px-8 bg-nav")}>
            <div className={cn("flex items-center gap-4")}>
                <div className="text-sm">Ting og tang</div>
            </div>
            <div className={cn("flex items-center gap-4")}>
                <button
                    className={cn(
                        "text-sm bg-neutral-700 px-3 py-1 rounded-md",
                        "hover:bg-neutral-300 hover:text-background cursor-pointer",
                    )}
                >
                    Login
                </button>
            </div>
        </header>
    );
};

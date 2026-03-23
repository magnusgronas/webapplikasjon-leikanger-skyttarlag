import { cn } from "@/lib/utils/tw";

interface PaginationProps {
    page: number;
    totalPages: number;
    onPage: (p: number) => void;
}

export const Pagination = ({ page, totalPages, onPage }: PaginationProps) => {
    if (totalPages <= 1) return null;

    return (
        <div className="flex items-center justify-center gap-1">
            <button
                type="button"
                disabled={page === 1}
                onClick={() => onPage(page - 1)}
                className="rounded-md px-2.5 py-1.5 text-sm text-t-text-secondary hover:bg-t-glass-hover disabled:opacity-30"
            >
                &lsaquo;
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                    key={p}
                    type="button"
                    onClick={() => onPage(p)}
                    className={cn(
                        "rounded-md px-3 py-1.5 text-sm transition-colors",
                        p === page
                            ? "bg-t-primary text-t-primary-fg"
                            : "text-t-text-secondary hover:bg-t-glass-hover",
                    )}
                >
                    {p}
                </button>
            ))}
            <button
                type="button"
                disabled={page === totalPages}
                onClick={() => onPage(page + 1)}
                className="rounded-md px-2.5 py-1.5 text-sm text-t-text-secondary hover:bg-t-glass-hover disabled:opacity-30"
            >
                &rsaquo;
            </button>
        </div>
    );
};

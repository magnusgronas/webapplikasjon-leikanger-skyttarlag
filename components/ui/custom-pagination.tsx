import * as React from "react";
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";

interface CustomPaginationProps {
    page: number;
    totalPages: number;
    onPage: (p: number) => void;
}

/**
 * A responsive pagination component that intelligently handles many pages by showing ellipses.
 * Uses the building blocks from shadcn's pagination.tsx without modifying them.
 */
export function CustomPagination({ page, totalPages, onPage }: CustomPaginationProps) {
    if (totalPages <= 1) return null;

    // Logic to determine which page numbers to show
    const getPageNumbers = () => {
        const pages: (number | string)[] = [];
        const siblingCount = 1;

        pages.push(1);

        const leftSiblingIndex = Math.max(page - siblingCount, 2);
        const rightSiblingIndex = Math.min(page + siblingCount, totalPages - 1);

        const shouldShowLeftDots = leftSiblingIndex > 2;
        const shouldShowRightDots = rightSiblingIndex < totalPages - 1;

        if (shouldShowLeftDots) {
            pages.push("ellipsis-left");
        }

        for (let i = leftSiblingIndex; i <= rightSiblingIndex; i++) {
            pages.push(i);
        }

        if (shouldShowRightDots) {
            pages.push("ellipsis-right");
        }

        if (totalPages > 1) {
            pages.push(totalPages);
        }

        return pages;
    };

    return (
        <Pagination className="mt-4">
            <PaginationContent>
                <PaginationItem>
                    <PaginationPrevious
                        href="#"
                        onClick={(e) => {
                            e.preventDefault();
                            if (page > 1) onPage(page - 1);
                        }}
                        aria-disabled={page === 1}
                        className={page === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                </PaginationItem>

                {getPageNumbers().map((p, i) => (
                    <PaginationItem key={i}>
                        {typeof p === "number" ? (
                            <PaginationLink
                                href="#"
                                isActive={p === page}
                                onClick={(e) => {
                                    e.preventDefault();
                                    onPage(p);
                                }}
                                className="cursor-pointer"
                            >
                                {p}
                            </PaginationLink>
                        ) : (
                            <PaginationEllipsis />
                        )}
                    </PaginationItem>
                ))}

                <PaginationItem>
                    <PaginationNext
                        href="#"
                        onClick={(e) => {
                            e.preventDefault();
                            if (page < totalPages) onPage(page + 1);
                        }}
                        aria-disabled={page === totalPages}
                        className={
                            page === totalPages
                                ? "pointer-events-none opacity-50"
                                : "cursor-pointer"
                        }
                    />
                </PaginationItem>
            </PaginationContent>
        </Pagination>
    );
}

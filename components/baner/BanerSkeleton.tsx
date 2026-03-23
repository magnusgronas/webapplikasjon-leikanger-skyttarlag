import { Skeleton } from "@/components/ui/skeleton";

export default function BanerSkeleton() {
    return (
        <div className="flex items-center justify-between p-4 rounded-md broder border-border bg-card">
            <div className="flex items-center gap-4 md:gap-6">
                <Skeleton className="w-12 h-12 rounded-full" />
                <div className="space-y-3">
                    <Skeleton className="h-5.5 w-42" />
                    <Skeleton className="h-4 w-100" />
                </div>
            </div>
            <div className="flex items-center gap-4">
                <Skeleton className="hidden md:block h-4 w-26" />
                <Skeleton className="w-8 h-8 rounded-full" />
            </div>
        </div>
    );
}

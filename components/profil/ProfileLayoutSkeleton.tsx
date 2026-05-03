import { Skeleton } from "@/components/ui/skeleton";

export default function ProfileLayoutSkeleton() {
    return (
        <div className="w-full space-y-6">
            <div className="flex items-center gap-5 pt-2 pb-6">
                <Skeleton className="h-20 w-20 shrink-0 rounded-full bg-t-glass-inner" />
                <div className="flex flex-col gap-3">
                    <Skeleton className="h-8 w-48 rounded-md bg-t-glass-inner sm:w-64" />
                    <div className="flex items-center gap-2">
                        <Skeleton className="h-6 w-24 rounded-md bg-t-glass-inner" />
                    </div>
                </div>
            </div>

            <div className="mt-6 border-b border-t-glass-divider">
                <div className="-mb-px flex space-x-6 overflow-x-auto pb-px">
                    <Skeleton className="mb-2 h-5 w-16 rounded bg-t-glass-inner" />
                    <Skeleton className="mb-2 h-5 w-24 rounded bg-t-glass-inner" />
                    <Skeleton className="mb-2 h-5 w-20 rounded bg-t-glass-inner" />
                    <Skeleton className="mb-2 h-5 w-20 rounded bg-t-glass-inner" />
                </div>
            </div>
        </div>
    );
}

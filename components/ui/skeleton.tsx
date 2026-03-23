import { cn } from "@/lib/utils/tw";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="skeleton"
            className={cn(
                "animate-pulse rounded-md bg-accent dark:bg-accent-foreground/10",
                className,
            )}
            {...props}
        />
    );
}

export { Skeleton };

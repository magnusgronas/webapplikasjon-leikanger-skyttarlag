import type { ButtonHTMLAttributes } from "react";
import { cn, cva, type VariantProps } from "@/lib/utils/tw";

const button = cva("rounded-md cursor-pointer font-medium transition-colors", {
    variants: {
        variant: {
            primary: "bg-surface border border-border text-foreground hover:bg-border",
            ghost: "bg-transparent hover:bg-surface",
        },
        size: {
            sm: "px-2 py-0.5 text-xs",
            md: "px-3 py-1 text-sm",
            lg: "px-4 py-2 text-base",
            icon: "size-7 text-sm flex items-center justify-center",
        },
    },
    defaultVariants: {
        variant: "primary",
        size: "md",
    },
});

interface ButtonProps
    extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof button> {}

export const Button = ({ variant, size, className, ...props }: ButtonProps) => (
    <button className={cn(button({ variant, size }), className)} {...props} />
);

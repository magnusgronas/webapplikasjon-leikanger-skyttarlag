import type { InputHTMLAttributes } from "react";
import { cn, cva, type VariantProps } from "@/lib/utils/tw";

const input = cva("border border-border rounded-md bg-surface outline-none transition-colors", {
    variants: {
        size: {
            sm: "px-1.5 py-0.5 text-sm",
            md: "px-2 py-1 text-base",
            lg: "px-3 py-2 text-lg",
        },
    },
    defaultVariants: {
        size: "md",
    },
});

interface InputProps
    extends Omit<InputHTMLAttributes<HTMLInputElement>, "size">, VariantProps<typeof input> {}

export const Input = ({ size, className, ...props }: InputProps) => (
    <input className={cn(input({ size }), className)} {...props} />
);

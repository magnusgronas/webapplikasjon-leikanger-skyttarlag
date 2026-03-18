import { cn } from "@/lib/utils/tw";

interface AuthButtonProps {
    label: string;
    loadingLabel: string;
    loading: boolean;
    disabled: boolean;
    type?: "submit" | "button";
    onClick?: () => void;
}

export const AuthButton = ({
    label,
    loadingLabel,
    loading,
    disabled,
    type = "submit",
    onClick,
}: AuthButtonProps) => (
    <button
        type={type}
        disabled={disabled}
        onClick={onClick}
        className={cn(
            "w-full rounded-lg py-2.5 text-sm font-semibold transition-colors",
            disabled
                ? "cursor-not-allowed border border-t-disabled-border bg-t-disabled text-t-disabled-fg"
                : "cursor-pointer border border-t-primary-hover bg-t-primary text-t-primary-fg hover:bg-t-primary-hover",
        )}
    >
        {loading ? loadingLabel : label}
    </button>
);

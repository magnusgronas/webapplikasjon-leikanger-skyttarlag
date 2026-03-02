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
                ? "cursor-not-allowed border border-[#d0d7de] bg-[#eef2f5] text-[#98a3ad]"
                : "cursor-pointer border border-[#8f7648] bg-[#9d8557] text-[#f7f3e9] hover:bg-[#8f7648]",
        )}
    >
        {loading ? loadingLabel : label}
    </button>
);

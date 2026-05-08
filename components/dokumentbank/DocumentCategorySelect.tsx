"use client";

const SELECT_CLASS =
    "rounded-md border border-t-glass-field bg-t-glass-field-inner px-3 py-2 text-sm text-t-text-body";

const OPTIONS = [
    { value: "Årsmøte", label: "Årsmøte" },
    { value: "Bane", label: "Bane" },
    { value: "Arrangement", label: "Arrangement" },
    { value: "Annet", label: "Annet" },
] as const;

type DocumentCategorySelectProps = {
    value: string;
    onChangeAction: (value: string) => void;
};

export function DocumentCategorySelect({ value, onChangeAction }: DocumentCategorySelectProps) {
    return (
        <select
            value={value}
            onChange={(e) => onChangeAction(e.target.value)}
            className={SELECT_CLASS}
        >
            {OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                    {o.label}
                </option>
            ))}
        </select>
    );
}

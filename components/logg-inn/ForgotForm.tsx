"use client";

import { statusMsg } from "@/app/logg-inn/data";
import { AuthButton } from "@/components/logg-inn/AuthButton";
import { AuthError } from "@/components/logg-inn/AuthError";
import { Input } from "@/components/ui/Input";

interface ForgotFormProps {
    email: string;
    error: string;
    info: string;
    loading: boolean;
    onEmailChange: (val: string) => void;
    onSubmit: () => void;
    onBack: () => void;
}

export const ForgotForm = ({
    email,
    error,
    info,
    loading,
    onEmailChange,
    onSubmit,
    onBack,
}: ForgotFormProps) => (
    <form
        onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
        }}
        className="space-y-4"
    >
        <p className="text-sm text-[#5f6973]">
            Skriv inn e-posten din, så sender vi nytt passord.
        </p>

        <div>
            <label className="text-[11px] font-medium text-[#66707a]">E-post</label>
            <Input
                size="md"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => onEmailChange(e.target.value)}
                className="mt-1 w-full border-[#bfd1e2] bg-white/60 text-[#2f3338] placeholder:text-[#7f8d99] focus:border-[#a9bfd4]"
                placeholder="Skriv inn e-post"
            />
        </div>

        <AuthError error={error} />

        {info === "PASSWORD_SENT" && (
            <p className="text-sm text-[#60705f]">{statusMsg(info)}</p>
        )}

        <AuthButton
            label="Send nytt passord"
            loadingLabel="Sender..."
            loading={loading}
            disabled={loading || !email}
        />

        <button
            type="button"
            onClick={onBack}
            className="block w-full text-center text-sm text-[#5f6973] hover:text-[#2d3338]"
        >
            Tilbake til innlogging
        </button>
    </form>
);
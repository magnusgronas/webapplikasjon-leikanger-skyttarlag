"use client";

import { AuthButton } from "@/components/logg-inn/AuthButton";
import { AuthError } from "@/components/logg-inn/AuthError";
import { Input } from "@/components/ui/DugnadInput";

const inputCls =
    "mt-1 w-full border-[#bfd1e2] bg-white/60 text-[#2f3338] placeholder:text-[#7f8d99] focus:border-[#a9bfd4]";

interface LoginFormProps {
    email: string;
    password: string;
    error: string;
    loading: boolean;
    onEmailChange: (val: string) => void;
    onPasswordChange: (val: string) => void;
    onSubmit: () => void;
    onForgot: () => void;
}

export const LoginForm = ({
    email,
    password,
    error,
    loading,
    onEmailChange,
    onPasswordChange,
    onSubmit,
    onForgot,
}: LoginFormProps) => (
    <form
        onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
        }}
        className="space-y-4"
    >
        <div>
            <label className="text-[11px] font-medium text-[#66707a]">E-post</label>
            <Input
                size="md"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => onEmailChange(e.target.value)}
                className={inputCls}
                placeholder="Skriv inn e-post"
            />
        </div>

        <div>
            <label className="text-[11px] font-medium text-[#66707a]">Passord</label>
            <Input
                size="md"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => onPasswordChange(e.target.value)}
                className={inputCls}
                placeholder="Skriv inn passord"
            />
        </div>

        <AuthError error={error} />

        <AuthButton
            label="Logg inn"
            loadingLabel="Logger inn..."
            loading={loading}
            disabled={loading || !email || !password}
        />

        <button
            type="button"
            onClick={onForgot}
            className="cursor-pointer text-sm text-[#5f6973] hover:text-[#2d3338]"
        >
            Glemt passord?
        </button>
    </form>
);

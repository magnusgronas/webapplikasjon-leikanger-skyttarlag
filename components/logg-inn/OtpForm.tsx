"use client";

import type { OtpMethod } from "@/app/logg-inn/data";
import { AuthButton } from "@/components/logg-inn/AuthButton";
import { AuthError } from "@/components/logg-inn/AuthError";
import { Input } from "@/components/ui/DugnadInput";
import { cn } from "@/lib/utils/tw";

interface OtpFormProps {
    otp: string;
    error: string;
    loading: boolean;
    otpSent: boolean;
    emailAvailable: boolean;
    smsAvailable: boolean;
    onOtpChange: (val: string) => void;
    onSendOtp: (method: OtpMethod) => void;
    onVerify: () => void;
    onBack: () => void;
}

const backBtn = "block w-full text-center text-sm text-t-text-tertiary hover:text-t-text";

export const OtpForm = ({
    otp,
    error,
    loading,
    otpSent,
    emailAvailable,
    smsAvailable,
    onOtpChange,
    onSendOtp,
    onVerify,
    onBack,
}: OtpFormProps) => {
    if (!otpSent) {
        return (
            <div className="space-y-4">
                <p className="text-sm text-t-text-tertiary">
                    Kontoen din krever tofaktorautentisering. Velg hvordan du vil motta koden.
                </p>

                <div className="flex flex-col gap-2">
                    {smsAvailable && (
                        <button
                            type="button"
                            disabled={loading}
                            onClick={() => onSendOtp("sms")}
                            className={cn(
                                "rounded-lg py-2.5 text-sm font-semibold transition-colors",
                                "border border-t-primary-hover bg-t-primary text-t-primary-fg hover:bg-t-primary-hover",
                                loading ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                            )}
                        >
                            {loading ? "Sender..." : "Send på SMS"}
                        </button>
                    )}
                    {emailAvailable && (
                        <button
                            type="button"
                            disabled={loading}
                            onClick={() => onSendOtp("email")}
                            className={cn(
                                "rounded-lg py-2.5 text-sm font-semibold transition-colors",
                                "border border-t-secondary-border bg-t-secondary text-t-secondary-fg hover:bg-t-secondary-hover",
                                loading ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                            )}
                        >
                            {loading ? "Sender..." : "Send på e-post"}
                        </button>
                    )}
                </div>

                <AuthError error={error} />

                <button type="button" onClick={onBack} className={backBtn}>
                    Tilbake
                </button>
            </div>
        );
    }

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                onVerify();
            }}
            className="space-y-4"
        >
            <p className="text-sm text-t-text-tertiary">Skriv inn engangskoden du mottok.</p>

            <div>
                <label className="text-[11px] font-medium text-t-text-secondary">Engangskode</label>
                <Input
                    size="md"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={otp}
                    onChange={(e) => onOtpChange(e.target.value)}
                    className="mt-1 w-full border-t-border bg-t-glass-field text-t-text-body placeholder:text-t-text-placeholder focus:border-t-border-focus"
                    placeholder="123456"
                />
            </div>

            <AuthError error={error} />

            <AuthButton
                label="Bekreft"
                loadingLabel="Verifiserer..."
                loading={loading}
                disabled={loading || !otp}
            />

            <button type="button" onClick={onBack} className={backBtn}>
                Tilbake
            </button>
        </form>
    );
};

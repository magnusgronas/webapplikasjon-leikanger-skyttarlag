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

const backBtn = "block w-full text-center text-sm text-[#5f6973] hover:text-[#2d3338]";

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
                <p className="text-sm text-[#5f6973]">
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
                                "border border-[#8f7648] bg-[#9d8557] text-[#f7f3e9] hover:bg-[#8f7648]",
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
                                "border border-[#b7c9b2] bg-[#eaf1e8] text-[#60705f] hover:bg-[#dfe9dc]",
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
            <p className="text-sm text-[#5f6973]">Skriv inn engangskoden du mottok.</p>

            <div>
                <label className="text-[11px] font-medium text-[#66707a]">Engangskode</label>
                <Input
                    size="md"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={otp}
                    onChange={(e) => onOtpChange(e.target.value)}
                    className="mt-1 w-full border-[#bfd1e2] bg-white/60 text-[#2f3338] placeholder:text-[#7f8d99] focus:border-[#a9bfd4]"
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

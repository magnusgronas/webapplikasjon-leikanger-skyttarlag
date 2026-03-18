"use client";

import dynamic from "next/dynamic";
import { useLoginState } from "@/app/logg-inn/useLoginState";

const FormLoader = () => <p className="text-sm text-t-text-tertiary">Laster skjema...</p>;

const LoginForm = dynamic(
    () => import("@/components/logg-inn/LoginForm").then((mod) => mod.LoginForm),
    {
        loading: FormLoader,
    },
);
const OtpForm = dynamic(() => import("@/components/logg-inn/OtpForm").then((mod) => mod.OtpForm), {
    loading: FormLoader,
});
const ForgotForm = dynamic(
    () => import("@/components/logg-inn/ForgotForm").then((mod) => mod.ForgotForm),
    { loading: FormLoader },
);

const STEP_TITLES = {
    credentials: "Logg inn",
    twoFactor: "Tofaktor",
    forgot: "Glemt passord",
} as const;

export default function Page() {
    const state = useLoginState();

    return (
        <div className="-m-4 min-h-[calc(100%+2rem)] app-bg p-3 text-t-text-body sm:p-4">
            <div className="mx-auto w-full max-w-sm py-12 sm:py-20">
                <section className="rounded-md border border-t-glass-border bg-t-glass p-5 backdrop-blur-md shadow-[0_10px_28px_var(--t-glass-shadow)]">
                    <div className="mb-5">
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                            {STEP_TITLES[state.step]}
                        </h1>
                        <p className="mt-1 text-sm text-t-text-secondary">Leikanger Skytterlag</p>
                    </div>
                    {state.step === "credentials" && (
                        <LoginForm
                            email={state.email}
                            password={state.password}
                            error={state.error}
                            loading={state.loading}
                            onEmailChange={state.setEmail}
                            onPasswordChange={state.setPassword}
                            onSubmit={state.handleLogin}
                            onForgot={() => state.setStep("forgot")}
                        />
                    )}

                    {state.step === "twoFactor" && (
                        <OtpForm
                            otp={state.otp}
                            error={state.error}
                            loading={state.loading}
                            otpSent={state.otpSent}
                            emailAvailable={state.emailAvailable}
                            smsAvailable={state.smsAvailable}
                            onOtpChange={state.setOtp}
                            onSendOtp={state.handleSendOtp}
                            onVerify={state.handleVerifyOtp}
                            onBack={state.reset}
                        />
                    )}

                    {state.step === "forgot" && (
                        <ForgotForm
                            email={state.email}
                            error={state.error}
                            info={state.info}
                            loading={state.loading}
                            onEmailChange={state.setEmail}
                            onSubmit={state.handleForgotPassword}
                            onBack={state.reset}
                        />
                    )}
                </section>
            </div>
        </div>
    );
}

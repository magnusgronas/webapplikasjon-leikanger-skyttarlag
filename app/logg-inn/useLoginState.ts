"use client";

import { useState } from "react";
import type {
    ForgotResponse,
    LoginResponse,
    LoginStep,
    OtpMethod,
    OtpResponse,
    OtpVerifyResponse,
} from "@/app/logg-inn/data";

export const useLoginState = () => {
    const [step, setStep] = useState<LoginStep>("credentials");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [otp, setOtp] = useState("");
    const [error, setError] = useState("");
    const [info, setInfo] = useState("");
    const [loading, setLoading] = useState(false);
    const [emailAvailable, setEmailAvailable] = useState(false);
    const [smsAvailable, setSmsAvailable] = useState(false);
    const [otpSent, setOtpSent] = useState(false);

    const post = async <T>(url: string, body: Record<string, string>): Promise<T> => {
        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
        return res.json() as Promise<T>;
    };

    const handleLogin = async () => {
        setError("");
        setLoading(true);
        try {
            const data = await post<LoginResponse>("/api/auth/login", { email, password });

            if (data.status === "SUCCESSFULLY_LOGGED_IN") {
                window.location.href = "/profil";
                return;
            }

            if (data.status === "TWO_FACTOR_REQUIRED") {
                setEmailAvailable(data.emailAvailable ?? false);
                setSmsAvailable(data.smsAvailable ?? false);
                setStep("twoFactor");
                return;
            }

            setError(data.status);
        } catch {
            setError("NETWORK_ERROR");
        } finally {
            setLoading(false);
        }
    };

    const handleSendOtp = async (method: OtpMethod) => {
        setError("");
        setLoading(true);
        try {
            const data = await post<OtpResponse>("/api/auth/send-otp", {
                email,
                password,
                method,
            });

            if (data.status === "OTP_DISPATACHED") {
                setOtpSent(true);
                return;
            }

            setError(data.status);
        } catch {
            setError("NETWORK_ERROR");
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async () => {
        setError("");
        setLoading(true);
        try {
            const data = await post<OtpVerifyResponse>("/api/auth/verify-otp", {
                email,
                password,
                oneTimePassword: otp,
            });

            if (data.status === "SUCCESSFULLY_LOGGED_IN") {
                window.location.href = "/profil";
                return;
            }

            setError(data.status);
        } catch {
            setError("NETWORK_ERROR");
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = async () => {
        setError("");
        setInfo("");
        setLoading(true);
        try {
            const data = await post<ForgotResponse>("/api/auth/forgot", { email });

            if (data.status === "PASSWORD_SENT") {
                setInfo("PASSWORD_SENT");
                return;
            }

            setError(data.status);
        } catch {
            setError("NETWORK_ERROR");
        } finally {
            setLoading(false);
        }
    };

    const reset = () => {
        setStep("credentials");
        setOtp("");
        setError("");
        setInfo("");
        setOtpSent(false);
    };

    return {
        step,
        setStep,
        email,
        setEmail,
        password,
        setPassword,
        otp,
        setOtp,
        error,
        info,
        loading,
        emailAvailable,
        smsAvailable,
        otpSent,
        handleLogin,
        handleSendOtp,
        handleVerifyOtp,
        handleForgotPassword,
        reset,
    };
};

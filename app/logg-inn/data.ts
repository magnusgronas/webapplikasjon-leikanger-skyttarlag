export type LoginStatus =
    | "SUCCESSFULLY_LOGGED_IN"
    | "WRONG_USERNAME_OR_PASSWORD"
    | "USER_IS_LOCKED"
    | "USER_DELETED_FROM_WINORG"
    | "TWO_FACTOR_REQUIRED"
    | "TWO_FACTOR_UNAVAILABLE"
    | "RATE_LIMITED";

export type OtpStatus =
    | "OTP_DISPATACHED"
    | "OTP_DISPATCH_FAILED"
    | "WRONG_USERNAME_OR_PASSWORD"
    | "RATE_LIMITED";

export type OtpVerifyStatus =
    | "SUCCESSFULLY_LOGGED_IN"
    | "OTP_VERIFICATION_FAILED"
    | "WRONG_USERNAME_OR_PASSWORD"
    | "RATE_LIMITED";

export type ForgotStatus =
    | "PASSWORD_SENT"
    | "USER_NOT_FOUND"
    | "EMAIL_UNAVAILABLE"
    | "RATE_LIMITED";

export type LoginStep = "credentials" | "twoFactor" | "forgot";
export type OtpMethod = "sms" | "email";

export interface LoginResponse {
    status: LoginStatus;
    emailAvailable?: boolean;
    smsAvailable?: boolean;
}

export interface OtpResponse {
    status: OtpStatus;
}

export interface OtpVerifyResponse {
    status: OtpVerifyStatus;
}

export interface ForgotResponse {
    status: ForgotStatus;
}

const STATUS_MESSAGES = new Map<string, string>([
    ["WRONG_USERNAME_OR_PASSWORD", "Feil brukernavn eller passord"],
    ["USER_IS_LOCKED", "Kontoen er låst"],
    ["USER_DELETED_FROM_WINORG", "Kontoen er slettet"],
    ["TWO_FACTOR_UNAVAILABLE", "Ingen e-post eller telefon registrert for 2FA"],
    ["OTP_DISPATCH_FAILED", "Kunne ikke sende engangskode"],
    ["OTP_VERIFICATION_FAILED", "Feil engangskode"],
    ["USER_NOT_FOUND", "Bruker ikke funnet"],
    ["EMAIL_UNAVAILABLE", "Ingen e-post registrert — kontakt DFS"],
    ["PASSWORD_SENT", "Nytt passord er sendt på e-post"],
    ["RATE_LIMITED", "For mange forsøk. Prøv igjen om litt."],
]);

export const statusMsg = (status: string): string => STATUS_MESSAGES.get(status) ?? "Noe gikk galt";

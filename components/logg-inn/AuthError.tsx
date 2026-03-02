import { statusMsg } from "@/app/logg-inn/data";

interface AuthErrorProps {
    error: string;
}

export const AuthError = ({ error }: AuthErrorProps) => {
    if (!error) return null;
    return (
        <p className="text-sm text-[#c44a3a]">
            {error === "NETWORK_ERROR" ? "Kunne ikke koble til" : statusMsg(error)}
        </p>
    );
};

import { handleVerifyOtpRequest } from "@/lib/auth/dfs-auth-routes";

/**
 * Handles the OTP verification route for DFS-backed sign-in.
 *
 * @returns OTP verification route handler.
 */
export const POST = handleVerifyOtpRequest;

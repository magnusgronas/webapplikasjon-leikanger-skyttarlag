import { handleLoginRequest } from "@/lib/auth/dfs-auth-routes";

/**
 * Handles the login route for DFS-backed sign-in.
 *
 * @returns Login route handler.
 */
export const POST = handleLoginRequest;

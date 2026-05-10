"use client";

import { useProfile } from "@/lib/profile/profile-context";

export const useProfileState = () => {
    return useProfile();
};

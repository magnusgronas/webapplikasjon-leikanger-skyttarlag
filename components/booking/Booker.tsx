"use client";

import { BookerEmbed } from "@calcom/atoms";
import "@calcom/atoms/globals.min.css";

interface UserProfile {
    skytterId: string;
    name: string;
    email: string;
}

interface BookerProps {
    calUsername: string;
    calEventSlug: string;
    profile?: UserProfile | null;
    onSuccess?: () => void;
}

export default function Booker({ calUsername, calEventSlug, profile, onSuccess }: BookerProps) {
    return (
        <div>
            <BookerEmbed
                username={calUsername}
                eventSlug={calEventSlug}
                view="MONTH_VIEW"
                defaultFormValues={
                    profile
                        ? {
                              name: profile.name,
                              email: profile.email,
                          }
                        : undefined
                }
                metadata={
                    profile
                        ? {
                              skytterId: profile.skytterId,
                              systemUser: "true",
                          }
                        : undefined
                }
                onCreateBookingSuccess={() => {
                    if (onSuccess) {
                        onSuccess();
                    }
                }}
                customClassNames={{
                    bookerContainer: "border-subtle border cal-mobile-grid",
                }}
            />
        </div>
    );
}

import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetDescription,
} from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth/auth-context";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { cn } from "@/lib/utils/tw";
import Link from "next/link";
import { Separator } from "@/components/ui/separator";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface BaneData {
    id: number;
    name: string;
    description: string;
    distance: number;
    is_inside: boolean;
    num_targets: number;
}

interface BookingData {
    target_number: number;
    start_time: string;
    end_time: string;
}

interface AvailabilityData {
    num_targets: number;
    bookings: BookingData[];
}

interface UserProfile {
    skytterId: string;
    name: string;
}

interface BookingSheetProps {
    bane: BaneData | null;
    filterDate: string;
    onClose: () => void;
}

export default function BookingSheet({ bane, filterDate, onClose }: BookingSheetProps) {
    const { loggedIn } = useAuth();
    const [profile, setProfile] = useState<UserProfile | null>(null);

    const [valgtTid, setValgtTid] = useState<string | null>(null);
    const [valgtSkive, setValgtSkive] = useState<number | null>(null);
    const [isBooking, setIsBooking] = useState(false);

    const [tilgjengelighet, setTilgjengelighet] = useState<AvailabilityData | null>(null);
    const [lasterTilgjengelighet, setLasterTilgjengelighet] = useState(false);

    const timeSlots = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];

    const isDesktop = useMediaQuery("(min-width: 768px)");

    useEffect(() => {
        if (loggedIn) {
            fetch("/api/profile")
                .then((res) => (res.ok ? res.json() : null))
                .then((data) => {
                    if (data) setProfile(data);
                });
        }
    }, [loggedIn]);

    // Hent tilgjengelige skiver for valgt tid
    useEffect(() => {
        if (!bane || !filterDate) {
            return;
        }

        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLasterTilgjengelighet(true);

        fetch(`/api/baner/${bane.id}/availability?date=${filterDate}`)
            .then((res) => {
                if (!res.ok) throw new Error("Kunne ikke hente tilgjengelighet");
                return res.json();
            })
            .then((data: AvailabilityData) => {
                setTilgjengelighet(data);
                setValgtTid(null);
                setValgtSkive(null);
            })
            .finally(() => setLasterTilgjengelighet(false));
    }, [bane, filterDate]);

    return (
        <Sheet
            open={!!bane}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                    setValgtTid(null);
                    setValgtSkive(null);
                    setTilgjengelighet(null);
                }
            }}
        >
            <SheetContent
                side={isDesktop ? "right" : "bottom"}
                showCloseButton={isDesktop ? true : false}
                className="overflow-auto p-0 flex flex-col rounded-t-md"
            >
                {bane && (
                    <>
                        <SheetHeader className="p-6 pb-4 border-b bg-surface/50 sticky top-0 z-10">
                            <SheetTitle className="text-2xl flex items-center gap-3">
                                {bane.name}
                                <span className="text-xs px-2 py-1 rounded-md bg-muted backdrop-blur-md font-medium tracking-wider text-muted-foreground">
                                    {bane.distance}m
                                </span>
                            </SheetTitle>
                            <SheetDescription>
                                Velg klokkeslett for{" "}
                                <strong>
                                    {new Date(filterDate).toLocaleDateString("nb-NO", {
                                        weekday: "long",
                                        day: "numeric",
                                        month: "long",
                                    })}
                                </strong>{" "}
                                nedenfor.
                            </SheetDescription>
                        </SheetHeader>{" "}
                        {!loggedIn ? (
                            <div className="text-center py-12 space-y-4">
                                <h3 className="font-medium text-t-error">
                                    Du må logge inn for å reservere en bane
                                </h3>
                                <Button variant="outline">
                                    <Link href={"/logg-inn"}>logg inn</Link>
                                </Button>
                            </div>
                        ) : (
                            <div className="flex-1 overflow-y-auto p-6 space-y-8 backdrop-blur-md">
                                {/* VELG TID */}
                                <div>
                                    <h3 className="text-sm font-semibold mb-3 backdrop-blur-md">
                                        Velg tidpunkt
                                    </h3>
                                    <div className="grid grid-cols-3 gap-2">
                                        {timeSlots.map((tid) => {
                                            const antallBookingerForTid =
                                                tilgjengelighet?.bookings.filter(
                                                    (booking) =>
                                                        booking.start_time?.substring(0, 5) === tid,
                                                ).length || 0;
                                            const erFullbooket =
                                                antallBookingerForTid >= (bane.num_targets || 0);
                                            const ledigePlasser =
                                                (bane.num_targets || 0) - antallBookingerForTid;

                                            return (
                                                <Button
                                                    key={tid}
                                                    disabled={lasterTilgjengelighet || erFullbooket}
                                                    variant={
                                                        valgtTid === tid ? "default" : "outline"
                                                    }
                                                    className="w-full flex flex-col items-center justify-center gap-0.5 h-auto"
                                                    onClick={() => {
                                                        setValgtTid(tid);
                                                        setValgtSkive(null);
                                                    }}
                                                >
                                                    <span
                                                        className={cn(
                                                            erFullbooket && "line-through",
                                                        )}
                                                    >
                                                        {tid}
                                                    </span>
                                                    <span className="text-xs font-normal opacity-70">
                                                        {erFullbooket
                                                            ? "Alle skiver booket"
                                                            : `${ledigePlasser} skiver ledige`}
                                                    </span>
                                                </Button>
                                            );
                                        })}
                                    </div>
                                </div>
                                {/* VELG SKIVE */}
                                {valgtTid && (
                                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                                        <Separator className="mb-6" />
                                        <h3 className="text-sm font-semibold mb-3 flex items-center justify-between">
                                            <span>Velg skive for kl. {valgtTid}</span>
                                        </h3>
                                        <div className="grid grid-cols-4 gap-2">
                                            {Array.from({ length: bane.num_targets }).map(
                                                (_, i) => {
                                                    const skiveNummer = i + 1;

                                                    const erBooket = tilgjengelighet?.bookings.some(
                                                        (booking) => {
                                                            const bookingStartTid =
                                                                booking.start_time?.substring(0, 5);
                                                            return (
                                                                booking.target_number ===
                                                                    skiveNummer &&
                                                                bookingStartTid === valgtTid
                                                            );
                                                        },
                                                    );

                                                    return (
                                                        <Button
                                                            key={skiveNummer}
                                                            disabled={erBooket}
                                                            variant={
                                                                valgtSkive === skiveNummer
                                                                    ? "default"
                                                                    : "secondary"
                                                            }
                                                            className={cn(
                                                                "h-14 text-lg",
                                                                erBooket &&
                                                                    "opacity-50 cursor-not-allowed line-through",
                                                            )}
                                                            onClick={() =>
                                                                setValgtSkive(skiveNummer)
                                                            }
                                                        >
                                                            {skiveNummer}
                                                        </Button>
                                                    );
                                                },
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                        {/* Bekreft booking */}
                        {valgtTid && valgtSkive && (
                            <div className="p-6 border-t bg-background animate-in slide-in-from-bottom-full duration-300">
                                <div className="flex- justify-between items-center mb-4 text-sm">
                                    <span className="text-muted-foreground">Oppsummering: </span>
                                    <span className="text-l font-medium">
                                        {bane.name} {bane.distance}m, Kl. {valgtTid}, Skive{" "}
                                        {valgtSkive}
                                    </span>
                                </div>
                                <Button
                                    className="w-full"
                                    size="lg"
                                    disabled={isBooking || !profile?.skytterId}
                                    onClick={async () => {
                                        setIsBooking(true);

                                        try {
                                            const res = await fetch("/api/baner/reserver", {
                                                method: "POST",
                                                headers: {
                                                    "Content-Type": "application/json",
                                                },
                                                body: JSON.stringify({
                                                    lane_id: bane.id,
                                                    date: filterDate,
                                                    target_number: valgtSkive,
                                                    start_time: valgtTid,
                                                    member_id: profile?.skytterId,
                                                }),
                                            });

                                            const result = await res.json();

                                            if (!res.ok) {
                                                toast.error(
                                                    result.error ||
                                                        "Reservasjon feilet. Prøv Igjen",
                                                );
                                                setIsBooking(false);
                                                return;
                                            }

                                            toast.success("Reservasjon bekreftet!");
                                            setIsBooking(false);
                                        } catch {
                                            toast.error("Nettverksfeil. Sjekk tilkoblingen din.");
                                            setIsBooking(false);
                                        }

                                        setIsBooking(false);
                                        onClose();
                                    }}
                                >
                                    {isBooking ? "Reserverer..." : "Bekreft booking"}
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </SheetContent>
        </Sheet>
    );
}

import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetDescription,
} from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth/auth-context";
import { useProfileState } from "@/app/profil/useProfileState";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { cn } from "@/lib/utils/tw";
import Link from "next/link";
import { Separator } from "@/components/ui/separator";
import { useState } from "react";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner";
import { CheckCircle2, Clock, MapPin, Target } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import useSWR, { mutate } from "swr";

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

interface BookingSheetProps {
    bane: BaneData | null;
    filterDate: string;
    onClose: () => void;
}

const formatDate = (
    date: string,
    weekday: boolean = false,
    compact: boolean = false,
    numeric: boolean = false,
) => {
    return new Date(date).toLocaleDateString("nb-NO", {
        weekday: weekday ? (compact ? "short" : "long") : undefined,
        day: "numeric",
        month: numeric ? "numeric" : compact ? "short" : "long",
    });
};

const getNextHour = (time: string) => {
    const hour = parseInt(time.substring(0, 2), 10);
    return `${(hour + 1).toString().padStart(2, "0")}:00`;
};

const isTimeInBooking = (time: string, booking: BookingData) => {
    if (!booking.start_time || !booking.end_time) return false;
    const timeHour = parseInt(time.substring(0, 2), 10);
    const startHour = parseInt(booking.start_time.substring(0, 2), 10);
    const endHour = parseInt(booking.end_time.substring(0, 2), 10);
    return timeHour >= startHour && timeHour < endHour;
};

export default function BookingSheet({ bane, filterDate, onClose }: BookingSheetProps) {
    const { loggedIn } = useAuth();
    const { card: profile } = useProfileState();

    const [valgtTid, setValgtTid] = useState<string | null>(null);
    const [valgtSkive, setValgtSkive] = useState<number | null>(null);
    const [isBooking, setIsBooking] = useState(false);
    const [toTimer, setToTimer] = useState(false);

    const {
        data: tilgjengelighet,
        isLoading: lasterTilgjengelighet,
        mutate: mutateAvailability,
    } = useSWR<AvailabilityData>(
        bane ? `/api/baner/${bane.id}/availability?date=${filterDate}` : null,
        {
            revalidateOnFocus: false,
            onSuccess: () => {
                setValgtTid(null);
                setValgtSkive(null);
            },
        },
    );

    const timeSlots = [
        "08:00",
        "09:00",
        "10:00",
        "11:00",
        "12:00",
        "13:00",
        "14:00",
        "15:00",
        "16:00",
        "17:00",
        "18:00",
        "19:00",
        "20:00",
        "21:00",
    ];

    const isDesktop = useMediaQuery("(min-width: 768px)");

    return (
        <Sheet
            open={!!bane}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                    setValgtTid(null);
                    setToTimer(false);
                    setValgtSkive(null);
                }
            }}
        >
            <SheetContent
                side={isDesktop ? "right" : "bottom"}
                className="max-h-[90dvh] overflow-hidden p-0 flex flex-col bg-t-glass backdrop-blur-md rounded-t-md md:max-h-screen md:rounded-none md:rounded-l-md md:min-w-xl"
            >
                {bane && (
                    <>
                        <SheetHeader className="p-6 pb-4 border-b sticky top-0">
                            <SheetTitle className="text-2xl flex items-center gap-3">
                                {bane.name}
                                <span className="text-xs px-2 py-1 rounded-md bg-t-glass-inner font-semibold tracking-wider text-muted-foreground">
                                    {bane.distance}m
                                </span>
                            </SheetTitle>
                            <SheetDescription>
                                Velg klokkeslett for{" "}
                                <span className="font-bold">{formatDate(filterDate, true)}</span>{" "}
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
                            <div className="flex-1 overflow-y-auto p-6 space-y-8">
                                {/* VELG TID */}
                                <div>
                                    <h3 className="text-lg font-semibold mb-3">Velg tidpunkt</h3>
                                    <span className="flex flex-row gap-2 mb-3">
                                        <Checkbox
                                            id="to-timer-checkbox"
                                            checked={toTimer}
                                            onCheckedChange={(checked) => {
                                                setToTimer(!!checked);
                                                setValgtSkive(null);
                                            }}
                                        />
                                        <Label htmlFor="to-timer-checkbox">
                                            Reserver for to timer
                                        </Label>
                                    </span>
                                    <div className="grid grid-cols-3 gap-2">
                                        {timeSlots.map((tid) => {
                                            let ledigePlasser = 0;
                                            const totalTargets = bane.num_targets || 0;

                                            for (
                                                let skiveNr = 1;
                                                skiveNr <= totalTargets;
                                                skiveNr++
                                            ) {
                                                const erBooketNaa = tilgjengelighet?.bookings.some(
                                                    (b) =>
                                                        b.target_number === skiveNr &&
                                                        isTimeInBooking(tid, b),
                                                );

                                                const erBooketNeste =
                                                    toTimer &&
                                                    tilgjengelighet?.bookings.some(
                                                        (b) =>
                                                            b.target_number === skiveNr &&
                                                            isTimeInBooking(getNextHour(tid), b),
                                                    );

                                                if (!erBooketNaa && !erBooketNeste) {
                                                    ledigePlasser++;
                                                }
                                            }

                                            const isPastTime = () => {
                                                const today = new Date();
                                                const [year, month, day] = filterDate
                                                    .split("-")
                                                    .map(Number);
                                                const [hours, minutes] = tid.split(":").map(Number);
                                                const slotDate = new Date(
                                                    year,
                                                    month - 1,
                                                    day,
                                                    hours,
                                                    minutes,
                                                );
                                                return slotDate < today;
                                            };

                                            const erFullbooket =
                                                ledigePlasser === 0 ||
                                                (toTimer &&
                                                    !timeSlots.includes(getNextHour(tid))) ||
                                                isPastTime();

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
                                                        {lasterTilgjengelighet ? (
                                                            <Skeleton className="w-20 h-4 rounded-full" />
                                                        ) : erFullbooket ? (
                                                            isPastTime() ? (
                                                                "Tid passert"
                                                            ) : (
                                                                "Alle skiver booket"
                                                            )
                                                        ) : (
                                                            `${ledigePlasser} skiver ledige`
                                                        )}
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
                                        <h3 className="text-lg font-semibold mb-3 flex items-center justify-between">
                                            <span>Velg skive for kl. {valgtTid}</span>
                                        </h3>
                                        <div className="grid grid-cols-4 gap-2">
                                            {Array.from({ length: bane.num_targets }).map(
                                                (_, i) => {
                                                    const skiveNummer = i + 1;

                                                    const erBooketNaa =
                                                        tilgjengelighet?.bookings.some(
                                                            (b) =>
                                                                b.target_number === skiveNummer &&
                                                                isTimeInBooking(valgtTid, b),
                                                        );

                                                    const erBooketNeste =
                                                        toTimer &&
                                                        tilgjengelighet?.bookings.some(
                                                            (b) =>
                                                                b.target_number === skiveNummer &&
                                                                isTimeInBooking(
                                                                    getNextHour(valgtTid),
                                                                    b,
                                                                ),
                                                        );

                                                    const erBooket = erBooketNaa || erBooketNeste;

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
                            <div className="p-6 border-t bg-t-glass animate-in slide-in-from-bottom-full duration-300">
                                <div className="mb-6">
                                    <h4 className="font-semibold text-base mb-3">Oppsummering</h4>
                                    <div className="grid grid-cols-2 gap-3 text-sm">
                                        <div className="flex items-start gap-2 bg-t-glass-inner p-3 rounded-md border border-t-glass-border">
                                            <MapPin className="w-4 h-4 text-primary mt-0.5" />
                                            <div className="flex flex-col">
                                                <span className="text-xs text-muted-foreground">
                                                    Bane
                                                </span>
                                                <span className="font-medium leading-tight">
                                                    {bane.name} ({bane.distance}m)
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-2 bg-t-glass-inner p-3 rounded-md border border-t-glass-border shadow-md">
                                            <Target className="w-4 h-4 text-primary mt-0.5" />
                                            <div className="flex flex-col">
                                                <span className="text-xs text-muted-foreground">
                                                    Skive
                                                </span>
                                                <span className="font-medium leading-tight">
                                                    Nummer {valgtSkive}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-2 bg-t-glass-inner p-3 rounded-md border border-t-glass-border shadow-md col-span-2">
                                            <Clock className="w-4 h-4 text-primary mt-0.5" />
                                            <div className="flex flex-col">
                                                <span className="text-xs text-muted-foreground">
                                                    Tidspunkt
                                                </span>
                                                <span className="font-medium leading-tight">
                                                    {formatDate(filterDate, true, true)} kl.{" "}
                                                    {valgtTid}{" "}
                                                    {toTimer
                                                        ? `– ${getNextHour(getNextHour(valgtTid))}`
                                                        : `– ${getNextHour(valgtTid)}`}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <Button
                                    className="w-full text-lg p-7"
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
                                                    end_time: toTimer
                                                        ? getNextHour(getNextHour(valgtTid))
                                                        : getNextHour(valgtTid),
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

                                            toast.success(
                                                <div className="flex flex-col px-4">
                                                    <h3 className="text-lg">
                                                        Reservasjon bekreftet!
                                                    </h3>
                                                    <p>
                                                        Reservasjon for {profile?.name}{" "}
                                                        <span className="font-bold">
                                                            {formatDate(filterDate, true)}{" "}
                                                        </span>
                                                        kl.{" "}
                                                        <span className="font-bold">
                                                            {valgtTid}
                                                        </span>{" "}
                                                        registrert
                                                    </p>
                                                </div>,
                                                {
                                                    duration: 8000,
                                                    icon: <CheckCircle2 className="w-8 h-8" />,
                                                },
                                            );

                                            // Revalidate SWR caches
                                            await mutateAvailability();
                                            await mutate("/api/profile/reservasjoner");

                                            onClose();
                                            setValgtTid(null);
                                            setToTimer(false);
                                            setValgtSkive(null);
                                        } catch {
                                            toast.error("Nettverksfeil. Sjekk tilkoblingen din.");
                                        } finally {
                                            setIsBooking(false);
                                        }
                                    }}
                                >
                                    {isBooking && <Spinner data-icon="inline-start" />}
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

"use client";

import { Lane, Schedule } from "@/app/admin/treningsgrupper/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

interface ScheduleFormSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    lanes: Lane[];
    newSchedule: Partial<Schedule>;
    setNewSchedule: (s: Partial<Schedule>) => void;
    onSave: (e: React.ChangeEvent) => Promise<void>;
}

export function ScheduleFormSheet({
    open,
    onOpenChange,
    lanes,
    newSchedule,
    setNewSchedule,
    onSave,
}: ScheduleFormSheetProps) {
    const days = ["Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag", "Søndag"];

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent>
                <SheetHeader>
                    <SheetTitle>Legg til treningstid</SheetTitle>
                </SheetHeader>
                <form onSubmit={onSave} className="space-y-4 mt-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Bane</label>
                        <select
                            className="w-full p-2 border rounded-md bg-background"
                            value={newSchedule.lane_id || ""}
                            onChange={(e) =>
                                setNewSchedule({ ...newSchedule, lane_id: Number(e.target.value) })
                            }
                            required
                        >
                            <option value="">Velg bane...</option>
                            {lanes.map((l) => (
                                <option key={l.id} value={l.id}>
                                    {l.name} {l.distance}m
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Ukedag</label>
                        <select
                            className="w-full p-2 border rounded-md bg-background"
                            value={newSchedule.day_of_week}
                            onChange={(e) =>
                                setNewSchedule({
                                    ...newSchedule,
                                    day_of_week: Number(e.target.value),
                                })
                            }
                        >
                            {days.map((day, i) => (
                                <option key={day} value={i + 1}>
                                    {day}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Start</label>
                            <Input
                                type="time"
                                value={newSchedule.start_time || ""}
                                onChange={(e) =>
                                    setNewSchedule({ ...newSchedule, start_time: e.target.value })
                                }
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Slutt</label>
                            <Input
                                type="time"
                                value={newSchedule.end_time || ""}
                                onChange={(e) =>
                                    setNewSchedule({ ...newSchedule, end_time: e.target.value })
                                }
                                required
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Første skive</label>
                            <Input
                                type="number"
                                value={newSchedule.target_start}
                                onChange={(e) =>
                                    setNewSchedule({
                                        ...newSchedule,
                                        target_start: Number(e.target.value),
                                    })
                                }
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Siste skive</label>
                            <Input
                                type="number"
                                value={newSchedule.target_end}
                                onChange={(e) =>
                                    setNewSchedule({
                                        ...newSchedule,
                                        target_end: Number(e.target.value),
                                    })
                                }
                                required
                            />
                        </div>
                    </div>

                    <Button type="submit" className="w-full">
                        Lagre tid
                    </Button>
                </form>
            </SheetContent>
        </Sheet>
    );
}

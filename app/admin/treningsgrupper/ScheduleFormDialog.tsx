"use client";

import { Lane, Schedule } from "@/app/admin/treningsgrupper/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";

interface ScheduleFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    lanes: Lane[];
    newSchedule: Partial<Schedule>;
    setNewSchedule: (s: Partial<Schedule>) => void;
    onSave: (e: React.ChangeEvent) => Promise<void>;
}

export function ScheduleFormDialog({
    open,
    onOpenChange,
    lanes,
    newSchedule,
    setNewSchedule,
    onSave,
}: ScheduleFormDialogProps) {
    const days = ["Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag", "Søndag"];

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="bg-t-glass backdrop-blur-md">
                <DialogHeader className="px-4 pt-2">
                    <DialogTitle>Legg til treningstid</DialogTitle>
                </DialogHeader>
                <Separator />
                <form onSubmit={onSave} className="space-y-4 px-4 pb-2">
                    <div className="space-y-2">
                        <Label className="text-sm font-medium">Bane</Label>
                        <NativeSelect
                            className="w-full border rounded-md bg-background"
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
                        </NativeSelect>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-sm font-medium">Ukedag</Label>
                        <NativeSelect
                            className="w-full border rounded-md bg-background"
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
                        </NativeSelect>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-2">
                            <Label className="text-sm font-medium">Start</Label>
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
                            <Label className="text-sm font-medium">Slutt</Label>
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
                            <Label className="text-sm font-medium">Første skive</Label>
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
                            <Label className="text-sm font-medium">Siste skive</Label>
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
            </DialogContent>
        </Dialog>
    );
}

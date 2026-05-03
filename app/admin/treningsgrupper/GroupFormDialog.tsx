"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Search, UserPlus, UserMinus, ChevronRight, ChevronLeft, Loader2, X } from "lucide-react";
import { TrainingGroup, Member, Lane, Schedule } from "./types";
import { useDebounce } from "@/hooks/useDebounce";
import { Badge } from "@/components/ui/badge";

interface GroupFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingGroup: Partial<TrainingGroup> | null;
    setEditingGroup: (group: Partial<TrainingGroup> | null) => void;
    onSave: (
        group: Partial<TrainingGroup>,
        members: string[],
        schedule: Partial<Schedule> | null,
    ) => Promise<void>;
    lanes: Lane[];
    onSearchMembers: (q: string) => Promise<Member[]>;
}

export function GroupFormDialog({
    open,
    onOpenChange,
    editingGroup,
    setEditingGroup,
    onSave,
    lanes,
    onSearchMembers,
}: GroupFormDialogProps) {
    const [step, setStep] = useState(1);
    const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
    const [selectedMembers, setSelectedMembers] = useState<Member[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<Member[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [tempSchedule, setTempSchedule] = useState<Partial<Schedule>>({
        day_of_week: 1,
        target_start: 1,
        target_end: 1,
    });

    const debouncedSearch = useDebounce(searchQuery, 400);

    useEffect(() => {
        const runSearch = async () => {
            if (debouncedSearch.length < 2) {
                setSearchResults([]);
                return;
            }
            setIsSearching(true);
            const results = await onSearchMembers(debouncedSearch);
            setSearchResults(results);
            setIsSearching(false);
        };
        void runSearch();
    }, [debouncedSearch, onSearchMembers]);

    const handleReset = () => {
        setStep(1);
        setSelectedMemberIds([]);
        setSelectedMembers([]);
        setSearchQuery("");
        setSearchResults([]);
        setTempSchedule({
            day_of_week: 1,
            start_time: "12:00",
            end_time: "13:00",
            target_start: 1,
            target_end: 1,
        });
    };

    const toggleMember = (m: Member) => {
        if (selectedMemberIds.includes(m.id)) {
            setSelectedMemberIds(selectedMemberIds.filter((id) => id !== m.id));
            setSelectedMembers(selectedMembers.filter((sm) => sm.id !== m.id));
        } else {
            setSelectedMemberIds([...selectedMemberIds, m.id]);
            setSelectedMembers([...selectedMembers, m]);
        }
    };

    const isLastStep = step === 3;

    return (
        <Dialog
            open={open}
            onOpenChange={(val) => {
                if (!val) handleReset();
                onOpenChange(val);
            }}
        >
            <DialogContent className="w-100 md:w-full">
                <DialogHeader>
                    <DialogTitle>
                        {step === 1 && "Opprett ny gruppe"}
                        {step === 2 && "Legg til Medlemmer"}
                        {step === 3 && "Treningstider"}
                    </DialogTitle>
                    <div className="flex gap-1 mt-2">
                        {[1, 2, 3].map((i) => (
                            <div
                                key={i}
                                className={`h-1 flex-1 rounded-full ${step >= i ? "bg-primary" : "bg-muted"}`}
                            />
                        ))}
                    </div>
                </DialogHeader>
                <div className="py-4 min-h-75">
                    {step === 1 && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label>Navn</Label>
                                <Input
                                    value={editingGroup?.name || ""}
                                    onChange={(e) =>
                                        setEditingGroup({ ...editingGroup, name: e.target.value })
                                    }
                                    placeholder="Navn på gruppe..."
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Beskrivelse</Label>
                                <Textarea
                                    value={editingGroup?.description || ""}
                                    onChange={(e) =>
                                        setEditingGroup({
                                            ...editingGroup,
                                            description: e.target.value,
                                        })
                                    }
                                    placeholder="Beskrivelse (valgfritt)"
                                    className="h-32"
                                />
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-4">
                            <div className="relative">
                                {isSearching ? (
                                    <Loader2 className="absolute left-2 top-2.5 h-4 w-4 animate-spin text-primary" />
                                ) : (
                                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                )}
                                <Input
                                    className="pl-8"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Søk medlem..."
                                />
                            </div>
                            <div className="max-h-50 overflow-y-auto p-2">
                                {searchResults.map((m) => (
                                    <Button
                                        key={m.id}
                                        variant="ghost"
                                        className="w-full justify-between"
                                        onClick={() => toggleMember(m)}
                                    >
                                        <span className="text-xs">{m.name}</span>
                                        {selectedMemberIds.includes(m.id) ? (
                                            <UserMinus className="h-4 w-4 text-destructive" />
                                        ) : (
                                            <UserPlus className="h-4 w-4 text-primary" />
                                        )}
                                    </Button>
                                ))}
                            </div>
                            <Separator />
                            <div className="flex flex-wrap gap-1">
                                {selectedMembers.map((m) => (
                                    <Badge
                                        key={m.id}
                                        variant="outline"
                                        className="p-2 bg-t-glass-inner"
                                    >
                                        {m.name}{" "}
                                        <button onClick={() => toggleMember(m)}>
                                            <UserMinus className="h-3 w-3 text-destructive" />
                                        </button>
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label>Velg bane</Label>
                                <select
                                    className="w-full p-2 border rounded-md text-sm"
                                    value={tempSchedule.lane_id || ""}
                                    onChange={(e) =>
                                        setTempSchedule({
                                            ...tempSchedule,
                                            lane_id: Number(e.target.value),
                                        })
                                    }
                                >
                                    <option value="">Ingen fast tid</option>
                                    {lanes.map((l) => (
                                        <option key={l.id} value={l.id}>
                                            {l.name} {l.distance}m
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {tempSchedule.lane_id && (
                                <div className="flex justify-center items-center gap-4">
                                    <span>Fra</span>
                                    <Input
                                        type="time"
                                        value={tempSchedule.start_time}
                                        onChange={(e) =>
                                            setTempSchedule({
                                                ...tempSchedule,
                                                start_time: e.target.value,
                                            })
                                        }
                                    />
                                    <span>Til</span>
                                    <Input
                                        type="time"
                                        value={tempSchedule.end_time}
                                        onChange={(e) =>
                                            setTempSchedule({
                                                ...tempSchedule,
                                                end_time: e.target.value,
                                            })
                                        }
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </div>
                <DialogFooter className="flex justify-between sm:justify-between w-full">
                    <Button
                        variant="ghost"
                        onClick={() => (step > 1 ? setStep(step - 1) : onOpenChange(false))}
                    >
                        {step === 1 ? (
                            <>
                                <X className="mr-2 h-4 w-4" /> Avbryt
                            </>
                        ) : (
                            <>
                                <ChevronLeft className="mr-2 h-4 w-4" /> Tilbake
                            </>
                        )}
                    </Button>
                    {isLastStep ? (
                        <Button
                            onClick={() =>
                                onSave(
                                    editingGroup || {},
                                    selectedMemberIds,
                                    tempSchedule.lane_id ? tempSchedule : null,
                                )
                            }
                        >
                            Opprett gruppe
                        </Button>
                    ) : (
                        <Button
                            onClick={() => setStep(step + 1)}
                            disabled={step === 1 && !editingGroup?.name}
                        >
                            Neste <ChevronRight className="ml-2 h-4 w-4" />
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

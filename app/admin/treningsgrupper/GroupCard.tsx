"use client";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Clock, Edit2, Loader2, Plus, Search, Trash2, UserMinus } from "lucide-react";
import { Member, TrainingGroup } from "./types";

interface GroupCardProps {
    group: TrainingGroup;
    onEdit: (group: TrainingGroup) => void;
    onDelete: (id: number) => void;
    onRemoveMember: (groupId: number, memberId: string) => void;
    onAddMember: (groupId: number, memberId: string) => void;
    onDeleteSchedule: (groupId: number, id: number) => void;
    onOpenScheduleAdd: (groupId: number) => void;
    foundMembers: Member[];
    onSearchMembers: (q: string) => void;
    searchQuery: string;
    isSearching: boolean;
}

export function GroupCard({
    group,
    onEdit,
    onDelete,
    onRemoveMember,
    onAddMember,
    onDeleteSchedule,
    onOpenScheduleAdd,
    foundMembers,
    onSearchMembers,
    searchQuery,
    isSearching,
}: GroupCardProps) {
    const dayNames = ["Man", "Tir", "Ons", "Tor", "Fre", "Lør", "Søn"];

    return (
        <Card className="flex flex-col h-full bg-t-glass">
            <CardHeader>
                <div className="flex justify-between items-start gap-4">
                    <div className="min-w-0">
                        <CardTitle className="truncate text-lg">{group.name}</CardTitle>
                        {group.description && (
                            <CardDescription className="line-clamp-2">
                                {group.description}
                            </CardDescription>
                        )}
                    </div>
                    <div className="flex gap-1 shrink-0">
                        <Button variant="ghost" size="icon" onClick={() => onEdit(group)}>
                            <Edit2 className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive">
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Slett gruppe?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Dette vil slette gruppen og alle dens medlemmer.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Avbryt</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => onDelete(group.id)}>
                                        Slett
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </div>
            </CardHeader>
            <Separator />
            <CardContent className="space-y-4 pt-4 flex-1">
                <div className="space-y-2">
                    {group.training_group_member.map((tgm) => (
                        <div
                            key={tgm.member?.id}
                            className="flex justify-between items-center text-sm p-2 bg-t-glass-field rounded"
                        >
                            <span className="truncate pr-2">{tgm.member?.name}</span>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 shrink-0 text-muted-foreground hover:text-destructive"
                                onClick={() =>
                                    tgm.member && onRemoveMember(group.id, tgm.member.id)
                                }
                            >
                                <UserMinus className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                </div>

                <Sheet>
                    <SheetTrigger asChild>
                        <Button variant="outline" className="w-full bg-t-glass-inner">
                            Legg til medlem
                        </Button>
                    </SheetTrigger>
                    <SheetContent className="bg-t-glass backdrop-blur-md">
                        <SheetHeader>
                            <SheetTitle className="text-lg">Legg til i {group.name}</SheetTitle>
                        </SheetHeader>
                        <div className="p-4 mt-4 space-y-4">
                            <div className="relative">
                                {isSearching ? (
                                    <Loader2 className="absolute left-2 top-2.5 h-4 w-4 animate-spin text-primary" />
                                ) : (
                                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                )}
                                <Input
                                    placeholder="Søk..."
                                    className="pl-8"
                                    value={searchQuery}
                                    onChange={(e) => onSearchMembers(e.target.value)}
                                />
                            </div>
                            <div className="flex flex-col gap-1 bg-t-glass-inner h-100 overflow-y-auto rounded-md">
                                {foundMembers.map((m) => (
                                    <Button
                                        key={m.id}
                                        variant="ghost"
                                        className="w-full justify-start h-auto py-2 px-3"
                                        disabled={group.training_group_member.some(
                                            (tgm) => tgm.member?.id === m.id,
                                        )}
                                        onClick={() => onAddMember(group.id, m.id)}
                                    >
                                        <div className="text-left">
                                            <div className="font-medium">{m.name}</div>
                                            <div className="text-xs text-muted-foreground">
                                                {m.id}
                                            </div>
                                        </div>
                                    </Button>
                                ))}
                            </div>
                        </div>
                    </SheetContent>
                </Sheet>

                <Separator className="my-2" />

                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <h4 className="text-base font-semibold flex items-center gap-2">
                            <Clock className="w-4 h-4" /> Treningstider
                        </h4>
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0"
                            onClick={() => onOpenScheduleAdd(group.id)}
                        >
                            <Plus className="w-4 h-4" />
                        </Button>
                    </div>

                    {group.training_group_schedule?.length === 0 ? (
                        <p className="text-sm text-muted-foreground italic">Ingen tider satt.</p>
                    ) : (
                        <div className="grid gap-2">
                            {group.training_group_schedule?.map((s) => (
                                <div
                                    key={s.id}
                                    className="text-xs bg-t-glass-field border border-primary/10 p-2 rounded flex justify-between items-center"
                                >
                                    <div>
                                        <span className="font-bold">
                                            {dayNames[s.day_of_week - 1]}
                                        </span>
                                        : {s.start_time.slice(0, 5)}-{s.end_time.slice(0, 5)}
                                        <div className="text-muted-foreground font-mono">
                                            {s.lanes?.name} (Skive {s.target_start}-{s.target_end})
                                        </div>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6 text-destructive shrink-0"
                                        onClick={() => onDeleteSchedule(group.id, s.id)}
                                    >
                                        <Trash2 className="w-3 h-3" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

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
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { Clock, Edit2, Loader2, Plus, Search, Trash2, UserMinus, Users } from "lucide-react";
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
    const isDesktop = useMediaQuery("(min-width: 768px)");
    const medlemmer = group.training_group_member.length;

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
                            <AlertDialogContent className="border-t-glass-border bg-t-glass-inner text-t-text shadow-lg backdrop-blur-md">
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Slett gruppe?</AlertDialogTitle>
                                    <AlertDialogDescription className="text-t-text-secondary">
                                        Dette vil slette gruppen og alle dens medlemmer.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel className="border-t-glass-divider bg-transparent text-t-text hover:bg-t-glass-active">
                                        Avbryt
                                    </AlertDialogCancel>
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
            <CardContent className="space-y-4 flex-1 px-4">
                <div className="flex items-center justify-between p-2.5 rounded-lg border border-t-glass-border bg-t-glass-inner">
                    <div className="flex items-center gap-2 text-sm font-semibold text-t-text">
                        <Users className="w-4 h-4 text-t-primary" />
                        {medlemmer} {medlemmer === 1 ? "medlem" : "medlemmer"}
                    </div>
                    <Sheet>
                        <SheetTrigger asChild>
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-8 bg-t-glass hover:bg-t-glass-active border-t-glass-border shadow-sm"
                            >
                                Administrer
                            </Button>
                        </SheetTrigger>
                        <SheetContent
                            side={isDesktop ? "right" : "bottom"}
                            className="bg-t-glass backdrop-blur-md flex flex-col sm:max-w-md rounded-t-xl md:rounded-none"
                        >
                            <SheetHeader className="pb-4 border-b border-t-glass-divider">
                                <SheetTitle className="text-xl">
                                    Medlemmer i {group.name}
                                </SheetTitle>
                            </SheetHeader>

                            <div className="flex-1 overflow-hidden flex flex-col gap-8 p-6">
                                {/* Current members list */}
                                <div className="space-y-4 flex flex-col min-h-0">
                                    <h4 className="text-xs font-bold tracking-widest text-t-text-tertiary px-1">
                                        Registrerte medlemmer
                                    </h4>
                                    <div className="space-y-2 overflow-y-auto pr-1 flex-1">
                                        {group.training_group_member.length === 0 ? (
                                            <div className="text-center py-8 rounded-lg border border-dashed border-t-glass-divider bg-white/5">
                                                <p className="text-sm text-t-text-muted italic">
                                                    Ingen medlemmer i denne gruppa enda.
                                                </p>
                                            </div>
                                        ) : (
                                            group.training_group_member.map((tgm) => (
                                                <div
                                                    key={tgm.member?.id}
                                                    className="flex justify-between items-center text-sm p-3 bg-t-glass-field rounded-lg border border-t-glass-border shadow-sm group"
                                                >
                                                    <div className="flex flex-col min-w-0">
                                                        <span className="truncate font-semibold text-t-text">
                                                            {tgm.member?.name}
                                                        </span>
                                                        <span className="text-[10px] font-mono text-t-text-muted">
                                                            ID: {tgm.member?.id}
                                                        </span>
                                                    </div>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 shrink-0 text-t-text-muted hover:text-t-error hover:bg-t-error/10 transition-colors"
                                                        title="Fjern frå gruppe"
                                                        onClick={() =>
                                                            tgm.member &&
                                                            onRemoveMember(group.id, tgm.member.id)
                                                        }
                                                    >
                                                        <UserMinus className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>

                                <Separator className="bg-t-glass-divider" />

                                {/* Add new members section */}
                                <div className="space-y-4 flex flex-col flex-1 min-h-0">
                                    <h4 className="text-xs font-bold uppercase tracking-widest text-t-text-tertiary px-1">
                                        Legg til nye medlemmar
                                    </h4>
                                    <div className="relative">
                                        {isSearching ? (
                                            <Loader2 className="absolute left-3 top-2.5 h-4 w-4 animate-spin text-t-primary" />
                                        ) : (
                                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-t-text-muted" />
                                        )}
                                        <Input
                                            placeholder="Søk på namn eller ID..."
                                            className="pl-9 bg-t-glass-field border-t-glass-border focus:ring-t-primary"
                                            value={searchQuery}
                                            onChange={(e) => onSearchMembers(e.target.value)}
                                        />
                                    </div>
                                    <div className="flex flex-col gap-1 bg-t-glass-inner flex-1 overflow-y-auto rounded-xl border border-t-glass-border shadow-inner pr-1">
                                        {foundMembers.length === 0 ? (
                                            <div className="text-center py-12">
                                                <p className="text-sm text-t-text-muted">
                                                    {searchQuery.length < 2
                                                        ? "Skriv inn minst 2 teikn for å søke..."
                                                        : isSearching
                                                          ? "Søker..."
                                                          : "Ingen medlemmar funne."}
                                                </p>
                                            </div>
                                        ) : (
                                            foundMembers.map((m) => {
                                                const isAlreadyMember =
                                                    group.training_group_member.some(
                                                        (tgm) => tgm.member?.id === m.id,
                                                    );
                                                return (
                                                    <Button
                                                        key={m.id}
                                                        variant="ghost"
                                                        className="w-full justify-start h-auto py-3 px-4 border-b border-t-glass-divider last:border-0 hover:bg-t-glass-active transition-colors rounded-none first:rounded-t-xl last:rounded-b-xl"
                                                        disabled={isAlreadyMember}
                                                        onClick={() => onAddMember(group.id, m.id)}
                                                    >
                                                        <div className="text-left flex-1 min-w-0">
                                                            <div className="font-semibold truncate text-t-text">
                                                                {m.name}
                                                            </div>
                                                            <div className="text-[10px] font-mono text-t-text-muted">
                                                                ID: {m.id}
                                                            </div>
                                                        </div>
                                                        {isAlreadyMember ? (
                                                            <span className="text-[10px] font-bold text-t-status-completed-fg bg-t-status-completed px-2 py-0.5 rounded-full uppercase tracking-tighter">
                                                                Medlem
                                                            </span>
                                                        ) : (
                                                            <Plus className="h-4 w-4 text-t-primary group-hover:scale-125 transition-transform" />
                                                        )}
                                                    </Button>
                                                );
                                            })
                                        )}
                                    </div>
                                </div>
                            </div>
                        </SheetContent>
                    </Sheet>
                </div>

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

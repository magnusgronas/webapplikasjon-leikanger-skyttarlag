"use client";

import { useEffect, useState } from "react";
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
import { Schedule, TrainingGroup } from "./types";

interface EditGroupBasicDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    group: Partial<TrainingGroup> | null;
    onSave: (
        group: Partial<TrainingGroup>,
        members: string[],
        schedule: Partial<Schedule> | null,
    ) => Promise<void>;
}

export function EditGroupBasicDialog({
    open,
    onOpenChange,
    group,
    onSave,
}: EditGroupBasicDialogProps) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (group) {
            setName(group.name || "");
            setDescription(group.description || "");
        }
    }, [group]);

    const handleSave = async () => {
        if (!group?.id) return;
        setLoading(true);
        try {
            await onSave({ ...group, name, description }, [], null);
            onOpenChange(false);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="bg-t-glass backdrop-blur-md">
                <DialogHeader>
                    <DialogTitle>Rediger gruppeinfo</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="name">Navn</Label>
                        <Input
                            id="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="bg-t-glass-field"
                            placeholder="Gruppenavn"
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="description">Beskrivelse</Label>
                        <Textarea
                            id="description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Beskrivelse (valgfritt)"
                            className="bg-t-glass-field h-32"
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Avbryt
                    </Button>
                    <Button onClick={handleSave} disabled={loading || !name}>
                        {loading ? "Lagrer..." : "Lagre endringer"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

import { InfoBannerData } from "@/app/admin/infobanner/useBannerAdminState";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Trash2, Loader2, Save } from "lucide-react";
import { useState } from "react";
import { renderContentWithLinks } from "@/lib/utils/content-parser";

interface BannerFormProps {
    initialData: InfoBannerData | null;
    isSaving: boolean;
    onSave: (data: Partial<InfoBannerData>) => void;
    onDelete: () => void;
}

export function BannerForm({ initialData, isSaving, onSave, onDelete }: BannerFormProps) {
    const [title, setTitle] = useState(initialData?.title || "");
    const [content, setContent] = useState(initialData?.content || "");
    const [type, setType] = useState<"info" | "warning" | "error">(initialData?.type || "info");
    const [isActive, setIsActive] = useState(initialData?.is_active ?? true);

    const handleSave = () => {
        onSave({ title, content, type, is_active: isActive });
    };

    return (
        <div className="space-y-8">
            <div className="space-y-6 bg-t-glass p-6 rounded-xl border border-t-glass-border">
                <div className="space-y-2">
                    <Label htmlFor="title">Tittel</Label>
                    <Input
                        id="title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="f.eks. Viktig beskjed"
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="content">Innhold</Label>
                    <Textarea
                        id="content"
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="Skriv beskjeden her..."
                        className="min-h-32"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="type">Type</Label>
                        <NativeSelect
                            id="type"
                            value={type}
                            onChange={(e) =>
                                setType(e.target.value as "info" | "warning" | "error")
                            }
                        >
                            <NativeSelectOption value="info">Info (Blå)</NativeSelectOption>
                            <NativeSelectOption value="warning">Advarsel (Gul)</NativeSelectOption>
                            <NativeSelectOption value="error">Feil (Rød)</NativeSelectOption>
                        </NativeSelect>
                    </div>

                    <div className="flex items-center space-x-2 pt-8">
                        <Checkbox
                            id="isActive"
                            checked={isActive}
                            onCheckedChange={(checked) => setIsActive(!!checked)}
                        />
                        <Label htmlFor="isActive" className="cursor-pointer">
                            Aktiv (vises for alle)
                        </Label>
                    </div>
                </div>

                <div className="flex justify-between pt-4">
                    <Button
                        variant="destructive"
                        onClick={onDelete}
                        disabled={!initialData || isSaving}
                    >
                        <Trash2 className="mr-2 h-4 w-4" /> Slett banner
                    </Button>
                    <Button onClick={handleSave} disabled={isSaving || !title || !content}>
                        {isSaving ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <Save className="mr-2 h-4 w-4" />
                        )}
                        Lagre endringer
                    </Button>
                </div>
            </div>

            <div className="space-y-2">
                <h2 className="text-sm font-medium text-muted-foreground">Forhåndsvisning</h2>
                {title && content ? (
                    <div
                        className={`p-4 border rounded-lg ${
                            type === "info"
                                ? "bg-blue-500/10 border-blue-500/20 text-blue-700 dark:text-blue-400"
                                : type === "warning"
                                  ? "bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-400"
                                  : "bg-red-500/10 border-red-500/20 text-red-700 dark:text-red-400"
                        }`}
                    >
                        <h3 className="font-bold">{title}</h3>
                        <p className="text-sm whitespace-pre-wrap">
                            {renderContentWithLinks(content)}
                        </p>
                    </div>
                ) : (
                    <p className="text-sm italic text-muted-foreground">
                        Fyll ut tittel og innhold for å se forhåndsvisning
                    </p>
                )}
            </div>
        </div>
    );
}

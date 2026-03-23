"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetTrigger,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetDescription,
    SheetClose,
} from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import Link from "next/link";

export const MobileNav = () => {
    const [isAdmin, setIsAdmin] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await fetch("/api/profile");
                if (res.status === 401) {
                    setIsAdmin(false);
                    return;
                }
                if (!res.ok) return;
                const data = (await res.json()) as { isAdmin?: boolean };
                setIsAdmin(Boolean(data.isAdmin));
            } catch {
                setIsAdmin(false);
            } finally {
                setLoading(false);
            }
        };
        void load();
    }, []);

    return (
        <div className="md:hidden">
            <Sheet>
                <SheetTrigger asChild>
                    <Button variant="outline">
                        <Menu />
                    </Button>
                </SheetTrigger>
                <SheetContent side="left">
                    <SheetHeader>
                        <SheetTitle>Leikanger Skyttarlag</SheetTitle>
                        <SheetDescription>Finn hva du leter etter</SheetDescription>
                    </SheetHeader>
                    <div className="flex flex-col pl-4">
                        <SheetClose asChild>
                            <Link href="/">Hjem</Link>
                        </SheetClose>
                        <SheetClose asChild>
                            <Link href="/dugnad">Dugnad</Link>
                        </SheetClose>
                        <SheetClose asChild>
                            <Link href="/dugnad/oppgaver">Dugnadsoppgaver</Link>
                        </SheetClose>
                        <SheetClose asChild>
                            <Link href="/arrangement">Arrangement</Link>
                        </SheetClose>
                        {!loading && isAdmin && (
                            <SheetClose asChild>
                                <Link href="/dugnad/admin/workload">Belastningsoversikt</Link>
                            </SheetClose>
                        )}
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
};

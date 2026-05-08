"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetTrigger,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetDescription,
} from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import NavLinks from "@/components/NavLinks";
import { ThemeToggle } from "@/components/theme-toggle";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";

export const MobileNav = () => {
    const [open, setOpen] = useState(false);
    const { loggedIn, logout } = useAuth();

    return (
        <div className="md:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                    <Button variant="outline" size="icon" className="shrink-0">
                        <Menu />
                    </Button>
                </SheetTrigger>
                <SheetContent side="left" className="flex flex-col w-72">
                    <SheetHeader>
                        <SheetTitle>Leikanger Skyttarlag</SheetTitle>
                        <SheetDescription>Finn hva du leter etter</SheetDescription>
                    </SheetHeader>
                    <div className="flex-1 overflow-y-auto px-2">
                        <NavLinks onClick={() => setOpen(false)} />
                        {!loggedIn && (
                            <div className="flex flex-col items-center">
                                <div className="px-2 py-4 text-muted-foreground">
                                    Logg inn for å få tilgang til alle funksjoner
                                </div>
                                <Link href="/logg-inn">
                                    <Button variant="default" size="sm">
                                        Logg inn
                                    </Button>
                                </Link>
                            </div>
                        )}
                    </div>
                    <div className="mt-auto p-2 flex flex-col gap-4">
                        <Separator />
                        <ThemeToggle onClick={() => setOpen(false)} />
                        {loggedIn && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    logout();
                                    setOpen(false);
                                }}
                                className="w-full"
                            >
                                Logg ut
                            </Button>
                        )}
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
};

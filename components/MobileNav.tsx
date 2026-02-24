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
import Link from "next/link";

export const MobileNav = () => {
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
                        <Link href="/">Hjem</Link>
                        <Link href="/dugnad">Dugnad</Link>
                        <Link href="/dugnad/oppgaver">Dugnadsoppgaver</Link>
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
};

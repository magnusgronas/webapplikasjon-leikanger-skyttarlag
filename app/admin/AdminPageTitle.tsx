import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

interface TitleProps {
    title: string;
}

export default function AdminPageTitle({ title }: TitleProps) {
    return (
        <>
            <Button variant="ghost" size="icon" asChild>
                <Link href="/admin">
                    <ArrowLeft className="h-4 w-4" />
                </Link>
            </Button>
            <h1 className="text-2xl font-bold">{title}</h1>
        </>
    );
}

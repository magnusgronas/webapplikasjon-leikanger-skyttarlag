import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

interface Item {
    value: string;
    trigger: string;
    content: string;
}

// NOTE: Content generert av gemini
const items: Item[] = [
    {
        value: "kiosk",
        trigger: "Stå i kiosk",
        content:
            "Hovedoppgaven er salg av kaffe, kaker, brus og enkel varmmat. Du vil også være ansvarlig for å holde kioskområdet ryddig, fylle på varer fortløpende og ta imot betaling. Enkel opplæring i kasse/Vipps blir gitt før vakten starter.",
    },
    {
        value: "make",
        trigger: "Måke snø",
        content:
            "Sørge for at inngangspartier, gangveier og kritiske områder på parkeringsplassen er frie for snø og is. Strøing ved behov for å forhindre glatte partier. Snøskuffer, salting og strøsand finnes lett tilgjengelig ved utstyrsboden.",
    },
    {
        value: "vakt",
        trigger: "Vakt under stevne",
        content:
            "Du fungerer som stevnets ansikt utad og er en 'potet' som hjelper til der det trengs. Oppgavene inkluderer å veilede deltakere og publikum, svare på enkle spørsmål, og sørge for at publikum holder seg på anviste plasser av hensyn til sikkerheten.",
    },
    {
        value: "bake",
        trigger: "Bake til stevne",
        content:
            "Du bidrar med hjemmebakst som selges i kiosken. Typiske behov er langpannekaker (sjokolade, gulrot), vaffelrøre eller gjærbakst. Husk å merke formen din med navn, og legg gjerne ved en liten lapp med allergener (gluten, nøtter, melk).",
    },
    {
        value: "parkeringsvakt",
        trigger: "Parkeringsvakt",
        content:
            "Du har ansvar for en trygg og effektiv trafikkavvikling før og under arrangementet. Dette innebærer å henvise biler til ledige plasser, passe på at brannveier holdes åpne, og veilede fotgjengere. Refleksvest hentes i klubbhuset.",
    },
    {
        value: "rydde",
        trigger: "Rydde og vaske",
        content:
            "Hjelpe til med å få anlegget tilbake til normalen etter endt stevne. Dette innebærer å tømme søppel, tørke over flater, vaske gulv i fellesarealer og rydde på plass utstyr. Det henger en konkret sjekkliste i klubbhuset som følges.",
    },
];

export default function Page() {
    return (
        <div className="-m-4 flex min-h-[calc(100%+2rem)] flex-col items-center gap-6 app-bg p-4 text-t-text-body md:justify-center">
            <div className="text-center space-y-4 max-w-lg">
                <h1 className="font-title text-3xl">Dugnadsoppgaver</h1>
                <p>
                    Her finner du en mer detaljert oversikt over hva de forskjellige oppgavene
                    innebærer
                </p>
            </div>
            <Accordion
                type="multiple"
                className="w-full max-w-lg rounded-md border border-t-glass-border bg-t-glass backdrop-blur-md shadow-[0_10px_28px_var(--t-glass-shadow)]"
            >
                {items.map((item) => (
                    <AccordionItem
                        key={item.value}
                        value={item.value}
                        className="border-b border-t-glass-divider px-4 last:border-0"
                    >
                        <AccordionTrigger className="font-semibold text-lg hover:cursor-pointer">
                            {item.trigger}
                        </AccordionTrigger>
                        <AccordionContent>{item.content}</AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
            <div className="text-xs italic text-t-text-muted">
                Beskrivelser foreløpig generert av Google Gemini
            </div>
            <Button>
                <Link className="flex items-center gap-2" href={"/dugnad"}>
                    Påmelding til dugnad
                    <ArrowRight size={16} />
                </Link>
            </Button>
        </div>
    );
}

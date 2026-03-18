import Link from "next/link";
import { cn } from "@/lib/utils/tw";

export const Footer = () => {
    return (
        <footer>
            <div className="bg-t-footer px-4 py-8 text-t-footer-fg sm:px-6 md:px-8">
                <div className={cn("mx-auto grid w-full max-w-280 gap-8 text-sm md:grid-cols-3")}>
                    <section>
                        <h3 className="text-3xl font-semibold tracking-tight">Nettkart</h3>
                        <nav
                            aria-label="Nettkart"
                            className="mt-3 flex flex-col gap-2.5 text-t-footer-link"
                        >
                            <Link href="/" className="hover:text-white hover:underline">
                                Hjem
                            </Link>
                            <Link href="/dugnad" className="hover:text-white hover:underline">
                                Dugnad
                            </Link>
                            <Link href="/personvern" className="hover:text-white hover:underline">
                                Personvern
                            </Link>
                            <Link
                                href="/tilgjengelighet"
                                className="hover:text-white hover:underline"
                            >
                                Tilgjengelighet
                            </Link>
                            <Link
                                href="/informasjonskapsler"
                                className="hover:text-white hover:underline"
                            >
                                Informasjonskapsler
                            </Link>
                            <Link href="/vilkar" className="hover:text-white hover:underline">
                                Vilkår
                            </Link>
                        </nav>
                    </section>

                    <section>
                        <h3 className="text-3xl font-semibold tracking-tight">Om oss</h3>
                        <p className="mt-3 max-w-prose leading-relaxed text-t-footer-muted">
                            Leikanger Skyttarlag er eit skytterlag i Sogn Indre og del av DFS.
                        </p>
                    </section>

                    <section>
                        <h3 className="text-3xl font-semibold tracking-tight">Kontakt</h3>
                        <div className="mt-3 flex flex-col gap-2.5 text-t-footer-link">
                            <a
                                href="mailto:kontakt@leikangerskytterlag.no"
                                className="hover:text-white hover:underline"
                            >
                                E-post
                            </a>
                            <a
                                href="https://github.com/"
                                target="_blank"
                                rel="noreferrer"
                                className="hover:text-white hover:underline"
                            >
                                GitHub
                            </a>
                            <a
                                href="https://www.linkedin.com/"
                                target="_blank"
                                rel="noreferrer"
                                className="hover:text-white hover:underline"
                            >
                                LinkedIn
                            </a>
                        </div>
                    </section>
                </div>
            </div>
        </footer>
    );
};

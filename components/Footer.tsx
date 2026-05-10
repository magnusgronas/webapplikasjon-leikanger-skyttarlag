import Link from "next/link";
import { Mail, Globe, MapPin, Facebook, Phone } from "lucide-react";

export const Footer = () => {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="bg-t-footer text-t-footer-fg transition-colors">
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-6">
                        <div className="flex items-center gap-2">
                            <span className="text-2xl font-bold tracking-tight">
                                Leikanger Skyttarlag
                            </span>
                        </div>
                        <p className="max-w-xs text-sm leading-relaxed text-t-footer-muted">
                            Leikanger Skyttarlag er eit skytterlag i Sogn Indre og del av Det
                            frivillige Skyttarvesen (DFS). Vi fremjar skytterglede og meistring for
                            alle aldrar.
                        </p>
                    </div>

                    {/* Navigation Section */}
                    <div>
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                            Nettkart
                        </h3>
                        <ul className="mt-4 space-y-3">
                            <li>
                                <Link
                                    href="/"
                                    className="text-sm text-t-footer-link hover:text-white transition-colors"
                                >
                                    Hjem
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/dugnad"
                                    className="text-sm text-t-footer-link hover:text-white transition-colors"
                                >
                                    Dugnad
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/arrangement"
                                    className="text-sm text-t-footer-link hover:text-white transition-colors"
                                >
                                    Arrangement
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/baner"
                                    className="text-sm text-t-footer-link hover:text-white transition-colors"
                                >
                                    Reserver bane
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/dokumentbank"
                                    className="text-sm text-t-footer-link hover:text-white transition-colors"
                                >
                                    Dokumentbank
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Legal Section */}
                    <div>
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                            Informasjon
                        </h3>
                        <ul className="mt-4 space-y-3">
                            <li>
                                <Link
                                    href="/personvern"
                                    className="text-sm text-t-footer-link hover:text-white transition-colors"
                                >
                                    Personvern
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/tilgjengelighet"
                                    className="text-sm text-t-footer-link hover:text-white transition-colors"
                                >
                                    Tilgjengelighetserklæring
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/informasjonskapsler"
                                    className="text-sm text-t-footer-link hover:text-white transition-colors"
                                >
                                    Informasjonskapsler
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/vilkar"
                                    className="text-sm text-t-footer-link hover:text-white transition-colors"
                                >
                                    Vilkår og bruk
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Contact Section */}
                    <div>
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                            Kontakt oss
                        </h3>
                        <ul className="mt-4 space-y-4">
                            <li className="flex items-start gap-3">
                                <Facebook className="h-5 w-5" />
                                <a
                                    // eslint-disable-next-line
                                    href="https://www.facebook.com/LeikangerSkyttarlag/?locale=nb_NO"
                                    className="text-sm text-t-footer-link hover:text-white transition-colors"
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label="Facebook"
                                >
                                    @LeikangerSkyttarlag
                                </a>
                            </li>
                            <li className="flex items-start gap-3">
                                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-t-footer-link" />
                                <a
                                    href="mailto:leikanger@skytterlag.no"
                                    className="text-sm text-t-footer-link hover:text-white transition-colors"
                                >
                                    leikanger@skytterlag.no
                                </a>
                            </li>
                            <li className="flex items-start gap-3">
                                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-t-footer-link" />
                                <a
                                    href="tel:+4795465133"
                                    className="text-sm text-t-footer-link hover:text-white transition-colors"
                                >
                                    954 65 133
                                </a>
                            </li>
                            <li className="flex items-start gap-3">
                                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-t-footer-link" />
                                <a href="" className="text-sm text-t-footer-muted">
                                    Eivaldgjerde 10, 6863 Leikanger
                                </a>
                            </li>
                            <li className="flex items-start gap-3">
                                <Globe className="mt-0.5 h-5 w-5 shrink-0 text-t-footer-link" />
                                <a
                                    href="https://dfsgrasrot.no/leikanger-skytterlag"
                                    className="text-sm text-t-footer-link hover:text-white transition-colors"
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    DFS Grasrot
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="mt-12 border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
                    <p className="text-xs text-t-footer-muted">
                        &copy; {currentYear} Leikanger Skyttarlag. Alle rettar reservert.
                    </p>
                    <p className="text-xs text-t-footer-muted">Utvikla for Leikanger Skyttarlag</p>
                </div>
            </div>
        </footer>
    );
};

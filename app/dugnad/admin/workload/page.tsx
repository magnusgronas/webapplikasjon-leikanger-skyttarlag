"use client";

import { useAdminWorkloadState } from "@/app/dugnad/useAdminWorkloadState";


/**
 * Admin page that shows workload per member as a table.
 *
 * @returns Rendered workload table UI.
 */
export default function Page() {
    const { rows, loading, error } = useAdminWorkloadState({ enabled: true });

    return (
        <div className="-mx-4 -mt-4 min-h-[calc(100%+2rem)] app-bg p-3 text-t-text-body sm:p-4">
            <div className="mx-auto w-full max-w-280 py-3 sm:py-4">
                <div className="space-y-4 sm:space-y-5">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                            Belastningsoversikt
                        </h1>
                        <p className="mt-1 text-sm text-t-text-secondary">
                            Oversikt på belastning til hvert enkelt medlem
                        </p>
                    </div>

                    <section className="rounded-md border border-t-glass-border bg-t-glass p-1 backdrop-blur-md shadow-[0_10px_28px_var(--t-glass-shadow)] sm:p-4">
                        <div className="p-3">
                            {loading && <p className="text-sm text-t-text-tertiary">Laster...</p>}

                            {error && <p className="text-sm text-t-error">Feil: {error}</p>}

                            {!loading && !error && rows.length === 0 && (
                                <p className="text-sm text-t-text-tertiary">
                                    Ingen registreringer funnet.
                                </p>
                            )}

                            {!loading && !error && rows.length > 0 && (
                                <div className="mt-3 overflow-x-auto">
                                    <table className="w-full bg-transparent text-left">
                                        <thead className="bg-t-glass-thead">
                                            <tr className="text-xs font-medium tracking-wide text-t-text-secondary">
                                                <th className="py-3.5 pl-4 pr-3">Medlem</th>
                                                <th className="py-3.5 px-3 text-center">
                                                    Belastning
                                                </th>
                                                <th className="py-3.5 px-3 text-center">
                                                    Registreringer
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {rows.map((row) => (
                                                <tr
                                                    key={row.memberId}
                                                    className="border-t border-t-border"
                                                >
                                                    <td className="py-3.5 pl-4 pr-3 text-sm text-t-text-body">
                                                        {row.memberName}
                                                    </td>
                                                    <td className="py-3.5 px-3 text-center text-sm text-t-text-body">
                                                        {row.workload}
                                                    </td>
                                                    <td className="py-3.5 px-3 text-center text-sm text-t-text-body">
                                                        {row.registrationCount ?? 0}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}

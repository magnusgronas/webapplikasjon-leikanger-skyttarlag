"use client";

import AdminPageTitle from "@/app/admin/AdminPageTitle";
import { BannerForm } from "@/app/admin/infobanner/BannerForm";
import { useBannerAdminState } from "./useBannerAdminState";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminLoading } from "@/components/admin/AdminLoading";

export default function BannerAdminPage() {
    const {
        banner,
        isLoading: bannerLoading,
        isSaving,
        saveBanner,
        deleteBanner,
    } = useBannerAdminState();

    if (bannerLoading) return <AdminLoading />;

    return (
        <AdminGuard>
            <div className="mx-auto max-w-2xl p-4 md:p-8 space-y-8">
                <div className="flex items-center gap-4">
                    <AdminPageTitle title="Administrer infobanner" />
                </div>

                <BannerForm
                    key={banner?.id || "new"}
                    initialData={banner}
                    isSaving={isSaving}
                    onSave={saveBanner}
                    onDelete={deleteBanner}
                />
            </div>
        </AdminGuard>
    );
}

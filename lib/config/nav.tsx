import {
    Home,
    Users,
    ClipboardList,
    Calendar,
    LayoutDashboard,
    User,
    Target,
    LucideIcon,
    FileTextIcon,
    Book,
    Dumbbell,
} from "lucide-react";

export type NavLink = {
    title: string;
    href?: string;
    icon?: LucideIcon;
    requiresAuth?: boolean;
    requiresAdmin?: boolean;
    children?: NavLink[];
};

export const navLinks = [
    { title: "Administrator", href: "/admin", icon: LayoutDashboard, requiresAdmin: true },
    { title: "Hjem", href: "/", icon: Home },
    { title: "Reserver bane", href: "/baner", icon: Target, requiresAuth: true },
    {
        title: "Dugnad",
        icon: Users,
        requiresAuth: true,
        children: [
            { title: "Dugnadsoversikt", href: "/dugnad", icon: Users },
            { title: "Dugnadsoppgaver", href: "/dugnad/oppgaver", icon: ClipboardList },
            {
                title: "Belastningsoversikt",
                href: "/dugnad/admin/workload",
                icon: Dumbbell,
                requiresAdmin: true,
            },
        ],
    },
    { title: "Arrangement", href: "/arrangement", icon: Calendar, requiresAuth: true },
    { title: "Dokumentbank", href: "/dokumentbank", icon: FileTextIcon, requiresAuth: true },
    { title: "Loggbok", href: "/loggbok", icon: Book, requiresAuth: true },
    {
        title: "Profil",
        href: "/profil",
        icon: User,
        requiresAuth: true,
    },
];

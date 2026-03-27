import { 
    Home, 
    Users, 
    ClipboardList, 
    Calendar, 
    LayoutDashboard, 
    User,
    Target
} from "lucide-react";

export const navLinks = [
    { title: "Hjem", href: "/", icon: Home },
    { title: "Baner", href: "/baner", icon: Target },
    { title: "Dugnad", href: "/dugnad", icon: Users },
    { title: "Dugnadsoppgaver", href: "/dugnad/oppgaver", icon: ClipboardList },
    { title: "Arrangement", href: "/arrangement", icon: Calendar },
    { 
        title: "Belastningsoversikt", 
        href: "/dugnad/admin/workload", 
        icon: LayoutDashboard, 
        requiresAdmin: true 
    },
    { 
        title: "Profil", 
        href: "/profil", 
        icon: User, 
        requiresAuth: true 
    },
];

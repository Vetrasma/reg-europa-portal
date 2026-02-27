import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { getLoginUrl } from "@/const";
import { useIsMobile } from "@/hooks/useMobile";
import { trpc } from "@/lib/trpc";
import {
  AlertTriangle,
  Bell,
  Building2,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  PanelLeft,
  Settings,
  Shield,
  Users,
} from "lucide-react";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from "./DashboardLayoutSkeleton";
import { Button } from "./ui/button";

const ownerMenuItems = [
  { icon: LayoutDashboard, label: "Mis Propiedades", path: "/" },
  { icon: CreditCard, label: "Pagos", path: "/pagos" },
  { icon: AlertTriangle, label: "Incidencias", path: "/incidencias" },
  { icon: Bell, label: "Notificaciones", path: "/notificaciones" },
];

const adminMenuItems = [
  { icon: LayoutDashboard, label: "Mis Propiedades", path: "/" },
  { icon: Building2, label: "Todas las Propiedades", path: "/admin/propiedades" },
  { icon: CreditCard, label: "Pagos", path: "/pagos" },
  { icon: AlertTriangle, label: "Incidencias", path: "/incidencias" },
  { icon: Bell, label: "Notificaciones", path: "/notificaciones" },
  { icon: Settings, label: "Configuración", path: "/admin/configuracion" },
];

const SIDEBAR_WIDTH_KEY = "reg-sidebar-width";
const DEFAULT_WIDTH = 260;
const MIN_WIDTH = 220;
const MAX_WIDTH = 340;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_WIDTH_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const { loading, user } = useAuth();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  if (loading) return <DashboardLayoutSkeleton />;

  if (!user) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: "linear-gradient(135deg, oklch(0.20 0.07 258) 0%, oklch(0.28 0.08 258) 100%)" }}
      >
        <div className="bg-white rounded-2xl shadow-2xl p-10 max-w-md w-full mx-4 text-center">
          {/* Logo */}
          <div className="flex items-center justify-center mb-6">
            <div className="h-16 w-16 rounded-xl flex items-center justify-center" style={{ background: "oklch(0.20 0.07 258)" }}>
              <Building2 className="h-8 w-8 text-white" />
            </div>
          </div>
          <div className="mb-2 text-xs font-semibold tracking-widest uppercase text-muted-foreground">
            R.E.G. Europa
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Portal de Propietarios
          </h1>
          <p className="text-sm text-muted-foreground mb-8 leading-relaxed">
            Acceda a su portal institucional para gestionar sus propiedades, documentos, incidencias y pagos de forma segura.
          </p>
          <Button
            onClick={() => { window.location.href = getLoginUrl(); }}
            size="lg"
            className="w-full text-base font-semibold"
            style={{ background: "oklch(0.30 0.12 258)" }}
          >
            Iniciar sesión
          </Button>
          <p className="mt-6 text-xs text-muted-foreground">
            Acceso restringido a propietarios registrados en R.E.G. Europa
          </p>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider style={{ "--sidebar-width": `${sidebarWidth}px` } as CSSProperties}>
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: {
  children: React.ReactNode;
  setSidebarWidth: (w: number) => void;
}) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const isAdmin = user?.role === "admin";
  const menuItems = isAdmin ? adminMenuItems : ownerMenuItems;
  const activeMenuItem = menuItems.find((item) => item.path === location);

  const { data: unreadCount = 0 } = trpc.notificaciones.unreadCount.useQuery(undefined, {
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (isCollapsed) setIsResizing(false);
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      const sidebarLeft = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - sidebarLeft;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) setSidebarWidth(newWidth);
    };
    const handleMouseUp = () => setIsResizing(false);
    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  return (
    <>
      <div className="relative" ref={sidebarRef}>
        <Sidebar collapsible="icon" className="border-r-0" disableTransition={isResizing}>
          {/* Header */}
          <SidebarHeader className="h-16 border-b border-sidebar-border">
            <div className="flex items-center gap-3 px-2 h-full">
              <button
                onClick={toggleSidebar}
                className="h-9 w-9 flex items-center justify-center rounded-lg hover:bg-sidebar-accent transition-colors shrink-0 focus:outline-none"
                aria-label="Toggle navigation"
              >
                <PanelLeft className="h-4 w-4 text-sidebar-foreground/60" />
              </button>
              {!isCollapsed && (
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-7 w-7 rounded-md flex items-center justify-center bg-sidebar-primary/20 shrink-0">
                    <Building2 className="h-4 w-4 text-sidebar-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-sidebar-foreground truncate leading-none">R.E.G. Europa</p>
                    <p className="text-[10px] text-sidebar-foreground/50 truncate mt-0.5">Portal de Propietarios</p>
                  </div>
                </div>
              )}
            </div>
          </SidebarHeader>

          {/* Navigation */}
          <SidebarContent className="gap-0 py-2">
            {!isCollapsed && (
              <div className="px-4 py-2 mb-1">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/40">
                  {isAdmin ? "Administración" : "Mi Portal"}
                </p>
              </div>
            )}
            <SidebarMenu className="px-2">
              {menuItems.map((item) => {
                const isActive = location === item.path || (item.path !== "/" && location.startsWith(item.path));
                const showBadge = item.path === "/notificaciones" && unreadCount > 0;
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => setLocation(item.path)}
                      tooltip={item.label}
                      className="h-10 font-normal relative"
                    >
                      <item.icon className={`h-4 w-4 shrink-0 ${isActive ? "text-sidebar-primary" : "text-sidebar-foreground/60"}`} />
                      <span className={isActive ? "text-sidebar-foreground font-medium" : "text-sidebar-foreground/80"}>
                        {item.label}
                      </span>
                      {showBadge && (
                        <span className="ml-auto h-5 min-w-5 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                          {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>

            {isAdmin && !isCollapsed && (
              <div className="px-4 py-2 mt-3 mb-1">
                <div className="flex items-center gap-1.5">
                  <Shield className="h-3 w-3 text-amber-400" />
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-amber-400/80">
                    Modo Administrador
                  </p>
                </div>
              </div>
            )}
          </SidebarContent>

          {/* Footer */}
          <SidebarFooter className="p-3 border-t border-sidebar-border">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-sidebar-accent transition-colors w-full text-left focus:outline-none">
                  <Avatar className="h-8 w-8 shrink-0 border border-sidebar-border">
                    <AvatarFallback className="text-xs font-semibold bg-sidebar-accent text-sidebar-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  {!isCollapsed && (
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate leading-none text-sidebar-foreground">
                        {user?.name || "Usuario"}
                      </p>
                      <p className="text-xs text-sidebar-foreground/50 truncate mt-1">
                        {isAdmin ? "Administrador" : "Propietario"}
                      </p>
                    </div>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <div className="px-3 py-2">
                  <p className="text-sm font-medium">{user?.name}</p>
                  <p className="text-xs text-muted-foreground">{user?.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="cursor-pointer text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Cerrar sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>

        {/* Resize handle */}
        <div
          className={`absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary/20 transition-colors ${isCollapsed ? "hidden" : ""}`}
          onMouseDown={() => { if (!isCollapsed) setIsResizing(true); }}
          style={{ zIndex: 50 }}
        />
      </div>

      <SidebarInset>
        {/* Mobile header */}
        {isMobile && (
          <div className="flex border-b h-14 items-center justify-between bg-background/95 px-3 backdrop-blur supports-[backdrop-filter]:backdrop-blur sticky top-0 z-40">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="h-9 w-9 rounded-lg" />
              <span className="font-semibold text-sm">{activeMenuItem?.label ?? "Portal"}</span>
            </div>
            {unreadCount > 0 && (
              <button onClick={() => setLocation("/notificaciones")} className="relative p-2">
                <Bell className="h-5 w-5" />
                <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Desktop top bar */}
        {!isMobile && (
          <div className="flex border-b h-14 items-center justify-between bg-background/95 px-6 backdrop-blur supports-[backdrop-filter]:backdrop-blur sticky top-0 z-40">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-foreground">{activeMenuItem?.label ?? "Portal"}</h2>
            </div>
            <div className="flex items-center gap-3">
              {isAdmin && (
                <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50 text-xs">
                  <Shield className="h-3 w-3 mr-1" />
                  Administrador
                </Badge>
              )}
              <button
                onClick={() => setLocation("/notificaciones")}
                className="relative p-2 rounded-lg hover:bg-muted transition-colors"
              >
                <Bell className="h-5 w-5 text-muted-foreground" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-6">{children}</main>
      </SidebarInset>
    </>
  );
}

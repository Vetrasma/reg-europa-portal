import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { formatDate, getStatusClass } from "@/lib/utils";
import {
  AlertTriangle,
  Building2,
  Calendar,
  CreditCard,
  Eye,
  FileText,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  User,
} from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import DashboardLayout from "../components/DashboardLayout";

export default function Home() {
  return (
    <DashboardLayout>
      <MisPropiedades />
    </DashboardLayout>
  );
}

function MisPropiedades() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");

  const { data: propiedades = [], isLoading, refetch, isRefetching } = trpc.propiedades.list.useQuery();

  const filtered = propiedades.filter((p) => {
    const matchSearch =
      !search ||
      p.direccion.toLowerCase().includes(search.toLowerCase()) ||
      p.idLegible.toLowerCase().includes(search.toLowerCase()) ||
      p.municipioNombre?.toLowerCase().includes(search.toLowerCase()) ||
      p.municipio?.toLowerCase().includes(search.toLowerCase());
    const matchStatus =
      statusFilter === "todos" || p.estado.toLowerCase().includes(statusFilter.toLowerCase());
    return matchSearch && matchStatus;
  });

  const statusOptions = ["todos", "Disponible", "Alquilado", "Rehabilitación", "Pendiente"];

  // Summary stats
  const totalPropiedades = propiedades.length;
  const totalIncidencias = propiedades.reduce((sum, p) => sum + (p.incidenciasAbiertas || 0), 0);
  const totalPagosPendientes = propiedades.reduce((sum, p) => sum + (p.pagosPendientes || 0), 0);
  const propiedadesAlquiladas = propiedades.filter((p) =>
    p.estado.toLowerCase().includes("alquilado") || p.estado.toLowerCase().includes("ocupado")
  ).length;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Mis Propiedades</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Bienvenido/a, {user?.name?.split(" ")[0] || "Propietario"}. Gestione sus propiedades registradas en R.E.G. Europa.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isRefetching}
          className="shrink-0"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isRefetching ? "animate-spin" : ""}`} />
          Actualizar
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          icon={Building2}
          label="Total Propiedades"
          value={totalPropiedades}
          color="blue"
          isLoading={isLoading}
        />
        <SummaryCard
          icon={User}
          label="Alquiladas"
          value={propiedadesAlquiladas}
          color="green"
          isLoading={isLoading}
        />
        <SummaryCard
          icon={AlertTriangle}
          label="Incidencias Abiertas"
          value={totalIncidencias}
          color={totalIncidencias > 0 ? "red" : "gray"}
          isLoading={isLoading}
        />
        <SummaryCard
          icon={CreditCard}
          label="Pagos Pendientes"
          value={totalPagosPendientes}
          color={totalPagosPendientes > 0 ? "amber" : "gray"}
          isLoading={isLoading}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por dirección, ID o municipio..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {statusOptions.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors border ${
                statusFilter === s
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
              }`}
            >
              {s === "todos" ? "Todos" : s}
            </button>
          ))}
        </div>
      </div>

      {/* Property grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <PropertyCardSkeleton key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState search={search} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((propiedad) => (
            <PropertyCard
              key={propiedad.id}
              propiedad={propiedad}
              onView={() => setLocation(`/propiedad/${propiedad.id}`)}
              onDocuments={() => setLocation(`/propiedad/${propiedad.id}/documentos`)}
              onIncidencia={() => setLocation(`/propiedad/${propiedad.id}/reportar-incidencia`)}
            />
          ))}
        </div>
      )}

      {/* Results count */}
      {!isLoading && propiedades.length > 0 && (
        <p className="text-xs text-muted-foreground text-center">
          Mostrando {filtered.length} de {propiedades.length} propiedades
        </p>
      )}
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  color,
  isLoading,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  color: "blue" | "green" | "red" | "amber" | "gray";
  isLoading: boolean;
}) {
  const colorMap = {
    blue: "text-blue-600 bg-blue-50",
    green: "text-emerald-600 bg-emerald-50",
    red: "text-red-600 bg-red-50",
    amber: "text-amber-600 bg-amber-50",
    gray: "text-gray-500 bg-gray-50",
  };
  return (
    <Card className="reg-card">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${colorMap[color]}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            {isLoading ? (
              <Skeleton className="h-6 w-12 mb-1" />
            ) : (
              <p className="text-2xl font-bold text-foreground leading-none">{value}</p>
            )}
            <p className="text-xs text-muted-foreground mt-1 truncate">{label}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function PropertyCard({
  propiedad,
  onView,
  onDocuments,
  onIncidencia,
}: {
  propiedad: any;
  onView: () => void;
  onDocuments: () => void;
  onIncidencia: () => void;
}) {
  const statusClass = getStatusClass(propiedad.estado);

  return (
    <Card className="reg-card hover:shadow-md transition-shadow group">
      <CardHeader className="pb-3 pt-4 px-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded">
                {propiedad.idLegible}
              </span>
              <span className={`status-badge ${statusClass}`}>{propiedad.estado}</span>
            </div>
            <h3 className="font-semibold text-sm text-foreground leading-snug line-clamp-2">
              {propiedad.direccion || "Dirección no disponible"}
            </h3>
          </div>
          <div className="h-10 w-10 rounded-lg bg-primary/8 flex items-center justify-center shrink-0">
            <Building2 className="h-5 w-5 text-primary/70" />
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-4 pb-4 space-y-3">
        {/* Meta info */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{propiedad.municipioNombre || propiedad.municipio || "—"}</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <User className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{propiedad.inquilinoNombre || "Sin inquilino"}</span>
          </div>
        </div>

        {/* Alerts */}
        <div className="flex gap-2">
          {propiedad.incidenciasAbiertas > 0 && (
            <div className="flex items-center gap-1 text-xs text-red-600 bg-red-50 border border-red-200 rounded px-2 py-1">
              <AlertTriangle className="h-3 w-3" />
              <span>{propiedad.incidenciasAbiertas} incidencia{propiedad.incidenciasAbiertas !== 1 ? "s" : ""}</span>
            </div>
          )}
          {propiedad.pagosPendientes > 0 && (
            <div className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded px-2 py-1">
              <CreditCard className="h-3 w-3" />
              <span>{propiedad.pagosPendientes} pago{propiedad.pagosPendientes !== 1 ? "s" : ""}</span>
            </div>
          )}
          {propiedad.incidenciasAbiertas === 0 && propiedad.pagosPendientes === 0 && (
            <div className="flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 rounded px-2 py-1">
              <span>Al corriente</span>
            </div>
          )}
        </div>

        {/* Last update */}
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="h-3.5 w-3.5 shrink-0" />
          <span>Actualizado: {formatDate(propiedad.ultimaActualizacion)}</span>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1 border-t border-border">
          <Button size="sm" variant="default" className="flex-1 h-8 text-xs" onClick={onView}>
            <Eye className="h-3.5 w-3.5 mr-1.5" />
            Ver detalles
          </Button>
          <Button size="sm" variant="outline" className="h-8 text-xs px-2" onClick={onDocuments} title="Documentos">
            <FileText className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="outline" className="h-8 text-xs px-2" onClick={onIncidencia} title="Reportar incidencia">
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function PropertyCardSkeleton() {
  return (
    <Card className="reg-card">
      <CardHeader className="pb-3 pt-4 px-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <Skeleton className="h-10 w-10 rounded-lg" />
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
        </div>
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-4 w-36" />
        <div className="flex gap-2 pt-1 border-t border-border">
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 w-8" />
          <Skeleton className="h-8 w-8" />
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState({ search }: { search: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
        <Building2 className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-base font-semibold text-foreground mb-2">
        {search ? "Sin resultados" : "No hay propiedades"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-sm">
        {search
          ? `No se encontraron propiedades que coincidan con "${search}".`
          : "No tiene propiedades registradas en el sistema. Contacte con el equipo de R.E.G. Europa para más información."}
      </p>
    </div>
  );
}

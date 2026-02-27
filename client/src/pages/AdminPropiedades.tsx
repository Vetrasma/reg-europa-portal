import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { formatDate, getStatusClass } from "@/lib/utils";
import {
  AlertTriangle,
  Building2,
  CreditCard,
  MapPin,
  Search,
  Shield,
  User,
} from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import DashboardLayout from "../components/DashboardLayout";

export default function AdminPropiedades() {
  return (
    <DashboardLayout>
      <AdminPropiedadesContent />
    </DashboardLayout>
  );
}

function AdminPropiedadesContent() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const { data: propiedades = [], isLoading } = trpc.admin.allPropiedades.useQuery();

  const filtered = propiedades.filter((p) => {
    if (!search) return true;
    return (
      p.direccion.toLowerCase().includes(search.toLowerCase()) ||
      p.idLegible.toLowerCase().includes(search.toLowerCase()) ||
      p.municipioNombre?.toLowerCase().includes(search.toLowerCase()) ||
      p.estado.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Shield className="h-5 w-5 text-amber-500" />
            <span className="text-xs font-semibold text-amber-600 uppercase tracking-wide">Vista Administrador</span>
          </div>
          <h1 className="text-2xl font-bold text-foreground">Todas las Propiedades</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {propiedades.length} propiedades registradas en el sistema.
          </p>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total", value: propiedades.length, color: "blue" },
          {
            label: "Alquiladas",
            value: propiedades.filter((p) => p.estado.toLowerCase().includes("alquilado")).length,
            color: "green",
          },
          {
            label: "Con Incidencias",
            value: propiedades.filter((p) => (p.incidenciasAbiertas || 0) > 0).length,
            color: "red",
          },
          {
            label: "Con Pagos Pendientes",
            value: propiedades.filter((p) => (p.pagosPendientes || 0) > 0).length,
            color: "amber",
          },
        ].map((s) => (
          <Card key={s.label} className="reg-card">
            <CardContent className="p-3 text-center">
              <p className="text-2xl font-bold text-foreground">{s.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por dirección, ID, municipio o estado..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-16 rounded-lg" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Building2 className="h-10 w-10 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">No se encontraron propiedades.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((p) => (
            <Card
              key={p.id}
              className="reg-card hover:shadow-sm transition-shadow cursor-pointer"
              onClick={() => setLocation(`/propiedad/${p.id}`)}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-lg bg-primary/8 flex items-center justify-center shrink-0">
                    <Building2 className="h-5 w-5 text-primary/70" />
                  </div>
                  <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-mono text-muted-foreground">{p.idLegible}</span>
                        <span className={`status-badge ${getStatusClass(p.estado)}`}>{p.estado}</span>
                      </div>
                      <p className="text-sm font-semibold text-foreground truncate">{p.direccion}</p>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {p.municipioNombre || p.municipio || "—"}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {p.inquilinoNombre || "Sin inquilino"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      {(p.incidenciasAbiertas || 0) > 0 && (
                        <span className="flex items-center gap-1 text-red-600">
                          <AlertTriangle className="h-3 w-3" />
                          {p.incidenciasAbiertas} incidencia{p.incidenciasAbiertas !== 1 ? "s" : ""}
                        </span>
                      )}
                      {(p.pagosPendientes || 0) > 0 && (
                        <span className="flex items-center gap-1 text-amber-600">
                          <CreditCard className="h-3 w-3" />
                          {p.pagosPendientes} pago{p.pagosPendientes !== 1 ? "s" : ""}
                        </span>
                      )}
                      <span className="text-muted-foreground ml-auto">{formatDate(p.ultimaActualizacion)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground text-center">
        Mostrando {filtered.length} de {propiedades.length} propiedades
      </p>
    </div>
  );
}

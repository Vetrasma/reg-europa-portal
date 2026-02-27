import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { formatDate, getPriorityClass } from "@/lib/utils";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  MapPin,
  Search,
} from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import DashboardLayout from "../components/DashboardLayout";

export default function Incidencias() {
  return (
    <DashboardLayout>
      <IncidenciasContent />
    </DashboardLayout>
  );
}

function IncidenciasContent() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const { data: incidencias = [], isLoading } = trpc.incidencias.listByPropietario.useQuery();

  const abiertas = incidencias.filter(
    (i) => i.estado.toLowerCase().includes("abierta") || i.estado.toLowerCase().includes("en curso")
  );
  const cerradas = incidencias.filter(
    (i) => !i.estado.toLowerCase().includes("abierta") && !i.estado.toLowerCase().includes("en curso")
  );

  function filterList(list: typeof incidencias) {
    if (!search) return list;
    return list.filter(
      (i) =>
        i.tipo.toLowerCase().includes(search.toLowerCase()) ||
        i.descripcion.toLowerCase().includes(search.toLowerCase()) ||
        i.propiedadNombre?.toLowerCase().includes(search.toLowerCase())
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Incidencias</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Todas las incidencias de sus propiedades registradas en R.E.G. Europa.
          </p>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="reg-card border-red-100">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-red-50 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-red-600">{abiertas.length}</p>
              <p className="text-xs text-muted-foreground">Abiertas</p>
            </div>
          </CardContent>
        </Card>
        <Card className="reg-card border-emerald-100">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-emerald-600">{cerradas.length}</p>
              <p className="text-xs text-muted-foreground">Cerradas</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por tipo, descripción o propiedad..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <Tabs defaultValue="abiertas">
        <TabsList className="grid w-full grid-cols-2 h-10">
          <TabsTrigger value="abiertas" className="text-xs">
            Abiertas
            {abiertas.length > 0 && (
              <span className="ml-1.5 h-5 min-w-5 px-1 rounded-full bg-red-100 text-red-700 text-[10px] font-bold flex items-center justify-center">
                {abiertas.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="cerradas" className="text-xs">
            Cerradas
            {cerradas.length > 0 && (
              <span className="ml-1.5 h-5 min-w-5 px-1 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold flex items-center justify-center">
                {cerradas.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="abiertas" className="mt-4">
          {isLoading ? (
            <IncidenciasSkeleton />
          ) : filterList(abiertas).length === 0 ? (
            <EmptyIncidencias message={search ? "Sin resultados para la búsqueda." : "No tiene incidencias abiertas."} />
          ) : (
            <div className="space-y-3">
              {filterList(abiertas).map((inc) => (
                <IncidenciaRow key={inc.id} incidencia={inc} onViewProperty={() => inc.propiedadId && setLocation(`/propiedad/${inc.propiedadId}`)} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="cerradas" className="mt-4">
          {isLoading ? (
            <IncidenciasSkeleton />
          ) : filterList(cerradas).length === 0 ? (
            <EmptyIncidencias message={search ? "Sin resultados para la búsqueda." : "No tiene incidencias cerradas."} />
          ) : (
            <div className="space-y-3">
              {filterList(cerradas).map((inc) => (
                <IncidenciaRow key={inc.id} incidencia={inc} onViewProperty={() => inc.propiedadId && setLocation(`/propiedad/${inc.propiedadId}`)} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function IncidenciaRow({ incidencia, onViewProperty }: { incidencia: any; onViewProperty: () => void }) {
  const priorityClass = getPriorityClass(incidencia.prioridad);
  const isOpen = incidencia.estado.toLowerCase().includes("abierta") || incidencia.estado.toLowerCase().includes("en curso");

  return (
    <Card className={`reg-card ${isOpen ? "border-red-100" : ""}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className={`status-badge ${priorityClass}`}>{incidencia.prioridad}</span>
              <span className="text-xs font-medium text-foreground">{incidencia.tipo}</span>
            </div>
            <p className="text-sm text-muted-foreground line-clamp-2">{incidencia.descripcion}</p>
            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
              {incidencia.propiedadNombre && (
                <button
                  onClick={onViewProperty}
                  className="flex items-center gap-1 hover:text-primary transition-colors"
                >
                  <MapPin className="h-3 w-3" />
                  {incidencia.propiedadNombre}
                </button>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {formatDate(incidencia.fecha)}
              </span>
              {incidencia.fechaCierre && (
                <span className="flex items-center gap-1 text-emerald-600">
                  <CheckCircle2 className="h-3 w-3" />
                  Cerrada: {formatDate(incidencia.fechaCierre)}
                </span>
              )}
            </div>
          </div>
          <Badge variant={isOpen ? "destructive" : "secondary"} className="shrink-0 text-xs">
            {incidencia.estado}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyIncidencias({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center mb-3">
        <AlertTriangle className="h-6 w-6 text-muted-foreground" />
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

function IncidenciasSkeleton() {
  return (
    <div className="space-y-3">
      {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
    </div>
  );
}

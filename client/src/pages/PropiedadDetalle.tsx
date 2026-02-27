import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import {
  formatCurrency,
  formatDate,
  getPaymentClass,
  getPriorityClass,
  getStatusClass,
} from "@/lib/utils";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Hammer,
  MapPin,
  Plus,
  User,
  XCircle,
} from "lucide-react";
import { useLocation, useParams } from "wouter";
import DashboardLayout from "../components/DashboardLayout";

export default function PropiedadDetalle() {
  return (
    <DashboardLayout>
      <PropiedadDetalleContent />
    </DashboardLayout>
  );
}

function PropiedadDetalleContent() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const propiedadId = params.id;

  const { data, isLoading, error } = trpc.propiedades.detail.useQuery(
    { id: propiedadId },
    { enabled: !!propiedadId }
  );

  if (isLoading) return <PropiedadDetalleSkeleton />;
  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <XCircle className="h-12 w-12 text-destructive mb-4" />
        <h3 className="text-base font-semibold mb-2">Propiedad no encontrada</h3>
        <p className="text-sm text-muted-foreground mb-4">
          {error?.message || "No se pudo cargar la información de esta propiedad."}
        </p>
        <Button variant="outline" onClick={() => setLocation("/")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Volver a Mis Propiedades
        </Button>
      </div>
    );
  }

  const { propiedad, incidencias, pagos, auditorias, rehabilitaciones, documentos } = data;
  const statusClass = getStatusClass(propiedad.estado);
  const incidenciasAbiertas = incidencias.filter((i) => i.estado.toLowerCase().includes("abierta") || i.estado.toLowerCase().includes("en curso"));
  const incidenciasCerradas = incidencias.filter((i) => !i.estado.toLowerCase().includes("abierta") && !i.estado.toLowerCase().includes("en curso"));

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Back + Header */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/")} className="mt-0.5 shrink-0">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Volver
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-xs font-mono font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded">
              {propiedad.idLegible}
            </span>
            <span className={`status-badge ${statusClass}`}>{propiedad.estado}</span>
          </div>
          <h1 className="text-xl font-bold text-foreground leading-snug">
            {propiedad.direccion || "Dirección no disponible"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {propiedad.municipioNombre || propiedad.municipio || "Municipio no especificado"}
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => setLocation(`/propiedad/${propiedadId}/reportar-incidencia`)}
          className="shrink-0"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Reportar incidencia
        </Button>
      </div>

      {/* Info cards row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <InfoCard icon={User} label="Inquilino" value={propiedad.inquilinoNombre || "Sin inquilino"} />
        <InfoCard icon={AlertTriangle} label="Incidencias abiertas" value={String(incidenciasAbiertas.length)} highlight={incidenciasAbiertas.length > 0} />
        <InfoCard icon={CreditCard} label="Pagos pendientes" value={String(propiedad.pagosPendientes || 0)} highlight={(propiedad.pagosPendientes || 0) > 0} />
        <InfoCard icon={Calendar} label="Última actualización" value={formatDate(propiedad.ultimaActualizacion)} />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-5 h-10">
          <TabsTrigger value="general" className="text-xs">General</TabsTrigger>
          <TabsTrigger value="incidencias" className="text-xs">
            Incidencias {incidencias.length > 0 && <span className="ml-1 text-[10px] bg-primary/15 text-primary rounded-full px-1.5">{incidencias.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="pagos" className="text-xs">
            Pagos {pagos.length > 0 && <span className="ml-1 text-[10px] bg-primary/15 text-primary rounded-full px-1.5">{pagos.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="auditorias" className="text-xs">Auditorías</TabsTrigger>
          <TabsTrigger value="rehabilitaciones" className="text-xs">Rehabilitaciones</TabsTrigger>
        </TabsList>

        {/* General tab */}
        <TabsContent value="general" className="mt-4 space-y-4">
          <Card className="reg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Building2 className="h-4 w-4 text-primary" />
                Información de la Propiedad
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <DetailRow label="ID Legible" value={propiedad.idLegible} />
              <DetailRow label="Estado Actual" value={propiedad.estado} />
              <DetailRow label="Dirección" value={propiedad.direccion} />
              <DetailRow label="Municipio" value={propiedad.municipioNombre || propiedad.municipio} />
              <DetailRow label="Inquilino" value={propiedad.inquilinoNombre || "Sin inquilino"} />
              <DetailRow label="Última Actualización" value={formatDate(propiedad.ultimaActualizacion)} />
            </CardContent>
          </Card>

          {propiedad.historialEstados && (
            <Card className="reg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  Historial de Estados
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{propiedad.historialEstados}</p>
              </CardContent>
            </Card>
          )}

          {/* Documents quick access */}
          <Card className="reg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Documentos ({documentos.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {documentos.length === 0 ? (
                <p className="text-sm text-muted-foreground">No hay documentos disponibles.</p>
              ) : (
                <div className="space-y-2">
                  {documentos.slice(0, 3).map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{doc.titulo}</span>
                        <span className="text-xs text-muted-foreground">{doc.tipo}</span>
                      </div>
                      {doc.url && (
                        <a href={doc.url} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" variant="outline" className="h-7 text-xs">Descargar</Button>
                        </a>
                      )}
                    </div>
                  ))}
                  {documentos.length > 3 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-xs mt-1"
                      onClick={() => setLocation(`/propiedad/${propiedadId}/documentos`)}
                    >
                      Ver todos los documentos ({documentos.length})
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Incidencias tab */}
        <TabsContent value="incidencias" className="mt-4 space-y-4">
          {incidenciasAbiertas.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                Incidencias Abiertas ({incidenciasAbiertas.length})
              </h3>
              <div className="space-y-3">
                {incidenciasAbiertas.map((inc) => (
                  <IncidenciaCard key={inc.id} incidencia={inc} />
                ))}
              </div>
            </div>
          )}
          {incidenciasCerradas.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Incidencias Cerradas ({incidenciasCerradas.length})
              </h3>
              <div className="space-y-3">
                {incidenciasCerradas.map((inc) => (
                  <IncidenciaCard key={inc.id} incidencia={inc} />
                ))}
              </div>
            </div>
          )}
          {incidencias.length === 0 && (
            <EmptyTabState icon={AlertTriangle} message="No hay incidencias registradas para esta propiedad." />
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLocation(`/propiedad/${propiedadId}/reportar-incidencia`)}
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Reportar nueva incidencia
          </Button>
        </TabsContent>

        {/* Pagos tab */}
        <TabsContent value="pagos" className="mt-4">
          {pagos.length === 0 ? (
            <EmptyTabState icon={CreditCard} message="No hay pagos registrados para esta propiedad." />
          ) : (
            <div className="space-y-2">
              {pagos.map((pago) => (
                <Card key={pago.id} className="reg-card">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground truncate">{pago.concepto}</p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          {pago.fechaVencimiento && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Vence: {formatDate(pago.fechaVencimiento)}
                            </span>
                          )}
                          {pago.fechaPago && (
                            <span className="flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Pagado: {formatDate(pago.fechaPago)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-base font-bold text-foreground">{formatCurrency(pago.importe)}</span>
                        <span className={`status-badge ${getPaymentClass(pago.estado)}`}>{pago.estado}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Auditorías tab */}
        <TabsContent value="auditorias" className="mt-4">
          {auditorias.length === 0 ? (
            <EmptyTabState icon={FileText} message="No hay auditorías registradas para esta propiedad." />
          ) : (
            <div className="space-y-3">
              {auditorias.map((aud) => (
                <Card key={aud.id} className="reg-card">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground">{aud.titulo}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{aud.tipo}</p>
                        {aud.resultado && (
                          <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{aud.resultado}</p>
                        )}
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                          {aud.fechaProgramada && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Programada: {formatDate(aud.fechaProgramada)}
                            </span>
                          )}
                          {aud.fechaRealizacion && (
                            <span className="flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Realizada: {formatDate(aud.fechaRealizacion)}
                            </span>
                          )}
                        </div>
                      </div>
                      <Badge variant="outline" className="shrink-0 text-xs">{aud.estado}</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Rehabilitaciones tab */}
        <TabsContent value="rehabilitaciones" className="mt-4">
          {rehabilitaciones.length === 0 ? (
            <EmptyTabState icon={Hammer} message="No hay rehabilitaciones registradas para esta propiedad." />
          ) : (
            <div className="space-y-3">
              {rehabilitaciones.map((reh) => (
                <Card key={reh.id} className="reg-card">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground">{reh.titulo}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{reh.tipo}</p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                          {reh.fechaInicio && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Inicio: {formatDate(reh.fechaInicio)}
                            </span>
                          )}
                          {reh.fechaFin && (
                            <span className="flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Fin: {formatDate(reh.fechaFin)}
                            </span>
                          )}
                          {(reh.presupuesto ?? 0) > 0 && (
                            <span className="font-medium text-foreground">
                              {formatCurrency(reh.presupuesto ?? 0)}
                            </span>
                          )}
                        </div>
                      </div>
                      <Badge variant="outline" className="shrink-0 text-xs">{reh.estado}</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-0.5">{label}</p>
      <p className="text-sm text-foreground font-medium">{value || "—"}</p>
    </div>
  );
}

function InfoCard({ icon: Icon, label, value, highlight }: { icon: React.ElementType; label: string; value: string; highlight?: boolean }) {
  return (
    <Card className="reg-card">
      <CardContent className="p-3">
        <div className="flex items-center gap-2">
          <Icon className={`h-4 w-4 shrink-0 ${highlight ? "text-red-500" : "text-muted-foreground"}`} />
          <div className="min-w-0">
            <p className={`text-sm font-bold leading-none ${highlight ? "text-red-600" : "text-foreground"}`}>{value}</p>
            <p className="text-xs text-muted-foreground mt-1 truncate">{label}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function IncidenciaCard({ incidencia }: { incidencia: any }) {
  const priorityClass = getPriorityClass(incidencia.prioridad);
  const isOpen = incidencia.estado.toLowerCase().includes("abierta") || incidencia.estado.toLowerCase().includes("en curso");
  return (
    <Card className="reg-card">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className={`status-badge ${priorityClass}`}>{incidencia.prioridad}</span>
              <span className="text-xs text-muted-foreground">{incidencia.tipo}</span>
            </div>
            <p className="text-sm text-foreground">{incidencia.descripcion}</p>
            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {formatDate(incidencia.fecha)}
              </span>
              {incidencia.fechaCierre && (
                <span className="flex items-center gap-1">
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

function EmptyTabState({ icon: Icon, message }: { icon: React.ElementType; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center mb-3">
        <Icon className="h-6 w-6 text-muted-foreground" />
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

function PropiedadDetalleSkeleton() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-start gap-4">
        <Skeleton className="h-9 w-20" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-4 w-48" />
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 rounded-lg" />)}
      </div>
      <Skeleton className="h-10 w-full rounded-lg" />
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
      </div>
    </div>
  );
}

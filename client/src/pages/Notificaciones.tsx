import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { getNotificationTypeLabel, timeAgo } from "@/lib/utils";
import {
  AlertTriangle,
  Bell,
  BellOff,
  Building2,
  Calendar,
  CheckCheck,
  CreditCard,
  FileText,
} from "lucide-react";
import { useLocation } from "wouter";
import DashboardLayout from "../components/DashboardLayout";

const NOTIFICATION_ICONS: Record<string, React.ElementType> = {
  estado_propiedad: Building2,
  incidencia_nueva: AlertTriangle,
  incidencia_actualizada: AlertTriangle,
  documento_nuevo: FileText,
  pago_pendiente: CreditCard,
  pago_retrasado: CreditCard,
  auditoria_programada: Calendar,
};

const NOTIFICATION_COLORS: Record<string, string> = {
  estado_propiedad: "bg-blue-50 text-blue-600",
  incidencia_nueva: "bg-red-50 text-red-600",
  incidencia_actualizada: "bg-orange-50 text-orange-600",
  documento_nuevo: "bg-indigo-50 text-indigo-600",
  pago_pendiente: "bg-amber-50 text-amber-600",
  pago_retrasado: "bg-red-50 text-red-600",
  auditoria_programada: "bg-purple-50 text-purple-600",
};

export default function Notificaciones() {
  return (
    <DashboardLayout>
      <NotificacionesContent />
    </DashboardLayout>
  );
}

function NotificacionesContent() {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();

  const { data: notificaciones = [], isLoading } = trpc.notificaciones.list.useQuery();
  const markReadMutation = trpc.notificaciones.markRead.useMutation({
    onSuccess: () => utils.notificaciones.list.invalidate(),
  });
  const markAllReadMutation = trpc.notificaciones.markAllRead.useMutation({
    onSuccess: () => {
      utils.notificaciones.list.invalidate();
      utils.notificaciones.unreadCount.invalidate();
    },
  });

  const unread = notificaciones.filter((n) => !n.read);
  const read = notificaciones.filter((n) => n.read);

  function handleMarkRead(id: number) {
    markReadMutation.mutate({ id });
  }

  function handleMarkAllRead() {
    markAllReadMutation.mutate();
  }

  function handleNotificationClick(n: any) {
    if (!n.read) handleMarkRead(n.id);
    if (n.airtablePropertyId) {
      setLocation(`/propiedad/${n.airtablePropertyId}`);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Notificaciones</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {unread.length > 0
              ? `Tiene ${unread.length} notificación${unread.length !== 1 ? "es" : ""} sin leer.`
              : "Todas las notificaciones están leídas."}
          </p>
        </div>
        {unread.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllRead}
            disabled={markAllReadMutation.isPending}
            className="shrink-0"
          >
            <CheckCheck className="h-4 w-4 mr-1.5" />
            Marcar todas como leídas
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}
        </div>
      ) : notificaciones.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <BellOff className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-base font-semibold mb-2">Sin notificaciones</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            No tiene notificaciones en este momento. Las recibirá cuando haya cambios en sus propiedades, incidencias, documentos o pagos.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Unread */}
          {unread.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                Sin leer ({unread.length})
              </h2>
              <div className="space-y-2">
                {unread.map((n) => (
                  <NotificationCard
                    key={n.id}
                    notification={n}
                    onClick={() => handleNotificationClick(n)}
                    onMarkRead={() => handleMarkRead(n.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Read */}
          {read.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                <div className="h-px flex-1 bg-border" />
                Leídas ({read.length})
                <div className="h-px flex-1 bg-border" />
              </h2>
              <div className="space-y-2">
                {read.map((n) => (
                  <NotificationCard
                    key={n.id}
                    notification={n}
                    onClick={() => handleNotificationClick(n)}
                    onMarkRead={() => {}}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function NotificationCard({
  notification,
  onClick,
  onMarkRead,
}: {
  notification: any;
  onClick: () => void;
  onMarkRead: () => void;
}) {
  const Icon = NOTIFICATION_ICONS[notification.type] || Bell;
  const colorClass = NOTIFICATION_COLORS[notification.type] || "bg-gray-50 text-gray-600";
  const isUnread = !notification.read;

  return (
    <Card
      className={`reg-card cursor-pointer hover:shadow-sm transition-all ${isUnread ? "border-primary/30 bg-primary/2" : "opacity-75"}`}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${colorClass}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {getNotificationTypeLabel(notification.type)}
                  </span>
                  {isUnread && (
                    <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                  )}
                </div>
                <p className="text-sm font-semibold text-foreground leading-snug">{notification.title}</p>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{notification.message}</p>
              </div>
              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {timeAgo(notification.createdAt)}
                </span>
                {isUnread && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onMarkRead(); }}
                    className="text-xs text-primary hover:underline"
                  >
                    Marcar leída
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

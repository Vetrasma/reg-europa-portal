import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getStatusClass(estado: string): string {
  const s = estado?.toLowerCase() || "";
  if (s.includes("disponible") || s.includes("libre")) return "status-disponible";
  if (s.includes("alquilado") || s.includes("ocupado") || s.includes("arrendado")) return "status-alquilado";
  if (s.includes("rehabilitaci") || s.includes("obra") || s.includes("reforma")) return "status-rehabilitacion";
  if (s.includes("pendiente") || s.includes("tramit")) return "status-pendiente";
  return "status-inactivo";
}

export function getPaymentClass(estado: string): string {
  const s = estado?.toLowerCase() || "";
  if (s.includes("pagado") || s.includes("cobrado") || s.includes("completado")) return "payment-pagado";
  if (s.includes("retrasado") || s.includes("vencido") || s.includes("impagado")) return "payment-retrasado";
  return "payment-pendiente";
}

export function getPriorityClass(prioridad: string): string {
  const p = prioridad?.toLowerCase() || "";
  if (p.includes("alta") || p.includes("urgente") || p.includes("cr\u00edtica")) return "priority-alta";
  if (p.includes("baja")) return "priority-baja";
  return "priority-media";
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(amount);
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "\u2014";
  try {
    return new Date(dateStr).toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return "\u2014";
  try {
    return new Date(dateStr).toLocaleString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

export function getDocumentTypeLabel(tipo: string): string {
  const labels: Record<string, string> = {
    contrato_propietario: "Contrato de Propietario",
    contrato_alquiler: "Contrato de Alquiler",
    informe_inspeccion: "Informe de Inspecci\u00f3n",
    informe_auditoria: "Informe de Auditor\u00eda",
    documento_administrativo: "Documento Administrativo",
    otro: "Otro",
  };
  return labels[tipo] || tipo;
}

export function getNotificationTypeLabel(tipo: string): string {
  const labels: Record<string, string> = {
    estado_propiedad: "Cambio de Estado",
    incidencia_nueva: "Nueva Incidencia",
    incidencia_actualizada: "Incidencia Actualizada",
    documento_nuevo: "Nuevo Documento",
    pago_pendiente: "Pago Pendiente",
    pago_retrasado: "Pago Retrasado",
    auditoria_programada: "Auditor\u00eda Programada",
  };
  return labels[tipo] || tipo;
}

export function timeAgo(dateStr: string | Date): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return "Ahora mismo";
  if (diffMins < 60) return `Hace ${diffMins} min`;
  if (diffHours < 24) return `Hace ${diffHours}h`;
  if (diffDays < 7) return `Hace ${diffDays} d\u00edas`;
  return formatDate(dateStr.toString());
}

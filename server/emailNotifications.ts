/**
 * Email Notification Service
 * Sends automated emails to property owners for key events.
 * Uses the Manus built-in notification API as the transport.
 */

import { notifyOwner } from "./_core/notification";

export type EmailEventType =
  | "incidencia_actualizada"
  | "documento_nuevo"
  | "pago_retrasado"
  | "auditoria_programada"
  | "estado_propiedad";

interface EmailPayload {
  ownerName: string;
  ownerEmail?: string;
  propertyAddress: string;
  propertyId: string;
  eventType: EmailEventType;
  details: string;
  date?: string;
}

export async function sendOwnerEmailNotification(payload: EmailPayload): Promise<void> {
  const { ownerName, propertyAddress, eventType, details, date } = payload;

  const eventLabels: Record<EmailEventType, string> = {
    incidencia_actualizada: "Actualización de Incidencia",
    documento_nuevo: "Nuevo Documento Disponible",
    pago_retrasado: "Pago Retrasado",
    auditoria_programada: "Auditoría Programada",
    estado_propiedad: "Cambio de Estado de Propiedad",
  };

  const title = `[R.E.G. Europa] ${eventLabels[eventType]} – ${propertyAddress}`;
  const content = [
    `Estimado/a ${ownerName},`,
    "",
    `Le informamos de una actualización en su propiedad: **${propertyAddress}**`,
    "",
    `**Tipo de evento:** ${eventLabels[eventType]}`,
    `**Detalle:** ${details}`,
    ...(date ? [`**Fecha:** ${date}`] : []),
    "",
    "Para más información, acceda al Portal de Propietarios R.E.G. Europa.",
    "",
    "Atentamente,",
    "Equipo R.E.G. Europa",
  ].join("\n");

  try {
    await notifyOwner({ title, content });
  } catch (err) {
    console.error("[EmailNotifications] Failed to send notification:", err);
  }
}

export async function notifyIncidenciaActualizada(
  ownerName: string,
  propertyAddress: string,
  propertyId: string,
  incidenciaTipo: string,
  nuevoEstado: string
): Promise<void> {
  await sendOwnerEmailNotification({
    ownerName,
    propertyAddress,
    propertyId,
    eventType: "incidencia_actualizada",
    details: `La incidencia de tipo "${incidenciaTipo}" ha cambiado al estado: ${nuevoEstado}`,
    date: new Date().toLocaleDateString("es-ES"),
  });
}

export async function notifyDocumentoNuevo(
  ownerName: string,
  propertyAddress: string,
  propertyId: string,
  documentoTitulo: string,
  documentoTipo: string
): Promise<void> {
  await sendOwnerEmailNotification({
    ownerName,
    propertyAddress,
    propertyId,
    eventType: "documento_nuevo",
    details: `Se ha añadido un nuevo documento: "${documentoTitulo}" (${documentoTipo})`,
    date: new Date().toLocaleDateString("es-ES"),
  });
}

export async function notifyPagoRetrasado(
  ownerName: string,
  propertyAddress: string,
  propertyId: string,
  concepto: string,
  importe: number,
  fechaVencimiento: string
): Promise<void> {
  await sendOwnerEmailNotification({
    ownerName,
    propertyAddress,
    propertyId,
    eventType: "pago_retrasado",
    details: `El pago "${concepto}" por importe de ${importe.toLocaleString("es-ES", { style: "currency", currency: "EUR" })} venció el ${fechaVencimiento} y está pendiente de abono.`,
    date: fechaVencimiento,
  });
}

export async function notifyAuditoriaProgramada(
  ownerName: string,
  propertyAddress: string,
  propertyId: string,
  auditoriaTitulo: string,
  fechaProgramada: string
): Promise<void> {
  await sendOwnerEmailNotification({
    ownerName,
    propertyAddress,
    propertyId,
    eventType: "auditoria_programada",
    details: `Se ha programado la auditoría: "${auditoriaTitulo}"`,
    date: fechaProgramada,
  });
}

export async function notifyEstadoPropiedad(
  ownerName: string,
  propertyAddress: string,
  propertyId: string,
  estadoAnterior: string,
  estadoNuevo: string
): Promise<void> {
  await sendOwnerEmailNotification({
    ownerName,
    propertyAddress,
    propertyId,
    eventType: "estado_propiedad",
    details: `El estado de la propiedad ha cambiado de "${estadoAnterior}" a "${estadoNuevo}"`,
    date: new Date().toLocaleDateString("es-ES"),
  });
}

import { PDFDocument, PDFPage, rgb } from "pdf-lib";
import { formatCurrency, formatDate } from "../client/src/lib/utils";

export interface PaymentSummaryData {
  ownerName: string;
  ownerEmail?: string;
  ownerNif?: string;
  generatedDate: Date;
  properties: Array<{
    idLegible: string;
    direccion: string;
    municipio?: string;
  }>;
  payments: Array<{
    concepto: string;
    propiedadNombre: string;
    importe: number;
    estado: string;
    fechaVencimiento?: string;
    fechaPago?: string;
  }>;
  summary: {
    totalPagado: number;
    totalPendiente: number;
    totalRetrasado: number;
    totalGeneral: number;
  };
}

const COLORS = {
  primary: rgb(0.2, 0.3, 0.6), // Navy blue oklch(0.30 0.12 258)
  secondary: rgb(0.15, 0.2, 0.4),
  accent: rgb(0.95, 0.96, 0.98), // Light gray
  text: rgb(0.16, 0.16, 0.2),
  textLight: rgb(0.5, 0.5, 0.55),
  border: rgb(0.88, 0.88, 0.9),
  success: rgb(0.05, 0.7, 0.4),
  warning: rgb(1, 0.65, 0),
  error: rgb(0.8, 0.2, 0.2),
};

export async function generatePaymentSummaryPDF(data: PaymentSummaryData): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const helvetica = await pdf.embedFont("Helvetica");
  const helveticaBold = await pdf.embedFont("Helvetica-Bold");
  
  let page = pdf.addPage([595, 842]); // A4 size
  let yPosition = 800;
  const margin = 40;
  const pageWidth = 595 - 2 * margin;

  // ─── Header ────────────────────────────────────────────────────────────────
  // Logo area
  page.drawText("R.E.G. EUROPA", {
    x: margin,
    y: yPosition,
    size: 24,
    color: COLORS.primary,
    font: helveticaBold,
  });

  page.drawText("Portal de Propietarios", {
    x: margin,
    y: yPosition - 20,
    size: 10,
    color: COLORS.textLight,
    font: helvetica,
  });

  // Title
  page.drawText("Resumen de Pagos", {
    x: margin,
    y: yPosition - 50,
    size: 18,
    color: COLORS.text,
    font: helveticaBold,
  });

  yPosition -= 80;

  // ─── Owner Information ─────────────────────────────────────────────────────
  page.drawRectangle({
    x: margin,
    y: yPosition - 80,
    width: pageWidth,
    height: 70,
    color: COLORS.accent,
    borderColor: COLORS.border,
    borderWidth: 1,
  });

  const ownerInfoY = yPosition - 25;
  page.drawText("INFORMACIÓN DEL PROPIETARIO", {
    x: margin + 10,
    y: ownerInfoY,
    size: 9,
    color: COLORS.textLight,
    font: helveticaBold,
  });

  page.drawText(`Nombre: ${data.ownerName}`, {
    x: margin + 10,
    y: ownerInfoY - 18,
    size: 10,
    color: COLORS.text,
    font: helvetica,
  });

  if (data.ownerEmail) {
    page.drawText(`Email: ${data.ownerEmail}`, {
      x: margin + 10,
      y: ownerInfoY - 35,
      size: 10,
      color: COLORS.text,
      font: helvetica,
    });
  }

  if (data.ownerNif) {
    page.drawText(`NIF: ${data.ownerNif}`, {
      x: margin + 250,
      y: ownerInfoY - 18,
      size: 10,
      color: COLORS.text,
      font: helvetica,
    });
  }

  page.drawText(`Fecha de generación: ${formatDate(data.generatedDate.toString())}`, {
    x: margin + 250,
    y: ownerInfoY - 35,
    size: 10,
    color: COLORS.text,
    font: helvetica,
  });

  yPosition -= 100;

  // ─── Summary Cards ────────────────────────────────────────────────────────
  const cardWidth = (pageWidth - 15) / 4;
  const cardHeight = 50;
  const cards = [
    { label: "Total Pagado", value: data.summary.totalPagado, color: COLORS.success },
    { label: "Pendiente", value: data.summary.totalPendiente, color: COLORS.warning },
    { label: "Retrasado", value: data.summary.totalRetrasado, color: COLORS.error },
    { label: "Total General", value: data.summary.totalGeneral, color: COLORS.primary },
  ];

  cards.forEach((card, i) => {
    const x = margin + i * (cardWidth + 5);
    page.drawRectangle({
      x,
      y: yPosition - cardHeight,
      width: cardWidth,
      height: cardHeight,
      color: rgb(1, 1, 1),
      borderColor: card.color,
      borderWidth: 2,
    });

    page.drawText(card.label, {
      x: x + 5,
      y: yPosition - 18,
      size: 8,
      color: COLORS.textLight,
      font: helvetica,
    });

    page.drawText(formatCurrency(card.value), {
      x: x + 5,
      y: yPosition - 35,
      size: 11,
      color: card.color,
      font: helveticaBold,
    });
  });

  yPosition -= 70;

  // ─── Properties Section ────────────────────────────────────────────────────
  if (data.properties.length > 0) {
  page.drawText("PROPIEDADES ASOCIADAS", {
    x: margin,
    y: yPosition,
    size: 10,
    color: COLORS.primary,
    font: helveticaBold,
  });

    yPosition -= 20;

    data.properties.forEach((prop) => {
      if (yPosition < 100) {
        page = pdf.addPage();
        yPosition = 800;
      }

      page.drawText(`• ${prop.idLegible} - ${prop.direccion}`, {
        x: margin + 10,
        y: yPosition,
        size: 9,
        color: COLORS.text,
        font: helvetica,
      });

      if (prop.municipio) {
        page.drawText(`  ${prop.municipio}`, {
          x: margin + 20,
          y: yPosition - 12,
          size: 8,
          color: COLORS.textLight,
          font: helvetica,
        });
        yPosition -= 22;
      } else {
        yPosition -= 15;
      }
    });

    yPosition -= 15;
  }

  // ─── Payments Table ────────────────────────────────────────────────────────
  page.drawText("DETALLE DE PAGOS", {
    x: margin,
    y: yPosition,
    size: 10,
    color: COLORS.primary,
    font: helveticaBold,
  });

  yPosition -= 20;

  // Table header
  const tableX = margin;
  const tableY = yPosition;
  const colWidths = [100, 120, 70, 60, 80, 65];
  const headers = ["Concepto", "Propiedad", "Importe", "Estado", "Vencimiento", "Pago"];

  page.drawRectangle({
    x: tableX,
    y: tableY - 20,
    width: pageWidth,
    height: 20,
    color: COLORS.primary,
  });

  let colX = tableX + 5;
  headers.forEach((header, i) => {
    page.drawText(header, {
      x: colX,
      y: tableY - 15,
      size: 8,
      color: rgb(1, 1, 1),
      font: helveticaBold,
    });
    colX += colWidths[i];
  });

  yPosition -= 25;

  // Table rows
  data.payments.forEach((pago) => {
    if (yPosition < 60) {
      page = pdf.addPage();
      yPosition = 800;
    }

    const rowHeight = 18;
    const isAlternate = data.payments.indexOf(pago) % 2 === 0;
    if (isAlternate) {
      page.drawRectangle({
        x: tableX,
        y: yPosition - rowHeight,
        width: pageWidth,
        height: rowHeight,
        color: COLORS.accent,
      });
    }

    page.drawRectangle({
      x: tableX,
      y: yPosition - rowHeight,
      width: pageWidth,
      height: rowHeight,
      borderColor: COLORS.border,
      borderWidth: 0.5,
    });

    const rowData = [
      pago.concepto.substring(0, 20),
      pago.propiedadNombre.substring(0, 20),
      formatCurrency(pago.importe),
      pago.estado.substring(0, 12),
      pago.fechaVencimiento ? formatDate(pago.fechaVencimiento) : "—",
      pago.fechaPago ? formatDate(pago.fechaPago) : "—",
    ];

    colX = tableX + 5;
    rowData.forEach((text, i) => {
      page.drawText(text, {
        x: colX,
        y: yPosition - 14,
        size: 7,
        color: COLORS.text,
        font: helvetica,
      });
      colX += colWidths[i];
    });

    yPosition -= rowHeight;
  });

  // ─── Footer ────────────────────────────────────────────────────────────────
  const footerY = 30;
  page.drawLine({
    start: { x: margin, y: footerY + 10 },
    end: { x: 595 - margin, y: footerY + 10 },
    color: COLORS.border,
    thickness: 0.5,
  });

  page.drawText("Portal de Propietarios – R.E.G. Europa", {
    x: margin,
    y: footerY,
    size: 8,
    color: COLORS.textLight,
    font: helvetica,
  });

  page.drawText(`Página ${pdf.getPages().length}`, {
    x: 595 - margin - 40,
    y: footerY,
    size: 8,
    color: COLORS.textLight,
    font: helvetica,
  });

  return Buffer.from(await pdf.save());
}

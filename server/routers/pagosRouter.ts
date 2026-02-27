import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  getPagosByPropiedad,
  getPagosByPropietario,
  getPropiedadById,
  getPropiedades,
} from "../airtable";
import { resolveAirtablePropietarioId } from "../helpers";
import { generatePaymentSummaryPDF } from "../pdfGenerator";

export const pagosRouter = router({
  listByPropiedad: protectedProcedure
    .input(z.object({ propiedadId: z.string() }))
    .query(async ({ ctx, input }) => {
      if (ctx.user.role !== "admin") {
        const propietarioId = await resolveAirtablePropietarioId(ctx.user.id, ctx.user.email);
        const propiedad = await getPropiedadById(input.propiedadId).catch(() => null);
        if (!propietarioId || !propiedad?.propietarioIds.includes(propietarioId)) {
          throw new TRPCError({ code: "FORBIDDEN" });
        }
      }
      return getPagosByPropiedad(input.propiedadId);
    }),

  listAll: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role === "admin") {
      return [];
    }
    const propietarioId = await resolveAirtablePropietarioId(ctx.user.id, ctx.user.email);
    if (!propietarioId) return [];
    return getPagosByPropietario(propietarioId);
  }),

  // Export payment summary as PDF
  exportPDF: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role === "admin") {
      throw new TRPCError({ code: "FORBIDDEN", message: "Los administradores no pueden exportar resúmenes personales." });
    }

    const propietarioId = await resolveAirtablePropietarioId(ctx.user.id, ctx.user.email);
    if (!propietarioId) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Usuario no vinculado a propietario en Airtable." });
    }

    // Fetch owner's properties and payments
    const [propiedades, pagos] = await Promise.all([
      getPropiedades(propietarioId).catch(() => []),
      getPagosByPropietario(propietarioId).catch(() => []),
    ]);

    // Calculate summary
    const summary = {
      totalPagado: pagos.filter((p) => p.estado === "Pagado").reduce((sum, p) => sum + (p.importe || 0), 0),
      totalPendiente: pagos.filter((p) => p.estado === "Pendiente").reduce((sum, p) => sum + (p.importe || 0), 0),
      totalRetrasado: pagos.filter((p) => p.estado === "Retrasado").reduce((sum, p) => sum + (p.importe || 0), 0),
      totalGeneral: pagos.reduce((sum, p) => sum + (p.importe || 0), 0),
    };

    // Generate PDF
    const pdfBuffer = await generatePaymentSummaryPDF({
      ownerName: ctx.user.name || "Propietario",
      ownerEmail: ctx.user.email || undefined,
      generatedDate: new Date(),
      properties: propiedades.map((p) => ({
        idLegible: p.idLegible,
        direccion: p.direccion,
        municipio: p.municipioNombre,
      })),
      payments: pagos.map((p) => ({
        concepto: p.concepto || "Pago",
        propiedadNombre: p.propiedadNombre || "Propiedad",
        importe: p.importe || 0,
        estado: p.estado || "Desconocido",
        fechaVencimiento: p.fechaVencimiento,
        fechaPago: p.fechaPago,
      })),
      summary,
    });

    // Return as base64 for download
    return {
      filename: `Resumen_Pagos_${new Date().toISOString().split("T")[0]}.pdf`,
      base64: pdfBuffer.toString("base64"),
    };
  }),
});

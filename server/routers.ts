import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import {
  documents,
  incidentPhotos,
  notifications,
  users,
  airtableSyncLog,
} from "../drizzle/schema";
import {
  getPropiedades,
  getPropiedadById,
  getPropietarioByEmail,
  getPropietarioById,
  getPropietarios,
  getDocumentosByPropiedad,
  getIncidenciasByPropiedad,
  getIncidenciasByPropietario,
  createIncidencia,
  getPagosByPropiedad,
  getPagosByPropietario,
  getAuditoriasByPropiedad,
  getRehabilitacionesByPropiedad,
  getMunicipios,
} from "./airtable";
import { storagePut } from "./storage";
import { nanoid } from "nanoid";
import {
  notifyIncidenciaActualizada,
  notifyDocumentoNuevo,
} from "./emailNotifications";
import { resolveAirtablePropietarioId } from "./helpers";
import { generatePaymentSummaryPDF } from "./pdfGenerator";

// ─── Admin guard ──────────────────────────────────────────────────────────────
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Acceso restringido a administradores." });
  }
  return next({ ctx });
});



export const appRouter = router({
  system: systemRouter,

  // ─── Auth ──────────────────────────────────────────────────────────────────
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
    // Link current user to an Airtable propietario record
    linkAirtablePropietario: protectedProcedure
      .input(z.object({ airtablePropietarioId: z.string() }))
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        await db.update(users).set({ airtablePropietarioId: input.airtablePropietarioId }).where(eq(users.id, ctx.user.id));
        return { success: true };
      }),
  }),

  // ─── Propiedades ───────────────────────────────────────────────────────────
  propiedades: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role === "admin") {
        return getPropiedades();
      }
      const propietarioId = await resolveAirtablePropietarioId(ctx.user.id, ctx.user.email);
      if (!propietarioId) return [];
      return getPropiedades(propietarioId);
    }),

    detail: protectedProcedure
      .input(z.object({ id: z.string() }))
      .query(async ({ ctx, input }) => {
        const propiedad = await getPropiedadById(input.id);
        if (!propiedad) throw new TRPCError({ code: "NOT_FOUND" });
        // Ownership check
        if (ctx.user.role !== "admin") {
          const propietarioId = await resolveAirtablePropietarioId(ctx.user.id, ctx.user.email);
          if (!propietarioId || !propiedad.propietarioIds.includes(propietarioId)) {
            throw new TRPCError({ code: "FORBIDDEN" });
          }
        }
        const [incidencias, pagos, auditorias, rehabilitaciones, documentosAirtable] = await Promise.all([
          getIncidenciasByPropiedad(input.id).catch(() => []),
          getPagosByPropiedad(input.id).catch(() => []),
          getAuditoriasByPropiedad(input.id).catch(() => []),
          getRehabilitacionesByPropiedad(input.id).catch(() => []),
          getDocumentosByPropiedad(input.id).catch(() => []),
        ]);
        return { propiedad, incidencias, pagos, auditorias, rehabilitaciones, documentos: documentosAirtable };
      }),
  }),

  // ─── Documentos ────────────────────────────────────────────────────────────
  documentos: router({
    listByPropiedad: protectedProcedure
      .input(z.object({ propiedadId: z.string() }))
      .query(async ({ ctx, input }) => {
        // Ownership check
        if (ctx.user.role !== "admin") {
          const propietarioId = await resolveAirtablePropietarioId(ctx.user.id, ctx.user.email);
          const propiedad = await getPropiedadById(input.propiedadId).catch(() => null);
          if (!propietarioId || !propiedad?.propietarioIds.includes(propietarioId)) {
            throw new TRPCError({ code: "FORBIDDEN" });
          }
        }
        // Merge Airtable docs + local DB docs
        const [airtableDocs, dbDocs] = await Promise.all([
          getDocumentosByPropiedad(input.propiedadId).catch(() => []),
          (async () => {
            const db = await getDb();
            if (!db) return [];
            return db.select().from(documents).where(eq(documents.airtablePropertyId, input.propiedadId));
          })(),
        ]);
        return { airtableDocs, dbDocs };
      }),

    // Upload a document to S3 (base64 encoded)
    upload: protectedProcedure
      .input(z.object({
        propiedadId: z.string(),
        type: z.enum(["contrato_propietario", "contrato_alquiler", "informe_inspeccion", "informe_auditoria", "documento_administrativo", "otro"]),
        title: z.string(),
        filename: z.string(),
        mimeType: z.string(),
        base64Data: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const buffer = Buffer.from(input.base64Data, "base64");
        const suffix = nanoid(8);
        const s3Key = `documents/${input.propiedadId}/${suffix}-${input.filename}`;
        const { url } = await storagePut(s3Key, buffer, input.mimeType);
        const [inserted] = await db.insert(documents).values({
          airtablePropertyId: input.propiedadId,
          uploadedByUserId: ctx.user.id,
          type: input.type,
          title: input.title,
          s3Key,
          s3Url: url,
          filename: input.filename,
          mimeType: input.mimeType,
          sizeBytes: buffer.length,
        }).$returningId();
        // Notify owner about new document
        try {
          const propiedad = await getPropiedadById(input.propiedadId).catch(() => null);
          if (propiedad && ctx.user.name) {
            await notifyDocumentoNuevo(ctx.user.name, propiedad.direccion, input.propiedadId, input.title, input.type);
          }
        } catch {}
        return { id: inserted.id, url };
      }),
  }),

  // ─── Incidencias ───────────────────────────────────────────────────────────
  incidencias: router({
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
        return getIncidenciasByPropiedad(input.propiedadId);
      }),

    listByPropietario: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role === "admin") {
        // Admin: return empty (use admin router)
        return [];
      }
      const propietarioId = await resolveAirtablePropietarioId(ctx.user.id, ctx.user.email);
      if (!propietarioId) return [];
      return getIncidenciasByPropietario(propietarioId);
    }),

    create: protectedProcedure
      .input(z.object({
        tipo: z.string(),
        descripcion: z.string(),
        prioridad: z.enum(["Alta", "Media", "Baja"]),
        propiedadId: z.string(),
        fecha: z.string(),
        photoBase64List: z.array(z.object({
          base64Data: z.string(),
          filename: z.string(),
          mimeType: z.string(),
        })).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Ownership check
        if (ctx.user.role !== "admin") {
          const propietarioId = await resolveAirtablePropietarioId(ctx.user.id, ctx.user.email);
          const propiedad = await getPropiedadById(input.propiedadId).catch(() => null);
          if (!propietarioId || !propiedad?.propietarioIds.includes(propietarioId)) {
            throw new TRPCError({ code: "FORBIDDEN" });
          }
        }
        const propietarioId = await resolveAirtablePropietarioId(ctx.user.id, ctx.user.email);
        const incidencia = await createIncidencia({
          tipo: input.tipo,
          descripcion: input.descripcion,
          prioridad: input.prioridad,
          propiedadId: input.propiedadId,
          fecha: input.fecha,
          propietarioId: propietarioId || undefined,
        });

        // Upload photos to S3
        if (input.photoBase64List?.length) {
          const db = await getDb();
          if (db) {
            for (const photo of input.photoBase64List) {
              const buffer = Buffer.from(photo.base64Data, "base64");
              const suffix = nanoid(8);
              const s3Key = `incidents/${incidencia.id}/${suffix}-${photo.filename}`;
              const { url } = await storagePut(s3Key, buffer, photo.mimeType);
              await db.insert(incidentPhotos).values({
                airtableIncidenciaId: incidencia.id,
                uploadedByUserId: ctx.user.id,
                s3Key,
                s3Url: url,
                filename: photo.filename,
                mimeType: photo.mimeType,
                sizeBytes: buffer.length,
              });
            }
          }
        }

        // Notify team (owner notification)
        try {
          const propiedad = await getPropiedadById(input.propiedadId).catch(() => null);
          if (propiedad && ctx.user.name) {
            await notifyIncidenciaActualizada(ctx.user.name, propiedad.direccion, input.propiedadId, input.tipo, "Abierta");
          }
        } catch {}

        // Create local notification for the user
        try {
          const db = await getDb();
          const propiedad = await getPropiedadById(input.propiedadId).catch(() => null);
          if (db && propiedad) {
            await db.insert(notifications).values({
              userId: ctx.user.id,
              type: "incidencia_nueva",
              title: `Nueva incidencia reportada`,
              message: `Incidencia de tipo "${input.tipo}" reportada en ${propiedad.direccion}`,
              airtablePropertyId: input.propiedadId,
              airtableIncidenciaId: incidencia.id,
            });
          }
        } catch {}

        return incidencia;
      }),

    photos: protectedProcedure
      .input(z.object({ incidenciaId: z.string() }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return [];
        return db.select().from(incidentPhotos).where(eq(incidentPhotos.airtableIncidenciaId, input.incidenciaId));
      }),
  }),

  // ─── Pagos ─────────────────────────────────────────────────────────────────
  pagos: router({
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

    exportPDF: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role === "admin") throw new TRPCError({ code: "FORBIDDEN" });
      const propietarioId = await resolveAirtablePropietarioId(ctx.user.id, ctx.user.email);
      if (!propietarioId) throw new TRPCError({ code: "BAD_REQUEST" });
      const [propiedades, pagos] = await Promise.all([
        getPropiedades(propietarioId).catch(() => []),
        getPagosByPropietario(propietarioId).catch(() => []),
      ]);
      const summary = {
        totalPagado: pagos.filter((p) => p.estado === "Pagado").reduce((sum, p) => sum + (p.importe || 0), 0),
        totalPendiente: pagos.filter((p) => p.estado === "Pendiente").reduce((sum, p) => sum + (p.importe || 0), 0),
        totalRetrasado: pagos.filter((p) => p.estado === "Retrasado").reduce((sum, p) => sum + (p.importe || 0), 0),
        totalGeneral: pagos.reduce((sum, p) => sum + (p.importe || 0), 0),
      };
      const pdfBuffer = await generatePaymentSummaryPDF({
        ownerName: ctx.user.name || "Propietario",
        ownerEmail: ctx.user.email || undefined,
        generatedDate: new Date(),
        properties: propiedades.map((p) => ({ idLegible: p.idLegible, direccion: p.direccion, municipio: p.municipioNombre })),
        payments: pagos.map((p) => ({ concepto: p.concepto || "Pago", propiedadNombre: p.propiedadNombre || "Propiedad", importe: p.importe || 0, estado: p.estado || "Desconocido", fechaVencimiento: p.fechaVencimiento, fechaPago: p.fechaPago })),
        summary,
      });
      return { filename: `Resumen_Pagos_${new Date().toISOString().split("T")[0]}.pdf`, base64: pdfBuffer.toString("base64") };
    }),
  }),

  // ─── Notifications ─────────────────────────────────────────────────────────
  notificaciones: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(notifications)
        .where(eq(notifications.userId, ctx.user.id))
        .orderBy(desc(notifications.createdAt))
        .limit(50);
    }),

    markRead: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        await db.update(notifications)
          .set({ read: true })
          .where(and(eq(notifications.id, input.id), eq(notifications.userId, ctx.user.id)));
        return { success: true };
      }),

    markAllRead: protectedProcedure.mutation(async ({ ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(notifications)
        .set({ read: true })
        .where(eq(notifications.userId, ctx.user.id));
      return { success: true };
    }),

    unreadCount: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return 0;
      const rows = await db.select().from(notifications)
        .where(and(eq(notifications.userId, ctx.user.id), eq(notifications.read, false)));
      return rows.length;
    }),
  }),

  // ─── Admin ─────────────────────────────────────────────────────────────────
  admin: router({
    allPropiedades: adminProcedure.query(() => getPropiedades()),
    allPropietarios: adminProcedure.query(() => getPropietarios()),
    municipios: adminProcedure.query(() => getMunicipios()),

    linkUserToPropietario: adminProcedure
      .input(z.object({ userId: z.number(), airtablePropietarioId: z.string() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        await db.update(users).set({ airtablePropietarioId: input.airtablePropietarioId }).where(eq(users.id, input.userId));
        return { success: true };
      }),

    allUsers: adminProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(users).orderBy(desc(users.createdAt));
    }),
  }),
});

export type AppRouter = typeof appRouter;


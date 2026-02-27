import {
  bigint,
  boolean,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

// ─── Users (Manus OAuth) ────────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  // Airtable propietario record ID linked to this user
  airtablePropietarioId: varchar("airtablePropietarioId", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Notifications (local, per-user) ────────────────────────────────────────
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  type: mysqlEnum("type", [
    "estado_propiedad",
    "incidencia_nueva",
    "incidencia_actualizada",
    "documento_nuevo",
    "pago_pendiente",
    "pago_retrasado",
    "auditoria_programada",
  ]).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  // Airtable record IDs for deep-linking
  airtablePropertyId: varchar("airtablePropertyId", { length: 64 }),
  airtableIncidenciaId: varchar("airtableIncidenciaId", { length: 64 }),
  airtableDocumentoId: varchar("airtableDocumentoId", { length: 64 }),
  read: boolean("read").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

// ─── Incident Photos (S3-backed) ─────────────────────────────────────────────
export const incidentPhotos = mysqlTable("incident_photos", {
  id: int("id").autoincrement().primaryKey(),
  // Airtable incidencia record ID
  airtableIncidenciaId: varchar("airtableIncidenciaId", { length: 64 }).notNull(),
  uploadedByUserId: int("uploadedByUserId").notNull(),
  s3Key: varchar("s3Key", { length: 512 }).notNull(),
  s3Url: text("s3Url").notNull(),
  filename: varchar("filename", { length: 255 }),
  mimeType: varchar("mimeType", { length: 100 }),
  sizeBytes: bigint("sizeBytes", { mode: "number" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type IncidentPhoto = typeof incidentPhotos.$inferSelect;
export type InsertIncidentPhoto = typeof incidentPhotos.$inferInsert;

// ─── Documents (S3-backed, metadata) ─────────────────────────────────────────
export const documents = mysqlTable("documents", {
  id: int("id").autoincrement().primaryKey(),
  // Airtable property record ID
  airtablePropertyId: varchar("airtablePropertyId", { length: 64 }),
  // Airtable documento record ID (if synced from Airtable)
  airtableDocumentoId: varchar("airtableDocumentoId", { length: 64 }),
  uploadedByUserId: int("uploadedByUserId"),
  type: mysqlEnum("type", [
    "contrato_propietario",
    "contrato_alquiler",
    "informe_inspeccion",
    "informe_auditoria",
    "documento_administrativo",
    "otro",
  ]).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  s3Key: varchar("s3Key", { length: 512 }),
  s3Url: text("s3Url"),
  filename: varchar("filename", { length: 255 }),
  mimeType: varchar("mimeType", { length: 100 }),
  sizeBytes: bigint("sizeBytes", { mode: "number" }),
  // Airtable attachment URL (if from Airtable)
  externalUrl: text("externalUrl"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

// ─── Airtable Sync Log ────────────────────────────────────────────────────────
export const airtableSyncLog = mysqlTable("airtable_sync_log", {
  id: int("id").autoincrement().primaryKey(),
  table: varchar("table", { length: 64 }).notNull(),
  lastSyncedAt: timestamp("lastSyncedAt").defaultNow().notNull(),
  recordCount: int("recordCount").default(0),
  status: mysqlEnum("status", ["success", "error"]).default("success"),
  errorMessage: text("errorMessage"),
});

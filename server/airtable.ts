/**
 * Airtable Service Layer
 * Connects to the R.E.G. Europa Airtable base and fetches/creates records.
 * All table names and field names must match the actual Airtable base.
 */

const AIRTABLE_API_URL = "https://api.airtable.com/v0";

function getAirtableConfig() {
  const apiKey = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!apiKey || !baseId) {
    throw new Error(
      "Airtable credentials not configured. Set AIRTABLE_API_KEY and AIRTABLE_BASE_ID."
    );
  }
  return { apiKey, baseId };
}

async function airtableFetch(
  path: string,
  options: RequestInit = {}
): Promise<any> {
  const { apiKey, baseId } = getAirtableConfig();
  const url = `${AIRTABLE_API_URL}/${baseId}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Airtable API error ${res.status}: ${text}`);
  }
  return res.json();
}

/** Paginate through all records in a table */
async function fetchAllRecords(
  tableName: string,
  params: Record<string, string> = {}
): Promise<AirtableRecord[]> {
  const records: AirtableRecord[] = [];
  let offset: string | undefined;
  do {
    const query = new URLSearchParams(params);
    if (offset) query.set("offset", offset);
    const data = await airtableFetch(
      `/${encodeURIComponent(tableName)}?${query.toString()}`
    );
    records.push(...(data.records || []));
    offset = data.offset;
  } while (offset);
  return records;
}

export interface AirtableRecord {
  id: string;
  fields: Record<string, any>;
  createdTime?: string;
}

// ─── Propiedades ─────────────────────────────────────────────────────────────
export interface AirtablePropiedad {
  id: string;
  idLegible: string;
  direccion: string;
  estado: string;
  municipio: string;
  municipioNombre?: string;
  propietarioIds: string[];
  inquilinoNombre?: string;
  inquilinoId?: string;
  incidenciasAbiertas: number;
  pagosPendientes: number;
  ultimaActualizacion?: string;
  historialEstados?: string;
  rehabilitacionIds?: string[];
  auditoriaIds?: string[];
  incidenciaIds?: string[];
  pagoIds?: string[];
  documentoIds?: string[];
  raw: Record<string, any>;
}

export async function getPropiedades(
  propietarioId?: string
): Promise<AirtablePropiedad[]> {
  const params: Record<string, string> = {};
  if (propietarioId) {
    params.filterByFormula = `FIND("${propietarioId}", ARRAYJOIN({Propietarios}))`;
  }
  const records = await fetchAllRecords("Propiedades", params);
  return records.map(mapPropiedad);
}

export async function getPropiedadById(id: string): Promise<AirtablePropiedad | null> {
  try {
    const data = await airtableFetch(`/Propiedades/${id}`);
    return mapPropiedad(data);
  } catch {
    return null;
  }
}

function mapPropiedad(r: AirtableRecord): AirtablePropiedad {
  const f = r.fields;
  return {
    id: r.id,
    idLegible: f["ID"] || f["ID Legible"] || f["Referencia"] || r.id,
    direccion: f["Dirección"] || f["Direccion"] || f["Dirección Completa"] || "",
    estado: f["Estado"] || f["Estado Actual"] || "Desconocido",
    municipio: Array.isArray(f["Municipio"]) ? f["Municipio"][0] : (f["Municipio"] || ""),
    municipioNombre: f["Municipio (Nombre)"] || f["Nombre Municipio"] || "",
    propietarioIds: Array.isArray(f["Propietarios"]) ? f["Propietarios"] : [],
    inquilinoNombre: f["Inquilino (Nombre)"] || f["Nombre Inquilino"] || "",
    inquilinoId: Array.isArray(f["Inquilino"]) ? f["Inquilino"][0] : f["Inquilino"],
    incidenciasAbiertas: Number(f["Incidencias Abiertas"] || f["Nº Incidencias Abiertas"] || 0),
    pagosPendientes: Number(f["Pagos Pendientes"] || f["Nº Pagos Pendientes"] || 0),
    ultimaActualizacion: f["Última Actualización"] || f["Ultima Actualizacion"] || r.createdTime,
    historialEstados: f["Historial de Estados"] || "",
    rehabilitacionIds: Array.isArray(f["Rehabilitaciones"]) ? f["Rehabilitaciones"] : [],
    auditoriaIds: Array.isArray(f["Auditorías"]) ? f["Auditorías"] : (Array.isArray(f["Auditorias"]) ? f["Auditorias"] : []),
    incidenciaIds: Array.isArray(f["Incidencias"]) ? f["Incidencias"] : [],
    pagoIds: Array.isArray(f["Pagos"]) ? f["Pagos"] : [],
    documentoIds: Array.isArray(f["Documentos"]) ? f["Documentos"] : [],
    raw: f,
  };
}

// ─── Propietarios ─────────────────────────────────────────────────────────────
export interface AirtablePropietario {
  id: string;
  nombre: string;
  email?: string;
  telefono?: string;
  nif?: string;
  propiedadIds: string[];
  raw: Record<string, any>;
}

export async function getPropietarios(): Promise<AirtablePropietario[]> {
  const records = await fetchAllRecords("Propietarios");
  return records.map(mapPropietario);
}

export async function getPropietarioById(id: string): Promise<AirtablePropietario | null> {
  try {
    const data = await airtableFetch(`/Propietarios/${id}`);
    return mapPropietario(data);
  } catch {
    return null;
  }
}

export async function getPropietarioByEmail(email: string): Promise<AirtablePropietario | null> {
  const records = await fetchAllRecords("Propietarios", {
    filterByFormula: `{Email} = "${email}"`,
    maxRecords: "1",
  });
  return records.length > 0 ? mapPropietario(records[0]) : null;
}

function mapPropietario(r: AirtableRecord): AirtablePropietario {
  const f = r.fields;
  return {
    id: r.id,
    nombre: f["Nombre"] || f["Nombre Completo"] || "",
    email: f["Email"] || f["Correo"] || "",
    telefono: f["Teléfono"] || f["Telefono"] || "",
    nif: f["NIF"] || f["DNI"] || "",
    propiedadIds: Array.isArray(f["Propiedades"]) ? f["Propiedades"] : [],
    raw: f,
  };
}

// ─── Documentos ───────────────────────────────────────────────────────────────
export interface AirtableDocumento {
  id: string;
  titulo: string;
  tipo: string;
  propiedadId?: string;
  url?: string;
  filename?: string;
  fechaCreacion?: string;
  raw: Record<string, any>;
}

export async function getDocumentosByPropiedad(propiedadId: string): Promise<AirtableDocumento[]> {
  const records = await fetchAllRecords("Documentos", {
    filterByFormula: `FIND("${propiedadId}", ARRAYJOIN({Propiedad}))`,
  });
  return records.map(mapDocumento);
}

function mapDocumento(r: AirtableRecord): AirtableDocumento {
  const f = r.fields;
  const attachments = f["Archivo"] || f["Documento"] || f["Adjunto"] || [];
  const firstAttachment = Array.isArray(attachments) ? attachments[0] : null;
  return {
    id: r.id,
    titulo: f["Título"] || f["Titulo"] || f["Nombre"] || "Documento",
    tipo: f["Tipo"] || f["Categoría"] || f["Categoria"] || "otro",
    propiedadId: Array.isArray(f["Propiedad"]) ? f["Propiedad"][0] : f["Propiedad"],
    url: firstAttachment?.url || f["URL"] || f["Enlace"] || "",
    filename: firstAttachment?.filename || f["Nombre Archivo"] || "",
    fechaCreacion: f["Fecha Creación"] || f["Fecha Creacion"] || r.createdTime,
    raw: f,
  };
}

// ─── Incidencias ──────────────────────────────────────────────────────────────
export interface AirtableIncidencia {
  id: string;
  titulo: string;
  tipo: string;
  descripcion: string;
  estado: string;
  prioridad: string;
  propiedadId?: string;
  propiedadNombre?: string;
  fecha?: string;
  fechaCierre?: string;
  raw: Record<string, any>;
}

export async function getIncidenciasByPropiedad(propiedadId: string): Promise<AirtableIncidencia[]> {
  const records = await fetchAllRecords("Incidencias", {
    filterByFormula: `FIND("${propiedadId}", ARRAYJOIN({Propiedad}))`,
  });
  return records.map(mapIncidencia);
}

export async function getIncidenciasByPropietario(propietarioId: string): Promise<AirtableIncidencia[]> {
  const records = await fetchAllRecords("Incidencias", {
    filterByFormula: `FIND("${propietarioId}", ARRAYJOIN({Propietario}))`,
  });
  return records.map(mapIncidencia);
}

export async function createIncidencia(data: {
  tipo: string;
  descripcion: string;
  prioridad: string;
  propiedadId: string;
  fecha: string;
  propietarioId?: string;
}): Promise<AirtableIncidencia> {
  const body = {
    fields: {
      "Tipo": data.tipo,
      "Descripción": data.descripcion,
      "Prioridad": data.prioridad,
      "Propiedad": [data.propiedadId],
      "Fecha": data.fecha,
      "Estado": "Abierta",
      ...(data.propietarioId ? { "Propietario": [data.propietarioId] } : {}),
    },
  };
  const result = await airtableFetch("/Incidencias", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return mapIncidencia(result);
}

function mapIncidencia(r: AirtableRecord): AirtableIncidencia {
  const f = r.fields;
  return {
    id: r.id,
    titulo: f["Título"] || f["Titulo"] || f["Nombre"] || `Incidencia ${r.id}`,
    tipo: f["Tipo"] || "",
    descripcion: f["Descripción"] || f["Descripcion"] || "",
    estado: f["Estado"] || "Abierta",
    prioridad: f["Prioridad"] || "Media",
    propiedadId: Array.isArray(f["Propiedad"]) ? f["Propiedad"][0] : f["Propiedad"],
    propiedadNombre: f["Propiedad (Nombre)"] || f["Nombre Propiedad"] || "",
    fecha: f["Fecha"] || r.createdTime,
    fechaCierre: f["Fecha Cierre"] || f["Fecha de Cierre"] || "",
    raw: f,
  };
}

// ─── Pagos ────────────────────────────────────────────────────────────────────
export interface AirtablePago {
  id: string;
  concepto: string;
  importe: number;
  estado: string;
  fechaVencimiento?: string;
  fechaPago?: string;
  propiedadId?: string;
  propiedadNombre?: string;
  raw: Record<string, any>;
}

export async function getPagosByPropiedad(propiedadId: string): Promise<AirtablePago[]> {
  const records = await fetchAllRecords("Pagos", {
    filterByFormula: `FIND("${propiedadId}", ARRAYJOIN({Propiedad}))`,
  });
  return records.map(mapPago);
}

export async function getPagosByPropietario(propietarioId: string): Promise<AirtablePago[]> {
  const records = await fetchAllRecords("Pagos", {
    filterByFormula: `FIND("${propietarioId}", ARRAYJOIN({Propietario}))`,
  });
  return records.map(mapPago);
}

function mapPago(r: AirtableRecord): AirtablePago {
  const f = r.fields;
  return {
    id: r.id,
    concepto: f["Concepto"] || f["Descripción"] || f["Descripcion"] || "Pago",
    importe: Number(f["Importe"] || f["Monto"] || f["Cantidad"] || 0),
    estado: f["Estado"] || "Pendiente",
    fechaVencimiento: f["Fecha Vencimiento"] || f["Fecha de Vencimiento"] || f["Fecha Límite"] || "",
    fechaPago: f["Fecha Pago"] || f["Fecha de Pago"] || "",
    propiedadId: Array.isArray(f["Propiedad"]) ? f["Propiedad"][0] : f["Propiedad"],
    propiedadNombre: f["Propiedad (Nombre)"] || f["Nombre Propiedad"] || "",
    raw: f,
  };
}

// ─── Auditorías ───────────────────────────────────────────────────────────────
export interface AirtableAuditoria {
  id: string;
  titulo: string;
  tipo: string;
  estado: string;
  fechaProgramada?: string;
  fechaRealizacion?: string;
  propiedadId?: string;
  resultado?: string;
  raw: Record<string, any>;
}

export async function getAuditoriasByPropiedad(propiedadId: string): Promise<AirtableAuditoria[]> {
  const records = await fetchAllRecords("Auditorías", {
    filterByFormula: `FIND("${propiedadId}", ARRAYJOIN({Propiedad}))`,
  });
  return records.map(mapAuditoria);
}

function mapAuditoria(r: AirtableRecord): AirtableAuditoria {
  const f = r.fields;
  return {
    id: r.id,
    titulo: f["Título"] || f["Titulo"] || f["Nombre"] || `Auditoría ${r.id}`,
    tipo: f["Tipo"] || "",
    estado: f["Estado"] || "Programada",
    fechaProgramada: f["Fecha Programada"] || f["Fecha"] || "",
    fechaRealizacion: f["Fecha Realización"] || f["Fecha Realizacion"] || "",
    propiedadId: Array.isArray(f["Propiedad"]) ? f["Propiedad"][0] : f["Propiedad"],
    resultado: f["Resultado"] || f["Observaciones"] || "",
    raw: f,
  };
}

// ─── Rehabilitaciones ─────────────────────────────────────────────────────────
export interface AirtableRehabilitacion {
  id: string;
  titulo: string;
  tipo: string;
  estado: string;
  fechaInicio?: string;
  fechaFin?: string;
  presupuesto?: number;
  propiedadId?: string;
  raw: Record<string, any>;
}

export async function getRehabilitacionesByPropiedad(propiedadId: string): Promise<AirtableRehabilitacion[]> {
  const records = await fetchAllRecords("Rehabilitaciones", {
    filterByFormula: `FIND("${propiedadId}", ARRAYJOIN({Propiedad}))`,
  });
  return records.map(mapRehabilitacion);
}

function mapRehabilitacion(r: AirtableRecord): AirtableRehabilitacion {
  const f = r.fields;
  return {
    id: r.id,
    titulo: f["Título"] || f["Titulo"] || f["Nombre"] || `Rehabilitación ${r.id}`,
    tipo: f["Tipo"] || "",
    estado: f["Estado"] || "En curso",
    fechaInicio: f["Fecha Inicio"] || f["Fecha de Inicio"] || "",
    fechaFin: f["Fecha Fin"] || f["Fecha de Fin"] || f["Fecha Finalización"] || "",
    presupuesto: Number(f["Presupuesto"] || 0),
    propiedadId: Array.isArray(f["Propiedad"]) ? f["Propiedad"][0] : f["Propiedad"],
    raw: f,
  };
}

// ─── Municipios ───────────────────────────────────────────────────────────────
export interface AirtableMunicipio {
  id: string;
  nombre: string;
  provincia?: string;
  raw: Record<string, any>;
}

export async function getMunicipios(): Promise<AirtableMunicipio[]> {
  const records = await fetchAllRecords("Municipios");
  return records.map((r) => ({
    id: r.id,
    nombre: r.fields["Nombre"] || r.fields["Municipio"] || "",
    provincia: r.fields["Provincia"] || "",
    raw: r.fields,
  }));
}

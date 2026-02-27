import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { formatDate, getDocumentTypeLabel } from "@/lib/utils";
import {
  ArrowLeft,
  Calendar,
  Download,
  ExternalLink,
  FileCheck,
  FileText,
  Loader2,
  Plus,
  Search,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useLocation, useParams } from "wouter";
import DashboardLayout from "../components/DashboardLayout";

const DOCUMENT_TYPES = [
  { value: "contrato_propietario", label: "Contrato de Propietario" },
  { value: "contrato_alquiler", label: "Contrato de Alquiler" },
  { value: "informe_inspeccion", label: "Informe de Inspección" },
  { value: "informe_auditoria", label: "Informe de Auditoría" },
  { value: "documento_administrativo", label: "Documento Administrativo" },
  { value: "otro", label: "Otro" },
];

const TYPE_ICONS: Record<string, React.ElementType> = {
  contrato_propietario: FileCheck,
  contrato_alquiler: FileCheck,
  informe_inspeccion: FileText,
  informe_auditoria: FileText,
  documento_administrativo: FileText,
  otro: FileText,
};

export default function Documentos() {
  return (
    <DashboardLayout>
      <DocumentosContent />
    </DashboardLayout>
  );
}

function DocumentosContent() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const propiedadId = params.id;
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("todos");

  const { data, isLoading, refetch } = trpc.documentos.listByPropiedad.useQuery(
    { propiedadId },
    { enabled: !!propiedadId }
  );
  const { data: propiedadData } = trpc.propiedades.detail.useQuery(
    { id: propiedadId },
    { enabled: !!propiedadId }
  );

  const allDocs = [
    ...(data?.airtableDocs || []).map((d) => ({
      id: d.id,
      titulo: d.titulo,
      tipo: d.tipo,
      url: d.url,
      fechaCreacion: d.fechaCreacion,
      source: "airtable" as const,
    })),
    ...(data?.dbDocs || []).map((d) => ({
      id: String(d.id),
      titulo: d.title,
      tipo: d.type,
      url: d.s3Url || d.externalUrl || "",
      fechaCreacion: d.createdAt?.toString(),
      source: "local" as const,
    })),
  ];

  const filtered = allDocs.filter((doc) => {
    const matchSearch =
      !search ||
      doc.titulo.toLowerCase().includes(search.toLowerCase()) ||
      doc.tipo.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "todos" || doc.tipo === typeFilter;
    return matchSearch && matchType;
  });

  const grouped = DOCUMENT_TYPES.reduce(
    (acc, t) => {
      acc[t.value] = filtered.filter((d) => d.tipo === t.value || d.tipo.toLowerCase().includes(t.value.split("_")[0]));
      return acc;
    },
    {} as Record<string, typeof filtered>
  );
  const otherDocs = filtered.filter(
    (d) => !DOCUMENT_TYPES.some((t) => d.tipo === t.value || d.tipo.toLowerCase().includes(t.value.split("_")[0]))
  );

  const propiedad = propiedadData?.propiedad;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="sm" onClick={() => setLocation(`/propiedad/${propiedadId}`)} className="mt-0.5 shrink-0">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Volver
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-foreground">Documentos</h1>
          {propiedad && (
            <p className="text-sm text-muted-foreground mt-1 truncate">{propiedad.direccion}</p>
          )}
        </div>
        <UploadDocumentDialog propiedadId={propiedadId} onSuccess={() => refetch()} />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar documentos..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue placeholder="Tipo de documento" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los tipos</SelectItem>
            {DOCUMENT_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Document list */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <FileText className="h-7 w-7 text-muted-foreground" />
          </div>
          <h3 className="text-base font-semibold mb-2">Sin documentos</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            {search ? `No se encontraron documentos para "${search}".` : "No hay documentos disponibles para esta propiedad."}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {typeFilter === "todos" ? (
            <>
              {DOCUMENT_TYPES.map((t) => {
                const docs = grouped[t.value] || [];
                if (docs.length === 0) return null;
                return (
                  <DocumentGroup key={t.value} title={t.label} docs={docs} />
                );
              })}
              {otherDocs.length > 0 && (
                <DocumentGroup title="Otros Documentos" docs={otherDocs} />
              )}
            </>
          ) : (
            <div className="space-y-2">
              {filtered.map((doc) => (
                <DocumentRow key={doc.id} doc={doc} />
              ))}
            </div>
          )}
        </div>
      )}

      {!isLoading && (
        <p className="text-xs text-muted-foreground text-center">
          {filtered.length} documento{filtered.length !== 1 ? "s" : ""} encontrado{filtered.length !== 1 ? "s" : ""}
        </p>
      )}
    </div>
  );
}

function DocumentGroup({ title, docs }: { title: string; docs: any[] }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2 flex items-center gap-2">
        <div className="h-px flex-1 bg-border" />
        {title} ({docs.length})
        <div className="h-px flex-1 bg-border" />
      </h3>
      <div className="space-y-2">
        {docs.map((doc) => (
          <DocumentRow key={doc.id} doc={doc} />
        ))}
      </div>
    </div>
  );
}

function DocumentRow({ doc }: { doc: any }) {
  const Icon = TYPE_ICONS[doc.tipo] || FileText;
  const typeLabel = getDocumentTypeLabel(doc.tipo) || doc.tipo;

  return (
    <Card className="reg-card hover:shadow-sm transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-primary/8 flex items-center justify-center shrink-0">
            <Icon className="h-5 w-5 text-primary/70" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{doc.titulo}</p>
            <div className="flex items-center gap-3 mt-1">
              <Badge variant="secondary" className="text-xs">{typeLabel}</Badge>
              {doc.fechaCreacion && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {formatDate(doc.fechaCreacion)}
                </span>
              )}
              {doc.source === "local" && (
                <Badge variant="outline" className="text-xs text-emerald-600 border-emerald-200">Subido</Badge>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {doc.url && (
              <>
                <a href={doc.url} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Ver
                  </Button>
                </a>
                <a href={doc.url} download={doc.titulo} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="default" className="h-8 text-xs gap-1.5">
                    <Download className="h-3.5 w-3.5" />
                    Descargar
                  </Button>
                </a>
              </>
            )}
            {!doc.url && (
              <span className="text-xs text-muted-foreground italic">Sin archivo</span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function UploadDocumentDialog({
  propiedadId,
  onSuccess,
}: {
  propiedadId: string;
  onSuccess: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadMutation = trpc.documentos.upload.useMutation({
    onSuccess: () => {
      toast.success("Documento subido correctamente");
      setOpen(false);
      setTitle("");
      setType("");
      setFile(null);
      onSuccess();
    },
    onError: (err) => {
      toast.error(`Error al subir el documento: ${err.message}`);
    },
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !title || !type) {
      toast.error("Complete todos los campos y seleccione un archivo.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(",")[1];
      uploadMutation.mutate({
        propiedadId,
        type: type as any,
        title,
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        base64Data: base64,
      });
    };
    reader.readAsDataURL(file);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="shrink-0">
          <Upload className="h-4 w-4 mr-1.5" />
          Subir documento
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-primary" />
            Subir Nuevo Documento
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="doc-title">Título del documento *</Label>
            <Input
              id="doc-title"
              placeholder="Ej: Contrato de arrendamiento 2024"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="doc-type">Tipo de documento *</Label>
            <Select value={type} onValueChange={setType} required>
              <SelectTrigger id="doc-type">
                <SelectValue placeholder="Seleccionar tipo..." />
              </SelectTrigger>
              <SelectContent>
                {DOCUMENT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="doc-file">Archivo (PDF, Word, imagen) *</Label>
            <div
              className="border-2 border-dashed border-border rounded-lg p-4 text-center cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              {file ? (
                <div className="flex items-center justify-center gap-2 text-sm">
                  <FileCheck className="h-4 w-4 text-emerald-600" />
                  <span className="font-medium text-foreground truncate max-w-xs">{file.name}</span>
                  <span className="text-muted-foreground">({(file.size / 1024).toFixed(0)} KB)</span>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground/50" />
                  <p>Haga clic para seleccionar un archivo</p>
                  <p className="text-xs mt-1">PDF, Word, imágenes (máx. 10 MB)</p>
                </div>
              )}
              <input
                ref={fileRef}
                id="doc-file"
                type="file"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.xlsx,.xls"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1" disabled={uploadMutation.isPending}>
              {uploadMutation.isPending ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Subiendo...</>
              ) : (
                <><Upload className="h-4 w-4 mr-2" />Subir</>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

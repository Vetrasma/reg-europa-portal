import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useLocation, useParams } from "wouter";
import DashboardLayout from "../components/DashboardLayout";

const TIPOS_INCIDENCIA = [
  "Avería eléctrica",
  "Avería fontanería",
  "Avería climatización",
  "Daños estructurales",
  "Problemas con inquilino",
  "Mantenimiento preventivo",
  "Limpieza",
  "Seguridad",
  "Documentación",
  "Otro",
];

export default function ReportarIncidencia() {
  return (
    <DashboardLayout>
      <ReportarIncidenciaContent />
    </DashboardLayout>
  );
}

function ReportarIncidenciaContent() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const propiedadId = params.id;

  const [tipo, setTipo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [prioridad, setPrioridad] = useState<"Alta" | "Media" | "Baja">("Media");
  const [fecha, setFecha] = useState(() => new Date().toISOString().split("T")[0]);
  const [photos, setPhotos] = useState<{ file: File; preview: string }[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: propiedadData } = trpc.propiedades.detail.useQuery(
    { id: propiedadId },
    { enabled: !!propiedadId }
  );

  const createMutation = trpc.incidencias.create.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      toast.success("Incidencia reportada correctamente. El equipo de R.E.G. Europa ha sido notificado.");
    },
    onError: (err) => {
      toast.error(`Error al reportar la incidencia: ${err.message}`);
    },
  });

  const propiedad = propiedadData?.propiedad;

  function handleAddPhotos(files: FileList | null) {
    if (!files) return;
    const newPhotos = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, 5 - photos.length)
      .map((file) => ({
        file,
        preview: URL.createObjectURL(file),
      }));
    setPhotos((prev) => [...prev, ...newPhotos]);
  }

  function removePhoto(index: number) {
    setPhotos((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!tipo || !descripcion) {
      toast.error("Complete el tipo y la descripción de la incidencia.");
      return;
    }

    // Convert photos to base64
    const photoBase64List = await Promise.all(
      photos.map(
        ({ file }) =>
          new Promise<{ base64Data: string; filename: string; mimeType: string }>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => {
              const base64 = (reader.result as string).split(",")[1];
              resolve({ base64Data: base64, filename: file.name, mimeType: file.type });
            };
            reader.readAsDataURL(file);
          })
      )
    );

    createMutation.mutate({
      tipo,
      descripcion,
      prioridad,
      propiedadId,
      fecha,
      photoBase64List: photoBase64List.length > 0 ? photoBase64List : undefined,
    });
  }

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center">
        <div className="h-20 w-20 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="h-10 w-10 text-emerald-600" />
        </div>
        <h2 className="text-xl font-bold text-foreground mb-2">Incidencia Reportada</h2>
        <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
          Su incidencia ha sido registrada correctamente en el sistema de R.E.G. Europa. El equipo interno ha sido notificado y se pondrá en contacto con usted a la brevedad.
        </p>
        <div className="flex gap-3 justify-center">
          <Button variant="outline" onClick={() => setLocation(`/propiedad/${propiedadId}`)}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Ver propiedad
          </Button>
          <Button onClick={() => {
            setSubmitted(false);
            setTipo("");
            setDescripcion("");
            setPrioridad("Media");
            setPhotos([]);
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Reportar otra
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="sm" onClick={() => setLocation(`/propiedad/${propiedadId}`)} className="mt-0.5 shrink-0">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Volver
        </Button>
        <div>
          <h1 className="text-xl font-bold text-foreground">Reportar Incidencia</h1>
          {propiedad && (
            <p className="text-sm text-muted-foreground mt-1 truncate">{propiedad.direccion}</p>
          )}
        </div>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <AlertTriangle className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-sm text-blue-800">
          <p className="font-semibold mb-0.5">Información importante</p>
          <p className="text-blue-700">
            Al enviar este formulario, se creará un registro en el sistema y el equipo de R.E.G. Europa será notificado automáticamente. Para emergencias urgentes, contacte directamente con el equipo.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Propiedad (read-only) */}
        <Card className="reg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Propiedad Asociada</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
              <div className="h-8 w-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {propiedad?.direccion || "Cargando..."}
                </p>
                <p className="text-xs text-muted-foreground">{propiedad?.idLegible || propiedadId}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Form fields */}
        <Card className="reg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Detalles de la Incidencia</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Tipo */}
            <div className="space-y-1.5">
              <Label htmlFor="tipo">Tipo de incidencia *</Label>
              <Select value={tipo} onValueChange={setTipo} required>
                <SelectTrigger id="tipo">
                  <SelectValue placeholder="Seleccionar tipo..." />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_INCIDENCIA.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Prioridad */}
            <div className="space-y-1.5">
              <Label>Prioridad *</Label>
              <div className="flex gap-2">
                {(["Alta", "Media", "Baja"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPrioridad(p)}
                    className={`flex-1 py-2 px-3 rounded-md border text-sm font-medium transition-colors ${
                      prioridad === p
                        ? p === "Alta"
                          ? "bg-red-50 border-red-400 text-red-700"
                          : p === "Media"
                          ? "bg-amber-50 border-amber-400 text-amber-700"
                          : "bg-blue-50 border-blue-400 text-blue-700"
                        : "bg-background border-border text-muted-foreground hover:border-primary/50"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Fecha */}
            <div className="space-y-1.5">
              <Label htmlFor="fecha">Fecha *</Label>
              <Input
                id="fecha"
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                required
              />
            </div>

            {/* Descripción */}
            <div className="space-y-1.5">
              <Label htmlFor="descripcion">Descripción detallada *</Label>
              <Textarea
                id="descripcion"
                placeholder="Describa la incidencia con el mayor detalle posible: qué ocurrió, cuándo lo detectó, qué elementos están afectados..."
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                rows={5}
                required
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground text-right">{descripcion.length} caracteres</p>
            </div>
          </CardContent>
        </Card>

        {/* Photos */}
        <Card className="reg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Camera className="h-4 w-4 text-primary" />
              Fotografías (opcional)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Adjunte hasta 5 fotografías que documenten la incidencia. Serán almacenadas de forma segura.
            </p>
            {photos.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {photos.map((photo, i) => (
                  <div key={i} className="relative group aspect-square">
                    <img
                      src={photo.preview}
                      alt={`Foto ${i + 1}`}
                      className="w-full h-full object-cover rounded-lg border border-border"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-destructive text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {photos.length < 5 && (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="aspect-square border-2 border-dashed border-border rounded-lg flex items-center justify-center hover:border-primary/50 transition-colors"
                  >
                    <Plus className="h-5 w-5 text-muted-foreground" />
                  </button>
                )}
              </div>
            )}
            {photos.length === 0 && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary/50 transition-colors"
              >
                <Camera className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">Haga clic para añadir fotografías</p>
                <p className="text-xs text-muted-foreground mt-1">JPG, PNG (máx. 5 fotos)</p>
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleAddPhotos(e.target.files)}
            />
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => setLocation(`/propiedad/${propiedadId}`)}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            className="flex-1"
            disabled={createMutation.isPending || !tipo || !descripcion}
          >
            {createMutation.isPending ? (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Enviando...</>
            ) : (
              <><AlertTriangle className="h-4 w-4 mr-2" />Reportar Incidencia</>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { formatDateTime } from "@/lib/utils";
import {
  CheckCircle2,
  Link2,
  Loader2,
  Settings,
  Shield,
  User,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import DashboardLayout from "../components/DashboardLayout";

export default function AdminConfiguracion() {
  return (
    <DashboardLayout>
      <AdminConfiguracionContent />
    </DashboardLayout>
  );
}

function AdminConfiguracionContent() {
  const { data: users = [], isLoading: usersLoading } = trpc.admin.allUsers.useQuery();
  const { data: propietarios = [], isLoading: propietariosLoading } = trpc.admin.allPropietarios.useQuery();
  const [linkingUser, setLinkingUser] = useState<any | null>(null);
  const [selectedPropietarioId, setSelectedPropietarioId] = useState("");

  const linkMutation = trpc.admin.linkUserToPropietario.useMutation({
    onSuccess: () => {
      toast.success("Usuario vinculado correctamente al propietario de Airtable.");
      setLinkingUser(null);
      setSelectedPropietarioId("");
    },
    onError: (err) => {
      toast.error(`Error al vincular: ${err.message}`);
    },
  });

  function handleLink() {
    if (!linkingUser || !selectedPropietarioId) return;
    linkMutation.mutate({ userId: linkingUser.id, airtablePropietarioId: selectedPropietarioId });
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Shield className="h-5 w-5 text-amber-500" />
          <span className="text-xs font-semibold text-amber-600 uppercase tracking-wide">Vista Administrador</span>
        </div>
        <h1 className="text-2xl font-bold text-foreground">Configuración</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Gestione la vinculación entre usuarios del portal y propietarios de Airtable.
        </p>
      </div>

      {/* Airtable connection status */}
      <Card className="reg-card border-emerald-200 bg-emerald-50/50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-emerald-800">Conexión Airtable</p>
              <p className="text-xs text-emerald-700 mt-0.5">
                {propietarios.length > 0
                  ? `Conectado correctamente. ${propietarios.length} propietarios encontrados en Airtable.`
                  : "Configure las credenciales de Airtable en los secretos del proyecto."}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* User-Propietario linking */}
      <Card className="reg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            Usuarios del Portal ({users.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {usersLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
            </div>
          ) : users.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No hay usuarios registrados.</p>
          ) : (
            <div className="space-y-2">
              {users.map((user) => {
                const linkedPropietario = propietarios.find((p) => p.id === user.airtablePropietarioId);
                return (
                  <div key={user.id} className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border bg-background">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <User className="h-4 w-4 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{user.name || "Sin nombre"}</p>
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {user.role === "admin" && (
                        <Badge variant="outline" className="text-amber-600 border-amber-300 text-xs">Admin</Badge>
                      )}
                      {linkedPropietario ? (
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <span className="text-xs text-emerald-700 font-medium">{linkedPropietario.nombre}</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs px-2"
                            onClick={() => { setLinkingUser(user); setSelectedPropietarioId(user.airtablePropietarioId || ""); }}
                          >
                            Cambiar
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs gap-1.5"
                          onClick={() => { setLinkingUser(user); setSelectedPropietarioId(""); }}
                          disabled={propietariosLoading}
                        >
                          <Link2 className="h-3.5 w-3.5" />
                          Vincular
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Airtable propietarios list */}
      <Card className="reg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Settings className="h-4 w-4 text-primary" />
            Propietarios en Airtable ({propietarios.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {propietariosLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}
            </div>
          ) : propietarios.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No se encontraron propietarios en Airtable. Verifique las credenciales.
            </p>
          ) : (
            <div className="space-y-1">
              {propietarios.map((p) => {
                const linkedUser = users.find((u) => u.airtablePropietarioId === p.id);
                return (
                  <div key={p.id} className="flex items-center justify-between gap-3 p-2.5 rounded-md hover:bg-muted transition-colors">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{p.nombre}</p>
                      <p className="text-xs text-muted-foreground">{p.email || "Sin email"} · {p.nif || "Sin NIF"}</p>
                    </div>
                    {linkedUser ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-xs text-emerald-700">{linkedUser.name}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground shrink-0">Sin vincular</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Link dialog */}
      <Dialog open={!!linkingUser} onOpenChange={(open) => { if (!open) { setLinkingUser(null); setSelectedPropietarioId(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-primary" />
              Vincular Usuario a Propietario
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground">Usuario</p>
              <p className="text-sm font-semibold">{linkingUser?.name}</p>
              <p className="text-xs text-muted-foreground">{linkingUser?.email}</p>
            </div>
            <div className="space-y-1.5">
              <Label>Propietario en Airtable</Label>
              <Select value={selectedPropietarioId} onValueChange={setSelectedPropietarioId}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar propietario..." />
                </SelectTrigger>
                <SelectContent>
                  {propietarios.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nombre} {p.email ? `(${p.email})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => { setLinkingUser(null); setSelectedPropietarioId(""); }}>
                Cancelar
              </Button>
              <Button
                className="flex-1"
                onClick={handleLink}
                disabled={!selectedPropietarioId || linkMutation.isPending}
              >
                {linkMutation.isPending ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Vinculando...</>
                ) : (
                  <><Link2 className="h-4 w-4 mr-2" />Vincular</>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

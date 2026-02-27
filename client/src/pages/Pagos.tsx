import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { formatCurrency, formatDate, getPaymentClass } from "@/lib/utils";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { PagosExportButton } from "./PagosExport";

export default function Pagos() {
  return (
    <DashboardLayout>
      <PagosContent />
    </DashboardLayout>
  );
}

function PagosContent() {
  const { data: pagos = [], isLoading } = trpc.pagos.listAll.useQuery();

  const pagados = pagos.filter((p) => {
    const s = p.estado.toLowerCase();
    return s.includes("pagado") || s.includes("cobrado") || s.includes("completado");
  });
  const pendientes = pagos.filter((p) => {
    const s = p.estado.toLowerCase();
    return !s.includes("pagado") && !s.includes("cobrado") && !s.includes("completado") && !s.includes("retrasado") && !s.includes("vencido") && !s.includes("impagado");
  });
  const retrasados = pagos.filter((p) => {
    const s = p.estado.toLowerCase();
    return s.includes("retrasado") || s.includes("vencido") || s.includes("impagado");
  });

  const totalPagado = pagados.reduce((sum, p) => sum + p.importe, 0);
  const totalPendiente = pendientes.reduce((sum, p) => sum + p.importe, 0);
  const totalRetrasado = retrasados.reduce((sum, p) => sum + p.importe, 0);

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Pagos</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Resumen de todos los pagos asociados a sus propiedades.
          </p>
        </div>
        <PagosExportButton />
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard
          icon={CheckCircle2}
          label="Total Pagado"
          count={pagados.length}
          amount={totalPagado}
          color="green"
          isLoading={isLoading}
        />
        <SummaryCard
          icon={Clock}
          label="Pendiente de Pago"
          count={pendientes.length}
          amount={totalPendiente}
          color="amber"
          isLoading={isLoading}
        />
        <SummaryCard
          icon={AlertCircle}
          label="Pagos Retrasados"
          count={retrasados.length}
          amount={totalRetrasado}
          color="red"
          isLoading={isLoading}
        />
      </div>

      {/* Tabs */}
      <Tabs defaultValue={retrasados.length > 0 ? "retrasados" : "pendientes"} className="w-full">
        <TabsList className="grid w-full grid-cols-3 h-10">
          <TabsTrigger value="pendientes" className="text-xs">
            Pendientes
            {pendientes.length > 0 && (
              <span className="ml-1.5 h-5 min-w-5 px-1 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold flex items-center justify-center">
                {pendientes.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="retrasados" className="text-xs">
            Retrasados
            {retrasados.length > 0 && (
              <span className="ml-1.5 h-5 min-w-5 px-1 rounded-full bg-red-100 text-red-700 text-[10px] font-bold flex items-center justify-center">
                {retrasados.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="pagados" className="text-xs">
            Pagados
            {pagados.length > 0 && (
              <span className="ml-1.5 h-5 min-w-5 px-1 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold flex items-center justify-center">
                {pagados.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pendientes" className="mt-4">
          {isLoading ? (
            <PaymentListSkeleton />
          ) : pendientes.length === 0 ? (
            <EmptyPayments icon={Clock} message="No tiene pagos pendientes." color="amber" />
          ) : (
            <div className="space-y-2">
              {pendientes.map((pago) => (
                <PaymentRow key={pago.id} pago={pago} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="retrasados" className="mt-4">
          {isLoading ? (
            <PaymentListSkeleton />
          ) : retrasados.length === 0 ? (
            <EmptyPayments icon={CheckCircle2} message="No tiene pagos retrasados. ¡Excelente!" color="green" />
          ) : (
            <div className="space-y-2">
              {retrasados.map((pago) => (
                <PaymentRow key={pago.id} pago={pago} urgent />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="pagados" className="mt-4">
          {isLoading ? (
            <PaymentListSkeleton />
          ) : pagados.length === 0 ? (
            <EmptyPayments icon={CreditCard} message="No hay pagos completados registrados." color="gray" />
          ) : (
            <div className="space-y-2">
              {pagados.map((pago) => (
                <PaymentRow key={pago.id} pago={pago} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  count,
  amount,
  color,
  isLoading,
}: {
  icon: React.ElementType;
  label: string;
  count: number;
  amount: number;
  color: "green" | "amber" | "red" | "gray";
  isLoading: boolean;
}) {
  const colorMap = {
    green: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-100" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-100" },
    red: { bg: "bg-red-50", text: "text-red-600", border: "border-red-100" },
    gray: { bg: "bg-gray-50", text: "text-gray-500", border: "border-gray-100" },
  };
  const c = colorMap[color];
  return (
    <Card className={`reg-card border ${c.border}`}>
      <CardContent className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${c.bg}`}>
            <Icon className={`h-5 w-5 ${c.text}`} />
          </div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
        </div>
        {isLoading ? (
          <div className="space-y-1">
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-4 w-16" />
          </div>
        ) : (
          <>
            <p className={`text-xl font-bold ${c.text}`}>{formatCurrency(amount)}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{count} pago{count !== 1 ? "s" : ""}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function PaymentRow({ pago, urgent }: { pago: any; urgent?: boolean }) {
  const paymentClass = getPaymentClass(pago.estado);
  return (
    <Card className={`reg-card ${urgent ? "border-red-200 bg-red-50/30" : ""}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground truncate">{pago.concepto}</p>
            {pago.propiedadNombre && (
              <p className="text-xs text-muted-foreground mt-0.5 truncate">{pago.propiedadNombre}</p>
            )}
            <div className="flex items-center gap-4 mt-1.5 text-xs text-muted-foreground flex-wrap">
              {pago.fechaVencimiento && (
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Vence: {formatDate(pago.fechaVencimiento)}
                </span>
              )}
              {pago.fechaPago && (
                <span className="flex items-center gap-1 text-emerald-600">
                  <CheckCircle2 className="h-3 w-3" />
                  Pagado: {formatDate(pago.fechaPago)}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <span className="text-lg font-bold text-foreground">{formatCurrency(pago.importe)}</span>
            <span className={`status-badge ${paymentClass}`}>{pago.estado}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyPayments({
  icon: Icon,
  message,
  color,
}: {
  icon: React.ElementType;
  message: string;
  color: "green" | "amber" | "red" | "gray";
}) {
  const colorMap = {
    green: "text-emerald-600 bg-emerald-50",
    amber: "text-amber-600 bg-amber-50",
    red: "text-red-600 bg-red-50",
    gray: "text-gray-500 bg-gray-50",
  };
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className={`h-14 w-14 rounded-2xl flex items-center justify-center mb-4 ${colorMap[color]}`}>
        <Icon className="h-7 w-7" />
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

function PaymentListSkeleton() {
  return (
    <div className="space-y-2">
      {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}
    </div>
  );
}

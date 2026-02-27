import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function PagosExportButton() {
  const [isLoading, setIsLoading] = useState(false);
  const exportPDF = trpc.pagos.exportPDF.useQuery(undefined, { enabled: false });

  const handleExport = async () => {
    setIsLoading(true);
    try {
      const result = await exportPDF.refetch();
      if (result.data) {
        const { filename, base64 } = result.data;
        const binaryString = atob(base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: "application/pdf" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success("PDF descargado correctamente");
      }
    } catch (error: any) {
      toast.error(error.message || "Error al descargar el PDF");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      onClick={handleExport}
      disabled={isLoading}
      variant="outline"
      className="gap-2"
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Download className="h-4 w-4" />
      )}
      Descargar Resumen PDF
    </Button>
  );
}

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import AdminConfiguracion from "./pages/AdminConfiguracion";
import AdminPropiedades from "./pages/AdminPropiedades";
import Documentos from "./pages/Documentos";
import Home from "./pages/Home";
import Incidencias from "./pages/Incidencias";
import Notificaciones from "./pages/Notificaciones";
import Pagos from "./pages/Pagos";
import PropiedadDetalle from "./pages/PropiedadDetalle";
import ReportarIncidencia from "./pages/ReportarIncidencia";

function Router() {
  return (
    <Switch>
      {/* Main dashboard */}
      <Route path="/" component={Home} />

      {/* Property routes */}
      <Route path="/propiedad/:id" component={PropiedadDetalle} />
      <Route path="/propiedad/:id/documentos" component={Documentos} />
      <Route path="/propiedad/:id/reportar-incidencia" component={ReportarIncidencia} />

      {/* Owner routes */}
      <Route path="/pagos" component={Pagos} />
      <Route path="/incidencias" component={Incidencias} />
      <Route path="/notificaciones" component={Notificaciones} />

      {/* Admin routes */}
      <Route path="/admin/propiedades" component={AdminPropiedades} />
      <Route path="/admin/configuracion" component={AdminConfiguracion} />

      {/* Fallback */}
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster richColors position="top-right" />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;

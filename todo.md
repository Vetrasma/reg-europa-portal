# Portal de Propietarios – R.E.G. Europa — TODO

## Phase 1: Foundation
- [x] Institutional design system (CSS variables, typography, color palette)
- [x] Database schema: properties, documents, incidents, payments, notifications, airtable_sync
- [x] DB migration pushed

## Phase 2: Server / API
- [x] Airtable service layer (fetch & sync all tables)
- [x] tRPC router: properties (list, detail, status history)
- [x] tRPC router: documents (list, upload, download URL)
- [x] tRPC router: incidents (list, create with photos)
- [x] tRPC router: payments (list by property/owner)
- [x] tRPC router: notifications (list, mark read)
- [x] tRPC router: admin (all properties, all owners)
- [x] Email notification helper (owner alerts)
- [x] S3 upload endpoint for documents and incident photos

## Phase 3: Core UI
- [x] Institutional DashboardLayout with sidebar navigation
- [x] Authentication flow (login page, protected routes)
- [x] Mis Propiedades main dashboard (property cards)
- [x] Role-based navigation (owner vs admin)

## Phase 4: Property & Documents
- [x] Detalles de Propiedad screen (full info, history, tenant, audits)
- [x] Documentos screen (list, download PDF, preview)
- [x] S3 document upload (admin)

## Phase 5: Incidents & Payments
- [x] Reportar Incidencia form (type, description, photos, priority)
- [x] Photo upload to S3 for incidents
- [x] Pagos screen (completed, pending, overdue)

## Phase 6: Notifications & Admin
- [x] Notificaciones panel (status changes, incidents, documents, payments, audits)
- [x] Admin view: all properties across all owners
- [x] Admin view: user-propietario linking configuration

## Phase 7: Finalization
- [x] Airtable API key secrets configured
- [x] Automated email notifications wired
- [x] Vitest tests written (15 tests passing)
- [x] Checkpoint saved and delivered


## Phase 8: PDF Export
- [x] Server endpoint to generate PDF payment summary
- [x] Client button to download PDF in Pagos screen
- [x] PDF includes owner info, property list, payment summary, and detailed table
- [x] Test PDF generation

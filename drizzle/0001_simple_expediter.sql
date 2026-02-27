CREATE TABLE `airtable_sync_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`table` varchar(64) NOT NULL,
	`lastSyncedAt` timestamp NOT NULL DEFAULT (now()),
	`recordCount` int DEFAULT 0,
	`status` enum('success','error') DEFAULT 'success',
	`errorMessage` text,
	CONSTRAINT `airtable_sync_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `documents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`airtablePropertyId` varchar(64),
	`airtableDocumentoId` varchar(64),
	`uploadedByUserId` int,
	`type` enum('contrato_propietario','contrato_alquiler','informe_inspeccion','informe_auditoria','documento_administrativo','otro') NOT NULL,
	`title` varchar(255) NOT NULL,
	`s3Key` varchar(512),
	`s3Url` text,
	`filename` varchar(255),
	`mimeType` varchar(100),
	`sizeBytes` bigint,
	`externalUrl` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `documents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `incident_photos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`airtableIncidenciaId` varchar(64) NOT NULL,
	`uploadedByUserId` int NOT NULL,
	`s3Key` varchar(512) NOT NULL,
	`s3Url` text NOT NULL,
	`filename` varchar(255),
	`mimeType` varchar(100),
	`sizeBytes` bigint,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `incident_photos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` enum('estado_propiedad','incidencia_nueva','incidencia_actualizada','documento_nuevo','pago_pendiente','pago_retrasado','auditoria_programada') NOT NULL,
	`title` varchar(255) NOT NULL,
	`message` text NOT NULL,
	`airtablePropertyId` varchar(64),
	`airtableIncidenciaId` varchar(64),
	`airtableDocumentoId` varchar(64),
	`read` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `airtablePropietarioId` varchar(64);
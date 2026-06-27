CREATE TABLE `ai_models` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(128) NOT NULL,
	`provider` varchar(64) NOT NULL,
	`apiEndpoint` varchar(512),
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `ai_models_id` PRIMARY KEY(`id`),
	CONSTRAINT `ai_models_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `approved_generations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`generationId` int NOT NULL,
	`qaReviewId` int NOT NULL,
	`imageUrl` varchar(512) NOT NULL,
	`imageFileKey` varchar(256) NOT NULL,
	`exportedFormats` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `approved_generations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `design_styles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(64) NOT NULL,
	`description` text,
	`basePrompt` text NOT NULL,
	`subjectAdapterTemplate` text NOT NULL,
	`previewImageUrl` varchar(512),
	`textFieldsConfig` json NOT NULL,
	`aspectRatioOptions` json NOT NULL,
	`colorPalette` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `design_styles_id` PRIMARY KEY(`id`),
	CONSTRAINT `design_styles_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `generations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`userId` int NOT NULL,
	`aiModelId` int NOT NULL,
	`promptGenerated` text NOT NULL,
	`imageUrl` varchar(512),
	`imageFileKey` varchar(256),
	`status` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`errorMessage` text,
	`variantNumber` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `generations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `photo_uploads` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`userId` int NOT NULL,
	`fileKey` varchar(256) NOT NULL,
	`fileUrl` varchar(512) NOT NULL,
	`fileName` varchar(256),
	`mimeType` varchar(64),
	`fileSize` int,
	`position` int NOT NULL,
	`cropData` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `photo_uploads_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`designStyleId` int NOT NULL,
	`title` varchar(256) NOT NULL,
	`description` text,
	`status` enum('draft','in_progress','review','approved','archived') NOT NULL DEFAULT 'draft',
	`version` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `projects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `qa_reviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`generationId` int NOT NULL,
	`projectId` int NOT NULL,
	`userId` int NOT NULL,
	`subjectLikeness` int,
	`styleFidelity` int,
	`copyQuality` int,
	`composition` int,
	`novelty` int,
	`averageScore` decimal(3,2),
	`approved` boolean NOT NULL DEFAULT false,
	`notes` text,
	`revisionNotes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `qa_reviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `revision_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`userId` int NOT NULL,
	`changeType` varchar(64) NOT NULL,
	`changeDescription` text,
	`changeData` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `revision_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `text_customizations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`fieldName` varchar(128) NOT NULL,
	`fieldValue` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `text_customizations_id` PRIMARY KEY(`id`)
);

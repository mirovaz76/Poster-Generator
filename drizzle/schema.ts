import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, decimal, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Design Styles Table - Stores the 10 design systems from the PDF
 */
export const designStyles = mysqlTable("design_styles", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 64 }).notNull().unique(), // e.g., "Anti-Design", "Frutiger Aero", etc.
  description: text("description"),
  basePrompt: text("basePrompt").notNull(), // The locked base prompt for this style
  subjectAdapterTemplate: text("subjectAdapterTemplate").notNull(), // Template for adapting subjects
  previewImageUrl: varchar("previewImageUrl", { length: 512 }), // URL to preview image
  textFieldsConfig: json("textFieldsConfig").notNull(), // JSON config for editable text fields
  aspectRatioOptions: json("aspectRatioOptions").notNull(), // e.g., ["4:5", "1:1", "16:9"]
  colorPalette: json("colorPalette"), // Optional color palette for the style
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DesignStyle = typeof designStyles.$inferSelect;
export type InsertDesignStyle = typeof designStyles.$inferInsert;

/**
 * Projects Table - User's poster projects
 */
export const projects = mysqlTable("projects", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(), // Foreign key to users
  designStyleId: int("designStyleId").notNull(), // Foreign key to designStyles
  title: varchar("title", { length: 256 }).notNull(),
  description: text("description"),
  status: mysqlEnum("status", ["draft", "in_progress", "review", "approved", "archived"]).default("draft").notNull(),
  version: int("version").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

/**
 * Photo Uploads Table - User-uploaded photos for projects
 */
export const photoUploads = mysqlTable("photo_uploads", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(), // Foreign key to projects
  userId: int("userId").notNull(), // Foreign key to users
  fileKey: varchar("fileKey", { length: 256 }).notNull(), // S3 file key
  fileUrl: varchar("fileUrl", { length: 512 }).notNull(), // S3 file URL
  fileName: varchar("fileName", { length: 256 }),
  mimeType: varchar("mimeType", { length: 64 }),
  fileSize: int("fileSize"), // File size in bytes
  position: int("position").notNull(), // Position order (1, 2, or 3)
  cropData: json("cropData"), // JSON with crop coordinates and scale
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PhotoUpload = typeof photoUploads.$inferSelect;
export type InsertPhotoUpload = typeof photoUploads.$inferInsert;

/**
 * Text Customizations Table - User's custom text for each project
 */
export const textCustomizations = mysqlTable("text_customizations", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(), // Foreign key to projects
  fieldName: varchar("fieldName", { length: 128 }).notNull(), // e.g., "headline", "subtitle", "label1"
  fieldValue: text("fieldValue").notNull(), // The custom text
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type TextCustomization = typeof textCustomizations.$inferSelect;
export type InsertTextCustomization = typeof textCustomizations.$inferInsert;

/**
 * AI Models Table - Available AI models for generation
 */
export const aiModels = mysqlTable("ai_models", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 128 }).notNull().unique(), // e.g., "DALL-E 3", "Stable Diffusion 3"
  provider: varchar("provider", { length: 64 }).notNull(), // e.g., "openai", "stability"
  apiEndpoint: varchar("apiEndpoint", { length: 512 }),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AiModel = typeof aiModels.$inferSelect;
export type InsertAiModel = typeof aiModels.$inferInsert;

/**
 * Generations Table - Records of image generations
 */
export const generations = mysqlTable("generations", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(), // Foreign key to projects
  userId: int("userId").notNull(), // Foreign key to users
  aiModelId: int("aiModelId").notNull(), // Foreign key to aiModels
  promptGenerated: text("promptGenerated").notNull(), // The full prompt sent to AI
  imageUrl: varchar("imageUrl", { length: 512 }), // URL to generated image
  imageFileKey: varchar("imageFileKey", { length: 256 }), // S3 file key
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  errorMessage: text("errorMessage"), // If generation failed
  variantNumber: int("variantNumber").notNull(), // 1-4 for controlled variants
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Generation = typeof generations.$inferSelect;
export type InsertGeneration = typeof generations.$inferInsert;

/**
 * QA Reviews Table - Quality assurance reviews for generated images
 */
export const qaReviews = mysqlTable("qa_reviews", {
  id: int("id").autoincrement().primaryKey(),
  generationId: int("generationId").notNull(), // Foreign key to generations
  projectId: int("projectId").notNull(), // Foreign key to projects
  userId: int("userId").notNull(), // Foreign key to users (reviewer)
  subjectLikeness: int("subjectLikeness"), // Score 1-5
  styleFidelity: int("styleFidelity"), // Score 1-5
  copyQuality: int("copyQuality"), // Score 1-5
  composition: int("composition"), // Score 1-5
  novelty: int("novelty"), // Score 1-5
  averageScore: decimal("averageScore", { precision: 3, scale: 2 }), // Auto-calculated average
  approved: boolean("approved").default(false).notNull(),
  notes: text("notes"), // Reviewer notes
  revisionNotes: text("revisionNotes"), // Notes for next iteration
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type QaReview = typeof qaReviews.$inferSelect;
export type InsertQaReview = typeof qaReviews.$inferInsert;

/**
 * Approved Generations Table - Final approved images linked to projects
 */
export const approvedGenerations = mysqlTable("approved_generations", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(), // Foreign key to projects
  generationId: int("generationId").notNull(), // Foreign key to generations
  qaReviewId: int("qaReviewId").notNull(), // Foreign key to qaReviews
  imageUrl: varchar("imageUrl", { length: 512 }).notNull(), // Final image URL
  imageFileKey: varchar("imageFileKey", { length: 256 }).notNull(), // S3 file key
  exportedFormats: json("exportedFormats"), // JSON with exported format URLs
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ApprovedGeneration = typeof approvedGenerations.$inferSelect;
export type InsertApprovedGeneration = typeof approvedGenerations.$inferInsert;

/**
 * Revision History Table - Track all changes to a project
 */
export const revisionHistory = mysqlTable("revision_history", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(), // Foreign key to projects
  userId: int("userId").notNull(), // Foreign key to users (who made the change)
  changeType: varchar("changeType", { length: 64 }).notNull(), // e.g., "text_edit", "photo_upload", "generation", "qa_review"
  changeDescription: text("changeDescription"),
  changeData: json("changeData"), // JSON with detailed change info
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RevisionHistory = typeof revisionHistory.$inferSelect;
export type InsertRevisionHistory = typeof revisionHistory.$inferInsert;

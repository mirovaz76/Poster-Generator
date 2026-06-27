import { eq, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, designStyles, projects, photoUploads, textCustomizations, aiModels, generations, qaReviews, approvedGenerations, revisionHistory } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============ Design Styles Queries ============

export async function getAllDesignStyles() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(designStyles);
}

export async function getDesignStyleById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(designStyles).where(eq(designStyles.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getDesignStyleByName(name: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(designStyles).where(eq(designStyles.name, name)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============ Projects Queries ============

export async function createProject(userId: number, designStyleId: number, title: string, description?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(projects).values({
    userId,
    designStyleId,
    title,
    description,
  });
  
  return result;
}

export async function getUserProjects(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(projects).where(eq(projects.userId, userId));
}

export async function getProjectById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateProjectStatus(id: number, status: 'draft' | 'in_progress' | 'review' | 'approved' | 'archived') {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(projects).set({ status }).where(eq(projects.id, id));
}

// ============ Photo Uploads Queries ============

export async function uploadPhoto(projectId: number, userId: number, fileKey: string, fileUrl: string, fileName: string, mimeType: string, fileSize: number, position: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.insert(photoUploads).values({
    projectId,
    userId,
    fileKey,
    fileUrl,
    fileName,
    mimeType,
    fileSize,
    position,
  });
}

export async function getProjectPhotos(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(photoUploads).where(eq(photoUploads.projectId, projectId));
}

export async function updatePhotoCropData(photoId: number, cropData: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(photoUploads).set({ cropData }).where(eq(photoUploads.id, photoId));
}

export async function deletePhoto(photoId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.delete(photoUploads).where(eq(photoUploads.id, photoId));
}

// ============ Text Customizations Queries ============

export async function setTextCustomization(projectId: number, fieldName: string, fieldValue: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Check if already exists
  const existing = await db.select().from(textCustomizations).where(
    and(eq(textCustomizations.projectId, projectId), eq(textCustomizations.fieldName, fieldName))
  ).limit(1);
  
  if (existing.length > 0) {
    return db.update(textCustomizations).set({ fieldValue }).where(
      and(eq(textCustomizations.projectId, projectId), eq(textCustomizations.fieldName, fieldName))
    );
  } else {
    return db.insert(textCustomizations).values({ projectId, fieldName, fieldValue });
  }
}

export async function getProjectTextCustomizations(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(textCustomizations).where(eq(textCustomizations.projectId, projectId));
}

// ============ AI Models Queries ============

export async function getAllAiModels() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(aiModels).where(eq(aiModels.isActive, true));
}

export async function getAiModelById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(aiModels).where(eq(aiModels.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============ Generations Queries ============

export async function createGeneration(projectId: number, userId: number, aiModelId: number, promptGenerated: string, variantNumber: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.insert(generations).values({
    projectId,
    userId,
    aiModelId,
    promptGenerated,
    variantNumber,
  });
}

export async function getProjectGenerations(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(generations).where(eq(generations.projectId, projectId));
}

export async function getGenerationById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(generations).where(eq(generations.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}


export async function updateGenerationStatus(generationId: number, status: 'pending' | 'processing' | 'completed' | 'failed', imageUrl?: string, imageFileKey?: string, errorMessage?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const updateData: any = { status };
  if (imageUrl) updateData.imageUrl = imageUrl;
  if (imageFileKey) updateData.imageFileKey = imageFileKey;
  if (errorMessage) updateData.errorMessage = errorMessage;
  
  return db.update(generations).set(updateData).where(eq(generations.id, generationId));
}

// ============ QA Reviews Queries ============

export async function createQaReview(generationId: number, projectId: number, userId: number, scores: { subjectLikeness?: number; styleFidelity?: number; copyQuality?: number; composition?: number; novelty?: number }, notes?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const validScores = [scores.subjectLikeness, scores.styleFidelity, scores.copyQuality, scores.composition, scores.novelty].filter(s => s !== undefined) as number[];
  const averageScore = validScores.length > 0 ? (validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(2) : null;
  
  const insertData: any = {
    generationId,
    projectId,
    userId,
    notes,
  };
  
  if (scores.subjectLikeness !== undefined) insertData.subjectLikeness = scores.subjectLikeness;
  if (scores.styleFidelity !== undefined) insertData.styleFidelity = scores.styleFidelity;
  if (scores.copyQuality !== undefined) insertData.copyQuality = scores.copyQuality;
  if (scores.composition !== undefined) insertData.composition = scores.composition;
  if (scores.novelty !== undefined) insertData.novelty = scores.novelty;
  if (averageScore) insertData.averageScore = parseFloat(averageScore);
  
  return db.insert(qaReviews).values(insertData);
}

export async function getGenerationQaReview(generationId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(qaReviews).where(eq(qaReviews.generationId, generationId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getQaReviewById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(qaReviews).where(eq(qaReviews.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function approveQaReview(qaReviewId: number, revisionNotes?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(qaReviews).set({ approved: true, revisionNotes }).where(eq(qaReviews.id, qaReviewId));
}

// ============ Approved Generations Queries ============

export async function createApprovedGeneration(projectId: number, generationId: number, qaReviewId: number, imageUrl: string, imageFileKey: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.insert(approvedGenerations).values({
    projectId,
    generationId,
    qaReviewId,
    imageUrl,
    imageFileKey,
  });
}

export async function getProjectApprovedGeneration(projectId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(approvedGenerations).where(eq(approvedGenerations.projectId, projectId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateApprovedGenerationFormats(approvedGenerationId: number, exportedFormats: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(approvedGenerations).set({ exportedFormats }).where(eq(approvedGenerations.id, approvedGenerationId));
}

// ============ Revision History Queries ============

export async function addRevisionHistory(projectId: number, userId: number, changeType: string, changeDescription?: string, changeData?: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.insert(revisionHistory).values({
    projectId,
    userId,
    changeType,
    changeDescription,
    changeData,
  });
}

export async function getProjectRevisionHistory(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(revisionHistory).where(eq(revisionHistory.projectId, projectId));
}

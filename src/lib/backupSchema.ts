import { z } from "zod";

export const localDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD")
  .refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    );
  }, "Invalid calendar date");

export const habitBackupSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().min(1, "Habit name is required"),
    description: z.string().optional(),
    color: z.string().optional(),
    createdAt: z.string().optional(),
    daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(),
    isTemporary: z.boolean().optional(),
    durationDays: z.number().optional(),
    endDate: localDateSchema.optional(),
    isDeleted: z.boolean().optional(),
    deletedAt: z.string().optional(),
    isPaused: z.boolean().optional(),
    pausedUntil: localDateSchema.optional(),
  })
  .passthrough();

export const completionBackupSchema = z
  .object({
    id: z.string().optional(),
    habitId: z.string().min(1),
    date: localDateSchema,
  })
  .passthrough();

export const goalBackupSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().trim().min(1).max(60),
    color: z.string().optional(),
    startDate: localDateSchema,
    endDate: localDateSchema,
    habitIds: z.array(z.string()).optional().default([]),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
  })
  .passthrough()
  .refine((goal) => goal.endDate >= goal.startDate, {
    message: "Goal end date must be on or after the start date",
    path: ["endDate"],
  });

export const backupSchema = z
  .object({
    version: z.number().optional(),
    habits: z.array(habitBackupSchema),
    completions: z.array(completionBackupSchema).optional().default([]),
    goals: z.array(goalBackupSchema).optional().default([]),
  })
  .passthrough();

export type BackupData = z.infer<typeof backupSchema>;

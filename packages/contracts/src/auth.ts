import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must have at least 3 characters")
  .max(64, "Username must have at most 64 characters")
  .regex(
    /^[a-z0-9_-]+$/,
    "Username can only contain lowercase letters, numbers, underscores, or hyphens",
  );

export const passwordSchema = z
  .string()
  .min(8, "Password must have at least 8 characters")
  .max(128, "Password must have at most 128 characters");

export const registerInputSchema = z.object({
  email: z.string().trim().email("Email is not valid").max(255).toLowerCase(),
  username: usernameSchema.transform((val) => val.toLowerCase()),
  password: passwordSchema,
  displayName: z
    .string()
    .trim()
    .min(1, "Username can't be empty")
    .max(128, "Username must have at most 128 characters")
    .optional(),
});

export const loginInputSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Please enter your email or username")
    .max(255)
    .transform((val) => val.toLowerCase()),
  password: z.string().min(1, "Please enter your password"),
});

export const updateProfileInputSchema = z.object({
  displayName: z.string().trim().min(1).max(128).nullable().optional(),
  bio: z.string().trim().max(1000).nullable().optional(),
  avatarUrl: z
    .string()
    .trim()
    .url("Avatar URL is not valid")
    .max(2048)
    .nullable()
    .optional(),
});

export const userProfileSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  username: z.string(),
  displayName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  bio: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const publicAuthorSchema = z.object({
  id: z.string().uuid(),
  username: z.string(),
  displayName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  bio: z.string().nullable(),
});

export const authResponseSchema = z.object({
  user: userProfileSchema,
});

export type RegisterInput = z.infer<typeof registerInputSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileInputSchema>;
export type UserProfile = z.infer<typeof userProfileSchema>;
export type PublicAuthor = z.infer<typeof publicAuthorSchema>;
export type AuthResponse = z.infer<typeof authResponseSchema>;
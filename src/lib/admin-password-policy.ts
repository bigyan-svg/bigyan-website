import { z } from "zod";

export const newAdminPasswordSchema = z
  .string()
  .min(12, "Use at least 12 characters for your new password.")
  .max(72, "New password cannot exceed 72 characters.")
  .refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "New password cannot exceed 72 UTF-8 bytes."
  );

const confirmPasswordSchema = z
  .string()
  .min(1, "Confirm your new password.")
  .max(256, "Password confirmation exceeds the maximum length.");

export const passwordChangeSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Enter your current password.")
      .max(256, "Current password exceeds the maximum length."),
    newPassword: newAdminPasswordSchema,
    confirmPassword: confirmPasswordSchema,
  })
  .superRefine((values, context) => {
    if (values.newPassword !== values.confirmPassword) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "New password and confirmation do not match.",
      });
    }

    if (values.newPassword === values.currentPassword) {
      context.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "Choose a new password different from your current password.",
      });
    }
  });

export const passwordRecoveryResetSchema = z
  .object({
    resetToken: z
      .string()
      .regex(/^[A-Za-z0-9_-]{43}$/, "Password reset authorization is invalid."),
    newPassword: newAdminPasswordSchema,
    confirmPassword: confirmPasswordSchema,
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "New password and confirmation do not match.",
  });

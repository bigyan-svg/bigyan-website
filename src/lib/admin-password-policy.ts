import { z } from "zod";

export const passwordChangeSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Enter your current password.")
      .max(256, "Current password exceeds the maximum length."),
    newPassword: z
      .string()
      .min(12, "Use at least 12 characters for your new password.")
      .max(72, "New password cannot exceed 72 characters.")
      .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        "New password cannot exceed 72 UTF-8 bytes."
      ),
    confirmPassword: z
      .string()
      .min(1, "Confirm your new password.")
      .max(256, "Password confirmation exceeds the maximum length."),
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

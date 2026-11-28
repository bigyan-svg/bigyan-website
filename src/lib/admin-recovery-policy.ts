import { z } from "zod";

export const recoveryRequestSchema = z.object({}).strict();

export const recoveryCodeSchema = z
  .object({
    code: z.string().regex(/^\d{6}$/, "Enter the six-digit verification code."),
  })
  .strict();

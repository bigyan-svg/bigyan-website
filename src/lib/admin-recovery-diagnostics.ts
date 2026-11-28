export interface SafeErrorDiagnostic {
  name: string;
  code?: string;
  message: string;
}

const GENERIC_ERROR_MESSAGE = "Database operation failed.";
const SENSITIVE_FIELD =
  "(?:password|passwd|pwd|secret(?:[\\s_-]?(?:key|value))?|token|(?:access|refresh|session|reset)[\\s_-]?token|otp|hash|authorization|auth|credential|key|user(?:name)?|api[\\s_-]?key|access[\\s_-]?key|client[\\s_-]?(?:secret|id)|private[\\s_-]?key|database[\\s_-]?url|connection[\\s_-]?string|recovery[\\s_-]?code|verification[\\s_-]?code)";
const UNSAFE_MESSAGE_PATTERN = new RegExp(
  [
    `\\b${SENSITIVE_FIELD}\\b`,
    "\\b[a-z][a-z0-9+.-]*:\\/\\/",
    "\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b",
    "\\b\\d{4,8}\\b",
    "\\b[A-Za-z0-9_-]{20,}\\b",
    "-----BEGIN [A-Z ]*PRIVATE KEY-----",
    "\\b[A-Z][A-Z0-9_]{2,}\\s*=\\s*\\S+",
  ].join("|"),
  "i"
);

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function getSafeCode(error: unknown, depth = 0): string | undefined {
  if (depth > 2) return undefined;

  const record = asRecord(error);
  if (!record) return undefined;

  for (const key of ["code", "sqlState", "sqlstate"]) {
    const value = record[key];
    if (
      typeof value === "string" &&
      /^(?:[0-9A-Z]{5}|P\d{4}|(?:DRIVER|RUNTIME)\.[A-Z_]+|ADMIN_[A-Z_]+|ERR_[A-Z0-9_]+)$/.test(
        value
      )
    ) {
      return value;
    }
  }

  return getSafeCode(record.cause, depth + 1);
}

function getSafeName(error: unknown): string {
  const record = asRecord(error);
  const name = record?.name;
  return typeof name === "string" && /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(name)
    ? name
    : "UnknownError";
}

function getSafeMessage(error: unknown): string {
  const record = asRecord(error);
  const message = record?.message;
  if (typeof message !== "string") return GENERIC_ERROR_MESSAGE;

  const sanitized = message
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>]+/gi, "[connection redacted]")
    .replace(/\b(?:Bearer|Basic)\s+\S+/gi, "[redacted]")
    .replace(
      new RegExp(
        `\\b${SENSITIVE_FIELD}\\b\\s*(?::|=|\\bis\\s+)\\s*(?:"[^"]*"|'[^']*'|[^,\\s;]+)`,
        "gi"
      ),
      "[redacted]"
    )
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[email]")
    .replace(/\b\d{4,8}\b/g, "[number]")
    .replace(/\b(?:[A-Za-z0-9_-]{20,}|(?=[A-Za-z0-9_-]{12,}\b)(?=[A-Za-z0-9_-]*[A-Za-z])(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]+)\b/g, "[value]")
    .replace(/\b[A-Za-z0-9+/]{24,}={0,2}\b/g, "[value]")
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/gi, "[key redacted]")
    .replace(/\s+/g, " ")
    .trim();

  if (!sanitized || UNSAFE_MESSAGE_PATTERN.test(sanitized)) {
    return GENERIC_ERROR_MESSAGE;
  }

  return sanitized.slice(0, 180);
}

export function getSafeErrorDiagnostic(error: unknown): SafeErrorDiagnostic {
  const code = getSafeCode(error);
  return {
    name: getSafeName(error),
    ...(code ? { code } : {}),
    message: getSafeMessage(error),
  };
}

export function isValidRecoveryDatabaseUrl(value: string | undefined): boolean {
  if (!value) return false;

  try {
    const url = new URL(value);
    return (
      (url.protocol === "postgres:" || url.protocol === "postgresql:") &&
      Boolean(url.hostname) &&
      url.pathname.length > 1
    );
  } catch {
    return false;
  }
}

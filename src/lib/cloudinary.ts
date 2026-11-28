import "server-only";
import { createHash, randomUUID } from "node:crypto";

export type UploadKind = "image" | "video" | "document";
export type CloudinaryResourceType = "image" | "video" | "raw";

export interface CloudinaryAsset {
  publicId: string;
  secureUrl: string;
  resourceType: CloudinaryResourceType;
  format: string;
  bytes: number;
  originalFilename: string;
}

interface CloudinaryResponse {
  public_id?: string;
  secure_url?: string;
  resource_type?: CloudinaryResourceType;
  format?: string;
  bytes?: number;
  original_filename?: string;
  result?: string;
  error?: { message?: string };
}

const ALLOWED_MIME_TYPES: Record<UploadKind, readonly string[]> = {
  image: ["image/jpeg", "image/png", "image/webp", "image/avif"],
  video: ["video/mp4", "video/webm", "video/quicktime"],
  document: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
};

const MAX_FILE_BYTES: Record<UploadKind, number> = {
  image: 10 * 1024 * 1024,
  video: 30 * 1024 * 1024,
  document: 15 * 1024 * 1024,
};

function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary is not configured. Set its three server-side credentials.");
  }

  return { cloudName, apiKey, apiSecret };
}

function createSignature(
  parameters: Record<string, string | number>,
  apiSecret: string
): string {
  const canonical = Object.entries(parameters)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");

  return createHash("sha1").update(`${canonical}${apiSecret}`).digest("hex");
}

function resourceTypeFor(kind: UploadKind): CloudinaryResourceType {
  return kind === "document" ? "raw" : kind;
}

function bytesMatch(
  bytes: Uint8Array,
  signature: readonly number[],
  offset = 0
): boolean {
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

function isSupportedFileContent(bytes: Uint8Array, mimeType: string): boolean {
  switch (mimeType) {
    case "image/jpeg":
      return bytesMatch(bytes, [0xff, 0xd8, 0xff]);
    case "image/png":
      return bytesMatch(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "image/webp":
      return (
        bytesMatch(bytes, [0x52, 0x49, 0x46, 0x46]) &&
        bytesMatch(bytes, [0x57, 0x45, 0x42, 0x50], 8)
      );
    case "image/avif":
      return (
        bytesMatch(bytes, [0x66, 0x74, 0x79, 0x70], 4) &&
        (bytesMatch(bytes, [0x61, 0x76, 0x69, 0x66], 8) ||
          bytesMatch(bytes, [0x61, 0x76, 0x69, 0x73], 8))
      );
    case "video/webm":
      return bytesMatch(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
    case "video/mp4":
    case "video/quicktime":
      return bytesMatch(bytes, [0x66, 0x74, 0x79, 0x70], 4);
    case "application/pdf":
      return bytesMatch(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]);
    case "application/msword":
      return bytesMatch(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return bytesMatch(bytes, [0x50, 0x4b, 0x03, 0x04]);
    default:
      return false;
  }
}

function endpoint(
  cloudName: string,
  resourceType: CloudinaryResourceType,
  action: "upload" | "destroy"
): string {
  return `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/${action}`;
}

export async function uploadToCloudinary(
  file: File,
  kind: UploadKind
): Promise<CloudinaryAsset> {
  if (file.size < 1 || file.size > MAX_FILE_BYTES[kind]) {
    throw new Error(`The selected file must be between 1 byte and ${MAX_FILE_BYTES[kind]} bytes.`);
  }
  if (!ALLOWED_MIME_TYPES[kind].includes(file.type)) {
    throw new Error(`Files of type "${file.type || "unknown"}" are not allowed for ${kind} uploads.`);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isSupportedFileContent(bytes, file.type)) {
    throw new Error("The selected file content does not match its declared file type.");
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `bigyan-portfolio/${kind}`;
  const publicId = randomUUID();
  const signature = createSignature(
    { folder, public_id: publicId, timestamp },
    apiSecret
  );
  const formData = new FormData();

  formData.append("file", new Blob([bytes], { type: file.type }), file.name);
  formData.append("api_key", apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("folder", folder);
  formData.append("public_id", publicId);
  formData.append("signature", signature);

  const response = await fetch(endpoint(cloudName, resourceTypeFor(kind), "upload"), {
    method: "POST",
    body: formData,
    cache: "no-store",
  });
  let result: CloudinaryResponse | null = null;
  try {
    result = (await response.json()) as CloudinaryResponse;
  } catch {
    throw new Error(`Cloudinary returned an unreadable response (${response.status}).`);
  }

  if (!response.ok || !result?.secure_url || !result.public_id) {
    throw new Error(result?.error?.message ?? `Cloudinary upload failed (${response.status}).`);
  }

  return {
    publicId: result.public_id,
    secureUrl: result.secure_url,
    resourceType: result.resource_type ?? resourceTypeFor(kind),
    format: result.format ?? "unknown",
    bytes: result.bytes ?? file.size,
    originalFilename: result.original_filename ?? file.name,
  };
}

export async function deleteFromCloudinary(
  publicId: string,
  resourceType: CloudinaryResourceType
): Promise<void> {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createSignature({ public_id: publicId, timestamp }, apiSecret);
  const formData = new FormData();

  formData.append("public_id", publicId);
  formData.append("api_key", apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("signature", signature);

  const response = await fetch(endpoint(cloudName, resourceType, "destroy"), {
    method: "POST",
    body: formData,
    cache: "no-store",
  });
  let result: CloudinaryResponse | null = null;
  try {
    result = (await response.json()) as CloudinaryResponse;
  } catch {
    throw new Error(`Cloudinary returned an unreadable response (${response.status}).`);
  }

  if (!response.ok || (result?.result !== "ok" && result?.result !== "not found")) {
    throw new Error(result?.error?.message ?? `Cloudinary deletion failed (${response.status}).`);
  }
}

export const MAX_UPLOAD_REQUEST_BYTES = 31 * 1024 * 1024;

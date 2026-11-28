import { z } from "zod";
import {
  authorizeAdminRequest,
  noStoreJson,
  readRequestBytes,
  readJsonBody,
} from "@/lib/admin-api";
import {
  deleteFromCloudinary,
  MAX_UPLOAD_REQUEST_BYTES,
  uploadToCloudinary,
} from "@/lib/cloudinary";
import { db } from "@/prisma/db";

const uploadKinds = ["image", "video", "document"] as const;
const uploadKindSchema = z.enum(uploadKinds);
const cloudinaryResourceTypeSchema = z.enum(["image", "video", "raw"]);
const deleteSchema = z.object({ id: z.string().trim().min(1).max(100) });

export async function GET(request: Request) {
  const denied = await authorizeAdminRequest(request);
  if (denied) return denied;

  try {
    const assets = await db.orm.public.MediaAsset
      .orderBy((asset) => asset.createdAt.desc())
      .limit(100)
      .all();
    return noStoreJson({ ok: true, assets });
  } catch (error) {
    console.error("[admin/media] Failed to list media assets:", error);
    return noStoreJson(
      { ok: false, error: "Media assets could not be loaded." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const denied = await authorizeAdminRequest(request, true);
  if (denied) return denied;

  const boundedBody = await readRequestBytes(request, MAX_UPLOAD_REQUEST_BYTES);
  if (!boundedBody.ok) return boundedBody.response;

  let formData: FormData;
  try {
    const requestBody = new ArrayBuffer(boundedBody.bytes.byteLength);
    new Uint8Array(requestBody).set(boundedBody.bytes);
    const formRequest = new Request(request.url, {
      method: "POST",
      headers: request.headers,
      body: requestBody,
    });
    formData = await formRequest.formData();
  } catch {
    return noStoreJson(
      { ok: false, error: "The upload must be submitted as multipart form data." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  const kind = uploadKindSchema.safeParse(formData.get("kind"));
  if (!(file instanceof File) || !kind.success) {
    return noStoreJson(
      { ok: false, error: "Choose a supported file and upload category." },
      { status: 400 }
    );
  }

  let uploaded;
  try {
    uploaded = await uploadToCloudinary(file, kind.data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The file upload failed.";
    const missingConfiguration = message.startsWith("Cloudinary is not configured");
    const invalidFile =
      message.startsWith("The selected file") ||
      message.startsWith("Files of type");
    if (!missingConfiguration && !invalidFile) {
      console.error("[admin/media] Cloudinary upload failed:", error);
    }

    return noStoreJson(
      {
        ok: false,
        error: missingConfiguration
          ? "Cloudinary uploads are not configured on this server."
          : message,
      },
      { status: missingConfiguration ? 503 : invalidFile ? 400 : 502 }
    );
  }

  const safeFilename =
    uploaded.originalFilename.split(/[\\/]/).pop()?.trim().slice(0, 180) ||
    "uploaded-file";

  try {
    const asset = await db.orm.public.MediaAsset.create({
      publicId: uploaded.publicId,
      secureUrl: uploaded.secureUrl,
      originalFilename: safeFilename,
      resourceType: uploaded.resourceType,
      format: uploaded.format,
      bytes: uploaded.bytes,
    });
    return noStoreJson({ ok: true, asset }, { status: 201 });
  } catch (error) {
    console.error("[admin/media] Failed to record uploaded asset:", error);
    try {
      await deleteFromCloudinary(uploaded.publicId, uploaded.resourceType);
    } catch (cleanupError) {
      console.error("[admin/media] Failed to roll back unrecorded upload:", cleanupError);
    }
    return noStoreJson(
      { ok: false, error: "The upload succeeded but could not be recorded." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const denied = await authorizeAdminRequest(request, true);
  if (denied) return denied;

  const body = await readJsonBody(request, 1000);
  if (!body.ok) return body.response;

  const parsed = deleteSchema.safeParse(body.value);
  if (!parsed.success) {
    return noStoreJson(
      { ok: false, error: "A valid media asset ID is required." },
      { status: 400 }
    );
  }

  try {
    const asset = await db.orm.public.MediaAsset
      .where({ id: parsed.data.id })
      .first();
    if (!asset) {
      return noStoreJson({ ok: false, error: "Media asset not found." }, { status: 404 });
    }

    const resourceType = cloudinaryResourceTypeSchema.safeParse(asset.resourceType);
    if (!resourceType.success) {
      console.error("[admin/media] Stored asset has an unsupported resource type:", asset.id);
      return noStoreJson(
        { ok: false, error: "This media asset has invalid storage metadata." },
        { status: 500 }
      );
    }

    const sections = await db.orm.public.CmsContent.select("content").all();
    if (sections.some((section) => section.content.includes(asset.publicId))) {
      return noStoreJson(
        { ok: false, error: "This asset is still referenced by saved CMS content." },
        { status: 409 }
      );
    }

    await deleteFromCloudinary(
      asset.publicId,
      resourceType.data
    );
    await db.orm.public.MediaAsset.where({ id: asset.id }).delete();

    return noStoreJson({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("Cloudinary is not configured")) {
      return noStoreJson(
        { ok: false, error: "Cloudinary uploads are not configured on this server." },
        { status: 503 }
      );
    }
    console.error("[admin/media] Failed to delete media asset:", error);
    return noStoreJson(
      { ok: false, error: "The media asset could not be deleted." },
      { status: 502 }
    );
  }
}

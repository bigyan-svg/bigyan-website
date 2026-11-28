import { connection } from "next/server";
import { z } from "zod";
import {
  authorizeAdminRequest,
  noStoreJson,
  readJsonBody,
} from "@/lib/admin-api";
import {
  CMS_SECTION_KEYS,
  getCmsContent,
  parseCmsContent,
} from "@/lib/cms-content";
import { db } from "@/prisma/db";

const blogPostSchema = z.object({
  slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(1).max(300),
  category: z.string().trim().min(1).max(120),
  excerpt: z.string().trim().min(1).max(3000),
  content: z.string().trim().min(1).max(50000),
  readTime: z.string().trim().min(1).max(40),
  featured: z.boolean(),
  published: z.boolean(),
  publishedAt: z.string().trim().min(1).max(80),
  tags: z.array(z.string().trim().min(1).max(80)).max(30),
  takeaways: z.array(z.string().trim().min(1).max(500)).max(30),
});

const updateSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("blog"),
    id: z.string().trim().min(1).max(100),
    data: blogPostSchema.partial().refine((value) => Object.keys(value).length > 0),
  }),
  z.object({
    kind: z.literal("inquiry"),
    id: z.string().trim().min(1).max(100),
    status: z.enum(["UNREAD", "READ", "ARCHIVED"]),
  }),
]);

const deleteSchema = z.object({
  kind: z.enum(["blog", "inquiry"]),
  id: z.string().trim().min(1).max(100),
});

const MAX_JSON_BYTES = 160_000;

export async function GET(request: Request) {
  await connection();
  const denied = await authorizeAdminRequest(request);
  if (denied) return denied;

  try {
    const [content, blogPosts, inquiries, media] = await Promise.all([
      getCmsContent(),
      db.orm.public.BlogPost.orderBy((post) => post.createdAt.desc()).all(),
      db.orm.public.ContactInquiry
        .orderBy((inquiry) => inquiry.createdAt.desc())
        .limit(100)
        .all(),
      db.orm.public.MediaAsset
        .orderBy((asset) => asset.createdAt.desc())
        .limit(100)
        .all(),
    ]);

    return noStoreJson({ ok: true, content, blogPosts, inquiries, media });
  } catch (error) {
    console.error("[admin/cms] Failed to load dashboard data:", error);
    return noStoreJson(
      { ok: false, error: "Dashboard data could not be loaded." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const denied = await authorizeAdminRequest(request, true);
  if (denied) return denied;

  const body = await readJsonBody(request, MAX_JSON_BYTES);
  if (!body.ok) return body.response;

  const envelope = z.object({
    section: z.enum(CMS_SECTION_KEYS),
    data: z.unknown(),
  }).safeParse(body.value);
  if (!envelope.success) {
    return noStoreJson(
      { ok: false, error: "A valid CMS section and content are required." },
      { status: 400 }
    );
  }

  const section = envelope.data.section;
  let data: unknown;
  try {
    data = parseCmsContent(section, envelope.data.data);
  } catch (error) {
    const message =
      error instanceof z.ZodError
        ? error.issues[0]?.message ?? "The content is invalid."
        : "The content is invalid.";
    return noStoreJson({ ok: false, error: message }, { status: 400 });
  }

  const serialized = JSON.stringify(data);
  if (serialized.length > 120_000) {
    return noStoreJson(
      { ok: false, error: "This content section is too large to save." },
      { status: 413 }
    );
  }

  try {
    const saved = await db.orm.public.CmsContent
      .select("section", "content", "updatedAt")
      .upsert({
        create: { section, content: serialized },
        update: { content: serialized },
      });

    return noStoreJson({ ok: true, section: saved.section, updatedAt: saved.updatedAt });
  } catch (error) {
    console.error(`[admin/cms] Failed to save section "${section}":`, error);
    return noStoreJson(
      { ok: false, error: "The content could not be saved." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const denied = await authorizeAdminRequest(request, true);
  if (denied) return denied;

  const body = await readJsonBody(request, MAX_JSON_BYTES);
  if (!body.ok) return body.response;

  const parsed = blogPostSchema.safeParse(body.value);
  if (!parsed.success) {
    return noStoreJson(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid blog post." },
      { status: 400 }
    );
  }

  try {
    const post = await db.orm.public.BlogPost.create(parsed.data);
    return noStoreJson({ ok: true, post }, { status: 201 });
  } catch (error) {
    console.error("[admin/cms] Failed to create blog post:", error);
    return noStoreJson(
      { ok: false, error: "The blog post could not be created. Check for a duplicate slug." },
      { status: 409 }
    );
  }
}

export async function PATCH(request: Request) {
  const denied = await authorizeAdminRequest(request, true);
  if (denied) return denied;

  const body = await readJsonBody(request, MAX_JSON_BYTES);
  if (!body.ok) return body.response;

  const parsed = updateSchema.safeParse(body.value);
  if (!parsed.success) {
    return noStoreJson(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid update." },
      { status: 400 }
    );
  }

  try {
    if (parsed.data.kind === "blog") {
      const { id, data } = parsed.data;
      const post = await db.orm.public.BlogPost
        .where({ id })
        .update(data);
      if (!post) {
        return noStoreJson({ ok: false, error: "Blog post not found." }, { status: 404 });
      }
      return noStoreJson({ ok: true, post });
    }

    const inquiry = await db.orm.public.ContactInquiry
      .where({ id: parsed.data.id })
      .update({ status: parsed.data.status });
    if (!inquiry) {
      return noStoreJson({ ok: false, error: "Contact inquiry not found." }, { status: 404 });
    }
    return noStoreJson({ ok: true, inquiry });
  } catch (error) {
    console.error("[admin/cms] Failed to update dashboard record:", error);
    return noStoreJson(
      { ok: false, error: "The requested update could not be saved." },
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
    return noStoreJson({ ok: false, error: "A valid record type and ID are required." }, { status: 400 });
  }

  try {
    if (parsed.data.kind === "blog") {
      const deleted = await db.orm.public.BlogPost.where({ id: parsed.data.id }).delete();
      if (!deleted) {
        return noStoreJson({ ok: false, error: "Blog post not found." }, { status: 404 });
      }
      return noStoreJson({ ok: true });
    }

    const deleted = await db.orm.public.ContactInquiry
      .where({ id: parsed.data.id })
      .delete();
    if (!deleted) {
      return noStoreJson({ ok: false, error: "Contact inquiry not found." }, { status: 404 });
    }
    return noStoreJson({ ok: true });
  } catch (error) {
    console.error("[admin/cms] Failed to delete dashboard record:", error);
    return noStoreJson(
      { ok: false, error: "The requested record could not be deleted." },
      { status: 500 }
    );
  }
}

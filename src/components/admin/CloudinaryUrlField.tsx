"use client";

import { useId, useRef, useState, type ChangeEvent } from "react";
import { Check, Upload } from "lucide-react";
import "@/app/admin/inline-upload.css";

export type CloudinaryUploadKind = "image" | "video" | "document";

export interface UploadedMediaAsset {
  id: string;
  publicId: string;
  secureUrl: string;
  originalFilename: string;
  resourceType: string;
  format: string;
  bytes: number;
  createdAt: string;
}

const UPLOAD_CONFIG: Record<
  CloudinaryUploadKind,
  { accept: string; description: string; maxBytes: number; mimeTypes: readonly string[] }
> = {
  image: {
    accept: "image/jpeg,image/png,image/webp,image/avif",
    description: "JPEG, PNG, WebP or AVIF · up to 10 MB",
    maxBytes: 10 * 1024 * 1024,
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
  },
  video: {
    accept: "video/mp4,video/webm,video/quicktime",
    description: "MP4, WebM or QuickTime · up to 30 MB",
    maxBytes: 30 * 1024 * 1024,
    mimeTypes: ["video/mp4", "video/webm", "video/quicktime"],
  },
  document: {
    accept: ".pdf,.doc,.docx",
    description: "PDF, DOC or DOCX · up to 15 MB",
    maxBytes: 15 * 1024 * 1024,
    mimeTypes: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
  },
};

interface UploadResponse {
  ok?: boolean;
  error?: string;
  asset?: UploadedMediaAsset;
}

interface CloudinaryUrlFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  kind: CloudinaryUploadKind;
  className?: string;
  placeholder?: string;
  hint?: string;
  type?: "text" | "url";
  disabled?: boolean;
  onUploaded?: (asset: UploadedMediaAsset) => void;
}

export default function CloudinaryUrlField({
  label,
  value,
  onChange,
  kind,
  className = "",
  placeholder = "https://… or /media/file",
  hint,
  type = "text",
  disabled = false,
  onUploaded,
}: CloudinaryUrlFieldProps) {
  const inputId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [failed, setFailed] = useState(false);
  const config = UPLOAD_CONFIG[kind];

  async function uploadFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file || uploading) return;

    if (file.size > config.maxBytes) {
      setFailed(true);
      setFeedback(`${file.name} exceeds the ${(config.maxBytes / (1024 * 1024)).toFixed(0)} MB limit.`);
      return;
    }

    if (file.type && !config.mimeTypes.includes(file.type)) {
      setFailed(true);
      setFeedback(`This file type is not supported. ${config.description}`);
      return;
    }

    setUploading(true);
    setFailed(false);
    setFeedback("Uploading to Cloudinary…");

    const body = new FormData();
    body.set("file", file);
    body.set("kind", kind);

    try {
      const response = await fetch("/api/admin/media", { method: "POST", body });
      const result = (await response.json().catch(() => null)) as UploadResponse | null;
      if (response.status === 401) {
        window.location.replace("/admin/login");
        throw new Error("Your admin session expired. Sign in again to continue.");
      }
      if (!response.ok || !result?.ok || !result.asset?.secureUrl) {
        throw new Error(result?.error ?? "The media upload failed.");
      }

      onChange(result.asset.secureUrl);
      onUploaded?.(result.asset);
      setFailed(false);
      setFeedback(`Uploaded ${result.asset.originalFilename}. Save the form to apply this URL.`);
    } catch (error) {
      setFailed(true);
      setFeedback(error instanceof Error ? error.message : "The media upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className={`cloudinary-url-field ${className}`.trim()}>
      <span id={`${inputId}-label`}>{label}</span>
      <div className="cloudinary-url-control">
        <input
          id={inputId}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          aria-labelledby={`${inputId}-label`}
          aria-describedby={`${inputId}-hint ${inputId}-status`}
        />
        <input
          ref={fileInput}
          className="cloudinary-file-input"
          type="file"
          accept={config.accept}
          onChange={(event) => void uploadFile(event)}
          aria-label={`Choose ${kind} file for ${label}`}
          disabled={disabled || uploading}
          hidden
          tabIndex={-1}
        />
        <button
          type="button"
          className="cloudinary-upload-button"
          onClick={() => fileInput.current?.click()}
          disabled={disabled || uploading}
          aria-label={`Upload ${kind} for ${label}`}
        >
          {uploading ? <span className="cloudinary-upload-spinner" aria-hidden="true" /> : <Upload aria-hidden="true" />}
          <span>{uploading ? "Uploading…" : `Upload ${kind}`}</span>
        </button>
      </div>
      {hint && <small id={`${inputId}-hint`}>{hint}</small>}
      {!hint && <span id={`${inputId}-hint`} className="cloudinary-sr-only">{config.description}</span>}
      <small
        id={`${inputId}-status`}
        className={`cloudinary-upload-feedback${failed ? " is-error" : ""}`}
        role={failed ? "alert" : "status"}
        aria-live={failed ? "assertive" : "polite"}
      >
        {feedback || config.description}
        {feedback && !failed && !uploading && <Check aria-hidden="true" />}
      </small>
    </div>
  );
}

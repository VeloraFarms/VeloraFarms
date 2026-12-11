"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import { getUploadAuth } from "../_actions/catalog";

const MAX_MB = 10;

/** Uploads one file straight from the browser to ImageKit and returns its URL. */
export async function uploadToImageKit(file: File, folder: string, onProgress?: (pct: number) => void) {
  const auth = await getUploadAuth();
  const form = new FormData();
  form.append("file", file);
  form.append("fileName", file.name.replace(/[^\w.-]+/g, "-").slice(-80) || "photo.jpg");
  form.append("folder", `/velora-farms/${folder}`);
  form.append("useUniqueFileName", "true");
  form.append("publicKey", auth.publicKey);
  form.append("signature", auth.signature);
  form.append("expire", String(auth.expire));
  form.append("token", auth.token);

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "https://upload.imagekit.io/api/v1/files/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && json.url) resolve(json.url);
        else reject(new Error(json.message ?? "Upload failed"));
      } catch {
        reject(new Error("Upload failed"));
      }
    };
    xhr.onerror = () => reject(new Error("Upload failed. Check your internet connection."));
    xhr.send(form);
  });
}

type Props = {
  value: string[];
  onChange: (urls: string[]) => void;
  folder: string;
  /** 1 for a single image (it is replaced on upload). */
  max?: number;
  label: string;
  hint?: string;
  /** Shape of the thumbnails, e.g. "aspect-square" or "aspect-[16/9]". */
  aspect?: string;
};

/**
 * Photo picker: upload, remove, make main, and drag to reorder.
 * The first photo is the main one.
 */
export default function ImageUploader({ value, onChange, folder, max = 12, label, hint, aspect = "aspect-square" }: Props) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<{ name: string; pct: number }[]>([]);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState<number | null>(null);
  const single = max === 1;

  const pick = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError("");
    const list = Array.from(files).slice(0, single ? 1 : Math.max(0, max - value.length));
    if (list.length === 0) return setError(`You can add up to ${max} photos.`);
    const bad = list.find((f) => !f.type.startsWith("image/") || f.size > MAX_MB * 1024 * 1024);
    if (bad) return setError(`${bad.name}: please choose an image under ${MAX_MB} MB.`);

    setUploading(list.map((f) => ({ name: f.name, pct: 0 })));
    const urls: string[] = [];
    for (const [i, f] of list.entries()) {
      try {
        urls.push(
          await uploadToImageKit(f, folder, (pct) =>
            setUploading((u) => u.map((x, j) => (j === i ? { ...x, pct } : x))),
          ),
        );
      } catch (e) {
        setError(`${f.name}: ${e instanceof Error ? e.message : "upload failed"}`);
      }
    }
    setUploading([]);
    if (inputRef.current) inputRef.current.value = "";
    if (urls.length) onChange(single ? urls.slice(0, 1) : [...value, ...urls]);
  };

  const move = (from: number, to: number) => {
    if (from === to) return;
    const next = [...value];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    onChange(next);
  };

  return (
    <div>
      <p id={`${id}-label`} className="mb-1 text-sm font-semibold">
        {label}
      </p>
      {hint && <p className="mb-2 text-xs text-ink-muted">{hint}</p>}

      <ul
        aria-labelledby={`${id}-label`}
        className={`grid gap-2 ${single ? "max-w-xs grid-cols-1" : "grid-cols-3 sm:grid-cols-4 xl:grid-cols-5"}`}
      >
        {value.map((src, i) => (
          <li
            key={src}
            draggable={!single}
            onDragStart={() => setDrag(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (drag !== null) move(drag, i);
              setDrag(null);
            }}
            className={`group relative overflow-hidden rounded-lg border bg-cream-100 ${
              i === 0 && !single ? "border-forest-700" : "border-cream-200"
            } ${drag === i ? "opacity-50" : ""} ${single ? "" : "cursor-grab"}`}
          >
            <div className={`relative ${aspect}`}>
              <Image src={src} alt="" fill sizes="160px" className="object-contain" />
            </div>
            {i === 0 && !single && (
              <span className="absolute left-1 top-1 rounded bg-forest-800 px-1.5 py-0.5 text-[0.7rem] font-semibold text-white">
                Main
              </span>
            )}
            <div className="flex border-t border-cream-200 bg-white text-sm font-semibold">
              {!single && i > 0 && (
                <button type="button" onClick={() => move(i, 0)} className="min-h-11 flex-1 hover:bg-cream-100">
                  Make main
                </button>
              )}
              <button
                type="button"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                className="min-h-11 flex-1 text-red-700 hover:bg-red-50"
                aria-label={`Remove photo ${i + 1}`}
              >
                Remove
              </button>
            </div>
          </li>
        ))}

        {uploading.map((u) => (
          <li key={u.name} className={`grid place-items-center rounded-lg border border-dashed border-cream-200 bg-white p-2 text-center ${aspect}`}>
            <span className="text-xs text-ink-muted">
              Uploading {u.pct}%
              <span className="mt-1 block h-1.5 w-20 overflow-hidden rounded-full bg-cream-200">
                <span className="block h-full bg-forest-800 transition-all" style={{ width: `${u.pct}%` }} />
              </span>
            </span>
          </li>
        ))}

        {(single || value.length < max) && uploading.length === 0 && (
          <li>
            <label
              htmlFor={id}
              className={`flex h-full min-h-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-cream-200 bg-white p-3 text-center text-sm font-semibold text-forest-800 hover:border-forest-700 ${single && value.length ? "" : aspect}`}
            >
              {single && value.length ? "Replace photo" : single ? "Upload photo" : "Add photos"}
              <span className="text-xs font-normal text-ink-muted">JPG, PNG or WebP, up to {MAX_MB} MB</span>
            </label>
            <input
              ref={inputRef}
              id={id}
              type="file"
              accept="image/*"
              multiple={!single}
              onChange={(e) => pick(e.target.files)}
              className="sr-only"
            />
          </li>
        )}
      </ul>
      {!single && value.length > 1 && <p className="mt-2 text-xs text-ink-muted">Drag photos to change their order.</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** A single-photo uploader. */
export function SingleImage(props: Omit<Props, "value" | "onChange" | "max"> & { value: string; onChange: (url: string) => void }) {
  const { value, onChange, ...rest } = props;
  return <ImageUploader {...rest} max={1} value={value ? [value] : []} onChange={(urls) => onChange(urls[0] ?? "")} />;
}


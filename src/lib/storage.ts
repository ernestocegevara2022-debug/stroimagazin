import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
export const MAX_IMAGES = 8;
/** Local development image adapter; production can replace it with an S3/MinIO adapter. */
export async function saveImages(files: File[]) {
  if (files.length > MAX_IMAGES) throw new Error("Можно загрузить не более 8 изображений");
  await mkdir(path.join(process.cwd(), "public", "uploads"), { recursive: true });
  return Promise.all(files.map(async (file) => {
    if (!allowed.has(file.type) || file.size > MAX_IMAGE_SIZE) throw new Error("Разрешены JPEG, PNG, WebP до 5 МБ");
    const extension = file.type.split("/")[1] === "jpeg" ? "jpg" : file.type.split("/")[1];
    const filename = `${randomUUID()}.${extension}`;
    await writeFile(path.join(process.cwd(), "public", "uploads", filename), Buffer.from(await file.arrayBuffer()));
    return `/uploads/${filename}`;
  }));
}

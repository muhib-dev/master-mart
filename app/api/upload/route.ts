import { AppError } from "@/core/errors";
import { requireRole } from "@/lib/auth-guards";
import { uploadProductImage } from "@/lib/cloudinary";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp", "image/avif"]);

function mimeFromDataUrl(image: string): { mime: string; payload: string } {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(image);
  const declared = match?.[1];
  const payload = match?.[2];
  if (!declared || !payload) throw new AppError(400, "Missing or invalid image payload");
  const mime = declared === "image/jpg" ? "image/jpeg" : declared;
  if (!ALLOWED_MIME.has(mime)) {
    throw new AppError(400, "Unsupported image type. Use PNG, JPEG, WebP or AVIF.");
  }
  return { mime, payload: payload.replace(/\s/g, "") };
}

function matchesMagic(buf: Buffer, mime: string): boolean {
  if (mime === "image/png") {
    return buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === "image/jpeg") {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/webp") {
    return (
      buf.length >= 12 &&
      buf.toString("ascii", 0, 4) === "RIFF" &&
      buf.toString("ascii", 8, 12) === "WEBP"
    );
  }
  if (mime === "image/avif") {
    if (buf.length < 12) return false;
    const brand = buf.toString("ascii", 4, 8);
    if (brand !== "ftyp") return false;
    const brands = buf.toString("ascii", 8, Math.min(buf.length, 32));
    return brands.includes("avif") || brands.includes("avis");
  }
  return false;
}

export async function POST(request: Request) {
  try {
    await requireRole("admin");

    const body = (await request.json()) as { image?: string };
    const image = body.image;
    if (!image) throw new AppError(400, "Missing or invalid image payload");
    if (image.length > (MAX_IMAGE_BYTES * 4) / 3) {
      throw new AppError(413, "Image is too large (max ~8 MB)");
    }

    const { mime, payload } = mimeFromDataUrl(image);
    const buf = Buffer.from(payload, "base64");
    if (buf.length > MAX_IMAGE_BYTES) {
      throw new AppError(413, "Image is too large (max ~8 MB)");
    }
    if (!matchesMagic(buf, mime)) {
      throw new AppError(400, "Image data does not match the declared type");
    }

    const url = await uploadProductImage(image);
    return Response.json({ success: true, url });
  } catch (error) {
    const status = error instanceof AppError ? error.statusCode : 500;
    const message = error instanceof AppError ? error.message : "Image upload failed";
    if (status === 500) console.error("POST /api/upload", error);
    return Response.json({ error: message }, { status });
  }
}

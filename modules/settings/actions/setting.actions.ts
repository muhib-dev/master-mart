"use server";

import { revalidatePath } from "next/cache";
import { connectDB } from "@/core/db/connect";
import { ok, fail, type ActionResult } from "@/core/types";
import { requireRole } from "@/lib/auth-guards";
import { SettingModel } from "../models/setting.model";
import { chatSupportSchema, commerceSchema } from "../schemas/setting.schema";
import {
  DEFAULT_CHAT_SUPPORT,
  DEFAULT_COMMERCE,
  SETTING_KEYS,
  type ChatSupportSettings,
  type CommerceSettings,
} from "../types/setting.types";

async function readSetting<T>(key: string, fallback: T): Promise<T> {
  await connectDB();
  const doc = await SettingModel.findOne({ key }).lean();
  if (!doc) return fallback;
  try {
    return { ...fallback, ...(JSON.parse(doc.value) as T) };
  } catch {
    return fallback;
  }
}

async function writeSetting(key: string, value: unknown): Promise<void> {
  await connectDB();
  await SettingModel.updateOne(
    { key },
    { $set: { value: JSON.stringify(value) } },
    { upsert: true }
  );
}

function revalidatePublicSurface() {
  revalidatePath("/");
  revalidatePath("/(public)/products/[slug]", "page");
  revalidatePath("/admin/settings");
}

// ── PUBLIC reads (safe subset only) ─────────────────────────────────────────

/** Storefront chat bubble config. Contains no secrets by design. */
export async function getChatSupportSettings(): Promise<ChatSupportSettings> {
  return readSetting(SETTING_KEYS.chatSupport, DEFAULT_CHAT_SUPPORT);
}

/** Delivery fee, free-delivery threshold and ETA. No secrets. */
export async function getCommerceSettings(): Promise<CommerceSettings> {
  return readSetting(SETTING_KEYS.commerce, DEFAULT_COMMERCE);
}

// ── ADMIN reads ─────────────────────────────────────────────────────────────

export async function getChatSupportSettingsAdmin(): Promise<ChatSupportSettings> {
  await requireRole("admin");
  return readSetting(SETTING_KEYS.chatSupport, DEFAULT_CHAT_SUPPORT);
}

export async function getCommerceSettingsAdmin(): Promise<CommerceSettings> {
  await requireRole("admin");
  return readSetting(SETTING_KEYS.commerce, DEFAULT_COMMERCE);
}

// ── ADMIN mutations ─────────────────────────────────────────────────────────

export async function updateChatSupportSettings(
  input: unknown
): Promise<ActionResult<ChatSupportSettings>> {
  try {
    await requireRole("admin");
    const data = chatSupportSchema.parse(input);
    await writeSetting(SETTING_KEYS.chatSupport, data);
    revalidatePublicSurface();
    return ok(data);
  } catch (error) {
    return fail(error, "Failed to save chat support settings");
  }
}

export async function updateCommerceSettings(
  input: unknown
): Promise<ActionResult<CommerceSettings>> {
  try {
    await requireRole("admin");
    const data = commerceSchema.parse(input);
    await writeSetting(SETTING_KEYS.commerce, data);
    revalidatePublicSurface();
    return ok(data);
  } catch (error) {
    return fail(error, "Failed to save delivery settings");
  }
}

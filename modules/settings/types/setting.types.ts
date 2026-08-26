/**
 * Settings are split on a hard security boundary:
 *
 *  - PUBLIC settings (chat support, commerce pricing) render on the storefront
 *    and may be returned to any client.
 *  - SECRET settings must NEVER be returned to a non-admin caller.
 */

import { siteConfig } from "@/core/config";

export type ChatSupportSettings = {
  activePlatform: "facebook" | "whatsapp" | "both" | "none";
  facebookUrl: string;
  whatsappNumber: string;
  whatsappMessage: string;
};

export type CommerceSettings = {
  deliveryFee: number;
  freeDeliveryEnabled: boolean;
  freeDeliveryThreshold: number;
  etaMinutes: number;
};

export const SETTING_KEYS = {
  chatSupport: "chat_support",
  commerce: "commerce",
} as const;

export type SettingKey = (typeof SETTING_KEYS)[keyof typeof SETTING_KEYS];

export const DEFAULT_CHAT_SUPPORT: ChatSupportSettings = {
  activePlatform: "facebook",
  facebookUrl: "https://www.facebook.com/MasterMart007",
  whatsappNumber: "",
  whatsappMessage: "",
};

export const DEFAULT_COMMERCE: CommerceSettings = {
  deliveryFee: siteConfig.commerce.deliveryFee,
  freeDeliveryEnabled: true,
  freeDeliveryThreshold: siteConfig.commerce.freeDeliveryThreshold,
  etaMinutes: siteConfig.commerce.defaultEtaMinutes,
};

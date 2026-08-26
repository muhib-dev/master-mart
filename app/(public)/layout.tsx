import { Footer } from "@/components/shared/footer";
import { Header } from "@/components/shared/header";
import { SupportBubble } from "@/components/shared/support-bubble";
import { LanguageProvider } from "@/hooks/use-language";
import { CartProvider } from "@/modules/orders";
import {
  DEFAULT_CHAT_SUPPORT,
  DEFAULT_COMMERCE,
  getChatSupportSettings,
  getCommerceSettings,
} from "@/modules/settings";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [chatSettings, commerce] = await Promise.all([
    getChatSupportSettings().catch(() => DEFAULT_CHAT_SUPPORT),
    getCommerceSettings().catch(() => DEFAULT_COMMERCE),
  ]);

  return (
    <LanguageProvider>
      <CartProvider commerce={commerce}>
        <div className="flex min-h-dvh flex-col">
          <Header commerce={commerce} />
          <div className="grow">{children}</div>
          <SupportBubble settings={chatSettings} />
          <Footer settings={chatSettings} />
        </div>
      </CartProvider>
    </LanguageProvider>
  );
}

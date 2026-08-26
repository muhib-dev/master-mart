import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/modules/admin";
import {
  ChatSettingsForm,
  CommerceSettingsForm,
  getChatSupportSettingsAdmin,
  getCommerceSettingsAdmin,
} from "@/modules/settings";

export const metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const [commerce, chat] = await Promise.all([
    getCommerceSettingsAdmin(),
    getChatSupportSettingsAdmin(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Delivery pricing and customer chat support."
      />

      <Tabs defaultValue="delivery">
        <TabsList>
          <TabsTrigger value="delivery">Delivery and pricing</TabsTrigger>
          <TabsTrigger value="chat">Chat support</TabsTrigger>
        </TabsList>

        <TabsContent value="delivery">
          <Card>
            <CardHeader>
              <CardTitle>Delivery and pricing</CardTitle>
              <CardDescription>
                Controls the cart banner, header promo, and the fee charged at checkout.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CommerceSettingsForm initial={commerce} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="chat">
          <Card>
            <CardHeader>
              <CardTitle>Chat support</CardTitle>
              <CardDescription>
                The floating Messenger / WhatsApp bubble on the storefront.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ChatSettingsForm initial={chat} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

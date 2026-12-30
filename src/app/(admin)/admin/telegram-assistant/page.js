import TelegramAssistantPage from "@/routes/telegram-control";

export const metadata = {
  title: "Telegram Assistant | Admin Panel",
  description: "Manage Telegram Assistant bot, channels, linked users, and escalations",
};

export default function AdminTelegramAssistantRoute() {
  return <TelegramAssistantPage />;
}

import SupportTicketsPage from "@/routes/customer-support";

export const metadata = {
  title: "Customer Support | ChronosX Admin",
  description: "Customer support ticket queue, assignment, and status management",
};

export default function CustomerSupportPage() {
  return <SupportTicketsPage />;
}

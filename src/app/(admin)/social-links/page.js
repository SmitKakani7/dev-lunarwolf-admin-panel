import { redirect } from "next/navigation";

export default function SocialLinksPage() {
  redirect("/settings?tab=social-links");
}

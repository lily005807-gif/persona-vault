import { ContactDetailScreen } from "@/components/screens/ContactDetailScreen";

export default async function ContactDetailPage({
  params,
}: { params: Promise<{ contactId: string }> }) {
  const { contactId } = await params;
  // personaId 为空时从 contact 本身推断；页面通用
  return <ContactDetailScreen personaId="" contactId={contactId} />;
}

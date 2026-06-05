import { ContactDetailScreen } from "@/components/screens/ContactDetailScreen";

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string; contactId: string }>;
}) {
  const { id, contactId } = await params;
  return <ContactDetailScreen personaId={id} contactId={contactId} />;
}

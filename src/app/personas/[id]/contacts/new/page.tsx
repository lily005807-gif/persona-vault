import { ContactCreateScreen } from "@/components/screens/ContactCreateScreen";

export default async function ContactNewPage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ContactCreateScreen personaId={id} />;
}

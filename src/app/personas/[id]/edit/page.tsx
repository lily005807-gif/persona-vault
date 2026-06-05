import { PersonaFormScreen } from "@/components/screens/PersonaFormScreen";

export default async function PersonaEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PersonaFormScreen personaId={id} mode="edit" />;
}

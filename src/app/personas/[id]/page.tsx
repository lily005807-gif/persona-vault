import { PersonaDetailScreen } from "@/components/screens/PersonaDetailScreen";

export default async function PersonaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PersonaDetailScreen personaId={id} />;
}

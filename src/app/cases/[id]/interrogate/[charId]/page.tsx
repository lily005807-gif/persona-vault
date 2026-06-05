"use client";
import { InterrogationScreen } from "@/components/screens/InterrogationScreen";
import { use } from "react";

export default function InterrogatePage({ params }: { params: Promise<{ id: string; charId: string }> }) {
  const { id, charId } = use(params);
  return <InterrogationScreen caseId={Number(id)} interrogatorId={Number(charId)} />;
}

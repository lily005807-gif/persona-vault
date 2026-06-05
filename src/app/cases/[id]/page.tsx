"use client";
import { CaseDetailScreen } from "@/components/screens/CaseDetailScreen";
import { use } from "react";

export default function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <CaseDetailScreen caseId={Number(id)} />;
}

import type { Metadata } from "next";
import { LandingScreen } from "@/components/screens/LandingScreen";

export const metadata: Metadata = {
  title: "Persona Vault — Manage Your Social Identities",
  description: "Keep your personas consistent, protect your privacy, and track what you've said to whom.",
};

export default function LandingPage() {
  return <LandingScreen />;
}

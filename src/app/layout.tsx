import type { Metadata } from "next";
import "./globals.css";
import "./shell.css";
import "./shell-fixes.css";
import "./shell-feedback.css";
import "./project-scroll.css";
import "./setup-path.css";
import "./crew.css";
import "./release.css";
import "./journey.css";
import "./workspace.css";
import { AppShell } from "@/components/AppShell";
import { loadShellWorkspace } from "@/data/shell";
import {Suspense} from "react";

export const metadata: Metadata = {
  title: "Pocket Influencer · 0-2s Hooks & 28s Prompter",
  description: "Pocket Influencer — 0-2s visual stunt hooks, 28s teleprompter, viral forensic link breakdown, and automated engagement for next-gen creators.",
};
export default async function RootLayout({children}:{children:React.ReactNode}){const workspace=await loadShellWorkspace();return <html lang="en"><body><Suspense fallback={<main className="content" aria-busy="true">Preparing your workspace…</main>}><AppShell workspace={workspace}>{children}</AppShell></Suspense></body></html>}

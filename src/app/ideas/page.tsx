import { IdeaWorkspace } from "@/components/IdeaWorkspace";
import { loadSelectedIdeas } from "@/data/ideas";
import { loadRadar } from "@/data/radar";
import { currentUser } from "@/lib/current-user";
import { subscriptionMode } from "@/assistant/state";
import "./ideas.css";

export const maxDuration = 240;

export default async function Ideas({ searchParams }: { searchParams: Promise<{ new?: string; seed?: string; title?: string }> }) {
  const query = await searchParams;
  const [selectedIdeas, radar, user] = await Promise.all([loadSelectedIdeas(), loadRadar(), currentUser()]);
  const assistantMode = user ? await subscriptionMode(user.id) : false;
  return (
    <IdeaWorkspace
      selectedIdeas={selectedIdeas}
      radar={radar}
      openComposer={query.new === "1" || Boolean(query.seed)}
      initialIdea={query.seed ?? ""}
      initialTitle={query.title ?? ""}
      assistantMode={assistantMode}
    />
  );
}

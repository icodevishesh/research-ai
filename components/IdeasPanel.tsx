"use client";

import { memo } from "react";
import type { Idea } from "@/lib/types";
import { useResearchStore } from "@/store/research";
import { Card, PlatformBadge, Tag } from "./ui";

const IdeaCard = memo(function IdeaCard({
  idea,
  saved,
  onToggle,
}: {
  idea: Idea;
  saved: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex flex-wrap items-center gap-2">
        <PlatformBadge platform={idea.platform} />
        <Tag>{idea.format}</Tag>
        <span className="ml-auto text-xs text-white/50">{idea.effort} effort</span>
      </div>

      <h3 className="mt-4 text-base font-medium">{idea.title}</h3>
      <p className="mt-2 text-sm italic text-brand-light">
        Hook: &ldquo;{idea.hook}&rdquo;
      </p>
      <p className="mt-3 text-sm leading-relaxed text-white/70">{idea.rationale}</p>
      <p className="mt-3 text-xs text-white/50">Inspired by: {idea.basedOn}</p>

      <button
        type="button"
        aria-pressed={saved}
        onClick={() => onToggle(idea.id)}
        className={`mt-5 self-start rounded-xl px-4 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light ${
          saved
            ? "bg-brand text-white"
            : "border border-white/15 text-white hover:border-brand-light"
        }`}
      >
        {saved ? "Saved ✓" : "Save idea"}
      </button>
    </Card>
  );
});

function IdeasPanel({ ideas }: { ideas: Idea[] }) {
  const savedIdeas = useResearchStore((s) => s.savedIdeas);
  const toggleIdea = useResearchStore((s) => s.toggleIdea);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {ideas.map((idea) => (
        <IdeaCard
          key={idea.id}
          idea={idea}
          saved={savedIdeas.includes(idea.id)}
          onToggle={toggleIdea}
        />
      ))}
    </div>
  );
}

export default memo(IdeasPanel);

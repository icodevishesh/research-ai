"use client";

import { memo } from "react";
import type { Improvement } from "@/lib/types";
import { Card } from "./ui";

const IMPACT_STYLE: Record<Improvement["impact"], string> = {
  High: "bg-brand text-white",
  Medium: "bg-brand/25 text-brand-light",
  Low: "bg-white/10 text-white/70",
};

const ImprovementCard = memo(function ImprovementCard({
  item,
}: {
  item: Improvement;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-medium">{item.area}</h3>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${IMPACT_STYLE[item.impact]}`}
        >
          {item.impact} impact
        </span>
      </div>
      <dl className="mt-3 space-y-3 text-sm">
        <div>
          <dt className="text-white/50">What they do better</dt>
          <dd className="mt-0.5 leading-relaxed text-white/80">{item.gap}</dd>
        </div>
        <div>
          <dt className="text-white/50">What you can do</dt>
          <dd className="mt-0.5 leading-relaxed">{item.action}</dd>
        </div>
      </dl>
    </Card>
  );
});

function ImprovementsPanel({ items }: { items: Improvement[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {items.map((i) => (
        <ImprovementCard key={i.id} item={i} />
      ))}
    </div>
  );
}

export default memo(ImprovementsPanel);

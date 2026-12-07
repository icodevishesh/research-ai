"use client";

import { ProfilesView } from "@/components/ProfilesView";

export default function CompetitorsPage() {
  return (
    <ProfilesView
      relationship="competitor"
      title="Competitor profiles"
      subtitle="Add and track competitors' public profiles."
      listHeading="Competitors"
      emptyText="No competitors yet. Add one above to get started."
    />
  );
}

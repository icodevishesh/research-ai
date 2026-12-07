"use client";

import { ProfilesView } from "@/components/ProfilesView";

export default function MyProfilesPage() {
  return (
    <ProfilesView
      relationship="own"
      title="My profiles"
      subtitle="Add and track your own public profiles to benchmark against competitors."
      listHeading="Your profiles"
      emptyText="You haven't added any of your profiles yet. Add one above to get started."
    />
  );
}

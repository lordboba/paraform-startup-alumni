import type { Metadata } from "next";
import { TalentMap } from "@/components/talent-map";
import { PageHeader } from "@/components/ui";
import { counts } from "@/lib/data";
import { mapViews } from "@/lib/geo";

export const metadata: Metadata = { title: "Map" };

export default function MapPage() {
  const world = mapViews.find((view) => view.key === "world")!;
  const us = mapViews.find((view) => view.key === "us")!;
  return (
    <>
      <PageHeader title="Map">
        Where the founders studied: {counts.schools} schools in {world.regions.length} countries and{" "}
        {us.regions.filter((region) => region.founders).length} US states. Each place is ranked by the founders who
        studied there, and by where those founders went on to build.
      </PageHeader>
      <TalentMap views={mapViews} />
    </>
  );
}

import type { FounderCardData } from "@/components/founder-card";
import type { Founder } from "./types";

/** The slim shape client components receive, so the full dataset stays on the server. */
export const toCard = (founder: Founder): FounderCardData => ({
  slug: founder.slug,
  name: founder.name,
  image: founder.profile.image,
  startups: founder.startups.map((s) => s.name),
  schools: founder.schools,
  links: founder.profile.links,
});

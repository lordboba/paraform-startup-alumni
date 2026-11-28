import Link from "next/link";
import type { ProfileLinks } from "@/lib/types";
import { Avatar } from "./avatar";
import { SocialLinks } from "./social-links";

export type FounderCardData = {
  slug: string;
  name: string;
  image?: string;
  startups: string[];
  schools: string[];
  links?: ProfileLinks;
};

export function FounderCard({ founder }: { founder: FounderCardData }) {
  return (
    <li className="group relative flex min-w-0 gap-3.5 border-b border-line py-4">
      <Avatar name={founder.name} src={founder.image} size={56} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/founders/${founder.slug}`} className="truncate font-medium after:absolute after:inset-0">
            {founder.name}
          </Link>
          <div className="relative z-10 -my-1 shrink-0">
            <SocialLinks links={founder.links} name={founder.name} />
          </div>
        </div>
        <p className="truncate text-sm">{founder.startups.join(", ")}</p>
        <p className="truncate text-sm text-muted">{founder.schools.join(" · ") || "School not documented"}</p>
      </div>
    </li>
  );
}

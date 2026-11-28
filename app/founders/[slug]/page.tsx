import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { SocialLinks } from "@/components/social-links";
import { SchoolLink, Section, SourceLink, Table } from "@/components/ui";
import { founders, getFounder } from "@/lib/data";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => founders.map((f) => ({ slug: f.slug }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const founder = getFounder((await params).slug);
  return { title: founder?.name };
}

const STATUS = {
  included: "Counted",
  excluded: "Not counted",
  sensitivity: "Alternative roster only",
} as const;

export default async function FounderPage({ params }: Params) {
  const founder = getFounder((await params).slug);
  if (!founder) notFound();
  const { profile } = founder;

  return (
    <>
      <div className="flex flex-col gap-6 pb-10 pt-12 sm:flex-row sm:items-start sm:gap-8 sm:pt-16">
        <Avatar name={founder.name} src={profile.image} size={144} priority />
        <div className="min-w-0">
          <p className="mb-2 text-sm text-muted">
            <Link className="link" href="/founders">
              Founders
            </Link>
          </p>
          <h1 className="text-3xl font-medium leading-tight tracking-tight sm:text-4xl">{founder.name}</h1>
          <p className="mt-2">
            {founder.startups.map((startup, i) => (
              <span key={startup.slug}>
                {i ? ", " : ""}
                <Link className="link" href={`/startups/${startup.slug}`}>
                  {startup.name}
                </Link>
              </span>
            ))}
          </p>
          <div className="mt-5">
            <SocialLinks links={profile.links} name={founder.name} labeled />
          </div>
          {profile.imageCredit ? (
            <p className="mt-4 text-xs text-muted">
              Photo: <SourceLink href={profile.imageCredit.url}>{profile.imageCredit.label}</SourceLink>
            </p>
          ) : null}
        </div>
      </div>

      <Section title="Education">
        {founder.education.length ? (
          <Table
            head={["School", "Treatment", "Note", "Source"]}
            rows={founder.education.map((e) => [
              <SchoolLink key="s" name={e.school} />,
              STATUS[e.status],
              e.note ?? "",
              <SourceLink key="l" href={e.source} />,
            ])}
          />
        ) : (
          <p className="text-muted">No college attendance has been publicly verified.</p>
        )}
      </Section>

      <Section title="Founding roles">
        <ul className="grid gap-6">
          {founder.roles.map((role) => {
            const startup = founder.startups.find((s) => s.rank === role.rank)!;
            return (
              <li key={role.rank} className="max-w-2xl">
                <p>
                  <Link className="link font-medium" href={`/startups/${startup.slug}`}>
                    {startup.name}
                  </Link>
                  <span className="text-muted">
                    {" "}
                    · Rank {startup.rank} · {role.roster === "core" ? "Core roster" : "Alternative roster"}
                  </span>
                </p>
                {role.note ? <p className="mt-1 text-sm text-muted">{role.note}</p> : null}
                <p className="mt-1 text-sm">
                  <SourceLink href={role.source}>Roster source</SourceLink>
                </p>
              </li>
            );
          })}
        </ul>
      </Section>
    </>
  );
}

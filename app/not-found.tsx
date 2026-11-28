import Link from "next/link";
import { PageHeader } from "@/components/ui";

export default function NotFound() {
  return (
    <PageHeader title="Page not found">
      <Link className="link" href="/">
        Back to the overview
      </Link>
    </PageHeader>
  );
}

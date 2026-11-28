import Image from "next/image";
import { initials } from "@/lib/format";

type Props = { name: string; src?: string; size?: number; className?: string; priority?: boolean };

/** Founder photo, or initials on a neutral tile when no photo is on file. */
export function Avatar({ name, src, size = 48, className = "", priority }: Props) {
  const box = { width: size, height: size };
  if (!src) {
    return (
      <span
        aria-hidden="true"
        style={{ ...box, fontSize: Math.max(11, size * 0.34) }}
        className={`inline-flex shrink-0 items-center justify-center rounded-md bg-wash font-medium text-faint ${className}`}
      >
        {initials(name)}
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt=""
      width={size}
      height={size}
      style={box}
      sizes={`${size}px`}
      priority={priority}
      className={`shrink-0 rounded-md bg-wash object-cover ${className}`}
    />
  );
}

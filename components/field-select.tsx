import { groups } from "@/lib/fields";

export function FieldSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <label className="relative inline-block max-w-full">
      <select aria-label="Alumni field or degree benchmark" value={value} onChange={e => onChange(e.target.value)}
        className="w-full max-w-full cursor-pointer appearance-none truncate rounded-full border border-neutral-300 bg-white py-2 pr-9 pl-4 text-base font-medium">
        {groups.map(group => (
          <optgroup key={group.name} label={group.name}>
            {group.options.map(o => (
              <option key={o.id} value={o.id}>
                {o.name} {o.level === "bachelors" ? "· Bachelor’s" : o.level === "masters" ? "· Master’s" : "alumni"}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-4 size-2 -translate-y-1.5 rotate-45 border-r-2 border-b-2" />
    </label>
  );
}

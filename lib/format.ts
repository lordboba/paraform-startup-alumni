export const pct = (value: number, digits = 1) => `${(value * 100).toFixed(digits)}%`;
export const num = (value: number) => value.toLocaleString("en-US");
export const score = (value: number) => value.toFixed(3);
export const rate = (value: number) => value.toFixed(2);
export const times = (value: number) => `${value.toFixed(value < 10 ? 1 : 0)}×`;

export const initials = (name: string) => {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
};

export const hostname = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** Parse a whole percentage while allowing an empty field during editing. */
export function parseVolumePercent(value: string): number | undefined {
  if (!/^\d{1,3}$/.test(value)) return undefined;
  const percent = Number(value);
  return percent <= 100 ? percent / 100 : undefined;
}

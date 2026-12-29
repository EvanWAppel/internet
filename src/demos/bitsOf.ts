export function bitsOf(input: string): number[] {
  const bytes = new TextEncoder().encode(input || " ");
  return [...bytes.slice(0, 4)].flatMap((byte) =>
    [...byte.toString(2).padStart(8, "0")].map(Number),
  );
}

// Vite resolves the available filenames at build time. Only the URL for a rendered
// reviewer is requested, and a returning guest keeps the same portrait across stays.
const portraits = import.meta.glob<string>('../assets/reviewers/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

export function reviewerPortrait(name: string, original?: string | null) {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return portraits[`../assets/reviewers/${slug}.webp`] ?? original ?? null;
}

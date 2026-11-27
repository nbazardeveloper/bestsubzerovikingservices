// Keyword map linking services to blog articles. A service and an article are
// related when the article's title/slug contains one of the service's
// keywords (matched at the start of a word, so "refrigerator" also matches
// "refrigerators"). Edit this table to change the internal-link graph; both
// directions (service -> guides, article -> services) read from it.
const SERVICE_KEYWORDS: Record<string, string[]> = {
  "refrigerator-freezer-repair": [
    "refrigerator",
    "freezer",
    "sub zero repair",
    "sub zero the best",
  ],
  "ice-maker-repair": ["ice maker"],
  "wine-cooler-repair": ["wine cooler", "wine fridge"],
  "range-stove-repair": ["stove", "range repair", "ranges"],
  "range-hood-repair": ["range hood", "ventilation", "exhaust hood"],
  "oven-repair": ["oven"],
  "cooktop-repair": ["cooktop"],
  "microwave-repair": ["microwave"],
  "warming-drawer-repair": ["warming drawer"],
  "outdoor-kitchen-bbq-repair": ["outdoor kitchen", "bbq", "grill"],
  "preventive-maintenance": ["maintenance", "tune up"],
};

function normalize(s: string): string {
  return ` ${s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()}`;
}

function matches(text: string, keywords: string[] | undefined): boolean {
  if (!keywords) return false;
  const t = normalize(text);
  return keywords.some((k) => t.includes(normalize(k)));
}

export function guidesForService<T extends { title: string; slug: string }>(
  serviceSlug: string,
  posts: T[],
  limit = 6,
): T[] {
  const kw = SERVICE_KEYWORDS[serviceSlug];
  return posts.filter((p) => matches(`${p.title} ${p.slug}`, kw)).slice(0, limit);
}

export function servicesForPost<S extends { slug: string }>(
  post: { title: string; slug: string },
  services: S[],
  limit = 4,
): S[] {
  const text = `${post.title} ${post.slug}`;
  return services.filter((s) => matches(text, SERVICE_KEYWORDS[s.slug])).slice(0, limit);
}

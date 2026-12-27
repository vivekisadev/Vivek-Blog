import tagMap from "@/lib/tag-map.json"

export const POSTER_GROUPS = [
  "security",
  "rewards",
  "hardware",
  "performance",
  "ai",
  "algorithms",
  "automation",
  "architecture",
  "backend",
  "frontend",
  "dev-life",
  "dev",
] as const

export type PosterGroup = (typeof POSTER_GROUPS)[number]

/**
 * Rich title/excerpt keywords aligned with the 12 poster groups so posts
 * without matching explicit tags still get an accurate illustration instead
 * of every post defaulting to dev.webp (keyboard).
 */
const CONTENT_HINTS: Record<PosterGroup, string[]> = {
  security: [
    "security", "cybersecurity", "xss", "csrf", "vulnerability", "zero day",
    "ransomware", "phishing", "pentest", "penetration", "attack", "attacks",
    "injection", "supply chain", "https", "encryption", "auth", "firewall",
  ],
  rewards: [
    "giveaway", "free", "locked", "month", "pricing", "subscription", "funding",
    "funds", "prize", "prizes", "reward", "rewards", "hackathon", "bounty",
    "grant", "startup", "wallet", "expensive", "paying", "investment",
  ],
  hardware: [
    "ram", "ddr5", "ddr6", "hardware", "gpu", "cpu", "memory", "silicon", "chip", "pc",
  ],
  performance: [
    "performance", "fast", "faster", "speed", "optimization", "latency",
    "benchmark", "mb", "under 2 mb", "lightweight", "forever", "bundle", "bundler",
  ],
  ai: [
    "ai", "openai", "chatgpt", "gpt", "claude", "anthropic", "gemini", "llama",
    "mistral", "ollama", "llm", "llms", "agent", "agents", "rag", "vector",
    "prompt", "hallucination", "hallucinations", "multimodal", "copilot", "cursor", "packlm",
  ],
  algorithms: [
    "dsa", "algorithm", "algorithms", "leetcode", "100 days", "day 1", "day 01",
    "day 02", "day 03", "day 04", "day 05", "sorting", "array", "pointer", "pi day", "math",
  ],
  automation: [
    "cli", "duck cli", "automation", "workflow", "workflows", "devops", "ci cd",
    "cicd", "github actions", "script", "bot", "extension", "extensions", "headless",
  ],
  architecture: [
    "architecture", "system design", "monorepo", "turborepo", "cloudflare",
    "serverless", "workers", "distributed", "websocket", "websockets", "sync", "syncs",
  ],
  backend: [
    "backend", "database", "postgresql", "postgres", "mongodb", "redis", "memcached",
    "prisma", "drizzle", "orm", "graphql", "rest", "trpc", "api", "rate limiting",
    "node", "nodejs", "bun", "docker", "kubernetes", "golang",
  ],
  frontend: [
    "frontend", "react", "nextjs", "next js", "svelte", "astro", "css", "tailwind",
    "flexbox", "grid", "framer motion", "gsap", "animation", "animations",
    "shadcn", "radix", "mui", "ui", "ux", "design", "interface", "interfaces", "dark mode",
  ],
  "dev-life": [
    "what am i doing", "daily life", "grinding", "productivity", "killer", "crazy",
    "disaster", "meme", "memes", "struggles", "humor", "april fools", "10x developer",
    "senior dev", "junior dev", "career", "sunday reads", "roundup", "love", "only see you",
  ],
  dev: [
    "typescript", "javascript", "rust", "webassembly", "git", "clean code", "codebase",
  ],
}

export function normalizePosterTag(tag: string): string {
  return String(tag)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
}

export function resolvePosterFromTags(
  tags?: readonly string[] | null,
  fallbackText?: string
): string {
  const mapRecord = tagMap as Record<PosterGroup, string[]>

  // 1. Exact tag matching in tag-map.json file order (specific groups before generic "dev")
  if (tags && tags.length > 0) {
    const normalizedSet = new Set<string>()
    for (const raw of tags) {
      if (!raw) continue
      const norm = normalizePosterTag(raw)
      if (norm) {
        normalizedSet.add(norm)
        if (raw.includes("&") || raw.includes("/")) {
          for (const part of raw.split(/[&/]/)) {
            const sub = normalizePosterTag(part)
            if (sub) normalizedSet.add(sub)
          }
        }
      }
    }

    // Scan specific groups first (everything except the final catch-all "dev")
    for (const group of POSTER_GROUPS) {
      if (group === "dev") continue
      const aliases = mapRecord[group]
      if (Array.isArray(aliases) && aliases.some((alias) => normalizedSet.has(alias))) {
        return `/posters/${group}.webp`
      }
    }

    // Before falling back to generic "dev.webp", check if title/excerpt has a specific topic!
    if (fallbackText) {
      const inferred = inferGroupFromText(fallbackText)
      if (inferred && inferred !== "dev") {
        return `/posters/${inferred}.webp`
      }
    }

    // Finally check "dev" group
    if (mapRecord.dev?.some((alias) => normalizedSet.has(alias))) {
      return "/posters/dev.webp"
    }
  }

  // 2. If tags were absent or unmapped, infer from title/excerpt
  if (fallbackText) {
    const inferred = inferGroupFromText(fallbackText)
    if (inferred) {
      return `/posters/${inferred}.webp`
    }
  }

  return "/posters/dev.webp"
}

function inferGroupFromText(text: string): PosterGroup | null {
  const normText = ` ${normalizePosterTag(text)} `
  let bestGroup: PosterGroup | null = null
  let bestScore = 0

  for (const group of POSTER_GROUPS) {
    if (group === "dev") continue
    let score = 0
    for (const hint of CONTENT_HINTS[group]) {
      if (normText.includes(` ${hint} `)) {
        score += hint.includes(" ") ? 3 : 2
      }
    }
    if (score > bestScore) {
      bestScore = score
      bestGroup = group
    }
  }

  return bestGroup
}

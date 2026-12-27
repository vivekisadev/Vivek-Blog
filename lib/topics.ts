export const TAG_CATEGORIES: Record<string, string> = {
  // Security
  'Cybersecurity': 'Security', 'Security': 'Security', 'Hacking': 'Security', 'OWASP': 'Security', 'Zero-Day': 'Security', 'XSS': 'Security', 'Pentesting': 'Security', 'Defense': 'Security', 'Auth': 'Security',
  // Rewards / Market
  'Market': 'Market', 'Startup': 'Startup', 'Funding': 'Funding', 'Giveaway': 'Rewards', 'Hackathon': 'Hackathon',
  // Hardware
  'RAM': 'Hardware', 'Hardware': 'Hardware', 'DDR5': 'Hardware', 'DDR6': 'Hardware', 'Memory': 'Hardware', 'GPU': 'Hardware', 'CPU': 'Hardware',
  // Performance
  'Performance': 'Performance', 'Optimization': 'Performance', 'Benchmark': 'Performance', 'Latency': 'Performance',
  // AI
  'AI': 'AI', 'LLM': 'AI', 'Agents': 'AI', 'Claude': 'AI', 'GPT': 'AI', 'Gemini': 'AI', 'Llama': 'AI', 'Machine Learning': 'AI', 'ML': 'AI', 'Fine-tuning': 'AI', 'Cursor': 'AI', 'Copilot': 'AI', 'AI Assistants': 'AI', 'RAG': 'AI', 'OpenAI': 'AI',
  // Algorithms
  'DSA': 'Algorithms', 'Algorithms': 'Algorithms', 'LeetCode': 'Algorithms', 'Data Structures': 'Algorithms',
  // Automation & DevOps
  'Automation': 'Automation', 'DevOps': 'DevOps', 'CI/CD': 'DevOps', 'Workflows': 'Automation', 'CLI': 'Automation',
  // Architecture
  'Architecture': 'Architecture', 'System Design': 'Architecture', 'Cloudflare': 'Architecture', 'Cloud': 'Architecture', 'Containers': 'Architecture',
  // Backend
  'Node.js': 'Backend', 'Bun': 'Backend', 'Deno': 'Backend', 'Database': 'Backend', 'MongoDB': 'Backend', 'PostgreSQL': 'Backend', 'Redis': 'Backend', 'Backend': 'Backend', 'API': 'Backend', 'Docker': 'Backend', 'Kubernetes': 'Backend', 'SQL': 'Backend',
  // Frontend
  'React': 'Frontend', 'Next.js': 'Frontend', 'Svelte': 'Frontend', 'Astro': 'Frontend', 'CSS': 'Frontend', 'Tailwind': 'Frontend', 'Frontend': 'Frontend', 'Design': 'Frontend', 'Layout': 'Frontend', 'Framer Motion': 'Frontend', 'Animation': 'Frontend', 'Animations': 'Frontend', 'Web': 'Frontend', 'Webdev': 'Frontend',
  // Dev Life
  'Career': 'Dev Life', 'Productivity': 'Dev Life', 'Memes': 'Dev Life', 'Humor': 'Dev Life', 'Goals': 'Dev Life', 'History': 'Dev Life', 'Love': 'Dev Life', 'Life': 'Dev Life',
  // Languages / Dev
  'JavaScript': 'JavaScript', 'JS': 'JavaScript', 'TypeScript': 'TypeScript', 'Rust': 'Engineering', 'Go': 'Backend', 'WASM': 'Performance', 'WebAssembly': 'Performance', 'Git': 'Engineering', 'Vercel': 'Frontend', 'Netlify': 'Frontend',
}

export const TOPIC_KEYWORDS: Record<string, string[]> = {
  'Security': [
    'security', 'cybersecurity', 'hacking', 'owasp', 'zero-day', 'xss', 'csrf',
    'pentesting', 'encryption', 'vulnerability', 'auth', 'oauth', 'ransomware', 'phishing',
  ],
  'Market': [
    'giveaway', 'pricing', 'subscription', 'funding', 'hackathon', 'bounty', 'grant', 'startup', 'expensive',
  ],
  'Hardware': [
    'hardware', 'ram', 'ddr5', 'ddr6', 'memory', 'gpu', 'cpu', 'silicon', 'chip',
  ],
  'Performance': [
    'performance', 'optimization', 'latency', 'benchmark', 'faster', 'speed', 'under 2 mb', 'mb',
  ],
  'AI': [
    'ai', 'llm', 'llms', 'gpt', 'openai', 'chatgpt', 'claude', 'anthropic', 'gemini', 'llama',
    'machine learning', 'ml', 'neural', 'token', 'tokens', 'prompt', 'agent', 'agents',
    'rag', 'embedding', 'embeddings', 'fine-tuning', 'inference', 'packlm', 'copilot', 'cursor',
  ],
  'Algorithms': [
    'dsa', 'algorithm', 'algorithms', 'leetcode', '100 days', 'sorting', 'array', 'pointers',
  ],
  'Automation': [
    'cli', 'duck cli', 'automation', 'devops', 'ci/cd', 'workflow', 'workflows', 'github actions', 'headless',
  ],
  'Architecture': [
    'architecture', 'system design', 'distributed', 'cloudflare', 'monorepo', 'turborepo', 'sync', 'websockets',
  ],
  'Backend': [
    'backend', 'api', 'apis', 'database', 'databases', 'postgres', 'postgresql', 'prisma', 'drizzle',
    'sql', 'mongodb', 'redis', 'node.js', 'nodejs', 'bun', 'deno', 'server', 'graphql', 'rest', 'docker',
  ],
  'Frontend': [
    'react', 'next.js', 'nextjs', 'svelte', 'astro', 'css', 'tailwind', 'frontend', 'ui', 'ux',
    'interface', 'interfaces', 'design', 'layout', 'framer', 'motion', 'gsap', 'animation', 'dom', 'component',
  ],
  'Dev Life': [
    'what am i doing', 'grinding', 'career', 'productivity', 'killer', 'crazy', 'disaster',
    'life', 'love', 'writing', 'reading', 'books', 'minimalism', 'focus', 'habits', 'reflection', 'memes', 'humor',
  ],
  'Engineering': [
    'typescript', 'javascript', 'rust', 'python', 'git', 'clean code', 'software',
  ],
}

const GENERIC_TAGS = new Set(['other', 'tech', 'blog', 'dev', 'india', 'weekly', 'fun'])

export function inferPostTopics(
  title: string,
  plainText: string,
  rawTags: string[] = [],
  maxSuggested: number = 3
): string[] {
  const result = new Set<string>()

  for (const raw of rawTags) {
    const trimmed = String(raw).trim()
    if (!trimmed) continue
    const mapped =
      TAG_CATEGORIES[trimmed] ||
      Object.entries(TAG_CATEGORIES).find(([k]) => k.toLowerCase() === trimmed.toLowerCase())?.[1]
    if (mapped) {
      result.add(mapped)
    } else if (!GENERIC_TAGS.has(trimmed.toLowerCase())) {
      result.add(trimmed)
    }
  }

  if (result.size === 0) {
    const titleLower = title.toLowerCase()
    const bodyLower = plainText.slice(0, 4000).toLowerCase()
    const scores: Array<{ topic: string; score: number }> = []

    for (const [topic, keywords] of Object.entries(TOPIC_KEYWORDS)) {
      let score = 0
      for (const kw of keywords) {
        const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const regex = new RegExp(`\\b${escaped}\\b`, 'g')
        const titleMatches = (titleLower.match(regex) || []).length
        const bodyMatches = (bodyLower.match(regex) || []).length
        score += titleMatches * 4 + Math.min(bodyMatches, 4)
      }
      if (score > 0) {
        scores.push({ topic, score })
      }
    }

    scores.sort((a, b) => b.score - a.score)
    for (const item of scores.slice(0, maxSuggested)) {
      result.add(item.topic)
    }
  }

  if (result.size === 0) {
    result.add('Dev Life')
  }

  return Array.from(result)
}

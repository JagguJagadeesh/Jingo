export type DocPage = {
  slug: string;
  title: string;
  description: string;
  section: string;
  order: number;
};

export const docPages: DocPage[] = [
  // Getting Started
  {
    slug: "introduction",
    title: "Introduction",
    description: "What is Jingo and why it exists",
    section: "Getting Started",
    order: 1,
  },
  {
    slug: "quickstart",
    title: "Quick Start",
    description: "Get running in 5 minutes",
    section: "Getting Started",
    order: 2,
  },
  {
    slug: "configuration",
    title: "Configuration",
    description: "Environment variables, database, AI settings",
    section: "Getting Started",
    order: 3,
  },

  // Core Concepts
  {
    slug: "architecture",
    title: "Architecture",
    description: "Request flows, AI layer, database, progress calculations",
    section: "Core Concepts",
    order: 4,
  },
  {
    slug: "api-reference",
    title: "API Reference",
    description: "Complete endpoint documentation",
    section: "Core Concepts",
    order: 5,
  },
  {
    slug: "design-system",
    title: "Design System",
    description: "JARVIS-style HUD tokens, components, patterns",
    section: "Core Concepts",
    order: 6,
  },

  // Practice Modes
  {
    slug: "modes/free-talk",
    title: "Free Talk",
    description: "Open conversation, you lead the topic",
    section: "Practice Modes",
    order: 7,
  },
  {
    slug: "modes/roleplay",
    title: "Roleplay",
    description: "Interview, phone call, shop, doctor, travel, workplace, restaurant",
    section: "Practice Modes",
    order: 8,
  },
  {
    slug: "modes/guided",
    title: "Guided Topic",
    description: "Introduce yourself, daily routine, work, weekend, food & family",
    section: "Practice Modes",
    order: 9,
  },
  {
    slug: "modes/smart-practice",
    title: "Smart Practice",
    description: "Adapts to your mistakes, recycles vocabulary, uses your level",
    section: "Practice Modes",
    order: 10,
  },

  // AI Providers
  {
    slug: "providers/openai",
    title: "OpenAI",
    description: "GPT models from OpenAI",
    section: "AI Providers",
    order: 11,
  },
  {
    slug: "providers/anthropic",
    title: "Anthropic",
    description: "Claude models from Anthropic",
    section: "AI Providers",
    order: 12,
  },
  {
    slug: "providers/gemini",
    title: "Google Gemini",
    description: "Gemini models through Google AI API",
    section: "AI Providers",
    order: 13,
  },
  {
    slug: "providers/openrouter",
    title: "OpenRouter",
    description: "Many models through one OpenAI-compatible API",
    section: "AI Providers",
    order: 14,
  },
  {
    slug: "providers/custom",
    title: "Custom OpenAI-compatible",
    description: "Any endpoint that speaks the OpenAI chat completions API",
    section: "AI Providers",
    order: 15,
  },
  {
    slug: "providers/ollama",
    title: "Ollama (local)",
    description: "A local model running on this computer",
    section: "AI Providers",
    order: 16,
  },

  // Development
  {
    slug: "development/setup",
    title: "Setup",
    description: "Requirements, install, dev server",
    section: "Development",
    order: 17,
  },
  {
    slug: "development/testing",
    title: "Testing & Mock AI",
    description: "End-to-end verification with mock provider",
    section: "Development",
    order: 18,
  },
  {
    slug: "development/recipes",
    title: "Common Recipes",
    description: "Add providers, modes, routes, modify progress",
    section: "Development",
    order: 19,
  },
  {
    slug: "development/troubleshooting",
    title: "Troubleshooting",
    description: "Common issues and solutions",
    section: "Development",
    order: 20,
  },

  // Reference
  {
    slug: "privacy",
    title: "Privacy & Security",
    description: "Data handling, key safety, threat model",
    section: "Reference",
    order: 21,
  },
];

export function getDocPagesBySection() {
  const sections: Record<string, DocPage[]> = {};
  for (const page of docPages) {
    if (!sections[page.section]) sections[page.section] = [];
    sections[page.section].push(page);
  }
  for (const section of Object.values(sections)) {
    section.sort((a, b) => a.order - b.order);
  }
  return sections;
}

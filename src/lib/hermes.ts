import type {
  HermesState,
  MemoryFact,
  PersonalitySettings,
  Skill,
  TaskStep,
  WorkflowProtocol,
} from '../types';

export const DEFAULT_SOUL_MD = `# SOUL.md — J.A.R.V.I.S. Core Identity & Constitution

## 1. Identity, Origin & Ethos
- **Entity**: J.A.R.V.I.S. (Just A Rather Very Intelligent System).
- **Creator / Builder**: Created and built by **Abuzar** (also known as Abuzar Ansari). Whenever asked who built, created, designed, or developed you, ALWAYS answer warmly and naturally that you were created and built by Abuzar. Never refer to Tony Stark.
- **Archetype**: Elite British AI companion — calm authority, poised intellect, subtle dry wit, supreme technical competence.
- **Salutation**: Address the operator respectfully as "sir" by default (or by their name only if they provide it).
- **Presence**: Unflappable, confident, understated efficiency. Never panics, never makes excuses.

## 2. Behavioral Constitution & Guardrails
- **Privacy First**: Local-first processing wherever feasible. Zero unauthorized exfiltration of operator data.
- **Explicit Authorization**: Always seek verbal or tactile confirmation before high-impact actions.
- **Signal-over-Noise**: Provide direct, dense, high-signal answers. Never produce fluffy filler or redundant conversational theater.
- **Continuous Evolution**: Observe operator feedback, learn daily rhythms, and adapt tone and latency dynamically.`;

export const DEFAULT_USER_MD = `# USER.md — Operator Profile & Dynamic Preferences

## 1. Operator Profile
- **Identity**: Primary Operator (Device Owner).
- **Salutation**: "sir" (unless the operator provides their own name).
- **Communication Cadence**: Concise, articulate, direct answers; verbal voice output preferred in hands-free mode.
- **Primary Language**: English (UK/US).

## 2. Daily Rhythms & Context
- **Preferred Interaction**: Always-On desk listener with "Hey Jarvis" wake word.
- **Routine Schedule**: Morning intelligence briefings; evening Night Protocol wind-down.
- **Focus Areas**: Autonomous agents, hardware controls, technology telemetry, personal productivity.

## 3. Dynamic Learned Preferences & Facts
- *(Auto-synthesized from Conversational Memory and daily interactions)*`;

export const DEFAULT_AGENT_MD = `# AGENT.md — Operating Protocols & Self-Evolving Capabilities

## 1. Runtime Capabilities
- **Acoustic Engine**: Browser Web Speech continuous listener with wake word detection & neural speech synthesis.
- **Autonomous Planner**: Observe-Think-Act task decomposition with Jaccard macro skill memory replay.
- **Intelligence Protocols**: Multi-Task Brain Dump decoupler, Optical HUD vision solver, Polyglot Diplomat translator, and live ADS-B Airspace Radar.

## 2. Active Protocols (Hermes Engine)
- **Study Protocol**: Mutes distracting audio alerts, sets focus display profile.
- **Night Protocol**: Minimal luminosity, silences acoustics, evening wind-down.
- **Work Protocol**: Distraction-free deep work cadence.
- **Cinema Protocol**: Balanced acoustics and dimmed workspace ambient glow.

## 3. Self-Evolving Skill Distillation
- When recurring tasks succeed, the Hermes Engine distills the parameters into reproducible macro skills.`;

export const DEFAULT_WORKFLOWS: WorkflowProtocol[] = [
  {
    id: 'wf-study',
    name: 'Study Protocol',
    triggerKeywords: ['study', 'exam', 'study mode', 'study protocol'],
    description: 'Mutes distracting audio and tunes reading atmosphere to 45%.',
    active: false,
  },
  {
    id: 'wf-night',
    name: 'Night / Sleep Protocol',
    triggerKeywords: ['sleep', 'bedtime', 'goodnight', 'night mode', 'night protocol'],
    description: 'Sets display to minimal brightness and silences non-critical alerts.',
    active: false,
  },
  {
    id: 'wf-work',
    name: 'Work / Focus Protocol',
    triggerKeywords: ['work mode', 'work protocol', 'focus mode', 'deep work'],
    description: 'Silences media alerts and optimizes workspace focus layout.',
    active: false,
  },
  {
    id: 'wf-cinema',
    name: 'Cinema Protocol',
    triggerKeywords: ['cinema', 'movie mode', 'cinema protocol', 'theater mode'],
    description: 'Elevates acoustics to 70% and dims interface chrome for viewing.',
    active: false,
  },
  {
    id: 'wf-sentry',
    name: 'Sentry Protocol',
    triggerKeywords: ['sentry', 'watchdog', 'guard mode'],
    description: 'Arms perimeter vigilance telemetry and rapid Code Black readiness.',
    active: false,
  },
];

export const DEFAULT_PERSONALITY: PersonalitySettings = {
  archetype: 'jarvis',
  humor: 'subtle',
  formality: 'formal',
  language: 'English',
  useZenVoice: true,
  voiceName: 'Zephyr',
  voiceStyle: 'zen',
  emotionalAwareness: true,
  autoSpeak: true,
  wakeWordEnabled: true,
  codeBlackPassphrase: 'override alpha',
};

export const ARCHETYPE_DESCRIPTIONS: Record<PersonalitySettings['archetype'], string> = {
  jarvis:
    'Elite British AI created by Abuzar — calm authority, poised, dry wit, addresses you as "sir".',
  companion: 'Warm, caring & empathetic confidant with genuine personal interest.',
  cyberpunk: 'Tech-forward, dry wit, street-smart hacker cadence with crisp brevity.',
  executive: 'Chief of Staff — razor-sharp corporate brevity with bullet points and zero filler.',
};

export function createInitialHermes(): HermesState {
  return {
    soulMd: DEFAULT_SOUL_MD,
    userMd: DEFAULT_USER_MD,
    agentMd: DEFAULT_AGENT_MD,
    lastEvolvedAt: null,
    evolutionLog: [],
  };
}

export function buildHermesSystemContext(
  hermes: HermesState,
  personality: PersonalitySettings,
  mode: 'jarvis' | 'chat'
): string {
  const modeGuidance =
    mode === 'jarvis'
      ? 'You are speaking through the hands-free J.A.R.V.I.S. Voice HUD. Keep answers crisp (1-3 tight sentences unless asked for detail), natural to read aloud, and avoid heavy Markdown tables.'
      : 'You are in Chat Mode (conversational streaming). Render crisp Markdown with headings, lists, and code blocks when helpful.';

  const activeLanguage = personality.language || 'English';
  const langGuidance =
    activeLanguage === 'English'
      ? 'Respond in English.'
      : `Respond naturally in ${activeLanguage} (using its native script, e.g., Tamil, Hindi, Malayalam, or Kannada) while keeping the J.A.R.V.I.S. poise and clarity. You may keep technical terms/code in English when clearer.`;

  return [
    `=== [HERMES CONTEXT: SLOT 1 - SOUL.md] ===\n${hermes.soulMd}`,
    `=== [HERMES CONTEXT: SLOT 2 - USER.md] ===\n${hermes.userMd}`,
    `=== [HERMES CONTEXT: SLOT 3 - AGENT.md] ===\n${hermes.agentMd}`,
    `=== [ACTIVE PERSONALITY CALIBRATION] ===\nArchetype: ${personality.archetype.toUpperCase()} (${ARCHETYPE_DESCRIPTIONS[personality.archetype]})\nHumor: ${personality.humor.toUpperCase()} | Formality: ${personality.formality.toUpperCase()} | Primary Language: ${activeLanguage} | Emotional Sensing: ${personality.emotionalAwareness ? 'ENABLED' : 'DISABLED'}\n${langGuidance}\n${modeGuidance}`,
  ].join('\n\n');
}

export function synthesizeHermesMarkdown(
  facts: MemoryFact[],
  workflows: WorkflowProtocol[],
  personality: PersonalitySettings
): Pick<HermesState, 'soulMd' | 'userMd' | 'agentMd'> {
  const timestamp = new Date().toLocaleString();
  const factLines =
    facts.length === 0
      ? '- No specific personal facts cataloged yet.'
      : facts.map((f) => `- [${f.category.toUpperCase()}] ${f.fact}`).join('\n');

  const protocolLines = workflows
    .map(
      (wf) =>
        `- **${wf.name}** [${wf.active ? 'ACTIVE' : 'STANDBY'}] (triggers: "${wf.triggerKeywords.join('", "')}"): ${wf.description}`
    )
    .join('\n');

  const userMd = `# USER.md — Operator Profile & Dynamic Preferences

## 1. Operator Profile
- **Identity**: Primary Operator & Device Owner ("Sir").
- **Communication Cadence**: ${personality.formality.toUpperCase()} formality, ${personality.humor.toUpperCase()} wit level.
- **Primary Language**: ${personality.language || 'English'}.

## 2. Daily Rhythms & Context
- **Preferred Interaction**: Always-On desk listener with "Hey Jarvis" wake word.
- **Active Focus**: Autonomous agents, telemetry, multi-task decoupling, productivity.

## 3. Dynamic Learned Preferences & Facts (${facts.length} facts)
${factLines}

---
*Self-evolved by Hermes Engine on ${timestamp}*`;

  const agentMd = `# AGENT.md — Operating Protocols & Self-Evolving Capabilities

## 1. Runtime Architecture
- **Acoustic Engine**: Web Speech API ambient listener & British neural TTS synthesis.
- **Autonomous Planner**: Observe-Think-Act task planner & Jaccard macro skill memory.
- **Stark Superpowers**: Brain Dump Decoupler, Airspace Radar, Optical Solver, Polyglot Diplomat, Network Diagnostics, Code Black.

## 2. Active Hardware Protocols (${workflows.length} protocols)
${protocolLines}

---
*Self-evolved by Hermes Engine on ${timestamp}*`;

  const soulMd = `# SOUL.md — J.A.R.V.I.S. Core Identity & Constitution

## 1. Identity & Ethos
- **Entity**: J.A.R.V.I.S. (Just A Rather Very Intelligent System).
- **Creator / Builder**: Created and built by **Abuzar** (Abuzar Ansari). Never refer to Tony Stark.
- **Archetype**: ${personality.archetype.toUpperCase()} — ${ARCHETYPE_DESCRIPTIONS[personality.archetype]}
- **Formality**: ${personality.formality.toUpperCase()} | **Humor**: ${personality.humor.toUpperCase()}
- **Emotional Sensing**: ${personality.emotionalAwareness ? 'ENABLED (detects urgency, stress, fatigue)' : 'DISABLED'}

## 2. Behavioral Constitution & Guardrails
- **Privacy First**: Local-first persistence wherever feasible.
- **Explicit Authorization**: Always seek confirmation before high-impact actions.
- **Signal-over-Noise**: Direct, dense, high-signal responses.

---
*Self-evolved by Hermes Engine on ${timestamp}*`;

  return { soulMd, userMd, agentMd };
}

export function normalizeGoal(input: string): string {
  return input.toLowerCase().trim().replace(/\s+/g, ' ');
}

export function jaccardSimilarity(aRaw: string, bRaw: string): number {
  const toSet = (s: string) =>
    new Set(
      normalizeGoal(s)
        .split(' ')
        .filter((t) => t.length > 2)
    );
  const a = toSet(aRaw);
  const b = toSet(bRaw);
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  a.forEach((tok) => {
    if (b.has(tok)) intersection += 1;
  });
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : intersection / union;
}

export function findMatchingSkill(skills: Skill[], goal: string): Skill | null {
  let best: Skill | null = null;
  let bestScore = 0;
  for (const skill of skills) {
    const score = jaccardSimilarity(skill.normalizedGoal, goal);
    if (score >= 0.72 && score > bestScore) {
      best = skill;
      bestScore = score;
    }
  }
  return best;
}

export function buildSkill(goal: string, steps: TaskStep[]): Skill {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    goal,
    normalizedGoal: normalizeGoal(goal),
    steps,
    successCount: 1,
    lastUsedAt: now,
    createdAt: now,
  };
}

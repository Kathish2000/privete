export function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully
  }
}

export const STORAGE_KEYS = {
  chatMessages: 'jarvis_web_chat_messages_v1',
  hudMessages: 'jarvis_web_hud_messages_v1',
  hermes: 'jarvis_web_hermes_v1',
  facts: 'jarvis_web_facts_v1',
  workflows: 'jarvis_web_workflows_v1',
  personality: 'jarvis_web_personality_v1',
  skills: 'jarvis_web_skills_v1',
  todos: 'jarvis_web_todos_v1',
  reminders: 'jarvis_web_reminders_v1',
  notes: 'jarvis_web_notes_v1',
  hudVisualMode: 'jarvis_web_visual_mode_v1',
} as const;

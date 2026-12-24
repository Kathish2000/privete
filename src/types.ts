export type AppMode = 'jarvis' | 'agent' | 'chat';
export type HudVisualMode = 'arc_reactor' | 'hologram_suit';
export type AuraState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'alert';

export type PersonalityArchetype = 'jarvis' | 'companion' | 'cyberpunk' | 'executive';
export type HumorLevel = 'none' | 'subtle' | 'high';
export type FormalityLevel = 'casual' | 'balanced' | 'formal';

export interface ChatMessage {
  id: string;
  role: 'user' | 'agent' | 'system' | 'error';
  text: string;
  time: string;
  step?: number;
  markdown?: boolean;
}

export interface TaskStep {
  action:
    | 'open_app'
    | 'click_text'
    | 'click_at'
    | 'type_text'
    | 'press_enter'
    | 'scroll'
    | 'swipe'
    | 'press_back'
    | 'press_home'
    | 'wait'
    | 'done';
  target?: string;
  value?: string;
  reasoning: string;
  is_complete: boolean;
}

export interface Skill {
  id: string;
  goal: string;
  normalizedGoal: string;
  steps: TaskStep[];
  successCount: number;
  lastUsedAt: string;
  createdAt: string;
}

export interface MemoryFact {
  id: string;
  category: string;
  fact: string;
  createdAt: string;
}

export interface WorkflowProtocol {
  id: string;
  name: string;
  triggerKeywords: string[];
  description: string;
  active: boolean;
}

export interface TodoItem {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
}

export interface ReminderItem {
  id: string;
  title: string;
  due: string;
  createdAt: string;
}

export interface NoteItem {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface BrainDumpTask {
  type:
    | 'todo'
    | 'reminder'
    | 'note'
    | 'draft'
    | 'calculation'
    | 'protocol'
    | 'system_action';
  title: string;
  detail?: string;
  output: string;
  due?: string;
}

export type ZenVoiceName = 'Zephyr' | 'Kore' | 'Charon' | 'Puck' | 'Fenrir';
export type VoiceStyle = 'zen' | 'jarvis' | 'warm';

export interface PersonalitySettings {
  archetype: PersonalityArchetype;
  humor: HumorLevel;
  formality: FormalityLevel;
  language: string;
  useZenVoice: boolean;
  voiceName: ZenVoiceName;
  voiceStyle: VoiceStyle;
  emotionalAwareness: boolean;
  autoSpeak: boolean;
  wakeWordEnabled: boolean;
  codeBlackPassphrase: string;
}

export interface HermesState {
  soulMd: string;
  userMd: string;
  agentMd: string;
  lastEvolvedAt: string | null;
  evolutionLog: string[];
}

export interface OverheadAircraft {
  callsign: string;
  originCountry: string;
  altitudeFeet: number;
  velocityKnots: number;
  headingDegrees: number;
  distanceMiles: number;
  isDescending: boolean;
  isClimbing: boolean;
  lat: number;
  lon: number;
}

export interface IssTelemetry {
  name: string;
  latitude: number;
  longitude: number;
  altitudeKm: number;
  distanceFromUserKm: number;
}

export interface RadarResponse {
  center: { lat: number; lon: number };
  aircraft: OverheadAircraft[];
  iss: IssTelemetry | null;
  sources: { opensky: 'live' | 'unavailable'; iss: 'live' | 'unavailable' };
  scannedAt: string;
  message?: string;
}

export const AURA_PALETTE: Record<
  AuraState,
  { hex: string; glow: string; label: string; tailwindText: string }
> = {
  idle: {
    hex: '#00E5FF',
    glow: 'rgba(0, 229, 255, 0.35)',
    label: 'STANDBY',
    tailwindText: 'text-[#00E5FF]',
  },
  listening: {
    hex: '#00E676',
    glow: 'rgba(0, 230, 118, 0.38)',
    label: 'LISTENING',
    tailwindText: 'text-[#00E676]',
  },
  thinking: {
    hex: '#BA68C8',
    glow: 'rgba(186, 104, 200, 0.42)',
    label: 'COMPUTING',
    tailwindText: 'text-[#BA68C8]',
  },
  speaking: {
    hex: '#FFB300',
    glow: 'rgba(255, 179, 0, 0.40)',
    label: 'VOCALIZING',
    tailwindText: 'text-[#FFB300]',
  },
  alert: {
    hex: '#FF1744',
    glow: 'rgba(255, 23, 68, 0.48)',
    label: 'LOCKDOWN',
    tailwindText: 'text-[#FF1744]',
  },
};

export const SUPPORTED_LANGUAGES = [
  'English',
  'Tamil',
  'Hindi',
  'Malayalam',
  'Kannada',
  'Spanish',
  'French',
  'German',
  'Arabic',
  'Japanese',
  'Chinese',
  'Russian',
  'Portuguese',
  'Italian',
  'Urdu',
  'Turkish',
  'Korean',
];

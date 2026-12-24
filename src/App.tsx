import { useState, useEffect, useRef, useCallback } from 'react';
import { Settings } from 'lucide-react';
import type {
  AppMode,
  AuraState,
  BrainDumpTask,
  ChatMessage,
  HermesState,
  HudVisualMode,
  MemoryFact,
  NoteItem,
  PersonalitySettings,
  ReminderItem,
  Skill,
  TodoItem,
  WorkflowProtocol,
} from './types';
import {
  DEFAULT_PERSONALITY,
  DEFAULT_WORKFLOWS,
  buildHermesSystemContext,
  createInitialHermes,
  synthesizeHermesMarkdown,
} from './lib/hermes';
import { STORAGE_KEYS, loadStorage, saveStorage } from './lib/storage';
import {
  LANGUAGE_TO_BCP47,
  getSpeechRecognitionCtor,
  speakText,
  stopSpeaking,
  type SpeechRecognitionInstance,
} from './lib/voice';
import { LiquidGlassModeSwitcher } from './components/LiquidGlassModeSwitcher';
import { JarvisHud, type SuperpowerModal } from './components/JarvisHud';
import { ChatView } from './components/ChatView';
import { AgentView } from './components/AgentView';
import { BrainDumpModal } from './components/modals/BrainDumpModal';
import { AirspaceRadarModal } from './components/modals/AirspaceRadarModal';
import { OpticalSolverModal } from './components/modals/OpticalSolverModal';
import { PolyglotDiplomatModal } from './components/modals/PolyglotDiplomatModal';
import {
  ArcReactorTelemetryModal,
  NetworkAuditModal,
} from './components/modals/NetworkAndTelemetryModals';
import { HermesMemoryModal } from './components/modals/HermesMemoryModal';
import { ExecutiveBriefingModal } from './components/modals/ExecutiveBriefingModal';
import {
  AirGesturesModal,
  type AirGestureEvent,
} from './components/modals/AirGesturesModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { CodeBlackScreen } from './components/CodeBlackScreen';
import jarvisLogo from './assets/icon/jarvis_logo.png';

export default function App() {
  const [appMode, setAppMode] = useState<AppMode>('jarvis');
  const [visualMode, setVisualMode] = useState<HudVisualMode>(() =>
    loadStorage<HudVisualMode>(STORAGE_KEYS.hudVisualMode, 'arc_reactor')
  );
  const [auraState, setAuraState] = useState<AuraState>('idle');

  const [hudMessages, setHudMessages] = useState<ChatMessage[]>(() =>
    loadStorage<ChatMessage[]>(STORAGE_KEYS.hudMessages, [])
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    loadStorage<ChatMessage[]>(STORAGE_KEYS.chatMessages, [])
  );
  const [hermes, setHermes] = useState<HermesState>(() =>
    loadStorage<HermesState>(STORAGE_KEYS.hermes, createInitialHermes())
  );
  const [facts, setFacts] = useState<MemoryFact[]>(() =>
    loadStorage<MemoryFact[]>(STORAGE_KEYS.facts, [])
  );
  const [workflows, setWorkflows] = useState<WorkflowProtocol[]>(() =>
    loadStorage<WorkflowProtocol[]>(STORAGE_KEYS.workflows, DEFAULT_WORKFLOWS)
  );
  const [personality, setPersonality] = useState<PersonalitySettings>(() => ({
    ...DEFAULT_PERSONALITY,
    ...loadStorage<Partial<PersonalitySettings>>(STORAGE_KEYS.personality, {}),
  }));
  const [skills, setSkills] = useState<Skill[]>(() =>
    loadStorage<Skill[]>(STORAGE_KEYS.skills, [])
  );
  const [todos, setTodos] = useState<TodoItem[]>(() =>
    loadStorage<TodoItem[]>(STORAGE_KEYS.todos, [])
  );
  const [reminders, setReminders] = useState<ReminderItem[]>(() =>
    loadStorage<ReminderItem[]>(STORAGE_KEYS.reminders, [])
  );
  const [notes, setNotes] = useState<NoteItem[]>(() =>
    loadStorage<NoteItem[]>(STORAGE_KEYS.notes, [])
  );

  const [isStreaming, setIsStreaming] = useState(false);
  const [isEvolving, setIsEvolving] = useState(false);
  const [activeModal, setActiveModal] = useState<SuperpowerModal | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [codeBlackActive, setCodeBlackActive] = useState(false);

  // Voice Recognition state
  const [alwaysOn, setAlwaysOn] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const alwaysOnRef = useRef(alwaysOn);
  const isBusyRef = useRef(false);

  useEffect(() => {
    alwaysOnRef.current = alwaysOn;
  }, [alwaysOn]);

  // Persist client state in localStorage
  useEffect(() => saveStorage(STORAGE_KEYS.hudVisualMode, visualMode), [visualMode]);
  useEffect(() => saveStorage(STORAGE_KEYS.hudMessages, hudMessages), [hudMessages]);
  useEffect(() => saveStorage(STORAGE_KEYS.chatMessages, chatMessages), [chatMessages]);
  useEffect(() => saveStorage(STORAGE_KEYS.hermes, hermes), [hermes]);
  useEffect(() => saveStorage(STORAGE_KEYS.facts, facts), [facts]);
  useEffect(() => saveStorage(STORAGE_KEYS.workflows, workflows), [workflows]);
  useEffect(() => saveStorage(STORAGE_KEYS.personality, personality), [personality]);
  useEffect(() => saveStorage(STORAGE_KEYS.skills, skills), [skills]);
  useEffect(() => saveStorage(STORAGE_KEYS.todos, todos), [todos]);
  useEffect(() => saveStorage(STORAGE_KEYS.reminders, reminders), [reminders]);
  useEffect(() => saveStorage(STORAGE_KEYS.notes, notes), [notes]);

  const appendHudMessage = useCallback(
    (role: ChatMessage['role'], text: string) => {
      const msg: ChatMessage = {
        id: crypto.randomUUID(),
        role,
        text,
        time: new Date().toISOString(),
      };
      setHudMessages((prev) => [...prev, msg]);
      return msg.id;
    },
    []
  );

  const handleSelfEvolve = useCallback(async () => {
    if (isEvolving) return;
    setIsEvolving(true);
    setAuraState('thinking');
    try {
      const recentMessages = [...hudMessages, ...chatMessages]
        .slice(-12)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/hermes/evolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          facts,
          workflows: workflows.map((w) => ({
            name: w.name,
            active: w.active,
            description: w.description,
          })),
          personality,
          recentMessages,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Evolution failed.');

      const addedFacts: MemoryFact[] = Array.isArray(data.newFacts)
        ? data.newFacts
            .filter((f: { fact?: string }) => f?.fact)
            .map((f: { category?: string; fact: string }) => ({
              id: crypto.randomUUID(),
              category: f.category || 'preference',
              fact: f.fact,
              createdAt: new Date().toISOString(),
            }))
        : [];

      const mergedFacts = [...facts, ...addedFacts].slice(-30);
      setFacts(mergedFacts);

      const synthesized = synthesizeHermesMarkdown(mergedFacts, workflows, personality);
      const logEntry =
        data.logEntry ||
        `Evolved context: ${mergedFacts.length} facts & ${workflows.length} protocols synthesized.`;

      setHermes((prev) => ({
        ...prev,
        ...synthesized,
        lastEvolvedAt: new Date().toISOString(),
        evolutionLog: [logEntry, ...prev.evolutionLog].slice(0, 20),
      }));

      const briefing =
        data.spokenBriefing || 'Hermes context evolution complete, sir.';
      appendHudMessage('agent', briefing);
      if (personality.autoSpeak) {
        speakText(briefing, {
          lang: LANGUAGE_TO_BCP47[personality.language || 'English'],
          useZenVoice: personality.useZenVoice ?? true,
          voiceName: personality.voiceName || 'Zephyr',
          voiceStyle: personality.voiceStyle || 'zen',
          onStart: () => setAuraState('speaking'),
          onEnd: () => setAuraState(isListening ? 'listening' : 'idle'),
          onError: (errMsg) => appendHudMessage('error', `Voice: ${errMsg}`),
        });
      } else {
        setAuraState('idle');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Hermes evolution error.';
      appendHudMessage('error', msg);
      setAuraState('idle');
    } finally {
      setIsEvolving(false);
    }
  }, [
    isEvolving,
    hudMessages,
    chatMessages,
    facts,
    workflows,
    personality,
    appendHudMessage,
    isListening,
  ]);

  const handleToggleWorkflow = useCallback((id: string) => {
    setWorkflows((prev) =>
      prev.map((wf) => (wf.id === id ? { ...wf, active: !wf.active } : wf))
    );
  }, []);

  const streamChat = useCallback(
    async (prompt: string, mode: 'jarvis' | 'chat') => {
      const text = prompt.trim();
      if (!text || isBusyRef.current) return;

      // Local HUD voice/command shortcuts matching original JarvisService
      if (mode === 'jarvis') {
        const lower = text.toLowerCase();
        if (lower.includes('code black') || lower.includes('lockdown')) {
          setCodeBlackActive(true);
          setAuraState('alert');
          return;
        }
        if (lower.includes('self evolve') || lower.includes('evolve context')) {
          appendHudMessage('user', text);
          handleSelfEvolve();
          return;
        }
        if (lower.includes('brain dump')) {
          appendHudMessage('user', text);
          setActiveModal('brain_dump');
          return;
        }
        if (
          lower.includes('briefing') ||
          lower.includes('brief me') ||
          lower.includes('daily report') ||
          lower.includes('status report')
        ) {
          appendHudMessage('user', text);
          appendHudMessage('agent', 'Opening your Executive Briefing now, sir.');
          setActiveModal('briefing');
          return;
        }
        if (
          lower.includes('air gesture') ||
          lower.includes('hand gesture') ||
          lower.includes('gestures') ||
          lower === 'gesture'
        ) {
          appendHudMessage('user', text);
          appendHudMessage('agent', 'Initializing zero-touch optical air gestures, sir.');
          setActiveModal('air_gestures');
          return;
        }
        if (lower.includes('airspace') || lower.includes('flying above')) {
          appendHudMessage('user', text);
          setActiveModal('radar');
          return;
        }
        if (lower.includes('optical solver')) {
          appendHudMessage('user', text);
          setActiveModal('optical');
          return;
        }
        if (lower.includes('polyglot') || lower.includes('translate mode')) {
          appendHudMessage('user', text);
          setActiveModal('polyglot');
          return;
        }

        const matchedWf = workflows.find((wf) =>
          wf.triggerKeywords.some((kw) => lower.includes(kw))
        );
        if (matchedWf && (lower.includes('activate') || lower.includes('enable') || lower.includes('start') || lower.includes('mode') || lower.includes('protocol'))) {
          appendHudMessage('user', text);
          setWorkflows((prev) =>
            prev.map((w) => (w.id === matchedWf.id ? { ...w, active: true } : w))
          );
          const reply = `${matchedWf.name} engaged, sir. ${matchedWf.description}`;
          appendHudMessage('agent', reply);
          if (personality.autoSpeak) {
            speakText(reply, {
              lang: LANGUAGE_TO_BCP47[personality.language || 'English'],
              useZenVoice: personality.useZenVoice ?? true,
              voiceName: personality.voiceName || 'Zephyr',
              voiceStyle: personality.voiceStyle || 'zen',
              onStart: () => setAuraState('speaking'),
              onEnd: () => setAuraState('idle'),
              onError: (errMsg) => appendHudMessage('error', `Voice: ${errMsg}`),
            });
          }
          return;
        }
      }

      isBusyRef.current = true;
      setIsStreaming(true);
      setAuraState('thinking');
      stopSpeaking();

      const setList = mode === 'jarvis' ? setHudMessages : setChatMessages;
      const currentList = mode === 'jarvis' ? hudMessages : chatMessages;

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        text,
        time: new Date().toISOString(),
      };
      const assistantId = crypto.randomUUID();
      const assistantMsg: ChatMessage = {
        id: assistantId,
        role: 'agent',
        text: '',
        time: new Date().toISOString(),
        markdown: mode === 'chat',
      };

      const historyPayload = [...currentList, userMsg].map((m) => ({
        role: m.role,
        text: m.text,
      }));
      setList((prev) => [...prev, userMsg, assistantMsg]);

      let fullText = '';
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode,
            messages: historyPayload,
            systemInstruction: buildHermesSystemContext(hermes, personality, mode),
          }),
        });

        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          throw new Error(errJson.error || `Request failed (${res.status})`);
        }

        const reader = res.body?.getReader();
        if (!reader) throw new Error('Streaming reader unavailable.');
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const chunks = buffer.split('\n\n');
          buffer = chunks.pop() || '';

          for (const chunk of chunks) {
            const line = chunk.trim();
            if (!line.startsWith('data:')) continue;
            const payload = JSON.parse(line.slice(5).trim()) as {
              delta?: string;
              error?: string;
              done?: boolean;
            };
            if (payload.error) throw new Error(payload.error);
            if (payload.delta) {
              fullText += payload.delta;
              setList((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, text: fullText } : m
                )
              );
            }
          }
        }

        if (mode === 'jarvis' && personality.autoSpeak && fullText) {
          speakText(fullText, {
            lang: LANGUAGE_TO_BCP47[personality.language || 'English'],
            useZenVoice: personality.useZenVoice ?? true,
            voiceName: personality.voiceName || 'Zephyr',
            voiceStyle: personality.voiceStyle || 'zen',
            onStart: () => setAuraState('speaking'),
            onEnd: () => setAuraState('idle'),
            onError: (errMsg) => appendHudMessage('error', `Voice: ${errMsg}`),
          });
        } else {
          setAuraState('idle');
        }
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Connection error.';
        setList((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, role: 'error', text: errMsg } : m
          )
        );
        setAuraState('idle');
      } finally {
        setIsStreaming(false);
        isBusyRef.current = false;
      }
    },
    [
      hudMessages,
      chatMessages,
      hermes,
      personality,
      workflows,
      appendHudMessage,
      handleSelfEvolve,
    ]
  );

  // Voice Recognition setup (manual tap or Always-On wake word)
  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    setIsListening(false);
    setInterimTranscript('');
    setAuraState((prev) => (prev === 'listening' ? 'idle' : prev));
  }, []);

  const startListening = useCallback(
    (continuousMode: boolean) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        appendHudMessage(
          'error',
          'Speech recognition is unavailable in this browser. Please use Chromium or type below.'
        );
        return;
      }

      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore
      }

      const rec = new Ctor();
      rec.continuous = continuousMode;
      rec.interimResults = true;
      rec.lang = LANGUAGE_TO_BCP47[personality.language || 'English'] || 'en-US';
      recognitionRef.current = rec;

      rec.onresult = (event) => {
        let interim = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalText += piece;
          } else {
            interim += piece;
          }
        }
        setInterimTranscript(interim || finalText);

        if (finalText.trim()) {
          const raw = finalText.trim();
          const lower = raw.toLowerCase();
          if (continuousMode && personality.wakeWordEnabled) {
            const wake = lower.match(/(?:hey|ok|hello)?\s*jarvis[,.\s]*(.*)/i);
            if (!wake) return;
            const command = wake[1]?.trim();
            if (!command) {
              speakText('At your service, sir.');
              return;
            }
            setInterimTranscript('');
            streamChat(command, 'jarvis');
          } else {
            setInterimTranscript('');
            streamChat(raw, 'jarvis');
            if (!continuousMode) {
              setIsListening(false);
            }
          }
        }
      };

      rec.onerror = () => {
        setIsListening(false);
        setInterimTranscript('');
        if (!alwaysOnRef.current) setAuraState('idle');
      };

      rec.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
        if (alwaysOnRef.current) {
          setTimeout(() => {
            if (alwaysOnRef.current) startListening(true);
          }, 500);
        } else {
          setAuraState((prev) => (prev === 'listening' ? 'idle' : prev));
        }
      };

      try {
        rec.start();
        setIsListening(true);
        setAuraState('listening');
      } catch {
        setIsListening(false);
      }
    },
    [appendHudMessage, personality.language, personality.wakeWordEnabled, streamChat]
  );

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore
      }
      stopSpeaking();
    };
  }, []);

  const handleToggleAlwaysOn = () => {
    if (alwaysOn) {
      setAlwaysOn(false);
      alwaysOnRef.current = false;
      stopListening();
    } else {
      setAlwaysOn(true);
      alwaysOnRef.current = true;
      startListening(true);
    }
  };

  const handleManualMicToggle = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening(false);
    }
  };

  const handleBrainDumpExecuted = (tasks: BrainDumpTask[]) => {
    const now = new Date().toISOString();
    const newTodos: TodoItem[] = [];
    const newReminders: ReminderItem[] = [];
    const newNotes: NoteItem[] = [];
    const activateProtocols: string[] = [];

    for (const t of tasks) {
      if (t.type === 'todo') {
        newTodos.push({ id: crypto.randomUUID(), title: t.title, done: false, createdAt: now });
      } else if (t.type === 'reminder') {
        newReminders.push({
          id: crypto.randomUUID(),
          title: t.title,
          due: t.due || 'Scheduled',
          createdAt: now,
        });
      } else if (t.type === 'note' || t.type === 'draft' || t.type === 'calculation') {
        newNotes.push({
          id: crypto.randomUUID(),
          title: t.title,
          body: t.output,
          createdAt: now,
        });
      } else if (t.type === 'protocol') {
        activateProtocols.push(t.title.toLowerCase());
      }
    }

    if (newTodos.length) setTodos((prev) => [...newTodos, ...prev]);
    if (newReminders.length) setReminders((prev) => [...newReminders, ...prev]);
    if (newNotes.length) setNotes((prev) => [...newNotes, ...prev]);
    if (activateProtocols.length) {
      setWorkflows((prev) =>
        prev.map((w) => {
          const hit = activateProtocols.some((p) =>
            p.includes(w.name.toLowerCase().replace(' protocol', '').split(' ')[0])
          );
          return hit ? { ...w, active: true } : w;
        })
      );
    }
  };

  const handleSaveSkill = (skill: Skill) => {
    setSkills((prev) => {
      const idx = prev.findIndex((s) => s.id === skill.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = skill;
        return next;
      }
      return [skill, ...prev];
    });
  };

  if (codeBlackActive) {
    return (
      <CodeBlackScreen
        passphrase={personality.codeBlackPassphrase}
        onUnlock={() => {
          setCodeBlackActive(false);
          setAuraState('idle');
        }}
      />
    );
  }

  return (
    <div className="h-screen w-full flex flex-col bg-black text-slate-100 overflow-hidden">
      {/* Unified Header with Mode Switcher */}
      <header className="relative z-20 shrink-0 px-4 sm:px-6 pt-3 pb-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={jarvisLogo}
            alt="J.A.R.V.I.S."
            className="w-8 h-8 rounded-full border border-cyan-500/40 object-cover shrink-0"
          />
          <div className="hidden sm:block leading-tight">
            <h1 className="font-mono text-sm font-bold tracking-[0.2em] text-white">
              J.A.R.V.I.S.
            </h1>
            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-cyan-400/75">
              v1.1.0 · Abuzar
            </p>
          </div>
        </div>

        <div className="flex-1 max-w-[360px] mx-auto">
          <LiquidGlassModeSwitcher
            selectedMode={appMode}
            onModeChanged={(m) => {
              setAppMode(m);
              if (m !== 'jarvis' && isListening && !alwaysOn) stopListening();
            }}
            isBusy={isStreaming}
          />
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title="Open Settings & Protocols"
          className="w-9 h-9 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 hover:border-cyan-400/50 flex items-center justify-center text-slate-300 hover:text-cyan-300 transition-all cursor-pointer shrink-0"
        >
          <Settings className="w-4 h-4" />
        </button>
      </header>

      {/* Active Mode Workspace */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {appMode === 'jarvis' && (
          <JarvisHud
            visualMode={visualMode}
            onToggleVisualMode={() =>
              setVisualMode((m) => (m === 'arc_reactor' ? 'hologram_suit' : 'arc_reactor'))
            }
            auraState={auraState}
            messages={hudMessages}
            alwaysOn={alwaysOn}
            onToggleAlwaysOn={handleToggleAlwaysOn}
            isListening={isListening}
            interimTranscript={interimTranscript}
            onManualMicToggle={handleManualMicToggle}
            onSendPrompt={(txt) => streamChat(txt, 'jarvis')}
            onOpenModal={(modal) => {
              if (modal === 'code_black') {
                setCodeBlackActive(true);
                setAuraState('alert');
              } else {
                setActiveModal(modal);
              }
            }}
            onSelfEvolve={handleSelfEvolve}
            isEvolving={isEvolving}
            autoSpeak={personality.autoSpeak}
            onToggleAutoSpeak={() =>
              setPersonality((p) => ({ ...p, autoSpeak: !p.autoSpeak }))
            }
            activeLanguage={personality.language || 'English'}
            onChangeLanguage={(language) =>
              setPersonality((p) => ({ ...p, language }))
            }
            activeWorkflows={workflows}
            onClearHudMessages={() => setHudMessages([])}
          />
        )}

        {appMode === 'chat' && (
          <ChatView
            messages={chatMessages}
            isStreaming={isStreaming}
            language={personality.language || 'English'}
            useZenVoice={personality.useZenVoice ?? true}
            voiceName={personality.voiceName || 'Zephyr'}
            voiceStyle={personality.voiceStyle || 'zen'}
            onSend={(txt) => streamChat(txt, 'chat')}
            onClear={() => setChatMessages([])}
          />
        )}

        {appMode === 'agent' && (
          <AgentView
            skills={skills}
            onSaveSkill={handleSaveSkill}
            onDeleteSkill={(id) =>
              setSkills((prev) => prev.filter((s) => s.id !== id))
            }
          />
        )}
      </main>

      {/* Stark Superpowers & Hermes Modals */}
      {activeModal === 'briefing' && (
        <ExecutiveBriefingModal
          language={personality.language || 'English'}
          archetype={personality.archetype}
          autoSpeak={personality.autoSpeak}
          useZenVoice={personality.useZenVoice ?? true}
          voiceName={personality.voiceName || 'Zephyr'}
          voiceStyle={personality.voiceStyle || 'zen'}
          todos={todos}
          reminders={reminders}
          workflows={workflows}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'air_gestures' && (
        <AirGesturesModal
          onClose={() => setActiveModal(null)}
          onGesture={(gesture: AirGestureEvent) => {
            if (gesture === 'swipe_right') {
              setVisualMode((m) =>
                m === 'arc_reactor' ? 'hologram_suit' : 'arc_reactor'
              );
            } else if (gesture === 'swipe_left') {
              setActiveModal('briefing');
            } else if (gesture === 'palm_hold') {
              handleToggleAlwaysOn();
            }
          }}
        />
      )}
      {activeModal === 'brain_dump' && (
        <BrainDumpModal
          onClose={() => setActiveModal(null)}
          onTasksExecuted={handleBrainDumpExecuted}
          autoSpeak={personality.autoSpeak}
          language={personality.language || 'English'}
          useZenVoice={personality.useZenVoice ?? true}
          voiceName={personality.voiceName || 'Zephyr'}
          voiceStyle={personality.voiceStyle || 'zen'}
        />
      )}
      {activeModal === 'radar' && (
        <AirspaceRadarModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'optical' && (
        <OpticalSolverModal
          onClose={() => setActiveModal(null)}
          language={personality.language || 'English'}
        />
      )}
      {activeModal === 'polyglot' && (
        <PolyglotDiplomatModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'network' && (
        <NetworkAuditModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'telemetry' && (
        <ArcReactorTelemetryModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'hermes' && (
        <HermesMemoryModal
          hermes={hermes}
          facts={facts}
          todos={todos}
          reminders={reminders}
          notes={notes}
          isEvolving={isEvolving}
          onUpdateFile={(key, value) =>
            setHermes((prev) => ({ ...prev, [key]: value }))
          }
          onEvolve={handleSelfEvolve}
          onResetHermes={() => {
            setHermes(createInitialHermes());
            setFacts([]);
          }}
          onAddFact={(category, fact) =>
            setFacts((prev) => [
              { id: crypto.randomUUID(), category, fact, createdAt: new Date().toISOString() },
              ...prev,
            ])
          }
          onDeleteFact={(id) => setFacts((prev) => prev.filter((f) => f.id !== id))}
          onToggleTodo={(id) =>
            setTodos((prev) =>
              prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
            )
          }
          onDeleteTodo={(id) => setTodos((prev) => prev.filter((t) => t.id !== id))}
          onDeleteReminder={(id) =>
            setReminders((prev) => prev.filter((r) => r.id !== id))
          }
          onDeleteNote={(id) => setNotes((prev) => prev.filter((n) => n.id !== id))}
          onClose={() => setActiveModal(null)}
        />
      )}

      {settingsOpen && (
        <SettingsDrawer
          personality={personality}
          onUpdatePersonality={(patch) =>
            setPersonality((prev) => ({ ...prev, ...patch }))
          }
          visualMode={visualMode}
          onChangeVisualMode={setVisualMode}
          workflows={workflows}
          onToggleWorkflow={handleToggleWorkflow}
          onTriggerCodeBlack={() => {
            setCodeBlackActive(true);
            setAuraState('alert');
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

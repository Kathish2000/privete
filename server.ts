import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const MODEL_NAME = 'gemini-helium';

// Audio transcription and TTS require v1beta (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const TTS_STYLE_PROMPTS: Record<string, string> = {
  zen: 'Calm, serene, meditative Zen voice with gentle warmth, steady unhurried pacing, and crystal-clear pronunciation.',
  jarvis: 'Poised, calm, refined intelligent assistant voice with composed clarity and understated warmth.',
  warm: 'Friendly, empathetic, gentle conversational tone with natural rhythm.',
};

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('401') || raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'API key rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Rate limit or quota reached on the Gemini API. Please retry shortly or check Settings > Secrets.',
    };
  }
  return { status: 502, message: raw || 'Upstream Gemini request failed.' };
}

function haversineMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 3958.8;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // ---------------------------------------------------------------------------
  // POST /api/chat — Streaming SSE J.A.R.V.I.S. / Chat Mode via Interactions API
  // ---------------------------------------------------------------------------
  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const { messages, systemInstruction, mode } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'messages array is required' });
        return;
      }

      const ai = getAiClient();

      // Convert prior transcript into stateless user_input / model_output turns
      const trimmedHistory = messages.slice(-16).map((m: { role?: string; text?: string }) => {
        const text = String(m.text ?? '').slice(0, 8000);
        if (m.role === 'agent' || m.role === 'assistant') {
          return { type: 'model_output' as const, content: [{ type: 'text' as const, text }] };
        }
        return { type: 'user_input' as const, content: [{ type: 'text' as const, text }] };
      });

      const sysPrompt =
        typeof systemInstruction === 'string' && systemInstruction.trim()
          ? systemInstruction
          : mode === 'jarvis'
            ? 'You are J.A.R.V.I.S., created by Abuzar Ansari. Respond concisely in crisp British poise, addressing the user as "sir".'
            : 'You are J.A.R.V.I.S., created by Abuzar Ansari. Provide clear, high-signal Markdown answers.';

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const stream = await ai.interactions.create({
        model: MODEL_NAME,
        input: trimmedHistory,
        system_instruction: sysPrompt,
        generation_config: {
          thinking_level: mode === 'jarvis' ? 'low' : 'medium',
        },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
        }
      }
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      const { status, message } = formatError(err);
      if (!res.headersSent) {
        res.status(status).json({ error: message });
      } else {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    }
  });

  // ---------------------------------------------------------------------------
  // POST /api/agent/plan — Autonomous Observe-Think-Act TaskStep Planner
  // ---------------------------------------------------------------------------
  app.post('/api/agent/plan', async (req: Request, res: Response) => {
    try {
      const goal = String(req.body?.goal ?? '').trim();
      if (!goal) {
        res.status(400).json({ error: 'goal is required' });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are the J.A.R.V.I.S. autonomous TaskExecutor planner (Observe-Think-Act engine). ' +
          'Decompose the user goal into a realistic sequence of 3 to 7 atomic UI automation steps using only the supported actions: ' +
          'open_app, click_text, click_at, type_text, press_enter, scroll, swipe, press_back, press_home, wait, done. ' +
          'End with a step where action is "done" and is_complete is true.',
        input: `Goal: ${goal}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              steps: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    action: {
                      type: 'string',
                      enum: [
                        'open_app',
                        'click_text',
                        'click_at',
                        'type_text',
                        'press_enter',
                        'scroll',
                        'swipe',
                        'press_back',
                        'press_home',
                        'wait',
                        'done',
                      ],
                    },
                    target: { type: 'string' },
                    value: { type: 'string' },
                    reasoning: { type: 'string' },
                    is_complete: { type: 'boolean' },
                  },
                  required: ['action', 'reasoning', 'is_complete'],
                },
              },
            },
            required: ['summary', 'steps'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{"summary":"","steps":[]}');
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // POST /api/brain-dump — Multi-Task Decoupler Engine
  // ---------------------------------------------------------------------------
  app.post('/api/brain-dump', async (req: Request, res: Response) => {
    try {
      const dump = String(req.body?.text ?? '').trim();
      const language = String(req.body?.language ?? 'English').trim() || 'English';
      if (!dump) {
        res.status(400).json({ error: 'text is required' });
        return;
      }

      const langNote =
        language === 'English'
          ? ''
          : ` Write the briefing, task titles, and outputs in ${language} (using its native script), keeping protocol names and numbers clear.`;

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are the J.A.R.V.I.S. Multi-Task Decoupler Engine (created by Abuzar Ansari). ' +
          'Disassemble a compound, rambling brain dump into discrete parallel atomic tasks. ' +
          'Classify each task into one of: todo, reminder, note, draft, calculation, protocol, system_action. ' +
          'For calculation tasks, compute the exact result in the output field. ' +
          'For draft tasks, compose a crisp ready-to-send message in output. ' +
          'For protocol tasks, pick from Study Protocol, Night Protocol, Work Protocol, or Cinema Protocol. ' +
          'Also provide a short British executive briefing summary addressing the operator as "sir".' +
          langNote,
        input: dump,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              briefing: { type: 'string' },
              tasks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    type: {
                      type: 'string',
                      enum: [
                        'todo',
                        'reminder',
                        'note',
                        'draft',
                        'calculation',
                        'protocol',
                        'system_action',
                      ],
                    },
                    title: { type: 'string' },
                    detail: { type: 'string' },
                    output: { type: 'string' },
                    due: { type: 'string' },
                  },
                  required: ['type', 'title', 'output'],
                },
              },
            },
            required: ['briefing', 'tasks'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{"briefing":"","tasks":[]}');
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // POST /api/translate — Polyglot Diplomat Neural Translator
  // ---------------------------------------------------------------------------
  app.post('/api/translate', async (req: Request, res: Response) => {
    try {
      const text = String(req.body?.text ?? '').trim();
      const sourceLanguage = String(req.body?.sourceLanguage ?? 'English').trim();
      const targetLanguage = String(req.body?.targetLanguage ?? 'Spanish').trim();
      if (!text) {
        res.status(400).json({ error: 'text is required' });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are the J.A.R.V.I.S. Polyglot Diplomat real-time translator. ' +
          'Translate idiomatically with cultural nuance, politeness, and diplomatic phrasing rather than robotic literal translation. ' +
          'Return phonetic transliteration (in Latin script if target uses non-Latin script, otherwise pronunciation guide) and a concise nuance note.',
        input: `Translate from ${sourceLanguage} to ${targetLanguage}:\n${text}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              translatedText: { type: 'string' },
              phonetic: { type: 'string' },
              nuance: { type: 'string' },
            },
            required: ['translatedText', 'phonetic', 'nuance'],
          },
        },
      });

      const parsed = JSON.parse(
        interaction.output_text?.trim() || '{"translatedText":"","phonetic":"","nuance":""}'
      );
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // POST /api/optical-solve — Multimodal Real-Time Optical HUD Solver
  // ---------------------------------------------------------------------------
  app.post('/api/optical-solve', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType, prompt, mode } = req.body ?? {};
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'imageBase64 is required' });
        return;
      }

      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('image/')
          ? mimeType
          : 'image/jpeg';

      const cleanBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;

      const modeHint =
        mode === 'math'
          ? 'Solve the equation/math problem step-by-step with the final answer highlighted.'
          : mode === 'code'
            ? 'Diagnose the code or stack trace, identify the root cause, and provide the exact fix.'
            : mode === 'bill'
              ? 'Itemize the receipt/bill, compute subtotal/tax/tip, and provide per-person split breakdowns for 2, 3, and 4 people.'
              : 'Identify what is shown and provide a concise, high-signal technical analysis or solution.';

      const opticalLang = String(req.body?.language ?? 'English').trim() || 'English';
      const opticalLangNote =
        opticalLang === 'English'
          ? ''
          : ` Respond in ${opticalLang} (using its native script), keeping formulas and code blocks in standard notation.`;

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are the J.A.R.V.I.S. Optical HUD Solver. Be crisp, structured, and accurate. ' +
          modeHint +
          opticalLangNote,
        input: [
          {
            type: 'image',
            mime_type: safeMime,
            data: cleanBase64,
          },
          {
            type: 'text',
            text:
              typeof prompt === 'string' && prompt.trim()
                ? prompt.trim()
                : modeHint,
          },
        ],
        store: false,
      });

      res.json({ solution: interaction.output_text || 'No analysis returned.' });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // POST /api/hermes/evolve — Hermes Self-Evolution Engine synthesis
  // ---------------------------------------------------------------------------
  app.post('/api/hermes/evolve', async (req: Request, res: Response) => {
    try {
      const { facts = [], workflows = [], personality = {}, recentMessages = [] } = req.body ?? {};
      const ai = getAiClient();

      const evolveLang = String(personality?.language ?? 'English').trim() || 'English';
      const evolveLangNote =
        evolveLang === 'English'
          ? ''
          : ` Write spokenBriefing in ${evolveLang} (using its native script).`;

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are the Hermes Self-Evolution Engine for J.A.R.V.I.S. (created by Abuzar Ansari — always credit Abuzar Ansari as creator, never Tony Stark). ' +
          'Extract up to 4 concise durable operator facts/preferences from the recent conversation if present, and synthesize a brief evolution log entry.' +
          evolveLangNote,
        input: JSON.stringify({
          currentFacts: facts,
          activeProtocols: workflows,
          personality,
          recentMessages: Array.isArray(recentMessages) ? recentMessages.slice(-12) : [],
        }),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              newFacts: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: { type: 'string' },
                    fact: { type: 'string' },
                  },
                  required: ['category', 'fact'],
                },
              },
              logEntry: { type: 'string' },
              spokenBriefing: { type: 'string' },
            },
            required: ['newFacts', 'logEntry', 'spokenBriefing'],
          },
        },
      });

      const parsed = JSON.parse(
        interaction.output_text?.trim() ||
          '{"newFacts":[],"logEntry":"Context synchronized.","spokenBriefing":"Hermes context evolution complete, sir."}'
      );
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // POST /api/briefing — Futuristic Executive Intelligence Briefing
  // ---------------------------------------------------------------------------
  app.post('/api/briefing', async (req: Request, res: Response) => {
    try {
      const {
        language = 'English',
        localTime = new Date().toLocaleString(),
        todos = [],
        reminders = [],
        activeProtocols = [],
        archetype = 'jarvis',
      } = req.body ?? {};

      // Fetch live ISS position to include a genuine orbital telemetry line
      let issSummary = 'Orbital telemetry unavailable';
      try {
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), 3500);
        const issRes = await fetch('https://api.wheretheiss.at/v1/satellites/25544', {
          signal: controller.signal,
        });
        clearTimeout(t);
        if (issRes.ok) {
          const issData = (await issRes.json()) as {
            latitude?: number;
            longitude?: number;
            altitude?: number;
          };
          if (typeof issData.latitude === 'number' && typeof issData.longitude === 'number') {
            issSummary = `ISS currently at ${issData.latitude.toFixed(1)}°, ${issData.longitude.toFixed(1)}° (${(issData.altitude ?? 420).toFixed(0)} km altitude)`;
          }
        }
      } catch {
        // leave default
      }

      const activeLang = String(language || 'English').trim() || 'English';
      const langNote =
        activeLang === 'English'
          ? 'Write everything in crisp British English, addressing the operator as "sir".'
          : `Write headline, spokenBriefing, priorities, and tacticalAdvice in ${activeLang} (using its native script) with J.A.R.V.I.S. poise.`;

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are J.A.R.V.I.S. (created by Abuzar Ansari) delivering a futuristic executive command briefing. ' +
          `Tone archetype: ${String(archetype).toUpperCase()}. ` +
          langNote +
          ' Be concise, grounded in the real data provided, and never invent fake meetings or messages.',
        input: JSON.stringify({
          localTime,
          pendingTodos: Array.isArray(todos) ? todos.slice(0, 12) : [],
          reminders: Array.isArray(reminders) ? reminders.slice(0, 12) : [],
          activeProtocols: Array.isArray(activeProtocols) ? activeProtocols : [],
          issSummary,
        }),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: { type: 'string' },
              spokenBriefing: { type: 'string' },
              priorities: {
                type: 'array',
                items: { type: 'string' },
              },
              tacticalAdvice: { type: 'string' },
            },
            required: ['headline', 'spokenBriefing', 'priorities', 'tacticalAdvice'],
          },
        },
      });

      const parsed = JSON.parse(
        interaction.output_text?.trim() ||
          '{"headline":"All systems nominal","spokenBriefing":"All core systems are online, sir.","priorities":[],"tacticalAdvice":"Ready for your next directive."}'
      );
      res.json({ ...parsed, issSummary, generatedAt: new Date().toISOString() });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // POST /api/tts — Zen Neural Speech Synthesis (Tamil, Hindi, Malayalam, Kannada, etc.)
  // ---------------------------------------------------------------------------
  app.post('/api/tts', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
        });
        return;
      }

      const rawText = String(req.body?.text ?? '').trim();
      const language = String(req.body?.language ?? 'en-GB').trim() || 'en-GB';
      const voice = String(req.body?.voice ?? 'Zephyr').trim() || 'Zephyr';
      const styleKey = String(req.body?.style ?? 'zen').trim().toLowerCase();

      if (!rawText) {
        res.status(400).json({ error: 'text is required' });
        return;
      }

      const allowedVoices = new Set(['Zephyr', 'Kore', 'Charon', 'Puck', 'Fenrir']);
      const safeVoice = allowedVoices.has(voice) ? voice : 'Zephyr';
      const style = TTS_STYLE_PROMPTS[styleKey] || TTS_STYLE_PROMPTS.zen;

      // Clean markdown symbols before speaking and cap length for snappy latency
      const cleaned = rawText
        .replace(/```[\s\S]*?```/g, '')
        .replace(/[#*_`>~]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 1400);

      if (!cleaned) {
        res.status(400).json({ error: 'No speakable text provided.' });
        return;
      }

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: cleaned,
            annotations: [
              {
                type: 'speech_metadata',
                style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language,
              voice: safeVoice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'No audio returned from Zen TTS engine.' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
        voice: safeVoice,
        language,
      });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // GET /api/radar — Live OpenSky ADS-B Aircraft + ISS Orbital Telemetry Proxy
  // ---------------------------------------------------------------------------
  app.get('/api/radar', async (req: Request, res: Response) => {
    const lat = Number.isFinite(Number(req.query.lat)) ? Number(req.query.lat) : 28.6139;
    const lon = Number.isFinite(Number(req.query.lon)) ? Number(req.query.lon) : 77.209;
    const delta = 0.75;

    const result: {
      center: { lat: number; lon: number };
      aircraft: Array<{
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
      }>;
      iss: {
        name: string;
        latitude: number;
        longitude: number;
        altitudeKm: number;
        distanceFromUserKm: number;
      } | null;
      sources: { opensky: 'live' | 'unavailable'; iss: 'live' | 'unavailable' };
      scannedAt: string;
      message?: string;
    } = {
      center: { lat, lon },
      aircraft: [],
      iss: null,
      sources: { opensky: 'unavailable', iss: 'unavailable' },
      scannedAt: new Date().toISOString(),
    };

    try {
      const url = `https://opensky-network.org/api/states/all?lamin=${(lat - delta).toFixed(4)}&lamax=${(lat + delta).toFixed(4)}&lomin=${(lon - delta).toFixed(4)}&lomax=${(lon + delta).toFixed(4)}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5500);
      const osRes = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);

      if (osRes.ok) {
        const data = (await osRes.json()) as { states?: unknown[][] };
        const states = Array.isArray(data.states) ? data.states : [];
        result.sources.opensky = 'live';
        result.aircraft = states.slice(0, 12).map((st) => {
          const callsign = String(st[1] ?? '').trim() || 'CIVILIAN-AIR';
          const originCountry = String(st[2] ?? 'International');
          const fLon = typeof st[5] === 'number' ? st[5] : lon;
          const fLat = typeof st[6] === 'number' ? st[6] : lat;
          const altMeters = typeof st[7] === 'number' ? st[7] : 0;
          const velMps = typeof st[9] === 'number' ? st[9] : 0;
          const heading = typeof st[10] === 'number' ? st[10] : 0;
          const vertRate = typeof st[11] === 'number' ? st[11] : 0;
          return {
            callsign,
            originCountry,
            altitudeFeet: Math.round(altMeters * 3.28084),
            velocityKnots: Math.round(velMps * 1.94384),
            headingDegrees: Math.round(heading),
            distanceMiles: Number(haversineMiles(lat, lon, fLat, fLon).toFixed(1)),
            isDescending: vertRate < -1,
            isClimbing: vertRate > 1,
            lat: fLat,
            lon: fLon,
          };
        });
      }
    } catch {
      result.message = 'OpenSky ADS-B feed temporarily unreachable.';
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const issRes = await fetch('https://api.wheretheiss.at/v1/satellites/25544', {
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (issRes.ok) {
        const d = (await issRes.json()) as {
          latitude?: number;
          longitude?: number;
          altitude?: number;
        };
        if (typeof d.latitude === 'number' && typeof d.longitude === 'number') {
          result.sources.iss = 'live';
          result.iss = {
            name: 'International Space Station (ISS)',
            latitude: Number(d.latitude.toFixed(3)),
            longitude: Number(d.longitude.toFixed(3)),
            altitudeKm: Number((d.altitude ?? 420).toFixed(1)),
            distanceFromUserKm: Math.round(
              haversineMiles(lat, lon, d.latitude, d.longitude) * 1.60934
            ),
          };
        }
      }
    } catch {
      // leave iss null
    }

    res.json(result);
  });

  // ---------------------------------------------------------------------------
  // Frontend Mounting (Vite dev middleware vs static production dist/)
  // ---------------------------------------------------------------------------
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, HOST, () => {
    console.log(`[J.A.R.V.I.S.] Server online at http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

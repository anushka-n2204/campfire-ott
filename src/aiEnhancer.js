import { MOODS } from './data/catalog.js';
import { parseMoodPrompt } from './recommender.js';

const VALID_MOOD_IDS = new Set(MOODS.map((m) => m.id));

function buildPromptPayload({ promptText, timeOfDay, participants, topCandidates }) {
  const candidateLines = topCandidates
    .slice(0, 6)
    .map(
      (c, i) =>
        `${i + 1}. ${c.title.title} (${c.platformInfo.name}, ${c.title.durationMinutes}m, moods: ${c.title.moods.join('/')}, score: ${c.totalScore}%)`
    )
    .join('\n');

  const groupDesc = participants?.length
    ? `Watch party members: ${participants.map((p) => `${p.name} (mood: ${p.mood})`).join(', ')}`
    : 'Solo Fire TV viewer';

  return `You are FirePulse AI, a concise Fire TV content concierge.
Context: ${groupDesc}. Time of day: ${timeOfDay}.
User request: "${promptText || 'Surprise me based on my mood and time of day'}"

Top ranked cross-OTT candidates:
${candidateLines}

Respond strictly as compact JSON with keys:
- "mood": one of [${[...VALID_MOOD_IDS].join(', ')}]
- "summary": 1-2 short lively sentences explaining the top pick for this mood, time of day, and viewer(s).
- "topPickId": exact title name from the candidate list above.`;
}

async function callGeminiEndpoint(url, bodyText) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: bodyText,
      signal: controller.signal
    });
    if (!res.ok) return null;
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function enhanceWithAI({ promptText, timeOfDay, participants, topCandidates }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const localParsed = parseMoodPrompt(promptText);
  const fallbackMood = localParsed.inferredMoods[0] || participants?.[0]?.mood || 'chill';
  const top = topCandidates[0];

  const localFallback = {
    source: 'local-engine',
    mood: fallbackMood,
    topPickTitle: top?.title?.title || null,
    summary: top
      ? `Top pick: ${top.title.title} on ${top.platformInfo.name} (${top.totalScore}% match) — ${top.reasons.join(' • ')}.`
      : 'Pick a mood to generate cross-OTT recommendations.'
  };

  if (!apiKey || !top) {
    return localFallback;
  }

  const prompt = buildPromptPayload({ promptText, timeOfDay, participants, topCandidates });
  const bodyText = JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.4, maxOutputTokens: 220 }
  });

  // Try Vertex AI Express endpoint first for AQ.* keys, or Generative Language API for AIza* keys
  const endpoints = apiKey.startsWith('AQ.')
    ? [
        `https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`
      ]
    : [
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`
      ];

  for (const endpoint of endpoints) {
    const parsed = await callGeminiEndpoint(endpoint, bodyText);
    if (parsed && typeof parsed.summary === 'string') {
      return {
        source: 'gemini-ai',
        mood: VALID_MOOD_IDS.has(parsed.mood) ? parsed.mood : fallbackMood,
        topPickTitle: parsed.topPickId || top.title.title,
        summary: parsed.summary
      };
    }
  }

  return localFallback;
}

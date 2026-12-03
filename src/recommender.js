import { CATALOG, OTT_PLATFORMS } from './data/catalog.js';

const TIME_SLOTS = {
  morning: {
    label: 'Morning (6 AM – 12 PM)',
    preferredPacing: ['slow', 'medium'],
    maxComfortableDuration: 40,
    boostMoods: ['cozy', 'curious', 'chill', 'funny']
  },
  afternoon: {
    label: 'Afternoon (12 PM – 5 PM)',
    preferredPacing: ['medium', 'fast'],
    maxComfortableDuration: 110,
    boostMoods: ['funny', 'hyped', 'curious', 'chill']
  },
  evening: {
    label: 'Prime Evening (5 PM – 10 PM)',
    preferredPacing: ['fast', 'medium', 'measured'],
    maxComfortableDuration: 150,
    boostMoods: ['hyped', 'thrilled', 'funny', 'curious']
  },
  late_night: {
    label: 'Late Night (10 PM – 6 AM)',
    preferredPacing: ['slow', 'measured', 'medium'],
    maxComfortableDuration: 60,
    boostMoods: ['chill', 'cozy', 'melancholy', 'curious']
  }
};

const PROMPT_KEYWORDS = [
  { keywords: ['relax', 'calm', 'chill', 'unwind', 'easy', 'ambient', 'sleep'], mood: 'chill' },
  { keywords: ['hype', 'action', 'fast', 'adrenaline', 'intense', 'energy', 'pump'], mood: 'hyped' },
  { keywords: ['funny', 'laugh', 'comedy', 'hilarious', 'light', 'fun'], mood: 'funny' },
  { keywords: ['smart', 'sci-fi', 'space', 'mind', 'curious', 'documentary', 'mystery'], mood: 'curious' },
  { keywords: ['cozy', 'warm', 'comfort', 'feel good', 'heartwarming', 'family'], mood: 'cozy' },
  { keywords: ['thriller', 'suspense', 'dark', 'edge', 'crime', 'intense'], mood: 'thrilled' },
  { keywords: ['sad', 'cry', 'indie', 'emotional', 'quiet', 'rain', 'deep'], mood: 'melancholy' }
];

export function resolveTimeOfDay(hour = new Date().getHours()) {
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'late_night';
}

export function parseMoodPrompt(promptText = '') {
  const text = promptText.toLowerCase().trim();
  if (!text) return { inferredMoods: [], preferShort: false, preferMovie: false, preferSeries: false };

  const inferredMoods = [];
  for (const rule of PROMPT_KEYWORDS) {
    if (rule.keywords.some((kw) => text.includes(kw))) {
      inferredMoods.push(rule.mood);
    }
  }

  return {
    inferredMoods,
    preferShort: /\b(short|quick|bite|30\s*min|20\s*min|break)\b/.test(text),
    preferMovie: /\b(movie|film|feature)\b/.test(text),
    preferSeries: /\b(series|show|episode|binge)\b/.test(text)
  };
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

export function scoreTitleForProfile(title, profile, options = {}) {
  const {
    mood = 'chill',
    timeOfDay = resolveTimeOfDay(),
    promptText = '',
    platformFilter = 'all'
  } = options;

  const parsedPrompt = parseMoodPrompt(promptText);
  const targetMoods = new Set([mood, ...parsedPrompt.inferredMoods]);

  // 1. Past Behavior Affinity (0..1)
  const genreScores = title.genres.map((g) => profile.preferredGenres[g] ?? 0.45);
  let behaviorScore = genreScores.reduce((a, b) => a + b, 0) / Math.max(genreScores.length, 1);

  const historyEntry = profile.history.find((h) => h.titleId === title.id);
  if (historyEntry) {
    if (historyEntry.action === 'skipped' || historyEntry.liked === false) {
      behaviorScore -= 0.42;
    } else if (historyEntry.action === 'rewatched') {
      behaviorScore += 0.14;
    } else if (historyEntry.action === 'completed') {
      behaviorScore += 0.06;
    }
  }

  // Also learn implicitly from genres of liked/skipped items in history
  for (const entry of profile.history) {
    if (entry.titleId === title.id) continue;
    const refTitle = CATALOG.find((t) => t.id === entry.titleId);
    if (!refTitle) continue;
    const sharedGenres = title.genres.filter((g) => refTitle.genres.includes(g)).length;
    if (sharedGenres > 0) {
      behaviorScore += entry.liked ? 0.04 * sharedGenres : -0.04 * sharedGenres;
    }
  }
  behaviorScore = clamp01(behaviorScore);

  // 2. Mood Alignment (0..1)
  const moodMatches = title.moods.filter((m) => targetMoods.has(m)).length;
  let moodScore = moodMatches > 0 ? 0.65 + 0.35 * Math.min(moodMatches / targetMoods.size, 1) : 0.2;
  if (title.moods.includes(mood)) {
    moodScore = Math.max(moodScore, 0.85);
  }
  const biasBonus = title.moods.reduce((acc, m) => Math.max(acc, profile.moodBias[m] ?? 0.5), 0.5);
  moodScore = clamp01(moodScore * 0.8 + biasBonus * 0.2);

  // 3. Time-of-Day Contextual Fit (0..1)
  const slot = TIME_SLOTS[timeOfDay] ?? TIME_SLOTS.evening;
  let timeScore = title.idealTimeOfDay.includes(timeOfDay) ? 0.85 : 0.38;
  if (slot.preferredPacing.includes(title.pacing)) timeScore += 0.1;
  if (title.durationMinutes <= slot.maxComfortableDuration) timeScore += 0.08;
  else timeScore -= 0.12;
  if (title.moods.some((m) => slot.boostMoods.includes(m))) timeScore += 0.05;
  timeScore = clamp01(timeScore);

  // 4. Prompt Constraint Fit & Subscription Availability
  let constraintBonus = 0;
  if (parsedPrompt.preferShort && title.durationMinutes <= 35) constraintBonus += 0.12;
  if (parsedPrompt.preferMovie && title.type === 'Movie') constraintBonus += 0.1;
  if (parsedPrompt.preferSeries && title.type === 'Series') constraintBonus += 0.1;

  const hasSubscription = profile.subscriptions.includes(title.platform);
  const subBonus = hasSubscription ? 0.06 : -0.06;

  // Weighted composite score
  const rawTotal = behaviorScore * 0.36 + moodScore * 0.36 + timeScore * 0.28 + constraintBonus + subBonus;
  const totalScore = clamp01(rawTotal);

  // Platform filter penalty if user filtered strictly
  if (platformFilter !== 'all' && title.platform !== platformFilter) {
    return null;
  }

  const reasons = [];
  if (moodScore >= 0.8) reasons.push(`Matches "${mood}" mood`);
  if (timeScore >= 0.8) reasons.push(`Ideal for ${timeOfDay.replace('_', ' ')}`);
  if (behaviorScore >= 0.72) reasons.push(`Fits ${profile.name}'s ${title.genres[0]} taste`);
  if (hasSubscription) reasons.push(`Included on ${OTT_PLATFORMS[title.platform].name}`);
  if (parsedPrompt.preferShort && title.durationMinutes <= 35) reasons.push(`Quick ${title.durationMinutes}m watch`);

  return {
    title,
    platformInfo: OTT_PLATFORMS[title.platform],
    totalScore: Math.round(totalScore * 100),
    breakdown: {
      behavior: Math.round(behaviorScore * 100),
      mood: Math.round(moodScore * 100),
      timeOfDay: Math.round(timeScore * 100)
    },
    hasSubscription,
    alreadyWatched: Boolean(historyEntry && historyEntry.completion >= 0.9),
    reasons: reasons.slice(0, 3)
  };
}

export function getPersonalizedRecommendations(profile, options = {}) {
  const results = CATALOG.map((title) => scoreTitleForProfile(title, profile, options))
    .filter(Boolean)
    .sort((a, b) => b.totalScore - a.totalScore);

  return {
    mode: 'solo',
    timeOfDay: options.timeOfDay || resolveTimeOfDay(),
    timeLabel: TIME_SLOTS[options.timeOfDay || resolveTimeOfDay()]?.label,
    mood: options.mood || 'chill',
    recommendations: results
  };
}

/**
 * Fairness-aware group consensus scoring for Watch Parties:
 * Blends the geometric mean (penalizes titles someone strongly dislikes)
 * with the arithmetic mean across active party members and their live moods.
 */
export function getGroupConsensusRecommendations(participants, options = {}) {
  const { timeOfDay = resolveTimeOfDay(), promptText = '', platformFilter = 'all' } = options;

  if (!participants || participants.length === 0) {
    return { mode: 'group', timeOfDay, recommendations: [] };
  }

  const scored = CATALOG.map((title) => {
    if (platformFilter !== 'all' && title.platform !== platformFilter) {
      return null;
    }

    const memberScores = participants.map((member) => {
      const res = scoreTitleForProfile(title, member.profile, {
        mood: member.mood || 'chill',
        timeOfDay,
        promptText,
        platformFilter: 'all'
      });
      return {
        name: member.profile.name,
        avatar: member.profile.avatar,
        mood: member.mood || 'chill',
        score: res.totalScore,
        hasSubscription: res.hasSubscription,
        breakdown: res.breakdown
      };
    });

    const normalized = memberScores.map((m) => Math.max(m.score / 100, 0.05));
    const arithmeticMean = normalized.reduce((a, b) => a + b, 0) / normalized.length;
    const geometricMean = Math.pow(
      normalized.reduce((a, b) => a * b, 1),
      1 / normalized.length
    );
    const minScore = Math.min(...memberScores.map((m) => m.score));

    // Fairness blend: rewards high group average while protecting minority taste
    const consensusScore = Math.round((arithmeticMean * 0.45 + geometricMean * 0.55) * 100);
    const sharedAccessCount = memberScores.filter((m) => m.hasSubscription).length;

    const reasons = [];
    if (minScore >= 70) reasons.push(`Strong harmony (lowest member match ${minScore}%)`);
    else reasons.push(`Balanced compromise across ${participants.length} viewers`);
    if (sharedAccessCount === participants.length) {
      reasons.push(`Everyone has ${OTT_PLATFORMS[title.platform].name}`);
    } else {
      reasons.push(`Streams on ${OTT_PLATFORMS[title.platform].name} (${sharedAccessCount}/${participants.length} subscribed)`);
    }

    return {
      title,
      platformInfo: OTT_PLATFORMS[title.platform],
      totalScore: consensusScore,
      breakdown: {
        behavior: Math.round(memberScores.reduce((a, m) => a + m.breakdown.behavior, 0) / memberScores.length),
        mood: Math.round(memberScores.reduce((a, m) => a + m.breakdown.mood, 0) / memberScores.length),
        timeOfDay: Math.round(memberScores.reduce((a, m) => a + m.breakdown.timeOfDay, 0) / memberScores.length)
      },
      memberScores,
      reasons
    };
  })
    .filter(Boolean)
    .sort((a, b) => b.totalScore - a.totalScore);

  return {
    mode: 'group',
    timeOfDay,
    timeLabel: TIME_SLOTS[timeOfDay]?.label,
    participantCount: participants.length,
    recommendations: scored
  };
}

export function applyBehaviorFeedback(profile, titleId, action) {
  const title = CATALOG.find((t) => t.id === titleId);
  if (!title) return null;

  const existing = profile.history.find((h) => h.titleId === titleId);
  const delta = action === 'like' || action === 'rewatched' ? 0.08 : action === 'skip' ? -0.1 : 0.04;

  for (const genre of title.genres) {
    const current = profile.preferredGenres[genre] ?? 0.5;
    profile.preferredGenres[genre] = clamp01(Number((current + delta).toFixed(3)));
  }

  for (const mood of title.moods) {
    const current = profile.moodBias[mood] ?? 0.5;
    profile.moodBias[mood] = clamp01(Number((current + delta * 0.8).toFixed(3)));
  }

  const entry = {
    titleId,
    action: action === 'like' ? 'completed' : action,
    completion: action === 'skip' ? 0.15 : 1.0,
    liked: action !== 'skip'
  };

  if (existing) {
    Object.assign(existing, entry);
  } else {
    profile.history.unshift(entry);
  }

  return profile;
}

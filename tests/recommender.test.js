import test from 'node:test';
import assert from 'node:assert/strict';

import { INITIAL_PROFILES } from '../src/data/profiles.js';
import {
  applyBehaviorFeedback,
  getGroupConsensusRecommendations,
  getPersonalizedRecommendations,
  parseMoodPrompt,
  resolveTimeOfDay
} from '../src/recommender.js';

test('resolveTimeOfDay maps hours into expected time slots', () => {
  assert.equal(resolveTimeOfDay(8), 'morning');
  assert.equal(resolveTimeOfDay(14), 'afternoon');
  assert.equal(resolveTimeOfDay(19), 'evening');
  assert.equal(resolveTimeOfDay(23), 'late_night');
  assert.equal(resolveTimeOfDay(2), 'late_night');
});

test('parseMoodPrompt extracts moods and short-duration cues', () => {
  const parsed = parseMoodPrompt('Something funny and quick on a coffee break');
  assert.ok(parsed.inferredMoods.includes('funny'));
  assert.equal(parsed.preferShort, true);
});

test('getPersonalizedRecommendations shifts top picks by mood and time of day', () => {
  const profile = structuredClone(INITIAL_PROFILES[0]);

  const lateNightChill = getPersonalizedRecommendations(profile, {
    mood: 'chill',
    timeOfDay: 'late_night'
  });
  const eveningHyped = getPersonalizedRecommendations(profile, {
    mood: 'hyped',
    timeOfDay: 'evening'
  });

  assert.ok(lateNightChill.recommendations.length > 0);
  assert.ok(eveningHyped.recommendations.length > 0);
  assert.notEqual(
    lateNightChill.recommendations[0].title.id,
    eveningHyped.recommendations[0].title.id
  );
});

test('applyBehaviorFeedback adjusts profile genre affinities and rankings', () => {
  const profile = structuredClone(INITIAL_PROFILES[0]);
  const before = profile.preferredGenres['Sports'] ?? 0.5;
  applyBehaviorFeedback(profile, 'ted-lasso', 'like');
  const after = profile.preferredGenres['Sports'];
  assert.ok(after > before);

  applyBehaviorFeedback(profile, 'ted-lasso', 'skip');
  assert.ok(profile.preferredGenres['Sports'] < after);
});

test('getGroupConsensusRecommendations balances multiple viewers and moods', () => {
  const participants = [
    { profile: structuredClone(INITIAL_PROFILES[0]), mood: 'curious' },
    { profile: structuredClone(INITIAL_PROFILES[2]), mood: 'cozy' }
  ];

  const group = getGroupConsensusRecommendations(participants, { timeOfDay: 'evening' });
  assert.equal(group.mode, 'group');
  assert.equal(group.participantCount, 2);
  assert.ok(group.recommendations[0].memberScores.length === 2);
  assert.ok(group.recommendations[0].totalScore > 0);
});

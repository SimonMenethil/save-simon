import test from 'node:test';
import assert from 'node:assert/strict';
import { ENTRANCE_QUIZ, validateQuizAnswer } from '../data/quiz';
import {
  CHARACTER_LIST,
  CHARACTERS,
  isCharacterUnlocked,
} from '../data/characters';
import { LEVELS } from '../data/levels';
import {
  applyLevelAttempt,
  applyLevelWin,
  createDefaultSaveData,
  updatePlayerProfile,
} from '../utils/storage';
import { ParticlePool } from '../utils/particles';
import {
  checkKnifeCollision,
  circleRectIntersect,
  computeStackSlice,
  rayRectIntersect,
  resolveCircleRect,
} from './engine/helpers';

test('entrance quiz has 5 questions and validates exact answers including Q4 multi-select', () => {
  assert.equal(ENTRANCE_QUIZ.length, 5);

  assert.equal(validateQuizAnswer(ENTRANCE_QUIZ[0], ['16 августа 2025 года']), true);
  assert.equal(validateQuizAnswer(ENTRANCE_QUIZ[0], ['12 июля 2025 года']), false);

  assert.equal(validateQuizAnswer(ENTRANCE_QUIZ[1], ['Летом']), true);
  assert.equal(validateQuizAnswer(ENTRANCE_QUIZ[2], ['19 лет']), true);

  // Q4 multi-select: Мышь, Чума, Амакед
  assert.equal(ENTRANCE_QUIZ[3].multiSelect, true);
  assert.equal(
    validateQuizAnswer(ENTRANCE_QUIZ[3], ['Мышь', 'Чума', 'Амакед']),
    true
  );
  assert.equal(
    validateQuizAnswer(ENTRANCE_QUIZ[3], ['Мышь', 'Чума']),
    false
  );
  assert.equal(
    validateQuizAnswer(ENTRANCE_QUIZ[3], ['Мышь', 'Чума', 'Бензи']),
    false
  );

  assert.equal(
    validateQuizAnswer(ENTRANCE_QUIZ[4], ['Как же я тебя люблю']),
    true
  );
});

test('all 20 levels and 12 characters are defined cleanly with 1 NPC per level and clear Level 8', () => {
  assert.equal(LEVELS.length, 20);
  assert.equal(CHARACTER_LIST.length, 12);
  const ids = new Set(LEVELS.map((l) => l.id));
  assert.equal(ids.size, 20);
  assert.ok(LEVELS[0].goalText.includes('5 клинков'));
  assert.ok(LEVELS[7].goalText.includes('6 кристаллов'));

  for (const lvl of LEVELS) {
    assert.ok(lvl.npcId, `Level ${lvl.id} must define npcId`);
    assert.ok(CHARACTERS[lvl.npcId], `Level ${lvl.id} npcId must exist in CHARACTERS`);
  }

  for (const ch of CHARACTER_LIST) {
    for (const q of ch.quotes) {
      assert.equal(
        /[!?,.:;_()«»]/.test(q),
        false,
        `Quote "${q}" for ${ch.id} should not contain punctuation or emoticon signs`
      );
    }
  }
});

test('progressive character unlocking keeps future heroes locked and reveals Benzi only after defeating Boss Mouse', () => {
  const lv1 = createDefaultSaveData();
  assert.equal(isCharacterUnlocked('dionis', lv1), true);
  assert.equal(isCharacterUnlocked('depro', lv1), false);
  assert.equal(isCharacterUnlocked('boss_mouse', lv1), false);
  assert.equal(isCharacterUnlocked('benzi', lv1), false);
  assert.equal(isCharacterUnlocked('simon', lv1), false);

  const lv20PreBoss = { unlockedLevel: 20, simonRescued: false };
  assert.equal(isCharacterUnlocked('boss_mouse', lv20PreBoss), true);
  assert.equal(isCharacterUnlocked('benzi', lv20PreBoss), false);
  assert.equal(isCharacterUnlocked('simon', lv20PreBoss), false);

  const rescued = { unlockedLevel: 20, simonRescued: true };
  assert.equal(isCharacterUnlocked('benzi', rescued), true);
  assert.equal(isCharacterUnlocked('simon', rescued), true);
});

test('progression unlocks sequentially, updates stats, and rescues Simon on level 20', () => {
  let save = createDefaultSaveData();
  assert.equal(save.unlockedLevel, 1);
  assert.equal(save.simonRescued, false);
  assert.equal(save.stats.totalWins, 0);
  assert.equal(save.stats.totalLosses, 0);

  save = applyLevelAttempt(save, 1, 150, 12);
  assert.equal(save.unlockedLevel, 1);
  assert.equal(save.levels[1].attempts, 1);
  assert.equal(save.levels[1].completed, false);
  assert.equal(save.stats.totalLosses, 1);
  assert.equal(save.stats.totalPlayTimeSec, 12);
  assert.equal(save.stats.currentStreak, 0);

  save = applyLevelWin(save, 1, 800, 18);
  assert.equal(save.unlockedLevel, 2);
  assert.equal(save.levels[1].completed, true);
  assert.equal(save.levels[1].bestScore, 800);
  assert.equal(save.levels[1].bestTimeSec, 18);
  assert.equal(save.stats.totalWins, 1);
  assert.equal(save.stats.totalPlayTimeSec, 30);
  assert.equal(save.stats.currentStreak, 1);
  assert.equal(save.stats.bestStreak, 1);

  // Completing level 20 sets simonRescued
  save = applyLevelWin(save, 20, 5200, 42);
  assert.equal(save.simonRescued, true);
  assert.equal(save.unlockedLevel, 20);
  assert.equal(save.stats.totalWins, 2);
  assert.equal(save.stats.currentStreak, 2);
  assert.equal(save.stats.bestStreak, 2);
});

test('profile update preserves fields and updates nickname/frame/badge', () => {
  let save = createDefaultSaveData();
  save = updatePlayerProfile(save, {
    nickname: 'Звёздочка',
    frameStyle: 'royal',
    badgeEmoji: 'flame',
  });
  assert.equal(save.profile.nickname, 'Звёздочка');
  assert.equal(save.profile.frameStyle, 'royal');
  assert.equal(save.profile.badgeEmoji, 'flame');
});

test('particle pool reuses ring buffer slots without allocating past capacity', () => {
  const pool = new ParticlePool(10);
  pool.burst(100, 100, '#fbbf24', 15);
  assert.equal(pool.activeCount(), 10);
  pool.update(1.0);
  assert.equal(pool.activeCount(), 0);
});

test('knife collision, stack slice, and circle-rect math', () => {
  assert.equal(checkKnifeCollision(0.5, [0.55], 0.2), true);
  assert.equal(checkKnifeCollision(2.0, [0.55], 0.2), false);

  const aligned = computeStackSlice(100, 120, 103, 120, 5);
  assert.equal(aligned.aligned, true);
  assert.equal(aligned.nextWidth, 120);

  const sliced = computeStackSlice(100, 120, 130, 120, 5);
  assert.equal(sliced.aligned, false);
  assert.equal(sliced.nextX, 130);
  assert.equal(sliced.nextWidth, 90);
  assert.equal(sliced.cutPiece?.w, 30);

  assert.equal(circleRectIntersect(50, 50, 10, 45, 45, 20, 20), true);
  assert.equal(circleRectIntersect(10, 10, 5, 45, 45, 20, 20), false);
});

test('eye laser raycast stops at cover walls and player collision pushes out cleanly', () => {
  // Ray straight down from (200, 100) to (200, 600) hitting wall at y=300..324
  const hitT = rayRectIntersect(200, 100, 200, 600, 160, 300, 80, 24);
  assert.ok(hitT !== null);
  assert.ok(Math.abs(hitT - 0.4) < 1e-6);

  // Ray passing outside the wall width should not be occluded
  const missT = rayRectIntersect(100, 100, 100, 600, 160, 300, 80, 24);
  assert.equal(missT, null);

  // Circle overlapping bottom of wall at y=324 gets pushed downward cleanly
  const pushed = resolveCircleRect(200, 330, 20, 160, 300, 80, 24);
  assert.equal(pushed.collided, true);
  assert.equal(pushed.y, 344);
});

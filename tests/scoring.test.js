const test = require("node:test");
const assert = require("node:assert/strict");
const {
  CATS,
  scoreFor,
  getUpperBonus,
  shouldUpdateBest,
  validateSavedGame
} = require("../scoring.js");

test("scores every category correctly", () => {
  const cases = [
    ["ones", [1, 1, 3, 4, 6], 2],
    ["twos", [2, 2, 2, 4, 5], 6],
    ["threes", [3, 3, 1, 4, 6], 6],
    ["fours", [4, 4, 2, 3, 5], 8],
    ["fives", [5, 5, 2, 3, 4], 10],
    ["sixes", [6, 6, 6, 1, 2], 18],
    ["onePair", [2, 2, 5, 5, 6], 10],
    ["twoPairs", [1, 1, 5, 5, 6], 12],
    ["threeKind", [2, 2, 2, 4, 5], 6],
    ["fourKind", [3, 3, 3, 3, 6], 12],
    ["smallStraight", [1, 2, 3, 4, 5], 15],
    ["largeStraight", [2, 3, 4, 5, 6], 20],
    ["fullHouse", [2, 2, 2, 5, 5], 16],
    ["chance", [1, 2, 3, 4, 5], 15],
    ["yatzy", [6, 6, 6, 6, 6], 50]
  ];

  for (const [category, dice, expected] of cases) {
    assert.equal(scoreFor(category, dice), expected, category);
  }
});

test("scores impossible combinations as zero and rejects invalid dice", () => {
  assert.equal(scoreFor("twoPairs", [1, 1, 2, 3, 4]), 0);
  assert.equal(scoreFor("fullHouse", [4, 4, 4, 4, 4]), 0);
  assert.equal(scoreFor("yatzy", [1, 1, 1, 1, 2]), 0);
  assert.throws(() => scoreFor("chance", [1, 2, 3]), TypeError);
  assert.throws(() => scoreFor("chance", [1, 2, 3, 4, 7]), TypeError);
});

test("awards the upper bonus at exactly 63 points", () => {
  assert.equal(getUpperBonus(62), 0);
  assert.equal(getUpperBonus(63), 50);
  assert.equal(getUpperBonus(70), 50);
});

test("only records a new best after all categories are filled", () => {
  const incomplete = Object.fromEntries(CATS.map(category => [category, null]));
  const complete = Object.fromEntries(CATS.map(category => [category, 0]));

  assert.equal(shouldUpdateBest(incomplete, 500, 100), false);
  assert.equal(shouldUpdateBest(complete, 101, 100), true);
  assert.equal(shouldUpdateBest(complete, 100, 100), false);
});

test("validates saved games and rejects corrupted state", () => {
  const saved = {
    scores: Object.fromEntries(CATS.map(category => [category, null])),
    dice: [1, 2, 3, 4, 5],
    held: [false, true, false, false, false],
    rollsLeft: 2,
    rolled: true,
    isNewBest: false,
    undoState: null
  };

  assert.deepEqual(validateSavedGame(saved), saved);
  assert.equal(validateSavedGame({ ...saved, isNewBest: true }).isNewBest, false);
  assert.ok(validateSavedGame({
    ...saved,
    scores: { ...saved.scores, ones: 2, fullHouse: 16 }
  }));
  assert.equal(validateSavedGame({ ...saved, dice: [1, 2, 3, 4, 7] }), null);
  assert.equal(validateSavedGame({ ...saved, rollsLeft: 4 }), null);
  assert.equal(validateSavedGame({ ...saved, rolled: false, rollsLeft: 0 }), null);
  assert.equal(validateSavedGame({
    ...saved,
    scores: { ...saved.scores, yatzy: 37 }
  }), null);
  const savedWithUndo = {
    ...saved,
    scores: { ...saved.scores, chance: 15 },
    held: [false, false, false, false, false],
    rollsLeft: 3,
    rolled: false,
    undoState: {
      cat: "chance",
      dice: [1, 2, 3, 4, 5],
      held: [false, false, false, false, false],
      rollsLeft: 2,
      prevBest: 25,
      prevNewBest: false
    }
  };
  assert.deepEqual(validateSavedGame(savedWithUndo).undoState, savedWithUndo.undoState);
  const completedScores = {
    ones: 1, twos: 4, threes: 6, fours: 8, fives: 10, sixes: 12,
    onePair: 2, twoPairs: 6, threeKind: 3, fourKind: 4,
    smallStraight: 15, largeStraight: 20, fullHouse: 7, chance: 5, yatzy: 50
  };
  assert.ok(validateSavedGame({
    ...saved,
    scores: completedScores,
    held: [false, false, false, false, false],
    rollsLeft: 3,
    rolled: false,
    isNewBest: true,
    undoState: {
      cat: "yatzy",
      dice: [6, 6, 6, 6, 6],
      held: [false, false, false, false, false],
      rollsLeft: 0,
      prevBest: 100,
      prevNewBest: false
    }
  }));
  assert.equal(validateSavedGame({
    ...saved,
    undoState: {
      cat: "chance",
      dice: [1, 2, 3, 4, 5],
      held: [false, false, false, false, false],
      rollsLeft: 3,
      prevBest: 0,
      prevNewBest: false
    }
  }), null);
});

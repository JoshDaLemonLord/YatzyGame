const CATS = Object.freeze([
  "ones", "twos", "threes", "fours", "fives", "sixes",
  "onePair", "twoPairs", "threeKind", "fourKind",
  "smallStraight", "largeStraight", "fullHouse", "chance", "yatzy"
]);
const UPPER = Object.freeze(CATS.slice(0, 6));

function isValidDice(dice) {
  return Array.isArray(dice) && dice.length === 5 &&
    dice.every(value => Number.isInteger(value) && value >= 1 && value <= 6);
}

function scoreFor(cat, dice) {
  if (!isValidDice(dice)) throw new TypeError("A Yatzy hand must contain five dice valued 1 through 6.");
  const cnt = Array(7).fill(0);
  let sum = 0;
  for (const value of dice) {
    cnt[value]++;
    sum += value;
  }

  const idx = UPPER.indexOf(cat);
  if (idx !== -1) return cnt[idx + 1] * (idx + 1);

  if (cat === "onePair") {
    for (let i = 6; i >= 1; i--) if (cnt[i] >= 2) return i * 2;
    return 0;
  }
  if (cat === "twoPairs") {
    const pairs = [];
    for (let i = 6; i >= 1; i--) if (cnt[i] >= 2) pairs.push(i);
    return pairs.length >= 2 ? pairs[0] * 2 + pairs[1] * 2 : 0;
  }
  if (cat === "threeKind") {
    for (let i = 6; i >= 1; i--) if (cnt[i] >= 3) return i * 3;
    return 0;
  }
  if (cat === "fourKind") {
    for (let i = 6; i >= 1; i--) if (cnt[i] >= 4) return i * 4;
    return 0;
  }
  if (cat === "smallStraight") return [1, 2, 3, 4, 5].every(n => cnt[n] === 1) ? 15 : 0;
  if (cat === "largeStraight") return [2, 3, 4, 5, 6].every(n => cnt[n] === 1) ? 20 : 0;
  if (cat === "fullHouse") {
    let three = 0, pair = 0;
    for (let i = 1; i <= 6; i++) {
      if (cnt[i] === 3) three = i;
      if (cnt[i] === 2) pair = i;
    }
    return three && pair ? three * 3 + pair * 2 : 0;
  }
  if (cat === "chance") return sum;
  if (cat === "yatzy") return cnt.some(n => n === 5) ? 50 : 0;
  return 0;
}

function getUpperBonus(upperTotal) {
  return upperTotal >= 63 ? 50 : 0;
}

function isGameComplete(scores) {
  return CATS.every(category => scores[category] !== null);
}

function shouldUpdateBest(scores, total, best) {
  return isGameComplete(scores) && total > best;
}

function isValidSavedScore(category, value) {
  if (!Number.isInteger(value) || value < 0) return false;
  const upperIndex = UPPER.indexOf(category);
  if (upperIndex !== -1) {
    const face = upperIndex + 1;
    return value <= face * 5 && value % face === 0;
  }
  if (category === "onePair") return value === 0 || (value >= 2 && value <= 12 && value % 2 === 0);
  if (category === "twoPairs") return value === 0 || [6, 8, 10, 12, 14, 16, 18, 20, 22].includes(value);
  if (category === "threeKind") return value <= 18 && value % 3 === 0;
  if (category === "fourKind") return value <= 24 && value % 4 === 0;
  if (category === "smallStraight") return value === 0 || value === 15;
  if (category === "largeStraight") return value === 0 || value === 20;
  if (category === "fullHouse") {
    if (value === 0) return true;
    for (let threeFace = 1; threeFace <= 6; threeFace++) {
      for (let pairFace = 1; pairFace <= 6; pairFace++) {
        if (threeFace !== pairFace && value === threeFace * 3 + pairFace * 2) return true;
      }
    }
    return false;
  }
  if (category === "chance") return value >= 5 && value <= 30;
  if (category === "yatzy") return value === 0 || value === 50;
  return false;
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidHeld(held) {
  return Array.isArray(held) && held.length === 5 && held.every(value => typeof value === "boolean");
}

function isValidUndoState(undoState, scores) {
  if (undoState === null) return true;
  return isPlainObject(undoState) &&
    CATS.includes(undoState.cat) &&
    scores[undoState.cat] !== null &&
    isValidDice(undoState.dice) &&
    isValidHeld(undoState.held) &&
    Number.isInteger(undoState.rollsLeft) && undoState.rollsLeft >= 0 && undoState.rollsLeft <= 2 &&
    Number.isSafeInteger(undoState.prevBest) && undoState.prevBest >= 0 &&
    typeof undoState.prevNewBest === "boolean";
}

function validateSavedGame(saved) {
  if (!isPlainObject(saved) || !isPlainObject(saved.scores) ||
      !CATS.every(category => Object.prototype.hasOwnProperty.call(saved.scores, category))) return null;

  const scores = Object.fromEntries(CATS.map(category => {
    const value = saved.scores[category];
    return [category, value === null || isValidSavedScore(category, value) ? value : undefined];
  }));
  if (Object.values(scores).some(value => value === undefined) ||
      !isValidDice(saved.dice) ||
      !isValidHeld(saved.held) ||
      !Number.isInteger(saved.rollsLeft) || saved.rollsLeft < 0 || saved.rollsLeft > 3 ||
      typeof saved.rolled !== "boolean" ||
      (saved.isNewBest !== undefined && typeof saved.isNewBest !== "boolean")) return null;

  const undoState = saved.undoState === undefined ? null : saved.undoState;
  if (!isValidUndoState(undoState, scores) ||
      (saved.rolled && saved.rollsLeft > 2) ||
      (!saved.rolled && saved.rollsLeft !== 3) ||
      (!saved.rolled && saved.held.some(Boolean)) ||
      (undoState !== null && saved.rolled)) return null;

  return {
    scores,
    dice: [...saved.dice],
    held: [...saved.held],
    rollsLeft: saved.rollsLeft,
    rolled: saved.rolled,
    isNewBest: Boolean(saved.isNewBest) && isGameComplete(scores),
    undoState: undoState ? {
      ...undoState,
      dice: [...undoState.dice],
      held: [...undoState.held]
    } : null
  };
}

const engine = {
  CATS,
  UPPER,
  scoreFor,
  getUpperBonus,
  isGameComplete,
  shouldUpdateBest,
  validateSavedGame
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = engine;
} else {
  window.YatzyEngine = engine;
}

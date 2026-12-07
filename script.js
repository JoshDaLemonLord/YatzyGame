const BEST_KEY = "yatzy_best_v1";
const SAVE_KEY = "yatzy_save_v1";
const MUTE_KEY = "yatzy_muted_v1";
const PIP_LAYOUTS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]]
};
const { CATS, UPPER, scoreFor, getUpperBonus, isGameComplete, shouldUpdateBest, validateSavedGame } = window.YatzyEngine;
const $ = id => document.getElementById(id);

let storageWarning = "";

const storage = window.YatzyStorage.createStorageAdapter(
  () => window.localStorage,
  () => { storageWarning = "Browser storage is unavailable; progress will last only for this session."; }
);

function readStoredValue(key) {
  return storage.get(key);
}

function writeStoredValue(key, value) {
  storage.set(key, value);
}

function removeStoredValue(key) {
  storage.remove(key);
}

const storedBest = Number(readStoredValue(BEST_KEY));
let best = Number.isSafeInteger(storedBest) && storedBest >= 0 ? storedBest : 0;
let isNewBest = false;
let dice = [1, 1, 1, 1, 1];
let held = [false, false, false, false, false];
let rollsLeft = 3;
let rolled = false;
let rolling = false;
let undoState = null;
let scores = Object.fromEntries(CATS.map(c => [c, null]));
let muted = readStoredValue(MUTE_KEY) === "true";
let confirmReset = false;
let resetTimer = null;
let audioCtx = null;
let renderedValues = [null, null, null, null, null];
let renderedHeld = [null, null, null, null, null];
let renderedRolling = null;
let diceElements = [];
let dieFaces = [];
let dieLabels = [];

function createDieSVG(value, index) {
  const uid = `d${index}_${value}`;
  const isAce = value === 1;
  const pipFill = isAce ? `url(#aceGrad_${uid})` : `url(#pipGrad_${uid})`;
  const pipRadius = isAce ? 10.5 : 8.2;
  const pips = PIP_LAYOUTS[value].map(([cx, cy]) => `
    <circle cx="${cx}" cy="${cy + 0.9}" r="${pipRadius}" fill="rgba(255,255,255,0.85)" />
    <circle cx="${cx}" cy="${cy}" r="${pipRadius}" fill="${pipFill}" />
    <circle cx="${cx - pipRadius * 0.28}" cy="${cy - pipRadius * 0.28}" r="${pipRadius * 0.24}" fill="rgba(255,255,255,0.28)" />
  `).join("");

  return `
    <svg viewBox="0 0 100 100" aria-label="Die ${value}" role="img">
      <defs>
        <linearGradient id="bodyGrad_${uid}" x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="60%" stop-color="#f7f3e8" />
          <stop offset="100%" stop-color="#e5decb" />
        </linearGradient>
        <radialGradient id="bowlGrad_${uid}" cx="42%" cy="38%" r="65%">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="72%" stop-color="#f8f5ec" />
          <stop offset="100%" stop-color="#ebe4d3" />
        </radialGradient>
        <radialGradient id="pipGrad_${uid}" cx="35%" cy="35%" r="70%">
          <stop offset="0%" stop-color="#35443c" />
          <stop offset="65%" stop-color="#19231e" />
          <stop offset="100%" stop-color="#0d1310" />
        </radialGradient>
        <radialGradient id="aceGrad_${uid}" cx="35%" cy="35%" r="70%">
          <stop offset="0%" stop-color="#e04f3e" />
          <stop offset="65%" stop-color="#b82b1d" />
          <stop offset="100%" stop-color="#871a10" />
        </radialGradient>
      </defs>
      <rect x="2" y="2" width="96" height="96" rx="20" fill="url(#bodyGrad_${uid})" stroke="#cfc6b0" stroke-width="2" />
      <rect x="5" y="5" width="90" height="90" rx="17" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="1.5" />
      <circle cx="50" cy="50" r="41" fill="url(#bowlGrad_${uid})" stroke="#e4dcc8" stroke-width="1" />
      ${pips}
    </svg>
  `;
}

function playTone(freq, duration, type = "sine", gainVal = 0.06) {
  if (muted) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (_) {}
}

function save() {
  writeStoredValue(SAVE_KEY, JSON.stringify({
    scores, dice, held, rollsLeft, rolled, isNewBest, undoState
  }));
  renderStorageWarning();
}

function load() {
  const stored = readStoredValue(SAVE_KEY);
  if (stored === null) return;

  let saved;
  try {
    saved = validateSavedGame(JSON.parse(stored));
  } catch {
    saved = null;
  }
  if (!saved) {
    removeStoredValue(SAVE_KEY);
    if (!storageWarning) storageWarning = "Invalid saved progress was cleared.";
    return;
  }

  scores = saved.scores;
  dice = saved.dice;
  held = saved.held;
  rollsLeft = saved.rollsLeft;
  rolled = saved.rolled;
  isNewBest = saved.isNewBest;
  undoState = saved.undoState;
}

function getBestOpenCategory(pointsByCategory = null) {
  if (!rolled) return null;
  let bestCat = null;
  let maxPts = 0;
  for (const c of CATS) {
    if (scores[c] !== null) continue;
    const pts = pointsByCategory ? pointsByCategory[c] : scoreFor(c, dice);
    if (pts > maxPts) {
      maxPts = pts;
      bestCat = c;
    }
  }
  return bestCat;
}

function getUpperSum() {
  return UPPER.reduce((acc, c) => acc + (scores[c] !== null ? scores[c] : 0), 0);
}

function ensureDiceMounted() {
  const container = $("dice");
  if (container.children.length !== 5) {
    container.innerHTML = Array.from({ length: 5 }, (_, i) => `
      <div class="die" data-i="${i}" role="button" tabindex="0" aria-pressed="false">
        <div class="die-face"></div>
        <span>${i + 1}</span>
      </div>
    `).join("");

    container.querySelectorAll(".die").forEach(el => {
      const idx = +el.dataset.i;
      el.onclick = () => toggleHold(idx);
      el.onkeydown = e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleHold(idx);
        }
      };
    });
    renderedValues.fill(null);
    renderedHeld.fill(null);
    renderedRolling = null;
  }

  if (diceElements.length !== 5 || diceElements[0]?.parentElement !== container) {
    diceElements = Array.from(container.children);
    dieFaces = diceElements.map(el => el.querySelector(".die-face"));
    dieLabels = diceElements.map(el => el.querySelector("span"));
  }
}

function renderDice(popIndex = -1) {
  ensureDiceMounted();

  for (let i = 0; i < diceElements.length; i++) {
    const el = diceElements[i];
    const value = dice[i];
    const isHeld = Boolean(held[i]);

    if (renderedValues[i] !== value) {
      dieFaces[i].innerHTML = createDieSVG(value, i);
      renderedValues[i] = value;
    }
    el.setAttribute("aria-label", `Die ${i + 1}, showing ${value}${isHeld ? ", held" : ""}`);
    if (renderedHeld[i] !== isHeld) {
      el.classList.toggle("held", isHeld);
      el.setAttribute("aria-pressed", String(isHeld));
      dieLabels[i].textContent = isHeld ? `${i + 1} • HELD` : `${i + 1}`;
      renderedHeld[i] = isHeld;
    }
    if (renderedRolling !== rolling) el.classList.toggle("rolling", rolling);
  }
  renderedRolling = rolling;

  if (popIndex !== -1 && diceElements[popIndex]) {
    const target = diceElements[popIndex];
    target.classList.remove("pop");
    void target.offsetWidth;
    target.classList.add("pop");
    setTimeout(() => target.classList.remove("pop"), 170);
  }
}

function toggleHold(i) {
  if (rolling || !rolled || rollsLeft === 0) return;
  held[i] = !held[i];
  playTone(held[i] ? 520 : 380, 0.055, "triangle", 0.05);
  renderDice(i);
  save();
}

function renderBonusPreview(previewCat = null) {
  const baseUpper = getUpperSum();
  const addPts = previewCat && scores[previewCat] === null && UPPER.includes(previewCat) && rolled
    ? scoreFor(previewCat, dice)
    : 0;
  const shownUpper = baseUpper + addPts;
  const reached = shownUpper >= 63;
  const bonusBar = $("bonusBar");

  $("bonusText").textContent = reached
    ? `${shownUpper} / 63`
    : `${shownUpper} / 63 (${63 - shownUpper} left)`;
  bonusBar.setAttribute("aria-valuenow", String(Math.min(63, shownUpper)));
  bonusBar.setAttribute("aria-valuetext", `${shownUpper} of 63 upper-section points`);
  bonusBar.querySelector("div").style.width = Math.min(100, Math.round(shownUpper / 63 * 100)) + "%";
  bonusBar.classList.toggle("ok", reached);
  bonusBar.classList.toggle("preview", addPts > 0 && !reached);
}

function renderScorecard() {
  const pointsByCategory = rolled
    ? Object.fromEntries(CATS.map(c => [c, scoreFor(c, dice)]))
    : null;
  const bestCat = getBestOpenCategory(pointsByCategory);
  let upperSum = 0, total = 0;

  for (const c of CATS) {
    const cell = $("s-" + c);
    const row = cell.parentElement;
    const isDone = scores[c] !== null;
    row.classList.toggle("done", isDone);
    row.classList.toggle("best-pick", !isDone && c === bestCat);
    const choice = row.querySelector(".score-choice");
    choice.disabled = isDone || !rolled || rolling;
    choice.setAttribute("aria-disabled", isDone || !rolled || rolling ? "true" : "false");
    choice.setAttribute("aria-label", `${choice.textContent}: ${
      isDone ? `${scores[c]} points, already scored` :
      rolled ? `${pointsByCategory[c]} points, select to score` :
      "not available until dice are rolled"
    }`);

    if (isDone) {
      cell.textContent = scores[c];
      total += scores[c];
      if (UPPER.includes(c)) upperSum += scores[c];
    } else {
      cell.textContent = rolled ? pointsByCategory[c] : "-";
    }
  }

  const bonus = getUpperBonus(upperSum);
  total += bonus;
  $("s-bonus").textContent = bonus;
  renderBonusPreview(null);
  $("total").textContent = total;

  if (shouldUpdateBest(scores, total, best)) {
    best = total;
    isNewBest = true;
    writeStoredValue(BEST_KEY, best);
  }
  $("best").textContent = isNewBest && best > 0 ? `New Best: ${best}` : `Best: ${best}`;
  renderSummary(upperSum, bonus, total);
}

function renderSummary(upperSum, bonus, total) {
  const over = isGameComplete(scores);
  const box = $("summary");
  if (!over) {
    box.classList.add("hidden");
    box.innerHTML = "";
    return;
  }
  const lowerSum = total - upperSum - bonus;
  const recordLine = isNewBest ? "New personal best set!" : `Personal best: ${best}`;
  box.classList.remove("hidden");
  box.innerHTML = `
    <strong>Final Breakdown</strong><br>
    Upper Section: ${upperSum} + Bonus: ${bonus} • Lower Section: ${lowerSum}<br>
    <strong>Total: ${total}</strong> — ${recordLine}
  `;
}

function clearResetConfirm() {
  confirmReset = false;
  if (resetTimer) {
    clearTimeout(resetTimer);
    resetTimer = null;
  }
  $("resetBtn").textContent = "Restart";
  $("resetBtn").classList.remove("confirm");
}

function renderSoundBtn() {
  $("soundBtn").textContent = muted ? "Sound: Off" : "Sound: On";
  $("soundBtn").setAttribute("aria-pressed", String(muted));
}

function renderUI() {
  const over = isGameComplete(scores);
  $("undoBtn").classList.toggle("hidden", !undoState || rolling);
  $("undoBtn").disabled = !undoState || rolling;
  renderSoundBtn();

  if (over) {
    $("info").textContent = `Game over — Final score: ${$("total").textContent}`;
    $("rollBtn").textContent = "New Game";
    $("rollBtn").disabled = false;
    $("rollBtn").onclick = () => startFreshGame();
    renderStorageWarning();
    return;
  }

  $("rollBtn").textContent = "Roll Dice";
  $("rollBtn").onclick = roll;
  $("rollBtn").disabled = rolling || rollsLeft === 0;

  if (!rolled) {
    $("info").textContent = undoState ? "Scored! Roll again or undo." : "Roll to start your turn • Rolls left: 3";
  } else if (rollsLeft > 0) {
    $("info").textContent = `Click dice to hold • Rolls left: ${rollsLeft}`;
  } else {
    $("info").textContent = "No rolls left — pick a category";
  }
  renderStorageWarning();
}

function renderStorageWarning() {
  if (!storageWarning) return;
  const info = $("info");
  if (info && !info.textContent.includes(storageWarning)) {
    info.textContent += ` • ${storageWarning}`;
  }
}

function randomFaceExcluding(current) {
  let next = Math.floor(Math.random() * 6) + 1;
  if (next === current) next = (next % 6) + 1;
  return next;
}

function runRollAnimation(duration = 620) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    dice = dice.map((value, index) => held[index] ? value : Math.floor(Math.random() * 6) + 1);
    return Promise.resolve();
  }

  return new Promise(resolve => {
    const start = performance.now();
    let lastSwap = 0;
    let tickCount = 0;

    function frame(now) {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 2.2);
      const swapInterval = 42 + eased * 105;

      if (now - lastSwap >= swapInterval && progress < 1) {
        lastSwap = now;
        dice = dice.map((v, i) => held[i] ? v : randomFaceExcluding(v));
        playTone(230 + Math.min(tickCount, 12) * 20, 0.035, "triangle", 0.02);
        tickCount++;
        renderDice();
      }

      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        dice = dice.map((v, i) => held[i] ? v : Math.floor(Math.random() * 6) + 1);
        resolve();
      }
    }

    requestAnimationFrame(frame);
  });
}

async function roll() {
  if (rolling || rollsLeft <= 0) return;
  const returnFocusToRoll = document.activeElement?.id === "rollBtn";
  clearResetConfirm();
  undoState = null;
  rolling = true;
  rolled = true;
  rollsLeft--;
  renderUI();
  renderScorecard();
  renderDice();

  await runRollAnimation(620);

  rolling = false;
  playTone(640, 0.08, "triangle", 0.05);
  renderDice();
  renderScorecard();
  renderUI();
  save();
  if (rollsLeft === 0) {
    document.querySelector("tr.row:not(.done) .score-choice:not(:disabled)")?.focus();
  } else if (returnFocusToRoll) {
    $("rollBtn").focus();
  }
}

function pickCat(c) {
  if (rolling || !rolled || scores[c] !== null) return;
  const returnFocusToRoll = document.activeElement?.classList.contains("score-choice");
  const categoryLabel = $("s-" + c).parentElement.querySelector(".score-choice").textContent;
  const points = scoreFor(c, dice);
  clearResetConfirm();
  undoState = {
    cat: c, dice: [...dice], held: [...held], rollsLeft, prevBest: best, prevNewBest: isNewBest
  };
  scores[c] = points;
  held = [false, false, false, false, false];
  rollsLeft = 3;
  rolled = false;
  playTone(587, 0.09, "sine", 0.06);
  renderDice();
  renderScorecard();
  renderUI();
  $("info").textContent = isGameComplete(scores)
    ? `${categoryLabel} scored ${points} points. Game over — final score: ${$("total").textContent}`
    : `${categoryLabel} scored ${points} points. Roll again or undo.`;
  renderStorageWarning();
  if (returnFocusToRoll) $("rollBtn").focus();
  save();
}

function undo() {
  if (!undoState || rolling) return;
  const returnFocusToCategory = document.activeElement?.id === "undoBtn";
  clearResetConfirm();
  const u = undoState;
  scores[u.cat] = null;
  dice = u.dice;
  held = u.held.map(Boolean);
  rollsLeft = u.rollsLeft;
  best = u.prevBest;
  isNewBest = u.prevNewBest;
  writeStoredValue(BEST_KEY, best);
  rolled = true;
  undoState = null;
  playTone(340, 0.07, "triangle", 0.05);
  renderDice();
  renderScorecard();
  renderUI();
  save();
  if (returnFocusToCategory) {
    document.querySelector(`tr.row[data-c="${u.cat}"] .score-choice:not(:disabled)`)?.focus();
  }
}

function startFreshGame() {
  if (rolling) return;
  clearResetConfirm();
  scores = Object.fromEntries(CATS.map(c => [c, null]));
  dice = [1, 1, 1, 1, 1];
  held = [false, false, false, false, false];
  rollsLeft = 3;
  rolled = false;
  isNewBest = false;
  undoState = null;
  removeStoredValue(SAVE_KEY);
  renderDice();
  renderScorecard();
  renderUI();
}

function handleResetClick() {
  if (rolling) return;
  const hasProgress = rolled || CATS.some(c => scores[c] !== null);
  if (!hasProgress) {
    startFreshGame();
    return;
  }
  if (!confirmReset) {
    confirmReset = true;
    $("resetBtn").textContent = "Confirm Restart";
    $("resetBtn").classList.add("confirm");
    resetTimer = setTimeout(clearResetConfirm, 3000);
    return;
  }
  startFreshGame();
}

function toggleSound() {
  muted = !muted;
  writeStoredValue(MUTE_KEY, String(muted));
  renderSoundBtn();
  renderStorageWarning();
  if (!muted) playTone(520, 0.06, "sine", 0.05);
}

function moveCategoryFocus(delta) {
  const choices = [...document.querySelectorAll("tr.row:not(.done) .score-choice:not(:disabled)")];
  if (!choices.length) return;
  const activeIdx = choices.indexOf(document.activeElement);
  const nextIdx = activeIdx === -1
    ? (delta > 0 ? 0 : choices.length - 1)
    : (activeIdx + delta + choices.length) % choices.length;
  choices[nextIdx].focus();
}

document.querySelectorAll("tr.row").forEach(r => {
  const cat = r.dataset.c;
  r.querySelector(".score-choice").onclick = () => pickCat(cat);
  r.onmouseenter = () => {
    if (scores[cat] === null && UPPER.includes(cat) && rolled && !rolling) {
      r.classList.add("preview-bonus");
      renderBonusPreview(cat);
    }
  };
  r.onmouseleave = () => {
    r.classList.remove("preview-bonus");
    renderBonusPreview(null);
  };
  r.onfocusin = () => {
    if (scores[cat] === null && UPPER.includes(cat) && rolled && !rolling) {
      r.classList.add("preview-bonus");
      renderBonusPreview(cat);
    }
  };
  r.onfocusout = () => {
    r.classList.remove("preview-bonus");
    renderBonusPreview(null);
  };
});

$("undoBtn").onclick = undo;
$("resetBtn").onclick = handleResetClick;
$("soundBtn").onclick = toggleSound;

document.addEventListener("keydown", e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const isInteractiveTarget = e.target.closest("button, [role='button'], a, input, select, textarea");
  if (e.code === "Space" && !isInteractiveTarget) {
    e.preventDefault();
    isGameComplete(scores) ? startFreshGame() : roll();
  } else if (e.key >= "1" && e.key <= "5") {
    toggleHold(+e.key - 1);
  } else if (e.key.toLowerCase() === "z" || e.key === "Backspace") {
    if (undoState && !rolling) { e.preventDefault(); undo(); }
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    moveCategoryFocus(1);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    moveCategoryFocus(-1);
  }
});

load();
renderDice();
renderScorecard();
renderUI();

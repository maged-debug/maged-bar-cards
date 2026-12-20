"use strict";

const STORAGE_KEY = "california-bar-cards-progress-v1";
const SUBJECT_GROUPS = {
  "Civil Procedure": "mbe",
  "Constitutional Law": "mbe",
  Contracts: "mbe",
  "Criminal Law and Procedure": "mbe",
  Evidence: "mbe",
  "Real Property": "mbe",
  Torts: "mbe",
  "Professional Responsibility": "essay",
  "Business Associations": "essay",
  "Community Property": "essay",
  "Wills and Trusts": "essay",
  Remedies: "essay"
};
const LEARNING_DELAY = 2 * 60 * 1000;
const INITIAL_KNOWN_DELAY = 24 * 60 * 60 * 1000;
const KNOWN_INTERVALS = [1, 3, 7, 14, 30];

const elements = {
  subjectFilter: document.querySelector("#subject-filter"),
  reviewedToday: document.querySelector("#reviewed-today"),
  streakCount: document.querySelector("#streak-count"),
  message: document.querySelector("#app-message"),
  flashcard: document.querySelector("#flashcard"),
  subjectTag: document.querySelector("#subject-tag"),
  areaLabel: document.querySelector("#area-label"),
  showAnswer: document.querySelector("#show-answer"),
  ruleName: document.querySelector("#rule-name"),
  answerFace: document.querySelector("#answer-face"),
  ruleText: document.querySelector("#rule-text"),
  goalText: document.querySelector("#goal-text"),
  arabicText: document.querySelector("#arabic-text"),
  mnemonicText: document.querySelector("#mnemonic-text"),
  exceptionsSection: document.querySelector("#exceptions-section"),
  exceptionsList: document.querySelector("#exceptions-list"),
  exampleNote: document.querySelector("#example-note"),
  ratingButtons: document.querySelector("#rating-buttons"),
  stillLearning: document.querySelector("#still-learning"),
  gotIt: document.querySelector("#got-it"),
  reviewPanel: document.querySelector("#review-panel"),
  recallRule: document.querySelector("#recall-rule"),
  recallGoal: document.querySelector("#recall-goal"),
  compareAnswer: document.querySelector("#compare-answer"),
  comparison: document.querySelector("#comparison"),
  compareRule: document.querySelector("#compare-rule"),
  compareGoal: document.querySelector("#compare-goal"),
  continueReview: document.querySelector("#continue-review"),
  emptyState: document.querySelector("#empty-state")
};

let cards = [];
let currentCard = null;
let progress = { reviews: {}, days: {} };
let nextDueTimer = null;

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function loadProgress() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;
    const parsed = JSON.parse(saved);
    if (parsed && typeof parsed === "object") {
      progress = {
        reviews: parsed.reviews && typeof parsed.reviews === "object" ? parsed.reviews : {},
        days: parsed.days && typeof parsed.days === "object" ? parsed.days : {}
      };
    }
  } catch (error) {
    console.error("Could not load saved study progress.", error);
    elements.message.textContent = "Saved progress could not be read. New progress will be saved when you review a card.";
  }
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    elements.message.textContent = "";
    return true;
  } catch (error) {
    console.error("Could not save study progress.", error);
    elements.message.textContent = "Progress could not be saved in this browser. Check your storage settings.";
    return false;
  }
}

function getStreak() {
  let date = new Date();
  if (!progress.days[localDateKey(date)]) {
    date.setDate(date.getDate() - 1);
    if (!progress.days[localDateKey(date)]) return 0;
  }

  let streak = 0;
  while (progress.days[localDateKey(date)]) {
    streak += 1;
    date.setDate(date.getDate() - 1);
  }
  return streak;
}

function updateCounter() {
  elements.reviewedToday.textContent = String(progress.days[localDateKey()] || 0);
  elements.streakCount.textContent = String(getStreak());
}

function subjectClass(subject) {
  return SUBJECT_GROUPS[subject] || "essay";
}

function populateSubjects() {
  const subjects = [...new Set([...Object.keys(SUBJECT_GROUPS), ...cards.map((card) => card.subject)])].sort();
  for (const subject of subjects) {
    const option = document.createElement("option");
    option.value = subject;
    option.textContent = subject;
    elements.subjectFilter.append(option);
  }
}

function availableCards() {
  const selectedSubject = elements.subjectFilter.value;
  return cards.filter((card) => selectedSubject === "all" || card.subject === selectedSubject);
}

function pickNextCard() {
  clearTimeout(nextDueTimer);
  const now = Date.now();
  const dueCards = availableCards()
    .filter((card) => !progress.reviews[card.id] || progress.reviews[card.id].dueAt <= now)
    .sort((a, b) => {
      const dueA = progress.reviews[a.id]?.dueAt || 0;
      const dueB = progress.reviews[b.id]?.dueAt || 0;
      return dueA - dueB || a.id.localeCompare(b.id);
    });

  if (dueCards.length) {
    currentCard = dueCards[0];
    renderCard();
    return;
  }

  currentCard = null;
  showEmptyState();
}

function renderCard() {
  const card = currentCard;
  elements.emptyState.hidden = true;
  elements.flashcard.hidden = false;
  elements.reviewPanel.hidden = true;
  elements.ratingButtons.hidden = true;
  elements.answerFace.hidden = true;
  elements.showAnswer.hidden = false;
  elements.subjectTag.textContent = card.subject;
  elements.subjectTag.className = `subject-tag ${subjectClass(card.subject)}`;
  elements.areaLabel.textContent = card.area;
  elements.ruleName.textContent = card.ruleName;
  elements.ruleText.textContent = card.rule;
  elements.goalText.textContent = card.goal;
  elements.arabicText.textContent = card.arabic;
  elements.mnemonicText.textContent = card.mnemonic;
  elements.exampleNote.hidden = !card.example;

  elements.exceptionsList.replaceChildren();
  for (const exception of card.exceptions || []) {
    const item = document.createElement("li");
    item.textContent = exception;
    elements.exceptionsList.append(item);
  }
  elements.exceptionsSection.hidden = !card.exceptions?.length;
}

function showEmptyState() {
  elements.flashcard.hidden = true;
  elements.reviewPanel.hidden = true;
  elements.ratingButtons.hidden = true;
  elements.emptyState.hidden = false;

  const futureCards = availableCards()
    .map((card) => ({ card, dueAt: progress.reviews[card.id]?.dueAt }))
    .filter((item) => item.dueAt && item.dueAt > Date.now())
    .sort((a, b) => a.dueAt - b.dueAt);

  elements.emptyState.replaceChildren();
  const title = document.createElement("h2");
  const detail = document.createElement("p");
  if (!availableCards().length) {
    title.textContent = "No cards in this subject yet";
    detail.textContent = "Add your own cards to cards.json when you are ready.";
  } else if (futureCards.length) {
    const nextDue = futureCards[0].dueAt;
    title.textContent = "Nice work. You are all caught up.";
    detail.textContent = `Your next card will be ready ${new Date(nextDue).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`;
    nextDueTimer = setTimeout(pickNextCard, Math.max(1000, nextDue - Date.now()));
  } else {
    title.textContent = "You are all caught up.";
    detail.textContent = "Choose another subject or add your own cards to keep studying.";
  }
  elements.emptyState.append(title, detail);
}

function markReviewed(status) {
  if (!currentCard) return;
  const now = Date.now();
  const dateKey = localDateKey();
  const previous = progress.reviews[currentCard.id];
  const knownCount = status === "got-it" ? (previous?.knownCount || 0) + 1 : 0;
  const delay = status === "still-learning"
    ? LEARNING_DELAY
    : INITIAL_KNOWN_DELAY * KNOWN_INTERVALS[Math.min(knownCount - 1, KNOWN_INTERVALS.length - 1)];

  progress.reviews[currentCard.id] = { dueAt: now + delay, knownCount };
  progress.days[dateKey] = (progress.days[dateKey] || 0) + 1;
  updateCounter();
  saveProgress();
}

function beginWrongAnswerReview() {
  markReviewed("still-learning");
  elements.ratingButtons.hidden = true;
  elements.flashcard.hidden = true;
  elements.reviewPanel.hidden = false;
  elements.comparison.hidden = true;
  elements.recallRule.value = "";
  elements.recallGoal.value = "";
  elements.recallRule.focus();
}

elements.showAnswer.addEventListener("click", () => {
  elements.showAnswer.hidden = true;
  elements.answerFace.hidden = false;
  elements.ratingButtons.hidden = false;
});

elements.gotIt.addEventListener("click", () => {
  markReviewed("got-it");
  pickNextCard();
});

elements.stillLearning.addEventListener("click", beginWrongAnswerReview);

elements.compareAnswer.addEventListener("click", () => {
  elements.compareRule.textContent = currentCard.rule;
  elements.compareGoal.textContent = currentCard.goal;
  elements.comparison.hidden = false;
  elements.continueReview.focus();
});

elements.continueReview.addEventListener("click", () => {
  pickNextCard();
});

elements.subjectFilter.addEventListener("change", pickNextCard);

async function start() {
  loadProgress();
  updateCounter();
  try {
    const response = await fetch("cards.json");
    if (!response.ok) throw new Error(`Could not load cards.json (${response.status}).`);
    const data = await response.json();
    if (!data || !Array.isArray(data.cards)) throw new Error("cards.json must contain a cards list.");
    cards = data.cards;
    populateSubjects();
    pickNextCard();
  } catch (error) {
    console.error("Could not start the flashcard app.", error);
    elements.flashcard.hidden = true;
    elements.ratingButtons.hidden = true;
    elements.emptyState.hidden = false;
    elements.emptyState.textContent = "Cards could not be loaded. Check that cards.json is valid JSON and that you opened this page through GitHub Pages or a local web server.";
  }
}

start();

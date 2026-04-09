const STORAGE_KEY = "studbud-data-v1";

const sampleImport = `Section 1: History of Algorithmics
1. Front: Who are the first people credited with using algorithms, and for what purpose?
Back: The Sumerian people of Ancient Iraq used algorithms around 2500 BCE for teaching geometry and basic operations like division on clay tablets.
2. Front: What mathematical advancements were recorded by the Babylonians between 2000 and 1650 BCE?
Back: They used algorithms on tablets to teach inversing numbers, squaring roots, and solving algebraic quadratic equations.
3. Front: Which Hellenistic mathematicians identified the first algorithms for prime numbers and the Greatest Common Divisor (GCD)?
Back: Eratosthenes (prime numbers) and Euclid (GCD).

Section 2: Basic Concepts & Definitions
4. Front: Define the three essential components of a computational problem.
Back: (1) Inputs with preconditions, (2) outputs with post-conditions, and (3) a set of relationships between them.
5. Front: What distinguishes a "Decision Problem" from a "Non-decision Problem"?
Back: A decision problem yields a Boolean answer (yes/no or true/false), whereas a non-decision problem yields other values.
6. Front: What is the formal definition of an "Algorithm" provided in the text?
Back: A finite sequence of doable steps (executable by a Turing machine) aimed at solving a computational problem.`;

const state = {
  library: loadLibrary(),
  selectedCourseId: "",
  selectedUnitId: "",
  selectedSectionId: "",
  openSelector: "",
  studyCards: [],
  studyIndex: 0,
  isFlipped: false,
  installPrompt: null,
};

const elements = {
  courseSelectorButton: document.querySelector("#courseSelectorButton"),
  courseSelectorValue: document.querySelector("#courseSelectorValue"),
  courseSelectorMenu: document.querySelector("#courseSelectorMenu"),
  unitSelectorButton: document.querySelector("#unitSelectorButton"),
  unitSelectorValue: document.querySelector("#unitSelectorValue"),
  unitSelectorMenu: document.querySelector("#unitSelectorMenu"),
  sectionSelectorButton: document.querySelector("#sectionSelectorButton"),
  sectionSelectorValue: document.querySelector("#sectionSelectorValue"),
  sectionSelectorMenu: document.querySelector("#sectionSelectorMenu"),
  courseInput: document.querySelector("#courseInput"),
  unitInput: document.querySelector("#unitInput"),
  sectionInput: document.querySelector("#sectionInput"),
  addCourseButton: document.querySelector("#addCourseButton"),
  addUnitButton: document.querySelector("#addUnitButton"),
  addSectionButton: document.querySelector("#addSectionButton"),
  deleteCourseCardsButton: document.querySelector("#deleteCourseCardsButton"),
  deleteUnitCardsButton: document.querySelector("#deleteUnitCardsButton"),
  deleteSectionCardsButton: document.querySelector("#deleteSectionCardsButton"),
  librarySummary: document.querySelector("#librarySummary"),
  summaryTemplate: document.querySelector("#summaryTemplate"),
  importInput: document.querySelector("#importInput"),
  importButton: document.querySelector("#importButton"),
  sampleButton: document.querySelector("#sampleButton"),
  clearButton: document.querySelector("#clearButton"),
  importFeedback: document.querySelector("#importFeedback"),
  deckCourse: document.querySelector("#deckCourse"),
  deckUnit: document.querySelector("#deckUnit"),
  deckSection: document.querySelector("#deckSection"),
  deckCount: document.querySelector("#deckCount"),
  flashcard: document.querySelector("#flashcard"),
  cardLabel: document.querySelector("#cardLabel"),
  cardContent: document.querySelector("#cardContent"),
  cardMeta: document.querySelector("#cardMeta"),
  flipButton: document.querySelector("#flipButton"),
  prevButton: document.querySelector("#prevButton"),
  nextButton: document.querySelector("#nextButton"),
  shuffleButton: document.querySelector("#shuffleButton"),
  resetButton: document.querySelector("#resetButton"),
  syncStatus: document.querySelector("#syncStatus"),
  installButton: document.querySelector("#installButton"),
};

initialize();

function initialize() {
  if (!state.library.courses.length) {
    seedLibrary();
  }

  bindEvents();
  hydrateSelection();
  refreshUI();
  registerServiceWorker();
}

function bindEvents() {
  elements.addCourseButton.addEventListener("click", handleAddCourse);
  elements.addUnitButton.addEventListener("click", handleAddUnit);
  elements.addSectionButton.addEventListener("click", handleAddSection);
  elements.deleteCourseCardsButton.addEventListener("click", () => clearCards("course"));
  elements.deleteUnitCardsButton.addEventListener("click", () => clearCards("unit"));
  elements.deleteSectionCardsButton.addEventListener("click", () => clearCards("section"));

  elements.courseSelectorButton.addEventListener("click", () => toggleSelector("course"));
  elements.unitSelectorButton.addEventListener("click", () => toggleSelector("unit"));
  elements.sectionSelectorButton.addEventListener("click", () => toggleSelector("section"));

  elements.courseSelectorMenu.addEventListener("click", (event) => {
    const option = event.target.closest("[data-selector-value]");
    if (!option) {
      return;
    }
    handleSelectorChange("course", option.dataset.selectorValue);
  });

  elements.unitSelectorMenu.addEventListener("click", (event) => {
    const option = event.target.closest("[data-selector-value]");
    if (!option) {
      return;
    }
    handleSelectorChange("unit", option.dataset.selectorValue);
  });

  elements.sectionSelectorMenu.addEventListener("click", (event) => {
    const option = event.target.closest("[data-selector-value]");
    if (!option) {
      return;
    }
    handleSelectorChange("section", option.dataset.selectorValue);
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".selector")) {
      closeSelectors();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeSelectors();
    }
  });

  elements.importButton.addEventListener("click", handleImport);
  elements.sampleButton.addEventListener("click", () => {
    elements.importInput.value = sampleImport;
    setFeedback("Sample notes loaded. You can import as-is or edit them first.", "success");
  });
  elements.clearButton.addEventListener("click", () => {
    elements.importInput.value = "";
    setFeedback("Paste area cleared.", "success");
  });

  elements.flipButton.addEventListener("click", toggleFlip);
  elements.prevButton.addEventListener("click", () => moveCard(-1));
  elements.nextButton.addEventListener("click", () => moveCard(1));
  elements.shuffleButton.addEventListener("click", shuffleStudyDeck);
  elements.resetButton.addEventListener("click", () => {
    state.studyIndex = 0;
    state.isFlipped = false;
    renderStudyCard();
  });
  elements.flashcard.addEventListener("click", () => {
    if (state.studyCards.length) {
      toggleFlip();
    }
  });
  elements.flashcard.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (state.studyCards.length) {
        toggleFlip();
      }
    }
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.installPrompt = event;
    elements.installButton.hidden = false;
  });

  elements.installButton.addEventListener("click", async () => {
    if (!state.installPrompt) {
      return;
    }

    state.installPrompt.prompt();
    await state.installPrompt.userChoice;
    state.installPrompt = null;
    elements.installButton.hidden = true;
  });
}

function seedLibrary() {
  const courseId = createId();
  const unitId = createId();
  const sectionId = createId();

  state.library = {
    courses: [
      {
        id: courseId,
        name: "Sample Course",
        units: [
          {
            id: unitId,
            name: "Getting Started",
            sections: [
              {
                id: sectionId,
                name: "Welcome Deck",
                cards: [
                  {
                    id: createId(),
                    front: "What can StudBud do?",
                    back: "It converts structured study notes into flashcards you can review offline.",
                    createdAt: new Date().toISOString(),
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };

  persistLibrary();
  state.selectedCourseId = courseId;
  state.selectedUnitId = unitId;
  state.selectedSectionId = sectionId;
}

function hydrateSelection() {
  const firstCourse = state.library.courses[0];
  if (!firstCourse) {
    return;
  }

  state.selectedCourseId = state.selectedCourseId || firstCourse.id;
  const course = getSelectedCourse();
  const firstUnit = course?.units[0];
  state.selectedUnitId = state.selectedUnitId || firstUnit?.id || "";
  const unit = getSelectedUnit();
  const firstSection = unit?.sections[0];
  state.selectedSectionId = state.selectedSectionId || firstSection?.id || "";
}

function refreshUI() {
  normalizeSelection();
  renderSelectors();
  renderSummary();
  refreshStudyDeck();
  renderStudyCard();
}

function normalizeSelection() {
  const firstCourse = state.library.courses[0] || null;

  if (!getSelectedCourse()) {
    state.selectedCourseId = firstCourse?.id || "";
  }

  const course = getSelectedCourse();
  const firstUnit = course?.units[0] || null;

  if (!getSelectedUnit()) {
    state.selectedUnitId = firstUnit?.id || "";
  }

  if (state.selectedSectionId && !getSelectedSection()) {
    state.selectedSectionId = "";
  }
}

function renderSelectors() {
  const course = getSelectedCourse();
  const units = course?.units || [];
  const unit = getSelectedUnit();
  const sections = unit?.sections || [];

  const hasCourse = Boolean(course);
  const hasUnit = Boolean(unit);
  const hasSection = Boolean(getSelectedSection());

  renderSelector({
    selectorName: "course",
    button: elements.courseSelectorButton,
    valueNode: elements.courseSelectorValue,
    menu: elements.courseSelectorMenu,
    items: state.library.courses,
    selectedValue: state.selectedCourseId,
    placeholder: "Choose a course",
    emptyMessage: "No courses yet",
    disabled: !state.library.courses.length,
  });

  renderSelector({
    selectorName: "unit",
    button: elements.unitSelectorButton,
    valueNode: elements.unitSelectorValue,
    menu: elements.unitSelectorMenu,
    items: units,
    selectedValue: state.selectedUnitId,
    placeholder: "Choose a unit",
    emptyMessage: "No units in this course yet",
    disabled: !hasCourse || !units.length,
  });

  renderSelector({
    selectorName: "section",
    button: elements.sectionSelectorButton,
    valueNode: elements.sectionSelectorValue,
    menu: elements.sectionSelectorMenu,
    items: sections,
    selectedValue: state.selectedSectionId,
    placeholder: "All sections in this unit",
    emptyMessage: "No sections in this unit yet",
    includeAllOption: true,
    disabled: !hasUnit,
  });

  elements.unitInput.disabled = !hasCourse;
  elements.addUnitButton.disabled = !hasCourse;
  elements.sectionInput.disabled = !hasUnit;
  elements.addSectionButton.disabled = !hasUnit;
  elements.deleteCourseCardsButton.disabled = !hasCourse || countCardsInCourse(course) === 0;
  elements.deleteUnitCardsButton.disabled = !hasUnit || countCardsInUnit(unit) === 0;
  elements.deleteSectionCardsButton.disabled = !hasSection || countCardsInSection(getSelectedSection()) === 0;
}

function renderSelector({
  selectorName,
  button,
  valueNode,
  menu,
  items,
  selectedValue,
  placeholder,
  emptyMessage,
  includeAllOption = false,
  disabled = false,
}) {
  const selectedItem = items.find((item) => item.id === selectedValue) || null;
  valueNode.textContent = selectedItem?.name || placeholder;
  button.disabled = disabled;

  const isOpen = !disabled && state.openSelector === selectorName;
  button.setAttribute("aria-expanded", String(isOpen));
  menu.hidden = !isOpen;

  const options = [];

  if (includeAllOption) {
    options.push(`
      <button
        type="button"
        class="selector-option${selectedValue ? "" : " active"}"
        data-selector-value=""
      >
        ${escapeHtml(placeholder)}
      </button>
    `);
  }

  items.forEach((item) => {
    options.push(`
      <button
        type="button"
        class="selector-option${item.id === selectedValue ? " active" : ""}"
        data-selector-value="${item.id}"
      >
        ${escapeHtml(item.name)}
      </button>
    `);
  });

  if (!options.length) {
    menu.innerHTML = `<div class="selector-empty">${escapeHtml(emptyMessage)}</div>`;
    return;
  }

  menu.innerHTML = options.join("");
}

function toggleSelector(selectorName) {
  state.openSelector = state.openSelector === selectorName ? "" : selectorName;
  renderSelectors();
}

function closeSelectors() {
  if (!state.openSelector) {
    return;
  }

  state.openSelector = "";
  renderSelectors();
}

function handleSelectorChange(selectorName, value) {
  if (selectorName === "course") {
    state.selectedCourseId = value;
    state.selectedUnitId = "";
    state.selectedSectionId = "";
    state.openSelector = "";
    refreshUI();
    return;
  }

  if (selectorName === "unit") {
    state.selectedUnitId = value;
    state.selectedSectionId = "";
    state.openSelector = "";
    refreshUI();
    return;
  }

  state.selectedSectionId = value;
  state.openSelector = "";
  refreshStudyDeck();
  renderSelectors();
  renderStudyCard();
}

function renderSummary() {
  const totals = countLibrary();
  elements.librarySummary.innerHTML = "";

  [
    { label: "Courses", value: totals.courses },
    { label: "Units", value: totals.units },
    { label: "Flashcards", value: totals.cards },
  ].forEach((item) => {
    const fragment = elements.summaryTemplate.content.cloneNode(true);
    fragment.querySelector(".summary-value").textContent = item.value;
    fragment.querySelector(".summary-label").textContent = item.label;
    elements.librarySummary.appendChild(fragment);
  });
}

function refreshStudyDeck() {
  state.studyCards = collectStudyCards();
  state.studyIndex = Math.min(state.studyIndex, Math.max(state.studyCards.length - 1, 0));
  state.isFlipped = false;
  const parts = getDeckParts();
  elements.deckCourse.textContent = parts.course;
  elements.deckUnit.textContent = parts.unit;
  elements.deckSection.textContent = parts.section;
  elements.deckCount.textContent = `${state.studyCards.length} card${state.studyCards.length === 1 ? "" : "s"}`;
}

function renderStudyCard() {
  const currentCard = state.studyCards[state.studyIndex];

  if (!currentCard) {
    elements.flashcard.classList.add("disabled");
    elements.cardLabel.textContent = "Question";
    elements.cardContent.textContent = "Choose a course or unit, then import flashcards.";
    elements.cardMeta.textContent = "Your selected deck is empty.";
    elements.flipButton.textContent = "Flip Card";
    toggleStudyControls(true);
    return;
  }

  elements.flashcard.classList.remove("disabled");
  elements.cardLabel.textContent = state.isFlipped ? "Answer" : "Question";
  elements.cardContent.textContent = state.isFlipped ? currentCard.back : currentCard.front;
  elements.cardMeta.textContent = `${currentCard.sectionName} • Card ${state.studyIndex + 1} of ${state.studyCards.length}`;
  elements.flipButton.textContent = state.isFlipped ? "Show Question" : "Show Answer";
  toggleStudyControls(false);
}

function toggleStudyControls(disabled) {
  elements.flipButton.disabled = disabled;
  elements.prevButton.disabled = disabled;
  elements.nextButton.disabled = disabled;
  elements.shuffleButton.disabled = disabled;
  elements.resetButton.disabled = disabled;
}

function handleAddCourse() {
  const name = elements.courseInput.value.trim();
  if (!name) {
    setFeedback("Add a course name first.", "error");
    return;
  }

  const course = {
    id: createId(),
    name,
    units: [],
  };

  state.library.courses.push(course);
  state.selectedCourseId = course.id;
  state.selectedUnitId = "";
  state.selectedSectionId = "";
  elements.courseInput.value = "";
  persistLibrary();
  refreshUI();
  setFeedback(`Course "${name}" created.`, "success");
}

function handleAddUnit() {
  const course = getSelectedCourse();
  const name = elements.unitInput.value.trim();

  if (!course) {
    setFeedback("Create or choose a course before adding a unit.", "error");
    return;
  }

  if (!name) {
    setFeedback("Add a unit name first.", "error");
    return;
  }

  const unit = {
    id: createId(),
    name,
    sections: [],
  };

  course.units.push(unit);
  state.selectedUnitId = unit.id;
  state.selectedSectionId = "";
  elements.unitInput.value = "";
  persistLibrary();
  refreshUI();
  setFeedback(`Unit "${name}" added to ${course.name}.`, "success");
}

function handleAddSection() {
  const unit = getSelectedUnit();
  const name = elements.sectionInput.value.trim();

  if (!unit) {
    setFeedback("Choose a unit before adding a section.", "error");
    return;
  }

  if (!name) {
    setFeedback("Add a section name first.", "error");
    return;
  }

  const section = {
    id: createId(),
    name,
    cards: [],
  };

  unit.sections.push(section);
  state.selectedSectionId = section.id;
  elements.sectionInput.value = "";
  persistLibrary();
  refreshUI();
  setFeedback(`Section "${name}" added to ${unit.name}.`, "success");
}

function handleImport() {
  const rawText = elements.importInput.value.trim();
  if (!rawText) {
    setFeedback("Paste some notes before importing.", "error");
    return;
  }

  const course = getSelectedCourse();
  if (!course) {
    setFeedback("Create or select a course before importing.", "error");
    return;
  }

  let unit = getSelectedUnit();
  if (!unit) {
    const newUnit = {
      id: createId(),
      name: "Unit 1",
      sections: [],
    };
    course.units.push(newUnit);
    unit = newUnit;
    state.selectedUnitId = newUnit.id;
  }

  const parsedSections = parseFlashcards(rawText);
  if (!parsedSections.length) {
    setFeedback("I couldn't find any Front/Back flashcards in that text.", "error");
    return;
  }

  let importedCards = 0;
  let importedSections = 0;

  if (parsedSections.length === 1 && parsedSections[0].name === "Imported Notes") {
    const fallbackName =
      getSelectedSection()?.name || elements.sectionInput.value.trim() || "Imported Notes";
    const targetSection = ensureSection(unit, fallbackName, state.selectedSectionId);
    targetSection.cards.push(...parsedSections[0].cards.map(createStoredCard));
    importedCards += parsedSections[0].cards.length;
    importedSections += 1;
    state.selectedSectionId = targetSection.id;
  } else {
    parsedSections.forEach((parsedSection) => {
      const targetSection = ensureSection(unit, parsedSection.name);
      targetSection.cards.push(...parsedSection.cards.map(createStoredCard));
      importedCards += parsedSection.cards.length;
      importedSections += 1;
    });

    if (!state.selectedSectionId && unit.sections[0]) {
      state.selectedSectionId = unit.sections[0].id;
    }
  }

  persistLibrary();
  refreshUI();
  setFeedback(
    `Imported ${importedCards} flashcards into ${importedSections} section${importedSections === 1 ? "" : "s"}.`,
    "success",
  );
}

function clearCards(scope) {
  const course = getSelectedCourse();
  const unit = getSelectedUnit();
  const section = getSelectedSection();

  if (scope === "course") {
    if (!course) {
      setFeedback("Choose a course before clearing its flashcards.", "error");
      return;
    }

    const count = countCardsInCourse(course);
    if (!count) {
      setFeedback(`"${course.name}" does not have any flashcards to clear.`, "error");
      return;
    }

    const confirmed = window.confirm(
      `Delete ${count} flashcard${count === 1 ? "" : "s"} from the course "${course.name}"?`,
    );
    if (!confirmed) {
      return;
    }

    course.units.forEach((currentUnit) => {
      currentUnit.sections.forEach((currentSection) => {
        currentSection.cards = [];
      });
    });

    persistLibrary();
    refreshUI();
    setFeedback(`Cleared ${count} flashcards from "${course.name}".`, "success");
    return;
  }

  if (scope === "unit") {
    if (!unit) {
      setFeedback("Choose a unit before clearing its flashcards.", "error");
      return;
    }

    const count = countCardsInUnit(unit);
    if (!count) {
      setFeedback(`"${unit.name}" does not have any flashcards to clear.`, "error");
      return;
    }

    const confirmed = window.confirm(
      `Delete ${count} flashcard${count === 1 ? "" : "s"} from the unit "${unit.name}"?`,
    );
    if (!confirmed) {
      return;
    }

    unit.sections.forEach((currentSection) => {
      currentSection.cards = [];
    });

    persistLibrary();
    refreshUI();
    setFeedback(`Cleared ${count} flashcards from "${unit.name}".`, "success");
    return;
  }

  if (!section) {
    setFeedback("Choose a section before clearing its flashcards.", "error");
    return;
  }

  const count = countCardsInSection(section);
  if (!count) {
    setFeedback(`"${section.name}" does not have any flashcards to clear.`, "error");
    return;
  }

  const confirmed = window.confirm(
    `Delete ${count} flashcard${count === 1 ? "" : "s"} from the section "${section.name}"?`,
  );
  if (!confirmed) {
    return;
  }

  section.cards = [];
  persistLibrary();
  refreshUI();
  setFeedback(`Cleared ${count} flashcards from "${section.name}".`, "success");
}

function ensureSection(unit, name, preferredSectionId = "") {
  const trimmedName = name.trim();

  if (preferredSectionId) {
    const preferredSection = unit.sections.find((section) => section.id === preferredSectionId);
    if (preferredSection) {
      return preferredSection;
    }
  }

  const existingSection = unit.sections.find(
    (section) => section.name.toLowerCase() === trimmedName.toLowerCase(),
  );
  if (existingSection) {
    return existingSection;
  }

  const newSection = {
    id: createId(),
    name: trimmedName,
    cards: [],
  };
  unit.sections.push(newSection);
  return newSection;
}

function createStoredCard(card) {
  return {
    id: createId(),
    front: cleanText(card.front),
    back: cleanText(card.back),
    createdAt: new Date().toISOString(),
  };
}

function parseFlashcards(rawText) {
  const normalized = rawText
    .replace(/\r\n/g, "\n")
    .replace(/(Section\s+\d+\s*:)/gi, "\n$1")
    .replace(/(\d+\.\s*Front:)/gi, "\n$1")
    .trim();

  const blocks = /^Section\s+\d+\s*:/i.test(normalized)
    ? normalized.split(/\n(?=Section\s+\d+\s*:)/gi)
    : [`Section 1: Imported Notes\n${normalized}`];

  return blocks
    .map((block) => parseSectionBlock(block))
    .filter((section) => section.cards.length > 0);
}

function parseSectionBlock(block) {
  const sectionMatch = block.match(/^Section\s+\d+\s*:\s*(.+?)(?=\n(?:\d+\.\s*)?Front:|$)/is);
  const sectionName = cleanText(sectionMatch?.[1] || "Imported Notes");
  const body = sectionMatch ? block.slice(sectionMatch[0].length).trim() : block.trim();

  const cards = [];
  const cardPattern = /(?:^|\n)(?:\d+\.\s*)?Front:\s*([\s\S]*?)\s*Back:\s*([\s\S]*?)(?=(?:\n(?:\d+\.\s*)?Front:)|$)/gi;

  let match = cardPattern.exec(body);
  while (match) {
    const front = cleanText(match[1]);
    const back = cleanText(match[2]);
    if (front && back) {
      cards.push({ front, back });
    }
    match = cardPattern.exec(body);
  }

  return {
    name: sectionName || "Imported Notes",
    cards,
  };
}

function toggleFlip() {
  if (!state.studyCards.length) {
    return;
  }
  state.isFlipped = !state.isFlipped;
  renderStudyCard();
}

function moveCard(direction) {
  if (!state.studyCards.length) {
    return;
  }

  const nextIndex = state.studyIndex + direction;
  if (nextIndex < 0) {
    state.studyIndex = state.studyCards.length - 1;
  } else if (nextIndex >= state.studyCards.length) {
    state.studyIndex = 0;
  } else {
    state.studyIndex = nextIndex;
  }

  state.isFlipped = false;
  renderStudyCard();
}

function shuffleStudyDeck() {
  if (!state.studyCards.length) {
    return;
  }

  for (let index = state.studyCards.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const currentCard = state.studyCards[index];
    state.studyCards[index] = state.studyCards[swapIndex];
    state.studyCards[swapIndex] = currentCard;
  }

  state.studyIndex = 0;
  state.isFlipped = false;
  renderStudyCard();
}

function collectStudyCards() {
  const course = getSelectedCourse();
  if (!course) {
    return [];
  }

  const units = state.selectedUnitId
    ? course.units.filter((unit) => unit.id === state.selectedUnitId)
    : course.units;

  return units.flatMap((unit) =>
    unit.sections
      .filter((section) => !state.selectedSectionId || section.id === state.selectedSectionId)
      .flatMap((section) =>
        section.cards.map((card) => ({
          ...card,
          courseName: course.name,
          unitName: unit.name,
          sectionName: section.name,
        })),
      ),
  );
}

function getDeckParts() {
  const course = getSelectedCourse();
  const unit = getSelectedUnit();
  const section = getSelectedSection();

  return {
    course: course?.name || "No deck selected yet",
    unit: unit?.name || "",
    section: section?.name || "",
  };
}

function countLibrary() {
  return state.library.courses.reduce(
    (totals, course) => {
      totals.courses += 1;
      totals.units += course.units.length;
      totals.cards += course.units.reduce(
        (unitTotal, unit) =>
          unitTotal + unit.sections.reduce((sectionTotal, section) => sectionTotal + section.cards.length, 0),
        0,
      );
      return totals;
    },
    { courses: 0, units: 0, cards: 0 },
  );
}

function countCardsInCourse(course) {
  return (course?.units || []).reduce(
    (total, unit) => total + countCardsInUnit(unit),
    0,
  );
}

function countCardsInUnit(unit) {
  return (unit?.sections || []).reduce(
    (total, section) => total + countCardsInSection(section),
    0,
  );
}

function countCardsInSection(section) {
  return section?.cards.length || 0;
}

function loadLibrary() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { courses: [] };
  } catch {
    return { courses: [] };
  }
}

function persistLibrary() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.library));
  elements.syncStatus.textContent = "Saved locally on this device";
}

function getSelectedCourse() {
  return state.library.courses.find((course) => course.id === state.selectedCourseId) || null;
}

function getSelectedUnit() {
  const course = getSelectedCourse();
  return course?.units.find((unit) => unit.id === state.selectedUnitId) || null;
}

function getSelectedSection() {
  const unit = getSelectedUnit();
  return unit?.sections.find((section) => section.id === state.selectedSectionId) || null;
}

function cleanText(value) {
  return value.replace(/\s+/g, " ").trim();
}

function createId() {
  return Math.random().toString(36).slice(2, 10);
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function setFeedback(message, tone) {
  elements.importFeedback.textContent = message;
  elements.importFeedback.className = `feedback ${tone}`;
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    elements.syncStatus.textContent = "Browser does not support service workers";
    return;
  }

  try {
    await navigator.serviceWorker.register("./sw.js");
    elements.syncStatus.textContent = "Offline mode ready";
  } catch {
    elements.syncStatus.textContent = "Offline mode unavailable on this browser";
  }
}

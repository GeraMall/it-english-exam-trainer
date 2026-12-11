(() => {
  "use strict";

  const bank = window.EXAM_STUDY_DATA;
  const planner = window.EXAM_STUDY_PLAN;
  const lessonData = window.EXAM_STUDY_LESSONS_DATA;
  const $ = (id) => document.getElementById(id);
  if (!bank) {
    $("study-intro").textContent = "Банк упражнений не загрузился. Обновите страницу или откройте материалы курса.";
    $("study-card").hidden = true;
    return;
  }

  const progressKey = "it-english-exam:v1:study";
  const sessionKey = "it-english-exam:v1:study-session";
  const goalKey = "it-english-exam:v1:study-goal";
  const ledgerKey = "it-english-exam:v1:study-day";
  const historyKey = "it-english-exam:v1:history";
  const flashcardsKey = "it-english-exam:v1:flashcards";
  const skippedKey = "it-english-exam:v1:study-skipped";
  const shortModes = new Set(["vocab", "abbreviations"]);
  const cards = new Map(bank.modes.flatMap(({ id }) => bank.catalog[id].map((item) => [item.id, item])));
  const exercise = {
    vocab: { instruction: "Переведите на английский", intro: "Напишите английский термин или запишите его голосом. После проверки повторите слово по памяти.", placeholder: "Английский термин" },
    definitions: { instruction: "Дайте определение", intro: "Назовите категорию и отличительный признак или назначение. Можно начать с «It is a … that …».", placeholder: "Определение на английском" },
    abbreviations: { instruction: "Расшифруйте по-английски", intro: "Напишите полное название. Подсказка поможет вспомнить первые слова.", placeholder: "Полное название" },
    topics: { instruction: "Ответьте по-английски", intro: "Ответьте прямо, объясните принцип и добавьте пример. Для сравнения назовите обе стороны и ключевое различие.", placeholder: "Ответ на английском" },
    passages: { instruction: "Переведите на русский", intro: "Сначала найдите главную мысль. При переводе сохраните терминологию, условия и связи между предложениями.", placeholder: "Перевод" },
  };
  const modeNames = new Map(bank.modes.map(({ id, title }) => [id, title]));
  const lessonModes = {
    vocab: { title: "Как запомнить термин", picker: "Термин", model: "Английский термин" },
    definitions: { title: "Как дать определение", picker: "Термин", model: "Пример определения" },
    abbreviations: { title: "Как запомнить расшифровку", picker: "Аббревиатура", model: "Полное название" },
    topics: { title: "Как построить устный ответ", picker: "Вопрос", model: "Пример устного ответа" },
    passages: { title: "Как перевести фрагмент", picker: "Фрагмент" },
  };
  const lessonStages = new Set(["learn", "practice", "check"]);
  const numberedModes = new Map([
    ["vocab", { number: "1а", label: "Перевод терминов", route: "vocab-task" }],
    ["definitions", { number: "1б", label: "Определения", route: "definitions" }],
    ["abbreviations", { number: "1в", label: "Аббревиатуры", route: "abbreviations" }],
    ["topics", { number: "2", label: "Беседа", route: "topics" }],
    ["passages", { number: "3", label: "Перевод текста", route: "passages" }],
  ]);
  const variantNumbers = new Map(bank.modes.flatMap(({ id }) =>
    bank.catalog[id].map((item, index) => [item.id, index + 1])));
  const sectionNames = { terms: "Терминология", topics: "Беседа", passages: "Перевод" };
  const taskNames = { review: "Повторение", terms: "Терминология", topics: "Вопросы по темам", passages: "Перевод текста" };
  const formatNumber = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
  const plural = new Intl.PluralRules("ru-RU");
  const selectionNames = new Set(["today", "review", "vocab-task", ...modeNames.keys()]);
  const visit = new Set();
  const drafts = new Map();
  let progress = read(progressKey);
  let skipped = read(skippedKey);
  let flashcardsDraft = {};
  const flashcards = bank.catalog.vocab.length ? window.EXAM_FLASHCARDS?.create({
    items: bank.catalog.vocab,
    read: () => read(flashcardsKey, flashcardsDraft),
    write: (value) => {
      flashcardsDraft = value;
      write(flashcardsKey, value);
    },
    exerciseProgress: () => progress.items ?? {},
    knownWords: () => read("it-english-exam:v1:vocab-known"),
  }) : null;
  if (flashcards) {
    selectionNames.add("cards");
    selectionNames.add("vocab-pack");
  }
  let goal = planner?.normalizeTarget(read(goalKey, 20)) ?? 20;
  let ledger = read(ledgerKey);
  let plan = null;
  const saved = read(sessionKey);
  let packIds = Array.isArray(saved.packIds) ? [...new Set(saved.packIds.filter((id) => cards.get(id)?.mode === "vocab"))] : [];
  let packAnswers = Object.fromEntries(packIds.flatMap((id) => typeof saved.packAnswers?.[id] === "boolean" ? [[id, saved.packAnswers[id]]] : []));
  let mode = modeNames.has(saved.mode) ? saved.mode : "vocab";
  let topicId = window.EXAM_COURSE.topics.some((topic) => topic.id === saved.topicId) ? saved.topicId : "";
  let reviewing = saved.reviewing === true;
  let selection = selectionNames.has(saved.selection) ? saved.selection : reviewing ? "review" : mode;
  let activePage = "";
  let round = null;
  let audioRequest = null;
  let pickerKey = "";
  const recent = Array.isArray(saved.recent) ? saved.recent.filter((id) => cards.has(id)).slice(-3) : [];

  function read(key, fallback = {}) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(fallback)) return Array.isArray(value) ? value : fallback;
      return value !== null && typeof value === typeof fallback ? value : fallback;
    } catch {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      $("study-storage-status").textContent = "Браузер не сохранил изменения. Текущая тренировка доступна до закрытия страницы.";
    }
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[char]);
  }

  const audio = window.EXAM_STUDY_AUDIO?.create({ onChange: audioChanged });

  function answerSnapshot() {
    return {
      answer: round?.answer,
      shownHints: round?.shownHints,
      assisted: round?.assisted,
      finished: round?.finished,
      revealed: round?.revealed,
      split: round?.split,
    };
  }

  function sessionSnapshot() {
    return {
      selection,
      mode,
      topicId,
      reviewing,
      itemId: round?.item.id,
      ...answerSnapshot(),
      stage: round?.stage,
      stageDrafts: round?.stageDrafts,
      packIds: selection === "vocab-pack" ? packIds : undefined,
      packAnswers: selection === "vocab-pack" ? packAnswers : undefined,
      packSeen: selection === "vocab-pack" ? [...visit] : undefined,
      recent,
    };
  }

  function saveSession() {
    write(sessionKey, sessionSnapshot());
  }

  function points(value) {
    const form = { one: "балл", few: "балла", many: "баллов", other: "балла" };
    return `${formatNumber.format(value)} ${form[plural.select(value)]}`;
  }

  function exerciseCount(value) {
    const form = { one: "упражнение", few: "упражнения", many: "упражнений", other: "упражнения" };
    return `${value} ${form[plural.select(value)]}`;
  }

  function guidedTask() {
    return plan?.tasks.find(({ id, count, done }) => id !== "mock" && done < count);
  }

  function renderReadiness(history) {
    const attempts = history.filter((row) => row?.mode === "voice" && row.full && !row.preliminary &&
      Number.isFinite(row.total) && row.total >= 0 && row.total <= 30 && Date.parse(row.at) <= Date.now())
      .sort((first, second) => Date.parse(second.at) - Date.parse(first.at));
    let streak = 0;
    for (const row of attempts.slice(0, 2)) {
      if (row.total < goal) break;
      streak++;
    }
    $("study-readiness").textContent = streak >= 2 ?
      "Два полных устных билета подряд на цель. Проверьте себя на новом билете." :
      `Устные билеты на цель подряд · ${streak} / 2. Учитываются полные ответы на все три части.`;
  }

  function renderPlan() {
    if (!planner) {
      $("study-start-plan").disabled = true;
      $("study-goal").disabled = true;
      $("study-goal-slider").disabled = true;
      return;
    }
    const history = read(historyKey, []);
    plan = planner.build({ history, progress, target: goal, ledger });
    const { baseline, target, gap, tasks, workload, dailyMinutes } = plan;
    const next = guidedTask();
    $("study-today").textContent = `${workload.done} / ${workload.count} упражнений`;
    $("study-goal-impact").textContent = `${exerciseCount(workload.count)} сегодня · ≈ ${dailyMinutes} мин`;
    $("study-tasks").innerHTML = tasks.filter(({ id }) => id !== "mock").map((task) => {
      const name = taskNames[task.id] ?? task.label;
      const complete = task.done >= task.count;
      return `<li><button type="button" class="plan-task" data-plan-task="${task.id}" data-complete="${complete}"
        aria-label="${escapeHtml(name)}, ${task.done} из ${task.count}${complete ? ", выполнено" : ""}">
        <span class="plan-check" aria-hidden="true"></span><span class="plan-label">${escapeHtml(name)}</span>
        <span class="plan-count">${task.done} / ${task.count}</span>
      </button></li>`;
    }).join("");
    $("study-start-plan").textContent = !next ? "К полному экзамену" : workload.done ? "Продолжить тренировку" : "Начать тренировку";
    $("study-focus").textContent = !next ? "План на сегодня выполнен" :
      next.id === "review" ? "Начните с повторения" :
        baseline && gap > 0 ? `Фокус · ${sectionNames[plan.focus]}` : "";

    $("study-goal").value = String(target);
    const slider = $("study-goal-slider");
    if (slider.value !== String(target)) slider.value = String(target);
    slider.setAttribute("aria-valuetext", points(target));
    $("study-goal-result").textContent = baseline ? `${formatNumber.format(baseline.total)} / 30` : "—";
    $("study-goal-status").textContent = baseline ? gap > 0 ? `До цели ${points(gap)}` : "Цель достигнута" : "Пока нет оценки";
    $("study-goal-status").classList.toggle("goal-reached", baseline && gap === 0);
    const scale = $("study-goal-scale");
    scale.style.setProperty("--actual", `${(baseline?.total ?? 0) / 30 * 100}%`);
    scale.setAttribute("aria-label", `Шкала от 0 до 30, цель ${points(target)}${baseline ? `, последний пробный ${points(baseline.total)}` : ""}`);
    $("study-goal-actual").hidden = !baseline;
    $("study-goal-parts").hidden = !baseline;
    if (baseline) {
      $("study-goal-parts").innerHTML = ["terms", "topics", "passages"].map((id, index) =>
        `<div><dt>${sectionNames[id]}</dt><dd>${formatNumber.format(baseline.parts[index])} / ${[10, 12, 8][index]}</dd></div>`).join("");
    }
    renderReadiness(history);
    const pack = selection === "vocab-pack";
    const packChecked = Object.keys(packAnswers).length;
    $("study-training-meter").hidden = selection !== "today" && !pack;
    $("study-session-progress").max = pack ? packIds.length || 1 : workload.count;
    $("study-session-progress").value = pack ? packChecked : workload.done;
    $("study-session-progress").setAttribute("aria-label", pack ? "Проверено карточек в наборе" : "Ход тренировки на сегодня");
    $("study-session-count").textContent = pack ? `${packChecked} из ${packIds.length}` : `${workload.done} из ${workload.count}`;
  }

  function renderProgress() {
    const totals = bank.stats(progress);
    for (const count of document.querySelectorAll("[data-prep-count]")) {
      const items = bank.catalog[count.dataset.prepCount];
      count.textContent = `${items.filter(wasChecked).length} / ${items.length}`;
    }
    document.querySelectorAll("#study-modes [data-mode]").forEach((button) => {
      button.setAttribute("aria-pressed", String(!reviewing && button.dataset.mode === (selection === "cards" ? "vocab" : mode)));
    });
    $("study-due").textContent = totals.due;
    $("study-review").disabled = !totals.due && selection !== "review";
    $("study-review").setAttribute("aria-pressed", String(selection === "review"));
    $("study-review").firstElementChild.textContent = selection === "review" ? "К тренировке" : "Повторить";
    renderSeriesProgress();
    renderPlan();
  }

  function isNumbered() {
    return numberedModes.get(mode)?.route === selection;
  }

  function numberedItems() {
    return bank.catalog[mode].filter((item) => mode !== "topics" || !topicId || item.topicId === topicId);
  }

  function wasChecked(item) {
    return bank.checkedCount(progress.items?.[item.id]) > 0;
  }

  function renderSeriesProgress() {
    $("series-progress").hidden = !isNumbered();
    if (!isNumbered()) return;
    const items = numberedItems();
    const checked = items.filter(wasChecked).length;
    const position = variantNumbers.get(round?.item.id);
    const { number } = numberedModes.get(mode);
    $("series-position").textContent = position ? `${number} · Вариант № ${position}` : `Задание ${number}`;
    $("series-bar").max = items.length || 1;
    $("series-bar").value = checked;
    $("series-checked").textContent = `Проверено ${checked} из ${items.length}`;
  }

  function skipNumbered(item) {
    if (!item || wasChecked(item)) return;
    skipped = { ...read(skippedKey, skipped), [item.id]: true };
    write(skippedKey, skipped);
  }

  function reviewedItem(exclude = [...visit]) {
    const selectedMode = round?.item.mode ?? mode;
    const order = bank.modes.map(({ id }) => id);
    const position = order.indexOf(selectedMode);
    const rotated = [...order.slice(position + 1), ...order.slice(0, position + 1)];
    for (const id of rotated) {
      const item = bank.pick(id, progress, { reviewOnly: true, exclude });
      if (item) return item;
    }
    return null;
  }

  function nextItem() {
    if (selection === "vocab-pack") return cards.get(packIds.find((id) => !visit.has(id)));
    if (reviewing) return reviewedItem();
    if (isNumbered()) {
      const items = numberedItems();
      const index = items.findIndex((item) => item.id === round?.item.id);
      const ordered = [...items.slice(index + 1), ...items.slice(0, index + 1)];
      const postponed = read(skippedKey, skipped);
      return ordered.find((item) => !wasChecked(item) && !postponed[item.id]);
    }
    const filter = mode === "topics" ? topicId : "";
    const item = bank.pick(mode, progress, { topicId: filter, exclude: [...visit] });
    if (item) return item;
    const last = round?.item.id;
    visit.clear();
    return bank.pick(mode, progress, { topicId: filter, exclude: last ? [last] : [] }) ??
      bank.pick(mode, progress, { topicId: filter });
  }

  function begin(item, previous = {}) {
    audioRequest = null;
    audio?.reset();
    if (item) visit.add(item.id);
    const hasLesson = item && (item.mode !== "vocab" || selection === "vocab-task" || selection === "today" && !reviewing);
    const lesson = hasLesson ? lessonData?.build(item) : null;
    const hasDraft = reviewing || previous.finished || previous.shownHints || previous.answer;
    const stage = !lesson ? "check" : lessonStages.has(previous.stage) ? previous.stage : hasDraft ? "check" : "learn";
    round = item ? {
      item,
      lesson,
      stage,
      stageDrafts: previous.stageDrafts ?? {},
      cues: bank.hints(item),
      answer: typeof previous.answer === "string" ? previous.answer : "",
      shownHints: Number.isSafeInteger(previous.shownHints) ? Math.max(0, previous.shownHints) : 0,
      assisted: previous.assisted === true,
      finished: previous.finished === true,
      revealed: previous.revealed === true,
      split: previous.split === true,
    } : null;
    render();
    saveSession();
  }

  function focusRound(empty = "study-empty-action") {
    $(round ? round.stage === "learn" ? "lesson-prompt" : "study-prompt" : empty).focus();
  }

  function changeStage(stage, retry = false) {
    if (!round?.lesson || !lessonStages.has(stage) || stage === round.stage) return;
    const stageDrafts = { ...round.stageDrafts };
    if (round.stage !== "learn") stageDrafts[round.stage] = answerSnapshot();
    const draft = stageDrafts[stage];
    const attempt = retry && draft?.finished ? { assisted: true, split: draft.split } : draft;
    begin(round.item, { ...attempt, stage, stageDrafts });
    focusRound();
  }

  function moveToNext(focus = true) {
    begin(nextItem());
    if (focus) focusRound();
  }

  function startTask(task) {
    openTraining(task.id === "review" ? "review" : numberedModes.get(task.mode).route);
  }

  function openTraining(nextSelection) {
    location.hash = `train?mode=${nextSelection}`;
  }

  function advanceGuided(focus = true) {
    renderPlan();
    const checked = new Set(Object.keys(ledger.days?.[plan?.day] ?? {}));
    const reviewed = [...checked].filter((id) => ledger.days[plan.day][id].reviewed);
    const lesson = plan?.tasks.filter(({ id, count, done }) => id !== "mock" && done < count) ?? [];
    let item = null;
    let repeatLater = false;
    for (const task of lesson) {
      if (task.id === "review") {
        const exclude = [...reviewed, ...recent, ...(round ? [round.item.id] : [])];
        item = reviewedItem(exclude);
        repeatLater = !item;
      } else {
        const exclude = [...new Set([...checked, ...visit])];
        item = bank.pick(task.mode, progress, { exclude }) ??
          bank.pick(task.mode, progress, { exclude: [...checked, ...(round ? [round.item.id] : [])] });
      }
      if (item) {
        reviewing = task.id === "review";
        mode = item.mode;
        break;
      }
    }
    if (!item && repeatLater) {
      item = reviewedItem([...reviewed, ...(round ? [round.item.id] : [])]);
      reviewing = !!item;
      if (item) mode = item.mode;
    }
    begin(item);
    if (focus) focusRound("study-empty-title");
  }

  function selectTraining(requested) {
    const nextSelection = selectionNames.has(requested) ? requested : "today";
    if (selection === nextSelection && (round || selection === "cards" || selection === "vocab-pack")) {
      renderProgress();
      return;
    }
    drafts.set(selection, sessionSnapshot());
    selection = nextSelection;
    const draft = drafts.get(selection);
    visit.clear();
    if (selection === "cards" || selection === "vocab-pack") {
      mode = "vocab";
      reviewing = false;
      if (selection === "cards") begin(null);
      else {
        packIds = flashcards.ids;
        const samePack = draft?.packIds?.length === packIds.length && packIds.every((id, index) => draft.packIds[index] === id);
        if (samePack && packIds.includes(draft.itemId)) {
          packAnswers = draft.packAnswers;
          draft.packSeen.forEach((id) => visit.add(id));
          begin(cards.get(draft.itemId), draft);
        } else {
          packAnswers = {};
          moveToNext(false);
        }
      }
      return;
    }
    if (draft && cards.has(draft.itemId)) {
      mode = draft.mode;
      reviewing = draft.reviewing;
      topicId = draft.topicId;
      begin(cards.get(draft.itemId), draft);
      return;
    }
    reviewing = selection === "review";
    if (selection === "today") {
      advanceGuided(false);
      return;
    }
    if (!reviewing) mode = selection === "vocab-task" ? "vocab" : selection;
    moveToNext(false);
  }

  function passage() {
    const { item, split } = round;
    $("study-passage").hidden = !item.body;
    if (!item.body) return;
    const units = split ? item.body.split(/(?<=[.!?])\s+(?=[A-Z0-9])/u) : [item.body];
    $("study-source").innerHTML = units.map((sentence) => `<p>${escapeHtml(sentence)}</p>`).join("");
    $("study-split").setAttribute("aria-pressed", String(split));
    $("study-split").textContent = split ? "Показать целиком" : "Разбить на предложения";
  }

  function renderHints() {
    $("study-hint").hidden = !!round.lesson;
    if (round.lesson) {
      $("study-hints").hidden = true;
      return;
    }
    const hints = round.cues.slice(0, round.shownHints);
    $("study-hints").hidden = !hints.length;
    $("study-hints").innerHTML = hints.map(({ text, lang }) => `<li lang="${lang === "en" ? "en" : "ru"}">${escapeHtml(text)}</li>`).join("");
    $("study-hint").disabled = round.finished || hints.length >= round.cues.length;
    $("study-hint").textContent = hints.length ? "Ещё подсказка" : "Подсказка";
  }

  function renderLessonOptions() {
    $("lesson-methods").hidden = !round?.lesson;
    $("lesson-picker").hidden = !isNumbered();
    const stage = round?.stage;
    for (const button of $("lesson-methods").querySelectorAll("[data-lesson-stage]")) {
      if (button.dataset.lessonStage === stage) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    }
    if ($("lesson-picker").hidden) return;
    const filter = mode === "topics" ? topicId : "";
    const key = `${mode}:${filter}`;
    if (key !== pickerKey) {
      pickerKey = key;
      $("lesson-picker-label").textContent = "Вариант";
      $("lesson-item").innerHTML = '<option value="" disabled>Выбрать вариант</option>' +
        numberedItems().map((option) => `<option value="${escapeHtml(option.id)}">№ ${variantNumbers.get(option.id)} · ${escapeHtml(option.prompt)}</option>`).join("");
    }
    $("lesson-item").value = round?.item.id ?? "";
  }

  function renderLesson() {
    const { item, lesson } = round;
    const copy = lessonModes[item.mode];
    $("lesson-title").textContent = copy.title;
    $("lesson-coach").textContent = lesson.coach;
    $("lesson-context").textContent = item.mode === "topics" || item.mode === "passages" ? item.topicTitle ?? "" : "";
    $("lesson-prompt").textContent = item.prompt;
    $("lesson-prompt").lang = item.promptLanguage;
    const pairs = lesson.pairs ?? [];
    $("lesson-model").hidden = !!pairs.length;
    $("lesson-model-label").textContent = copy.model ?? "Пример перевода";
    $("lesson-model-text").textContent = lesson.model;
    $("lesson-model-text").lang = lesson.modelLanguage;
    $("lesson-passage-list").hidden = !pairs.length;
    $("lesson-passage-list").innerHTML = pairs.map(({ source, translation }, index) => `
      <div class="lesson-pair">
        <p lang="en">${escapeHtml(source)}</p>
        <details${index ? "" : " open"}>
          <summary>${pairs.length === 1 ? "Перевод" : `Перевод отрывка ${index + 1}`}</summary>
          <p lang="ru">${escapeHtml(translation)}</p>
        </details>
      </div>`).join("");
    $("lesson-notes").hidden = !lesson.lines.length;
    $("lesson-notes").innerHTML = lesson.lines.map(({ label, text, lang }) => `
      <li>${label ? `<strong>${escapeHtml(label)}</strong>` : ""}<span lang="${lang === "en" ? "en" : "ru"}">${escapeHtml(text)}</span></li>`).join("");
    renderAudio(audio?.state);
  }

  function renderLessonPractice() {
    const practice = round.lesson?.practice;
    const visible = round.stage === "practice" && !!practice;
    $("lesson-practice").hidden = !visible;
    if (!visible) return;
    $("lesson-practice-instruction").textContent = practice.instruction;
    $("lesson-practice-cues").hidden = !practice.cues.length;
    $("lesson-practice-cues").innerHTML = practice.cues.map(({ text, lang }) =>
      `<li lang="${lang === "en" ? "en" : "ru"}">${escapeHtml(text)}</li>`).join("");
  }

  function renderFeedback(result) {
    const { item, revealed } = round;
    const el = $("study-feedback");
    const sound = audio?.state;
    const stateLabels = { met: "Учтено", partial: "Частично", missing: "Добавьте" };
    const coached = round.stage === "practice";
    const title = revealed ? coached ? "Сверьте с примером" : "Ответ открыт" :
      { correct: "Верно", partial: "Есть что дополнить", incorrect: "Стоит повторить" }[result.outcome];
    const solved = shortModes.has(item.mode) ? "Вариант ответа" : "Пример ответа";
    const aliases = (item.aliases ?? []).filter(Boolean).slice(0, 3);
    const checks = result?.checks ?? [];
    const missing = !shortModes.has(item.mode) && checks.find(({ status }) => status === "missing");
    const practiceNote = coached ? "Попробуйте ответить ещё раз без опоры." : revealed || result?.outcome !== "correct" || round.assisted || round.shownHints ?
      "В очереди повторения" : "Повторение запланировано";
    const phonetics = sound?.phonetics;
    el.hidden = false;
    el.dataset.outcome = revealed ? "revealed" : result.outcome;
    el.innerHTML = `
      <h4 id="study-feedback-title" tabindex="-1">${title}${result && !coached ? ` · ${formatNumber.format(result.score)} / ${result.max}` : ""}</h4>
      ${missing ? `<p><strong>Что добавить</strong> · <span lang="${item.mode === "topics" ? "en" : "ru"}">${escapeHtml(missing.label)}</span></p>` :
        result?.feedback && result.outcome !== "correct" ? `<p>${escapeHtml(result.feedback)}</p>` : ""}
      <details class="study-feedback-detail" ${coached || revealed || result?.outcome === "incorrect" ? "open" : ""}>
        <summary>${solved}</summary>
        <p class="study-answer-model" lang="${item.answerLanguage}">${escapeHtml(item.solution)}</p>
        ${aliases.length ? `<p>Варианты · <span lang="en">${aliases.map(escapeHtml).join(" / ")}</span></p>` : ""}
        ${item.answerLanguage === "en" && sound?.canSpeak ? `<button type="button" class="text-button" data-study-speak>${sound.speaking ? "Остановить пример" : "Прослушать пример"}</button>` : ""}
      </details>
      ${checks.length && !shortModes.has(item.mode) ? `<details class="study-feedback-detail"><summary>Пункты ответа</summary><ul class="study-checklist">${checks.map(({ label, status, detail }) => `
        <li><span class="check-state ${escapeHtml(status)}">${stateLabels[status] ?? "Сверьте"}</span><span>${escapeHtml(label)}</span>
          ${detail ? `<small> ${escapeHtml(detail)}</small>` : ""}</li>`).join("")}</ul></details>` : ""}
      ${Number.isFinite(phonetics?.score) ? `<p>Приблизительное совпадение звуков ${Math.round(phonetics.score * 100)}%</p>` : ""}
      ${phonetics?.feedback ? `<details class="study-feedback-detail"><summary>Произношение</summary><p>${escapeHtml(phonetics.feedback)}</p></details>` : ""}
      <p class="study-note">${practiceNote}</p>`;
  }

  function render() {
    renderProgress();
    const displayMode = round?.item.mode ?? mode;
    const learning = selection === "cards";
    const fromMaterials = ["cards", "vocab", "vocab-pack"].includes(selection);
    $("study-back").href = fromMaterials ? "#materials?view=translations" : "#practice";
    $("study-back").textContent = fromMaterials ? "К словарю" : "К заданиям";
    $("study-modes").hidden = fromMaterials;
    $("study-review").hidden = fromMaterials;
    const lessonOpen = round?.stage === "learn";
    const terms = flashcards && fromMaterials;
    $("study-vocab-methods").hidden = !terms;
    for (const [id, current] of [["study-vocab-cards", learning], ["study-vocab-test", !learning]]) {
      if (current) $(id).setAttribute("aria-current", "page");
      else $(id).removeAttribute("aria-current");
    }
    renderLessonOptions();
    $("study-heading").hidden = learning;
    $("study-lesson").hidden = !lessonOpen;
    $("study-card").hidden = learning || lessonOpen || !round;
    $("study-empty").hidden = learning || !!round;
    if (learning) return;
    $("study-title").textContent = reviewing ? "Повторение" : modeNames.get(displayMode);
    $("study-title").hidden = !reviewing;
    $("study-guide").hidden = !!round?.lesson || isNumbered();
    $("study-intro").textContent = reviewing ? "Вспомните ответы на карточки, у которых подошло время повторения." : exercise[displayMode].intro;
    $("study-topic-filter").hidden = reviewing || selection === "today" || mode !== "topics";
    $("study-topic").value = topicId;
    if (lessonOpen) {
      renderLesson();
      return;
    }
    $("study-form-status").textContent = "";
    if (!round) {
      if (isNumbered()) {
        const remaining = numberedItems().filter((item) => !wasChecked(item)).length;
        $("study-empty-title").textContent = remaining ? "Новые варианты закончились" : "Все варианты проверены";
        $("study-empty-message").textContent = remaining ?
          `Пропущено вариантов: ${remaining}. Можно вернуться к ним или выбрать номер из списка.` :
          "Выберите вариант из списка, чтобы решить его ещё раз.";
        $("study-empty-action").textContent = remaining ? "К пропущенным" : "К заданиям";
        $("study-empty-exam").hidden = true;
        return;
      }
      if (selection === "vocab-pack") {
        const correct = Object.values(packAnswers).filter(Boolean).length;
        const checked = Object.keys(packAnswers).length;
        $("study-empty-title").textContent = "Проверка набора завершена";
        $("study-empty-message").textContent = `Самостоятельно верно ${correct} из ${packIds.length}. Проверено ${checked} из ${packIds.length}.`;
        $("study-empty-action").textContent = "К карточкам";
        $("study-empty-exam").hidden = true;
        return;
      }
      const guided = selection === "today";
      if (guided) {
        const finished = !guidedTask();
        $("study-empty-title").textContent = finished ? "Тренировка завершена" : "На сейчас всё";
        $("study-empty-message").textContent = finished ? "Проверьте себя на новом билете с таймером." : "Оставшиеся упражнения доступны из плана.";
        $("study-empty-action").textContent = "К плану";
        $("study-empty-exam").hidden = !finished;
        return;
      }
      const repeatAvailable = reviewing && bank.stats(progress).due > 0;
      $("study-empty-title").textContent = repeatAvailable ? "Круг повторения завершён" : "На сейчас всё";
      $("study-empty-message").textContent = repeatAvailable ? "Можно ещё раз пройти оставшиеся карточки или вернуться к новым заданиям." :
        "Карточки появятся здесь, когда их пора будет повторить.";
      $("study-empty-action").textContent = repeatAvailable ? "Повторить ещё раз" : "Продолжить подготовку";
      $("study-empty-exam").hidden = false;
      return;
    }
    const { item, finished, revealed } = round;
    $("study-instruction").textContent = exercise[item.mode].instruction;
    $("study-prompt").textContent = item.prompt;
    $("study-prompt").lang = item.promptLanguage;
    $("study-topic-label").textContent = item.mode === "topics" || item.mode === "passages" ? item.topicTitle ?? "" : "";
    passage();
    renderLessonPractice();

    const input = $("study-answer");
    input.value = round.answer;
    input.rows = shortModes.has(item.mode) ? 2 : item.mode === "passages" ? 5 : 4;
    input.lang = item.answerLanguage;
    input.placeholder = exercise[item.mode].placeholder;
    input.readOnly = finished;
    const result = finished && !revealed ? (round.result ??= bank.grade(item, round.answer)) : null;
    if (finished) renderFeedback(result);
    else $("study-feedback").hidden = true;
    $("study-retry").hidden = !finished;
    $("study-check").hidden = finished;
    $("study-reveal").hidden = finished || !!round.lesson && round.stage === "check";
    const repair = finished && (revealed || result?.outcome !== "correct");
    const coached = round.stage === "practice";
    $("study-check").textContent = coached ? "Сверить ответ" : "Проверить";
    $("study-reveal").textContent = coached ? "Показать образец" : "Показать ответ";
    $("lesson-review").hidden = !round.lesson || !finished || result?.outcome === "correct";
    $("study-next").textContent = coached ? "К проверке" : finished ? "Дальше" : "Пропустить";
    $("study-card").dataset.finished = String(finished);
    $("study-retry").className = repair ? "button primary" : "text-button";
    const nextPrimary = finished && (coached || !repair);
    $("study-next").classList.toggle("primary", nextPrimary);
    $("study-next").classList.toggle("secondary", !nextPrimary);
    renderHints();
    renderAudio(audio?.state);
  }

  function finish(revealed) {
    if (!round || round.finished || round.stage === "learn") return;
    const answer = $("study-answer").value.trim();
    const status = $("study-form-status");
    if (!answer && !revealed) {
      status.textContent = audio?.state.canRecord ? "Введите ответ или запишите его голосом." : "Введите ответ.";
      $("study-answer").focus();
      return;
    }
    const result = revealed ? null : bank.grade(round.item, answer);
    if (result && selection === "vocab-pack") {
      const independent = result.outcome === "correct" && !round.assisted && round.shownHints === 0;
      packAnswers[round.item.id] = packAnswers[round.item.id] === true || independent;
    }
    round.answer = answer;
    round.finished = true;
    round.revealed = revealed;
    round.result = result;
    if (round.stage === "check") recordCheck(result);
    saveSession();
    render();
    $("study-feedback-title").focus();
  }

  function recordCheck(result) {
    const { item, revealed, assisted, shownHints } = round;
    const previousVisit = recent.indexOf(item.id);
    if (previousVisit !== -1) recent.splice(previousVisit, 1);
    recent.push(item.id);
    if (recent.length > 3) recent.shift();
    const before = read(progressKey, progress);
    const now = Date.now();
    const previous = before.items?.[item.id];
    progress = bank.record(before, item, {
      outcome: result?.outcome ?? "incorrect",
      helped: revealed || assisted || shownHints > 0,
      submitted: !!result,
    }, now);
    if (result && planner) {
      ledger = planner.record(read(ledgerKey, ledger), {
        id: item.id,
        mode: item.mode,
        reviewed: reviewing || Number.isFinite(previous?.dueAt) && previous.dueAt <= now,
      }, now);
      write(ledgerKey, ledger);
    }
    write(progressKey, progress);
  }

  function renderAudio(state) {
    if (!round || !state) return;
    if (round.stage === "learn") {
      const speak = $("lesson-speak");
      speak.hidden = !state.canSpeak;
      speak.textContent = state.speaking ? "Остановить" : round.item.mode === "passages" ? "Прослушать оригинал" : "Прослушать образец";
      $("lesson-audio-status").textContent = state.error ?? "";
      return;
    }
    $("study-audio").hidden = !state.canRecord;
    const recorder = $("study-record");
    const playing = state.phase === "recording";
    const waiting = ["requesting", "stopping", "checking"].includes(state.phase);
    recorder.disabled = waiting || round.finished;
    recorder.classList.toggle("recording-active", playing);
    $("study-record-label").textContent = playing ? "Закончить запись" : state.url ? "Перезаписать ответ" : "Записать ответ";
    $("study-transcribe").hidden = !state.url || waiting || playing || round.finished;
    $("study-cancel-audio").hidden = state.phase !== "checking";
    $("study-check").disabled = waiting || playing;
    $("study-reveal").disabled = waiting || playing;
    const player = $("study-recording");
    player.hidden = !state.url || playing || state.phase === "requesting" || state.phase === "stopping";
    if (state.url && player.getAttribute("src") !== state.url) player.src = state.url;
    if (!state.url && player.hasAttribute("src")) {
      player.pause();
      player.removeAttribute("src");
      player.load();
    }
    let note = state.error ?? "";
    if (!note && playing) note = "Идёт запись.";
    if (!note && state.phase === "requesting") note = "Подключаем микрофон…";
    if (!note && state.phase === "stopping") note = "Готовим запись…";
    if (!note && state.phase === "checking") {
      const phase = state.progress?.phase;
      const percent = state.progress?.percent;
      note = state.progress?.message ?? (phase === "loading" ? `Загружаем модель${Number.isFinite(percent) ? ` · ${percent}%` : ""}…` :
        phase === "pronunciation" ? "Проверяем произношение…" : "Расшифровываем запись…");
    }
    if (!note && state.text && !round.finished) note = "Проверьте текст расшифровки перед оценкой.";
    $("study-audio-status").textContent = note;
    const speakButton = $("study-feedback").querySelector("[data-study-speak]");
    if (speakButton) speakButton.textContent = state.speaking ? "Остановить пример" : "Прослушать пример";
  }

  function audioChanged(state) {
    if (!round) return;
    if (audioRequest && state.phase === "ready") {
      const request = audioRequest;
      audioRequest = null;
      if (state.text && !round.finished && round.item.id === request.id && round.answer === request.initialAnswer) {
        round.answer = state.text;
        $("study-answer").value = round.answer;
        saveSession();
      }
    }
    renderAudio(state);
  }

  $("study-modes").innerHTML = [...numberedModes].map(([id, { number, label }]) => `
    <button type="button" class="study-mode" data-mode="${id}" aria-pressed="false">
      <span class="study-mode-number">${number}</span><span>${escapeHtml(label)}</span>
    </button>`).join("");
  $("study-goal").innerHTML = Array.from({ length: 21 }, (_, index) => {
    const value = index + 10;
    return `<option value="${value}">${value} / 30</option>`;
  }).join("");
  $("study-topic").innerHTML = '<option value="">Все 16 тем</option>' +
    [3, 4].map((semester) => `<optgroup label="${semester}-й семестр">${window.EXAM_COURSE.topics.filter((item) => item.semester === semester)
      .map(({ id, title }) => `<option value="${escapeHtml(id)}">${escapeHtml(title)}</option>`).join("")}</optgroup>`).join("");

  $("study-modes").addEventListener("click", (event) => {
    const button = event.target.closest("[data-mode]");
    if (!button) return;
    const nextSelection = numberedModes.get(button.dataset.mode).route;
    if (selection !== nextSelection) openTraining(nextSelection);
  });
  $("study-topic").addEventListener("change", (event) => {
    topicId = event.target.value;
    moveToNext();
  });
  $("lesson-methods").addEventListener("click", (event) => {
    const stage = event.target.closest("[data-lesson-stage]")?.dataset.lessonStage;
    if (stage) changeStage(stage);
  });
  $("lesson-item").addEventListener("change", (event) => {
    const item = cards.get(event.target.value);
    if (!item || item.id === round?.item.id) return;
    if (isNumbered()) skipNumbered(round?.item);
    begin(item);
    focusRound();
  });
  $("lesson-practice-start").addEventListener("click", () => changeStage("practice"));
  $("lesson-review").addEventListener("click", () => changeStage("learn"));
  $("lesson-speak").addEventListener("click", () => {
    if (!audio || round?.stage !== "learn") return;
    if (audio.state.speaking) audio.stopModel();
    else audio.playModel(round.item.body ?? round.lesson.model);
  });
  $("study-review").addEventListener("click", () => {
    openTraining(selection === "review" ? "today" : "review");
  });
  function changeGoal(value) {
    if (!planner) return;
    const next = planner.normalizeTarget(value);
    if (next === goal) return;
    goal = next;
    write(goalKey, goal);
    renderPlan();
    if (plan) $("study-home-status").textContent = `Цель ${points(goal)} · план на ${exerciseCount(plan.workload.count)}`;
  }
  $("study-goal").addEventListener("change", (event) => changeGoal(event.target.value));
  $("study-goal-slider").addEventListener("input", (event) => changeGoal(event.target.value));
  $("study-start-plan").addEventListener("click", () => {
    if (guidedTask()) openTraining("today");
    else location.hash = "trainer";
  });
  $("study-tasks").addEventListener("click", (event) => {
    const button = event.target.closest("[data-plan-task]");
    const task = button && plan?.tasks.find(({ id }) => id === button.dataset.planTask);
    if (task) startTask(task);
  });
  $("study-empty-action").addEventListener("click", () => {
    if (isNumbered()) {
      const remaining = numberedItems().filter((item) => !wasChecked(item));
      if (!remaining.length) {
        location.hash = "practice";
        return;
      }
      skipped = read(skippedKey, skipped);
      for (const item of remaining) delete skipped[item.id];
      write(skippedKey, skipped);
      moveToNext();
      return;
    }
    if (selection === "vocab-pack") {
      openTraining("cards");
      return;
    }
    if (selection === "today") {
      location.hash = "practice";
      return;
    }
    if (!bank.stats(progress).due) {
      openTraining("today");
      return;
    }
    visit.clear();
    moveToNext();
  });
  function nextExercise() {
    if (selection === "today") advanceGuided();
    else {
      if (isNumbered()) skipNumbered(round?.item);
      moveToNext();
    }
  }
  $("lesson-next").addEventListener("click", nextExercise);
  $("study-next").addEventListener("click", () => {
    if (round?.stage === "practice") changeStage("check", true);
    else nextExercise();
  });
  $("study-retry").addEventListener("click", () => {
    begin(round.item, { assisted: true, split: round.split, stage: round.stage, stageDrafts: round.stageDrafts });
    $("study-answer").focus();
  });
  $("study-hint").addEventListener("click", () => {
    if (round.finished || round.shownHints >= round.cues.length) return;
    round.shownHints++;
    renderHints();
    saveSession();
  });
  $("study-reveal").addEventListener("click", () => finish(true));
  $("study-split").addEventListener("click", () => {
    round.split = !round.split;
    passage();
    saveSession();
  });
  $("study-answer").addEventListener("input", (event) => {
    round.answer = event.target.value;
    $("study-form-status").textContent = "";
    saveSession();
  });
  $("study-answer").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing && shortModes.has(round.item.mode) && !round.finished) {
      event.preventDefault();
      if (!$("study-check").disabled) finish(false);
    }
  });
  $("study-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!$("study-check").disabled) finish(false);
  });
  $("study-record").addEventListener("click", () => {
    if (audio.state.phase === "recording") audio.stop();
    else {
      $("study-recording").pause();
      audio.start();
    }
  });
  $("study-transcribe").addEventListener("click", () => {
    audioRequest = { id: round.item.id, initialAnswer: round.answer };
    audio.check({ language: round.item.answerLanguage, pronunciation: round.item.mode === "topics" || round.item.mode === "definitions" });
  });
  $("study-cancel-audio").addEventListener("click", () => {
    audioRequest = null;
    audio.cancelCheck();
  });
  $("study-feedback").addEventListener("click", (event) => {
    if (!event.target.closest("[data-study-speak]")) return;
    if (audio.state.speaking) audio.stopModel();
    else {
      $("study-recording").pause();
      audio.playModel(round.item.solution);
    }
  });
  $("study-recording").addEventListener("play", () => audio?.stopModel());
  window.addEventListener("storage", (event) => {
    if (event.key === progressKey) {
      progress = read(progressKey);
    }
    if (event.key === ledgerKey) ledger = read(ledgerKey);
    if (event.key === goalKey) goal = planner?.normalizeTarget(read(goalKey, 20)) ?? 20;
    if ([progressKey, ledgerKey, goalKey, historyKey].includes(event.key)) renderProgress();
  });
  setInterval(() => {
    if ((activePage === "practice" || activePage === "train") && plan?.day !== planner?.day()) renderProgress();
  }, 5_000);

  const previous = cards.get(saved.itemId);
  if (selection === "cards") {
    render();
  } else if (selection === "vocab-pack") {
    if (Array.isArray(saved.packSeen)) saved.packSeen.filter((id) => packIds.includes(id)).forEach((id) => visit.add(id));
    if (previous && packIds.includes(previous.id)) begin(previous, saved);
    else begin(null);
  } else if (previous && (selection === "today" || reviewing || (previous.mode === mode && (!topicId || mode !== "topics" || previous.topicId === topicId)))) {
    begin(previous, saved);
  } else if (selection === "today") {
    advanceGuided(false);
  } else {
    moveToNext(false);
  }

  window.EXAM_STUDY_UI = {
    show(page, requested) {
      if (activePage === "train" && page !== "train") {
        audioRequest = null;
        audio?.reset();
      }
      if (page === "train") selectTraining(requested);
      flashcards?.show(page === "train" && selection === "cards");
      if (page === "practice") renderProgress();
      else $("study-home-status").textContent = "";
      activePage = page;
    },
  };
  window.addEventListener("pagehide", () => {
    audioRequest = null;
    audio?.reset();
    flashcards?.stop();
  });
})();

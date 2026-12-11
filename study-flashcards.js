(() => {
  "use strict";

  const batchSize = 8;
  const day = 24 * 60 * 60 * 1000;
  const intervals = [1, 3, 7, 14];
  const examples = window.EXAM_TERM_EXAMPLES ?? {};

  function create({ items, read, write, exerciseProgress, knownWords }) {
    const $ = (id) => document.getElementById(id);
    const itemsById = new Map(items.map((item) => [item.id, item]));
    const panel = $("study-flashcards");
    const card = $("flashcard");
    const inner = card.querySelector(".flashcard-inner");
    let visible = false;
    let flipped = false;
    let direction = read().direction === "en" ? "en" : "ru";
    let deck = null;
    const audio = window.EXAM_STUDY_AUDIO?.create({ onChange: renderAudio });

    function loadDeck() {
      const stored = read().decks?.[direction];
      const ids = Array.isArray(stored?.ids) ? [...new Set(stored.ids.filter((id) => itemsById.has(id)))].slice(0, batchSize) : [];
      if (!ids.length) return newDeck();
      const marks = Object.fromEntries(ids.flatMap((id) => ["known", "again"].includes(stored.marks?.[id]) ? [[id, stored.marks[id]]] : []));
      const index = Number.isInteger(stored.index) ? Math.min(ids.length - 1, Math.max(0, stored.index)) : 0;
      return { ids, marks, index, complete: stored.complete === true };
    }

    function newDeck(previousIds = []) {
      const excluded = new Set(previousIds);
      const records = read().records?.[direction] ?? {};
      const knowledge = knownWords();
      const unseen = items.filter((item) => !excluded.has(item.id) && !records[item.id] && knowledge[item.id] !== true);
      if (unseen.length) {
        return { ids: unseen.slice(0, batchSize).map(({ id }) => id), marks: {}, index: 0, complete: false };
      }
      const errors = exerciseProgress();
      const now = Date.now();
      function priority(item) {
        const record = records[item.id];
        if (record?.mark === "again") return 0;
        if (record?.mark === "known") return record.dueAt <= now ? 1 : 5;
        if (direction === "ru" && errors[item.id]?.outcome && errors[item.id].outcome !== "correct") return 2;
        return knowledge[item.id] === true || record?.mark === "seen" ? 4 : 3;
      }
      const fresh = items.filter((item) => !excluded.has(item.id));
      const pool = fresh.length >= batchSize ? fresh : items.slice();
      const ids = pool.sort((first, second) => priority(first) - priority(second) ||
        (records[first.id]?.dueAt ?? 0) - (records[second.id]?.dueAt ?? 0)).slice(0, batchSize).map(({ id }) => id);
      return { ids, marks: {}, index: 0, complete: false };
    }

    function save(record) {
      const stored = read();
      const records = record ? {
        ...stored.records,
        [direction]: { ...stored.records?.[direction], [record.id]: record.value },
      } : stored.records;
      write({ direction, decks: { ...stored.decks, [direction]: deck }, records });
    }

    function renderAudio(state = audio?.state) {
      const englishVisible = (direction === "en") !== flipped;
      $("flashcard-speak").hidden = !state?.canSpeak || !englishVisible;
      $("flashcard-speak").textContent = state?.speaking ? "Остановить" : "Прослушать";
      $("flashcard-status").textContent = state?.error ?? "";
    }

    function renderFace() {
      card.classList.toggle("is-flipped", flipped);
      $("flashcard-front").setAttribute("aria-hidden", String(flipped));
      $("flashcard-back").setAttribute("aria-hidden", String(!flipped));
      $("flashcard-actions").hidden = !flipped;
      renderAudio();
    }

    function resetFace() {
      flipped = false;
      if (card.classList.contains("is-flipped")) {
        card.classList.add("is-resetting");
        renderFace();
        inner.getBoundingClientRect();
        card.classList.remove("is-resetting");
      } else {
        renderFace();
      }
    }

    function renderExample(item) {
      const details = $("flashcard-example");
      const example = examples[item.entries[0]?.sourceNumber];
      details.open = false;
      details.hidden = !example;
      if (!example) return;

      const [sentence, translation] = example;
      const [before, term, after] = sentence.split(/\[|\]/);
      const highlight = document.createElement("strong");
      highlight.textContent = term;
      $("flashcard-example-en").replaceChildren(before, highlight, after);
      $("flashcard-example-ru").textContent = translation;
    }

    function render() {
      const item = itemsById.get(deck.ids[deck.index]);
      const { ids, index, marks, complete } = deck;
      const known = ids.filter((id) => marks[id] === "known").length;
      const again = ids.filter((id) => marks[id] === "again").length;
      $("flashcard-direction").value = direction;
      $("flashcard-count").textContent = complete ? "Набор завершён" : `Карточка ${index + 1} из ${ids.length} · Вспомнили ${known}`;
      $("flashcard-progress").max = ids.length;
      $("flashcard-progress").value = complete ? ids.length : index;
      $("flashcard-round").hidden = complete;
      $("flashcard-summary").hidden = !complete;
      if (complete) {
        const skipped = ids.length - known - again;
        $("flashcard-summary-text").textContent = `Вспомнили ${known} из ${ids.length} · К повторению ${again}${skipped ? ` · Пропустили ${skipped}` : ""}`;
        $("flashcard-repeat").hidden = !again;
        return;
      }

      resetFace();
      const fromRussian = direction === "ru";
      const front = $("flashcard-front-word");
      const back = $("flashcard-back-word");
      front.textContent = fromRussian ? item.prompt : item.solution;
      front.lang = direction;
      back.textContent = fromRussian ? item.solution : item.prompt;
      back.lang = fromRussian ? "en" : "ru";
      $("flashcard-front-label").textContent = fromRussian ? "Русский" : "Английский";
      $("flashcard-back-label").textContent = fromRussian ? "Английский" : "Русский";
      const aliases = fromRussian ? item.aliases.slice(0, 2) : [];
      $("flashcard-aliases").textContent = aliases.length ? `Варианты · ${aliases.join(" / ")}` : "";
      $("flashcard-prev").disabled = index === 0;
      $("flashcard-next").textContent = marks[item.id] ? "Дальше →" : "Пропустить →";
      renderExample(item);
    }

    function update({ focus = true, record } = {}) {
      audio?.reset();
      save(record);
      render();
      if (focus) $(deck.complete ? "flashcard-summary-title" : "flashcard").focus();
    }

    function moveForward(record) {
      const next = deck.index + 1;
      if (next === deck.ids.length) deck.complete = true;
      else deck.index = next;
      update({ record });
    }

    function mark(value) {
      if (!flipped || deck.complete) return;
      const id = deck.ids[deck.index];
      const previous = read().records?.[direction]?.[id];
      const now = Date.now();
      const level = previous?.mark === "known" && Number.isInteger(previous.level)
        ? Math.min(intervals.length - 1, Math.max(0, previous.level + Number(previous.dueAt <= now))) : 0;
      deck.marks[id] = value;
      const scheduled = previous?.mark === "known" && previous.dueAt > now ? previous.dueAt : now + intervals[level] * day;
      const record = value === "again" ? { mark: value, dueAt: now, level: 0 } : { mark: value, dueAt: scheduled, level };
      moveForward({ id, value: record });
    }

    card.addEventListener("click", () => {
      flipped = !flipped;
      if ((direction === "en") === flipped) audio?.stopModel();
      renderFace();
    });
    $("flashcard-direction").addEventListener("change", (event) => {
      direction = event.target.value === "en" ? "en" : "ru";
      deck = loadDeck();
      update({ focus: false });
    });
    $("flashcard-next").addEventListener("click", () => {
      const id = deck.ids[deck.index];
      const visited = read().records?.[direction]?.[id];
      moveForward(visited ? undefined : { id, value: { mark: "seen" } });
    });
    $("flashcard-prev").addEventListener("click", () => {
      if (deck.index === 0) return;
      deck.index--;
      update();
    });
    $("flashcard-return").addEventListener("click", () => {
      deck.complete = false;
      update();
    });
    $("flashcard-known").addEventListener("click", () => mark("known"));
    $("flashcard-again").addEventListener("click", () => mark("again"));
    $("flashcard-new").addEventListener("click", () => {
      deck = newDeck(deck.ids);
      update();
    });
    $("flashcard-repeat").addEventListener("click", () => {
      const ids = deck.ids.filter((id) => deck.marks[id] === "again");
      if (!ids.length) return;
      deck = { ids, index: 0, marks: {}, complete: false };
      update();
    });
    $("flashcard-speak").addEventListener("click", () => {
      if (audio.state.speaking) audio.stopModel();
      else audio.playModel(itemsById.get(deck.ids[deck.index]).solution);
    });

    return {
      show(next) {
        if (next === visible) return;
        visible = next;
        panel.hidden = !next;
        if (!next) {
          audio?.reset();
          return;
        }
        if (!deck) {
          deck = loadDeck();
          save();
        }
        render();
      },
      get ids() {
        return (deck ?? loadDeck()).ids.slice();
      },
      stop() {
        audio?.reset();
      },
    };
  }

  window.EXAM_FLASHCARDS = { create };
})();

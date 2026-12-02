(function () {
  "use strict";

  const definitionNotes = {
    "Network switch": ["a network device", "connects devices and forwards data using destination MAC addresses"],
    "Web application firewall (WAF)": ["a firewall for web applications", "filters and monitors HTTP traffic"],
    "The first-generation computers": ["electronic digital computers", "used vacuum tubes and consumed large amounts of electricity"],
    "The second-generation computers": ["electronic digital computers", "used transistors instead of vacuum tubes"],
    "The third-generation computers": ["electronic digital computers", "were built with integrated circuits"],
    "The fourth-generation computers": ["electronic digital computers", "are based on microprocessors"],
    "Access time": ["a measure of time", "how long a storage device takes to locate requested data"],
    Bandwidth: ["a measure of data transfer capacity", "how much information can pass through a connection per unit of time"],
    CLI: ["an interface", "lets users interact with the computer by typing commands"],
    Inheritance: ["a feature of object-oriented programming", "lets one class use properties and behaviour from another"],
    Polymorphism: ["a feature of programming languages", "lets a program handle objects differently based on their type or class"],
    "Unique Identifier (UID)": ["an identifying string", "distinguishes one entity from others in a system"],
    "Fiber-optic technology": ["a technology for wired data transmission", "sends information as pulses of light through glass or plastic strands"],
    Laptop: ["a portable computer", "has a hinged screen, an integrated keyboard and a battery for mobile use"],
    "Tablet PC": ["a portable computing device", "uses a touchscreen as its primary interface"],
    "Clock speed": ["a measure of frequency", "counts CPU cycles per second"],
    Peripherals: ["hardware devices attached to a computer", "provide input, output or storage"],
    "Write-back cache": ["a cache write policy", "updates the cache first and main memory later"],
    Capacity: ["a storage measure", "states the maximum amount of data a device can hold"],
    Compatible: ["an adjective for devices or programs", "means they can work together"],
    Spreadsheet: ["a computer application", "organizes, analyzes and stores data in a table"],
    "Cellular network": ["a radio communication network", "divides the service area into cells served by cell towers"],
    JavaScript: ["a programming language", "adds dynamic content and interactivity to web pages"],
    Cybersecurity: ["a set of practices", "protects computer systems, networks and data from attacks"],
    Piracy: ["unauthorized copying of software", "includes copying programs for sale or for distribution to others"],
    Ciphertext: ["encrypted text", "is produced from plaintext using an encryption algorithm"],
    "Antivirus software": ["security software", "detects, prevents or removes malware"],
    "The Internet of Things (IoT)": ["a network of interconnected devices", "enables devices to exchange data and automate processes"],
    "Transfer rate": ["a measure of data transfer speed", "describes how much data can be sent per unit of time"],
    "Preemptive multitasking": ["a multitasking technique", "lets the operating system interrupt a running task and switch to another"],
    Topology: ["a description of network structure", "shows how network nodes and links are arranged"],
    "Local area network (LAN)": ["a computer network", "connects devices within a limited physical area"],
    "The physical layer": ["the lowest layer of the OSI model", "carries raw bits over wired or wireless links"],
    ROM: ["a type of non-volatile memory", "stores firmware and boot instructions without needing power"],
    Password: ["secret data", "is usually a string of characters that confirms a user's identity"],
    "Artificial neurons": ["units in a neural network", "are arranged in layers and pass signals between layers"],
    "Turing Test": ["a test of a machine's conversational behaviour", "asks an evaluator to distinguish the machine's replies from a human's"],
  };

  const passageNotes = {
    "stored-program": {
      sentences: 4,
      structure: "Найдите, как работали ранние машины, что изменил переход к хранению команд в памяти и к чему это привело.",
      terms: [
        ["stored-program design", "архитектура с хранимой программой"],
        ["control settings", "настройки управления"],
        ["physical components", "аппаратные компоненты"],
      ],
    },
    "embedded-sampling": {
      sentences: 4,
      structure: "Во втором предложении отделите пользу от издержек. В последнем сохраните оба условия после both.",
      terms: [
        ["embedded computer", "встроенный компьютер"],
        ["sampling", "выполнение измерений"],
        ["at regular intervals", "через равные промежутки времени"],
      ],
    },
    multicore: {
      sentences: 4,
      structure: "Проверьте, когда рост числа ядер помогает, что ограничивает прирост и какие показатели стоит сопоставить.",
      terms: [
        ["throughput", "пропускная способность"],
        ["memory traffic", "объём обращений к памяти"],
        ["processor utilization", "загрузка процессора"],
      ],
    },
    "cache-locality": {
      sentences: 4,
      structure: "Сопоставьте последовательное чтение и чтение в непредсказуемом порядке. В конце выделите уступку после even though.",
      terms: [
        ["adjacent elements", "смежные элементы"],
        ["main memory", "оперативная память"],
        ["cache misses", "промахи кеша"],
      ],
    },
    "flash-wear": {
      sentences: 4,
      structure: "Отделите цель после To prevent от действия контроллера. В третьем предложении различите логический и физический уровни.",
      terms: [
        ["flash memory cell", "ячейка флеш-памяти"],
        ["logical addresses", "логические адреса"],
        ["physical mapping", "соответствие физическим блокам"],
      ],
    },
    "graphics-offloading": {
      sentences: 4,
      structure: "Держите в голове два действия — передачу и вычисление. Сравните их затраты для небольшого и большого изображения.",
      terms: [
        ["graphics processor", "графический процессор"],
        ["copied back", "скопирован обратно"],
        ["transfer cost", "затраты на передачу"],
      ],
    },
    "job-scheduling": {
      sentences: 4,
      structure: "Назовите обе цели планирования, затем сохраните противопоставление после but и оба показателя в последней фразе.",
      terms: [
        ["time slice", "квант времени"],
        ["scheduling overhead", "накладные расходы на планирование"],
        ["response time", "время отклика"],
      ],
    },
    "autosave-recovery": {
      sentences: 4,
      structure: "Объясните, что меняется при частой и редкой записи. В последней фразе передайте выбор пользователя.",
      terms: [
        ["recovery copy", "копия для восстановления"],
        ["on restart", "при повторном запуске"],
        ["last saved version", "последняя сохранённая версия"],
      ],
    },
    "network-latency": {
      sentences: 4,
      structure: "Проследите цепочку от одновременной передачи к очереди, задержке приложения и ограничению тестов.",
      terms: [
        ["network link", "канал связи"],
        ["forwards", "отправляет дальше"],
        ["remote desktop sessions", "сеансы удалённого рабочего стола"],
      ],
    },
    "layered-diagnostics": {
      sentences: 4,
      structure: "Отделите проверку кабеля и канала от проверки связи между сетями. Сохраните условие после if.",
      terms: [
        ["layered description", "уровневое описание"],
        ["routing information", "данные маршрутизации"],
        ["verifying connectivity", "проверка связи"],
      ],
    },
    "dns-caching": {
      sentences: 5,
      structure: "Назовите пользу кеширования, затем риск после but. В конце поясните, от чего зависит срок хранения.",
      terms: [
        ["resolver", "резолвер"],
        ["cached response", "кешированный ответ"],
        ["cache lifetime", "срок хранения в кеше"],
      ],
    },
    "search-index": {
      sentences: 5,
      structure: "Сначала объясните устройство индекса. Затем свяжите частоту изменений страниц с частотой их повторного обхода.",
      terms: [
        ["inverted index", "инвертированный индекс"],
        ["candidate documents", "документы-кандидаты"],
        ["keeping the index up to date", "поддержание индекса в актуальном состоянии"],
      ],
    },
    "bytecode-portability": {
      sentences: 4,
      structure: "Сохраните два варианта после either и or, а затем условие переносимости и компромисс при первом вызове.",
      terms: [
        ["bytecode", "байт-код"],
        ["runtime environment", "среда выполнения"],
        ["native instructions", "машинные команды для данного процессора"],
      ],
    },
    "web-accessibility": {
      sentences: 5,
      structure: "Проверьте, к чему относится the same principle. Отдельно назовите способ проверки доступности.",
      terms: [
        ["screen reader", "программа экранного доступа"],
        ["assistive technology", "вспомогательная технология"],
        ["keyboard navigation", "навигация с клавиатуры"],
      ],
    },
    "incident-reporting": {
      sentences: 4,
      structure: "Выделите, что указать в сообщении и зачем его сопоставляют с другими. Передайте оба действия получателя.",
      terms: [
        ["suspicious message", "подозрительное письмо"],
        ["recipient", "получатель"],
        ["scope of an incident", "масштаб инцидента"],
      ],
    },
    "tested-restoration": {
      sentences: 4,
      structure: "Сохраните ограничение в первой фразе и перечислите, от чего зависит восстановление. Объясните роль учений.",
      terms: [
        ["recovery exercise", "учения по восстановлению"],
        ["dependent components", "взаимозависимые компоненты"],
        ["backup policy", "правила резервного копирования"],
      ],
    },
    "model-generalization": {
      sentences: 4,
      structure: "Различите обучение и проверку на новых примерах. Сохраните условие после If и цель новых измерений.",
      terms: [
        ["fitted", "настроена"],
        ["test subset", "тестовая часть набора данных"],
        ["after deployment", "после внедрения"],
      ],
    },
    "schema-rollout": {
      sentences: 4,
      structure: "Проследите порядок действий. Особенно точно передайте ограничения before и only after.",
      terms: [
        ["database schema", "схема базы данных"],
        ["existing records", "существующие записи"],
        ["verify the integrity", "проверять целостность"],
      ],
    },
  };

  const segmenters = typeof Intl.Segmenter === "function"
    ? { en: new Intl.Segmenter("en", { granularity: "sentence" }), ru: new Intl.Segmenter("ru", { granularity: "sentence" }) }
    : null;

  function line(text, lang = "ru", label) {
    return label ? { label, text, lang } : { text, lang };
  }

  function sentenceParts(text, lang) {
    return segmenters ? Array.from(segmenters[lang].segment(text), ({ segment }) => segment.trim()).filter(Boolean) : [text];
  }

  function definitionParts(item) {
    if (Object.hasOwn(definitionNotes, item.prompt)) return definitionNotes[item.prompt];
    const [first = "", rest = ""] = sentenceParts(item.solution, "en");

    const clause = first.match(/\b(?:is|are|refers to|means|denotes)\s+(.+)/i)?.[1];
    if (!clause) return [];

    const boundary = /,?\s+(?:(?:(?:in|by|through|upon) )?which|that|who|whose|where|when|used (?:to|for|in|on)|designed (?:to|for|in)|created (?:to|for)|invented in|built (?:by|into|with|from)|connected to|consisting of|containing|transmitting|made of|based on|assigned to|responsible for|capable of|stored in|representing|between|such as|(?:of|for|through) \w+ing)\b|[;]\s+|\s*\(/i;
    const index = clause.search(boundary);
    const phrase = (index > 0 ? clause.slice(0, index) : clause).replace(/[.,;:]$/, "").trim();
    const category = phrase.split(/\s+/).length <= 12 ? phrase : "";
    const detail = index > 0 ? clause.slice(index).replace(/^[,;\s]*(?:\([^)]*\)[,;\s]*)?/, "").trim() : "";
    return [category, detail || rest];
  }

  function definition(item, lesson) {
    const [category, distinguishingFeature] = definitionParts(item);
    const lines = [
      category && line(category, "en", "К какому классу относится"),
      distinguishingFeature && line(distinguishingFeature, "en", "Назначение или признак"),
      item.topicTitle && line(item.topicTitle, "en", "Тема курса"),
    ].filter(Boolean);
    const cues = [];
    if (category && distinguishingFeature) cues.push(line(category + " …", "en"));
    cues.push(line("Добавьте действие или свойство, по которому термин можно узнать."));
    return {
      ...lesson,
      coach: "Сначала назовите класс понятия. Укажите его назначение или отличительный признак, например, через that или which.",
      lines,
      practice: {
        instruction: "Дайте определение термина по-английски одним или двумя предложениями.",
        cues,
      },
    };
  }

  function abbreviation(item, lesson) {
    const parts = item.solution.match(/[A-Za-z]+|\d+/g) ?? [];
    const initials = parts.map((word) => word[0].toUpperCase()).join(" · ");
    const alternatives = (item.aliases ?? []).filter((value) => value.toLowerCase() !== item.solution.toLowerCase());
    const lines = [
      initials && line(initials, "en", "Начала частей расшифровки"),
      item.topicTitle && line(item.topicTitle, "en", "Тема курса"),
      ...alternatives.map((value) => line(value, "en", "Допустимый вариант")),
    ].filter(Boolean);
    const cues = [line("Вспомните порядок слов, включая короткие связки и числа, если они входят в расшифровку.")];
    if (initials && parts.some((word) => word.length > 1)) cues.push(line(initials, "en"));
    if (alternatives.length) cues.push(line("Подойдёт одна полная расшифровка из материалов."));
    return {
      ...lesson,
      coach: "Соотнесите обозначение с полной английской формой. Произнесите её целиком, включая служебные слова.",
      lines,
      practice: {
        instruction: "Расшифруйте обозначение по-английски.",
        cues,
      },
    };
  }

  function topicShape(prompt) {
    if (/\b(?:compare|differ|difference|distinguishes|choos(?:e|ing) between)\b/i.test(prompt)) {
      return "Назовите сравниваемые понятия и пройдите по одним и тем же признакам. Если вопрос просит выбрать, обоснуйте выбор.";
    }
    if (/\bwhy\b/i.test(prompt)) {
      return "Сначала дайте прямой ответ. Свяжите причину со следствием и уточните, при каких условиях это работает.";
    }
    if (/\b(?:what happens|how (?:does|do|did).*(?:work|change|find|load)|steps|cycle|through)\b/i.test(prompt)) {
      return "Назовите исходное состояние, затем опишите этапы по порядку и объясните результат.";
    }
    if (/\b(?:example|examples|illustrate|typical use|one measure|one use)\b/i.test(prompt)) {
      return "Сформулируйте основной тезис и приведите конкретные примеры. Покажите, что именно иллюстрирует каждый.";
    }
    return "Ответьте на главный вопрос первой фразой. Затем по очереди раскройте остальные части вопроса. Пример поможет пояснить ответ.";
  }

  function topic(item, lesson) {
    const checkpoints = (item.question?.checkpoints ?? []).map((text) => line(text, "en"));
    const order = topicShape(item.prompt);
    return {
      ...lesson,
      coach: order,
      lines: checkpoints,
      practice: {
        instruction: "Ответьте на вопрос по-английски связно. Раскройте каждый пункт своими словами.",
        cues: [line(order), ...checkpoints],
      },
    };
  }

  function alignedPassage(item, note) {
    const fallback = [{ source: item.body, translation: item.solution }];
    const original = item.passage;
    if (!note || item.body !== original.text || item.solution !== original.translation) return fallback;

    const sources = sentenceParts(item.body, "en");
    const translations = sentenceParts(item.solution, "ru");
    if (sources.length !== note.sentences || translations.length !== note.sentences) return fallback;
    return sources.map((source, index) => ({ source, translation: translations[index] }));
  }

  function passage(item, lesson) {
    const note = passageNotes[item.passage?.id];
    const structure = note?.structure ?? "Уточните, где причина, условие и следствие. Сохраните эти связи при устном переводе.";
    const terms = note?.terms ?? [];
    const practiceTerms = terms.map(([source]) => source).join(" · ");
    return {
      ...lesson,
      coach: "Сопоставьте английские фразы и перевод. Отметьте, где русский порядок слов меняется, а логика оригинала сохраняется.",
      lines: [line(structure, "ru", "Как устроен фрагмент"), ...terms.map(([source, translation]) => line(translation, "ru", source))],
      practice: {
        instruction: "Переведите фрагмент с английского на русский. Сохраните смысл, термины и связи между мыслями.",
        cues: [line(structure), ...(practiceTerms ? [line(practiceTerms, "en")] : [])],
      },
      pairs: alignedPassage(item, note),
    };
  }

  function vocabulary(item, lesson) {
    const examples = window.EXAM_TERM_EXAMPLES ?? {};
    const example = item.entries?.map(({ sourceNumber }) => examples[sourceNumber]).find(Boolean);
    const lines = [
      example?.[0] && line(example[0].replace(/[\[\]]/g, ""), "en", "Термин в предложении"),
      example?.[1] && line(example[1], "ru", "Перевод примера"),
    ].filter(Boolean);
    return {
      ...lesson,
      coach: example
        ? "Посмотрите, в какой ситуации употребляется термин, и произнесите его по-английски."
        : "Произнесите английский эквивалент целиком и запомните порядок слов.",
      lines,
      practice: {
        instruction: "Переведите русский термин на английский.",
        cues: window.EXAM_STUDY_DATA?.hints(item) ?? [],
      },
    };
  }

  function build(item) {
    const lesson = {
      model: item.solution,
      modelLanguage: item.answerLanguage === "ru" ? "ru" : "en",
    };
    switch (item.mode) {
      case "definitions": return definition(item, lesson);
      case "abbreviations": return abbreviation(item, lesson);
      case "topics": return topic(item, lesson);
      case "passages": return passage(item, lesson);
      default: return vocabulary(item, lesson);
    }
  }

  window.EXAM_STUDY_LESSONS_DATA = { build };
})();

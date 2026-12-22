(() => {
  const storageKey = "daylight-journal-entries";
  const moods = [
    { id: "radiant", label: "Radiant", emoji: "☀️" },
    { id: "good", label: "Good", emoji: "🌿" },
    { id: "okay", label: "Okay", emoji: "☁️" },
    { id: "low", label: "Low", emoji: "🌧️" },
    { id: "hard", label: "Hard", emoji: "🌙" },
  ];
  const adjectives = [
    "Calm",
    "Grateful",
    "Hopeful",
    "Tired",
    "Anxious",
    "Connected",
    "Proud",
    "Overwhelmed",
    "Content",
    "Uncertain",
  ];

  const calendarView = document.querySelector("#calendar-view");
  const editorView = document.querySelector("#editor-view");
  const monthLabel = document.querySelector("#month-label");
  const calendarDays = document.querySelector("#calendar-days");
  const todayNote = document.querySelector("#today-note");
  const storageMessage = document.querySelector("#storage-message");
  const editorMessage = document.querySelector("#editor-message");
  const saveButton = document.querySelector("#save-entry");
  const entryDate = document.querySelector("#entry-date");
  const moodOptions = document.querySelector("#mood-options");
  const adjectiveOptions = document.querySelector("#adjective-options");

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let visibleMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  let selectedDate = new Date(today);
  let selectedMood = null;
  let selectedAdjectives = new Set();
  let entries = loadEntries();

  function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function loadEntries() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
      return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
    } catch (error) {
      storageMessage.hidden = false;
      storageMessage.textContent = "Your saved reflections could not be loaded.";
      return {};
    }
  }

  function renderCalendar() {
    monthLabel.textContent = new Intl.DateTimeFormat(undefined, {
      month: "long",
      year: "numeric",
    }).format(visibleMonth);

    calendarDays.replaceChildren();
    const firstOfMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
    const gridStart = new Date(firstOfMonth);
    gridStart.setDate(firstOfMonth.getDate() - firstOfMonth.getDay());

    for (let index = 0; index < 42; index += 1) {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      const key = dateKey(date);
      const inMonth = date.getMonth() === visibleMonth.getMonth();
      const entry = entries[key];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "day-cell";
      button.setAttribute("aria-label", new Intl.DateTimeFormat(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(date));

      if (!inMonth) {
        button.classList.add("other-month");
        button.disabled = true;
      }
      if (key === dateKey(today)) button.classList.add("today");
      if (entry) {
        const mood = moods.find((item) => item.id === entry.mood);
        if (mood) {
          button.setAttribute("aria-label", `${button.getAttribute("aria-label")}: ${mood.label}`);
        }
      }

      const number = document.createElement("span");
      number.className = "day-number";
      number.textContent = String(date.getDate());
      button.append(number);

      if (entry) {
        const mood = moods.find((item) => item.id === entry.mood);
        if (mood) {
          const icon = document.createElement("span");
          icon.className = "day-mood";
          icon.setAttribute("aria-hidden", "true");
          icon.textContent = mood.emoji;
          button.append(icon);
        }
      }

      if (inMonth) {
        button.addEventListener("click", () => openEditor(date));
      }
      calendarDays.append(button);
    }

    const todaysEntry = entries[dateKey(today)];
    if (todaysEntry) {
      const mood = moods.find((item) => item.id === todaysEntry.mood);
      todayNote.textContent = mood ? `Today, you felt ${mood.label.toLowerCase()}.` : "";
      document.querySelector("#add-entry-label").textContent = "Update today's reflection";
    } else {
      todayNote.textContent = "";
      document.querySelector("#add-entry-label").textContent = "How are you feeling today?";
    }
  }

  function renderMoodOptions() {
    moodOptions.replaceChildren();
    for (const mood of moods) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "mood-option";
      button.setAttribute("role", "radio");
      button.setAttribute("aria-checked", String(selectedMood === mood.id));

      const emoji = document.createElement("span");
      emoji.className = "mood-emoji";
      emoji.setAttribute("aria-hidden", "true");
      emoji.textContent = mood.emoji;
      const label = document.createElement("span");
      label.textContent = mood.label;
      button.append(emoji, label);
      button.addEventListener("click", () => {
        selectedMood = mood.id;
        editorMessage.textContent = "";
        renderMoodOptions();
        saveButton.disabled = false;
      });
      moodOptions.append(button);
    }
  }

  function renderAdjectiveOptions() {
    adjectiveOptions.replaceChildren();
    for (const adjective of adjectives) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "adjective-option";
      button.setAttribute("aria-pressed", String(selectedAdjectives.has(adjective)));
      button.textContent = adjective;
      button.addEventListener("click", () => {
        if (selectedAdjectives.has(adjective)) {
          selectedAdjectives.delete(adjective);
        } else {
          selectedAdjectives.add(adjective);
        }
        renderAdjectiveOptions();
      });
      adjectiveOptions.append(button);
    }
  }

  function openEditor(date) {
    selectedDate = new Date(date);
    const savedEntry = entries[dateKey(selectedDate)];
    selectedMood = savedEntry?.mood || null;
    selectedAdjectives = new Set(savedEntry?.adjectives || []);
    entryDate.textContent = new Intl.DateTimeFormat(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(selectedDate);
    editorMessage.textContent = "";
    saveButton.disabled = !selectedMood;
    renderMoodOptions();
    renderAdjectiveOptions();
    calendarView.hidden = true;
    editorView.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showCalendar() {
    editorView.hidden = true;
    calendarView.hidden = false;
    renderCalendar();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelector("#previous-month").addEventListener("click", () => {
    visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1);
    renderCalendar();
  });
  document.querySelector("#next-month").addEventListener("click", () => {
    visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1);
    renderCalendar();
  });
  document.querySelector("#add-entry").addEventListener("click", () => openEditor(today));
  document.querySelector("#back-to-calendar").addEventListener("click", showCalendar);
  saveButton.addEventListener("click", () => {
    if (!selectedMood) {
      editorMessage.textContent = "Choose a mood before saving.";
      return;
    }

    entries[dateKey(selectedDate)] = {
      mood: selectedMood,
      adjectives: [...selectedAdjectives],
    };

    try {
      localStorage.setItem(storageKey, JSON.stringify(entries));
      storageMessage.hidden = true;
      showCalendar();
    } catch (error) {
      editorMessage.textContent = "Your reflection could not be saved in this browser.";
    }
  });

  renderCalendar();
})();

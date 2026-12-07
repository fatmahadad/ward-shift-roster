// Ward: a weekly shift roster that keeps the rules for you.
const STORAGE_KEY = "ward.roster.v1";

const DAYS = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" }
];

const SHIFTS = [
  { key: "morning", label: "Morning", time: "07:00 – 15:00" },
  { key: "evening", label: "Evening", time: "15:00 – 23:00" },
  { key: "night", label: "Night", time: "23:00 – 07:00" }
];

const els = {
  staffForm: document.getElementById("staff-form"),
  staffName: document.getElementById("staff-name"),
  staffMax: document.getElementById("staff-max"),
  team: document.getElementById("team"),
  teamEmpty: document.getElementById("team-empty"),
  head: document.getElementById("board-head"),
  body: document.getElementById("board-body"),
  totalsCard: document.getElementById("totals-card"),
  totals: document.getElementById("totals"),
  autofill: document.getElementById("autofill"),
  export: document.getElementById("export"),
  clear: document.getElementById("clear")
};

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && Array.isArray(parsed.staff) && parsed.slots && typeof parsed.slots === "object") {
      return { staff: parsed.staff, slots: parsed.slots };
    }
  } catch (error) {
    /* start with an empty roster */
  }
  return { staff: [], slots: {} };
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    /* storage blocked: the roster still works for this visit */
  }
}

const slotKey = (dayKey, shiftKey) => `${dayKey}|${shiftKey}`;

function assigned(dayKey, shiftKey) {
  return state.slots[slotKey(dayKey, shiftKey)] || [];
}

function shiftsOn(dayKey) {
  const names = new Set();
  SHIFTS.forEach((shift) => assigned(dayKey, shift.key).forEach((name) => names.add(name)));
  return names;
}

function shiftsFor(name) {
  return Object.entries(state.slots).reduce((total, [key, names]) => {
    return total + (names.includes(name) ? 1 : 0);
  }, 0);
}

function limitOf(name) {
  const person = state.staff.find((item) => item.name === name);
  return person ? person.max : 0;
}

function canWork(name, dayKey) {
  if (shiftsOn(dayKey).has(name)) return false;
  return shiftsFor(name) < limitOf(name);
}

function assign(dayKey, shiftKey, name) {
  const key = slotKey(dayKey, shiftKey);
  const names = state.slots[key] || [];
  if (names.includes(name)) return;
  state.slots[key] = [...names, name];
  save();
  render();
}

function unassign(dayKey, shiftKey, name) {
  const key = slotKey(dayKey, shiftKey);
  state.slots[key] = (state.slots[key] || []).filter((item) => item !== name);
  if (!state.slots[key].length) delete state.slots[key];
  save();
  render();
}

function renderTeam() {
  els.team.innerHTML = "";
  state.staff.forEach((person) => {
    const chip = document.createElement("span");
    chip.className = "person";
    const name = document.createElement("span");
    name.textContent = person.name;
    const limit = document.createElement("span");
    limit.className = "limit";
    limit.textContent = `up to ${person.max}`;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Remove ${person.name}`);
    remove.addEventListener("click", () => {
      state.staff = state.staff.filter((item) => item.name !== person.name);
      Object.keys(state.slots).forEach((key) => {
        state.slots[key] = state.slots[key].filter((item) => item !== person.name);
        if (!state.slots[key].length) delete state.slots[key];
      });
      save();
      render();
    });
    chip.append(name, limit, remove);
    els.team.appendChild(chip);
  });
  els.teamEmpty.hidden = state.staff.length > 0;
}

function renderBoard() {
  els.head.innerHTML = "";
  const corner = document.createElement("th");
  corner.className = "corner";
  corner.textContent = "Shift";
  els.head.appendChild(corner);
  DAYS.forEach((day) => {
    const th = document.createElement("th");
    th.textContent = day.label;
    els.head.appendChild(th);
  });

  els.body.innerHTML = "";
  SHIFTS.forEach((shift) => {
    const row = document.createElement("tr");
    const head = document.createElement("th");
    const label = document.createElement("span");
    label.className = "shift-name";
    label.textContent = shift.label;
    const time = document.createElement("span");
    time.className = "shift-time";
    time.textContent = shift.time;
    head.append(label, time);
    row.appendChild(head);

    DAYS.forEach((day) => {
      const cell = document.createElement("td");
      const box = document.createElement("div");
      box.className = "cell";

      const names = assigned(day.key, shift.key);
      names.forEach((name) => {
        const slot = document.createElement("span");
        slot.className = "slot";
        const text = document.createElement("span");
        text.textContent = name;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "×";
        remove.setAttribute("aria-label", `Take ${name} off ${day.label} ${shift.label}`);
        remove.addEventListener("click", () => unassign(day.key, shift.key, name));
        slot.append(text, remove);
        box.appendChild(slot);
      });

      const options = state.staff.filter((person) => canWork(person.name, day.key));
      if (!names.length) {
        const empty = document.createElement("span");
        empty.className = "empty-mark";
        empty.textContent = "nobody yet";
        box.appendChild(empty);
      }

      if (state.staff.length) {
        const select = document.createElement("select");
        select.setAttribute("aria-label", `Add someone to ${day.label} ${shift.label}`);
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = options.length ? "+ add person" : "no one free";
        select.appendChild(placeholder);
        options.forEach((person) => {
          const option = document.createElement("option");
          option.value = person.name;
          option.textContent = `${person.name} (${shiftsFor(person.name)}/${person.max})`;
          select.appendChild(option);
        });
        select.addEventListener("change", () => {
          if (select.value) assign(day.key, shift.key, select.value);
        });
        box.appendChild(select);
      }

      cell.appendChild(box);
      row.appendChild(cell);
    });

    els.body.appendChild(row);
  });
}

function renderTotals() {
  els.totals.innerHTML = "";
  if (!state.staff.length) {
    els.totalsCard.hidden = true;
    return;
  }

  state.staff.forEach((person) => {
    const count = shiftsFor(person.name);
    const row = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = person.name;
    const bar = document.createElement("span");
    bar.className = "bar";
    const fill = document.createElement("span");
    const ratio = Math.min(1, count / person.max);
    fill.style.width = `${ratio * 100}%`;
    if (count >= person.max) fill.className = "full";
    bar.appendChild(fill);
    const label = document.createElement("span");
    label.className = "count";
    label.textContent = `${count} of ${person.max}`;
    row.append(name, bar, label);
    els.totals.appendChild(row);
  });

  els.totalsCard.hidden = false;
}

function render() {
  renderTeam();
  renderBoard();
  renderTotals();
}

function fillEmptySlots() {
  DAYS.forEach((day, dayIndex) => {
    SHIFTS.forEach((shift, shiftIndex) => {
      if (assigned(day.key, shift.key).length) return;
      const options = state.staff
        .filter((person) => canWork(person.name, day.key))
        .sort((a, b) => shiftsFor(a.name) - shiftsFor(b.name));
      if (!options.length) return;
      // Rotate the pick by day and shift so the same person does not end up on
      // the same shift every day, and the night shifts get shared around.
      const pick = options[(dayIndex + shiftIndex) % options.length];
      const key = slotKey(day.key, shift.key);
      state.slots[key] = [pick.name];
    });
  });
  save();
  render();
}

function exportCsv() {
  const rows = [["Day", "Shift", "Time", "Assigned"]];
  DAYS.forEach((day) => {
    SHIFTS.forEach((shift) => {
      rows.push([day.label, shift.label, shift.time, assigned(day.key, shift.key).join(" / ")]);
    });
  });
  const csv = rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "shift-roster.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

els.staffForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = els.staffName.value.trim();
  const max = Math.max(1, Math.min(7, Number(els.staffMax.value) || 5));
  if (!name) return;
  if (state.staff.some((person) => person.name.toLowerCase() === name.toLowerCase())) {
    els.staffName.value = "";
    return;
  }
  state.staff.push({ name, max });
  save();
  els.staffName.value = "";
  render();
});

els.autofill.addEventListener("click", () => {
  if (state.staff.length) fillEmptySlots();
});

els.export.addEventListener("click", () => {
  if (state.staff.length) exportCsv();
});

els.clear.addEventListener("click", () => {
  if (!Object.keys(state.slots).length) return;
  state.slots = {};
  save();
  render();
});

render();

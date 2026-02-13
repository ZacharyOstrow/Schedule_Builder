const STORAGE_KEY = "timesheetEntries";

const entryForm = document.getElementById("entry-form");
const entryDate = document.getElementById("entry-date");
const startTime = document.getElementById("start-time");
const endTime = document.getElementById("end-time");
const formError = document.getElementById("form-error");
const weekDate = document.getElementById("week-date");
const weekHours = document.getElementById("week-hours");
const entriesBody = document.getElementById("entries-body");
const exportText = document.getElementById("export-text");
const copyWeek = document.getElementById("copy-week");

let entries = loadEntries();

const today = toDateInputValue(new Date());
entryDate.value = today;
weekDate.value = today;

entryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  formError.textContent = "";

  const date = entryDate.value;
  const start = startTime.value;
  const end = endTime.value;

  if (!date || !start || !end) {
    formError.textContent = "Please fill in date, start time, and end time.";
    return;
  }

  const hours = calculateHours(start, end);
  if (hours <= 0) {
    formError.textContent = "End time must be after start time on the same day.";
    return;
  }

  entries.push({ id: crypto.randomUUID(), date, start, end, hours });
  saveEntries(entries);
  entryForm.reset();
  entryDate.value = date;

  renderWeek();
});

weekDate.addEventListener("change", renderWeek);

copyWeek.addEventListener("click", async () => {
  const text = exportText.value.trim();
  if (!text) {
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    copyWeek.textContent = "Copied";
    setTimeout(() => {
      copyWeek.textContent = "Copy Weekly Text";
    }, 1200);
  } catch {
    copyWeek.textContent = "Copy failed";
    setTimeout(() => {
      copyWeek.textContent = "Copy Weekly Text";
    }, 1200);
  }
});

function renderWeek() {
  const selected = weekDate.value || toDateInputValue(new Date());
  const startOfWeek = getStartOfWeek(selected);
  const endOfWorkWeek = new Date(startOfWeek);
  endOfWorkWeek.setDate(endOfWorkWeek.getDate() + 4);

  const weekEntries = entries
    .filter((entry) => {
      const date = new Date(entry.date + "T00:00:00");
      return date >= startOfWeek && date <= endOfWorkWeek;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));

  entriesBody.innerHTML = "";

  if (weekEntries.length === 0) {
    const row = document.createElement("tr");
    row.innerHTML = `<td colspan="5">No entries for this week yet.</td>`;
    entriesBody.appendChild(row);
  }

  let weeklyTotal = 0;
  for (const entry of weekEntries) {
    weeklyTotal += Number(entry.hours);

    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${formatDate(entry.date)}</td>
      <td>${formatTime(entry.start)}</td>
      <td>${formatTime(entry.end)}</td>
      <td>${Number(entry.hours).toFixed(2)}</td>
      <td><button class="remove" data-id="${entry.id}" type="button">Remove</button></td>
    `;
    entriesBody.appendChild(row);
  }

  weekHours.textContent = weeklyTotal.toFixed(2);
  exportText.value = buildExportText(startOfWeek, endOfWorkWeek, weekEntries, weeklyTotal);

  entriesBody.querySelectorAll("button.remove").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.getAttribute("data-id");
      entries = entries.filter((entry) => entry.id !== id);
      saveEntries(entries);
      renderWeek();
    });
  });
}

function buildExportText(startOfWeek, endOfWeek, weekEntries, weeklyTotal) {
  const lines = [];
  lines.push("Work Week Timesheet (Mon-Fri)");
  lines.push(`Work Week: ${formatDate(toDateInputValue(startOfWeek))} - ${formatDate(toDateInputValue(endOfWeek))}`);
  lines.push("");

  if (weekEntries.length === 0) {
    lines.push("No entries recorded.");
  } else {
    for (const entry of weekEntries) {
      lines.push(
        `${formatDate(entry.date)} | ${formatTime(entry.start)} - ${formatTime(entry.end)} | ${Number(entry.hours).toFixed(2)} hours`
      );
    }
  }

  lines.push("");
  lines.push(`Total Hours This Week: ${weeklyTotal.toFixed(2)}`);
  return lines.join("\n");
}

function calculateHours(start, end) {
  const [startH, startM] = start.split(":").map(Number);
  const [endH, endM] = end.split(":").map(Number);
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;
  return (endMinutes - startMinutes) / 60;
}

function getStartOfWeek(dateInput) {
  const date = new Date(dateInput + "T00:00:00");
  const day = date.getDay();
  const diffToMonday = (day + 6) % 7;
  date.setDate(date.getDate() - diffToMonday);
  return date;
}

function formatDate(dateInput) {
  return new Date(dateInput + "T00:00:00").toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatTime(time24) {
  const [h, m] = time24.split(":").map(Number);
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function toDateInputValue(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((entry) => entry && entry.id && entry.date && entry.start && entry.end && Number.isFinite(Number(entry.hours)));
  } catch {
    return [];
  }
}

function saveEntries(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

renderWeek();

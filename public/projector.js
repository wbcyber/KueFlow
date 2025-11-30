<<<<<<< HEAD
const timerEl = document.getElementById("timer");
const nameEl = document.getElementById("activity-name");
const statusEl = document.getElementById("status");
const bigClockEl = document.getElementById("big-clock");
const body = document.body;

let backgroundImage = localStorage.getItem("bg") || "";
let clockOverride = false;

function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
}

function applyBackground(bgPath) {
    body.style.backgroundImage = bgPath ? `url('${bgPath}')` : "";
    localStorage.setItem("bg", bgPath || "");
}

function applyTheme(theme) {
    body.classList.toggle("dark", theme === "dark");
    body.classList.toggle("light", theme === "light");
}

function layout() {
    body.classList.toggle('fullclock', clockOverride);
}

function checkBlink(secondsLeft) {
    if (secondsLeft <= 150) {
        timerEl.classList.add("blink");
    } else {
        timerEl.classList.remove("blink");
    }
}

function speak(text) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

// -------------------- Clock HTML helper --------------------
function setClockHtml(timeString) {
    if (!timeString) return;
    // try to extract AM/PM if present
    let main = timeString;
    let ampm = '';

    // common formats: "08:45 PM" or "8:45 PM"
    const match = timeString.match(/\s?(AM|PM|am|pm)$/);
    if (match) {
        ampm = match[1].toUpperCase();
        main = timeString.replace(/\s?(AM|PM|am|pm)$/, '').trim();
    } else {
        // fallback: split by whitespace
        const parts = timeString.trim().split(/\s+/);
        if (parts.length > 1) {
            ampm = parts.pop().toUpperCase();
            main = parts.join(' ');
        }
    }

    // write HTML with a styled span for am/pm
    bigClockEl.innerHTML = ampm
        ? `${main} <span class="ampm">${ampm}</span>`
        : `${main}`;
}

// -------------------- Messages from Primary --------------------
window.addEventListener("message", (e) => {
    const d = e.data || {};
    switch (d.type) {
        case "activity":
            timerEl.textContent = formatTime(d.duration);
            nameEl.textContent = d.name || '';
            statusEl.textContent = "";
            checkBlink(d.duration);
            if (!clockOverride) layout(); // stay split if override off
            break;

        case "timeup":
            timerEl.textContent = "TIME UP";
            nameEl.textContent = d.name || '';
            statusEl.textContent = "Time is up!";
            speak(`${d.name} - Time is up!`);
            break;

        case "pause":
            statusEl.textContent = "⏸️ Paused";
            break;

        case "resume":
            statusEl.textContent = "▶️ Resumed";
            timerEl.textContent = formatTime(d.duration);
            checkBlink(d.duration);
            break;

        case "background":
            applyBackground(d.name);
            break;

        case "theme":
            applyTheme(d.name);
            break;

        case "cover":
            document.getElementById("cover").style.display = "block";
            break;

        case "uncover":
            document.getElementById("cover").style.display = "none";
            break;

        case "logo":
            document.getElementById("logo").style.display = "block";
            break;

        case "unlogo":
            document.getElementById("logo").style.display = "none";
            break;

        // New robust clock API
        case "clock-override":
            clockOverride = (d.name === 'on');
            layout();
            break;

        case "clock-tick":
            setClockHtml(d.name || bigClockEl.textContent);
            break;

        // Backward compatibility with older primary
        case "clock":
            clockOverride = true;
            layout();
            setClockHtml(d.name || '');
            break;

        case "unclock":
            clockOverride = false;
            layout();
            break;
    }
});

// -------------------- Local updater (when override is OFF) --------------------
function updateLocalClock() {
    if (!clockOverride) {
        const now = new Date();
        const timeString = now.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
        setClockHtml(timeString);
    }
}

updateLocalClock();
setInterval(updateLocalClock, 1000);

// -------------------- Initial --------------------
applyBackground(backgroundImage);
applyTheme(localStorage.getItem("theme") || "dark");
layout();
=======
const timerEl = document.getElementById("timer");
const nameEl = document.getElementById("activity-name");
const statusEl = document.getElementById("status");
const bigClockEl = document.getElementById("big-clock");
const body = document.body;

let backgroundImage = localStorage.getItem("bg") || "";
let clockOverride = false;

function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
}
function applyBackground(bgPath) { body.style.backgroundImage = bgPath ? `url('${bgPath}')` : ""; localStorage.setItem("bg", bgPath || ""); }
function applyTheme(theme) { body.classList.toggle("dark", theme === "dark"); body.classList.toggle("light", theme === "light"); }
function layout() { body.classList.toggle('fullclock', clockOverride); }
function checkBlink(secondsLeft) { if (secondsLeft <= 150) { timerEl.classList.add("blink"); } else { timerEl.classList.remove("blink"); } }
function speak(text) { if (!window.speechSynthesis) return; window.speechSynthesis.speak(new SpeechSynthesisUtterance(text)); }

// Messages from Primary
window.addEventListener("message", (e) => {
    const d = e.data || {};
    switch (d.type) {
        case "activity":
            timerEl.textContent = formatTime(d.duration);
            nameEl.textContent = d.name || '';
            statusEl.textContent = "";
            checkBlink(d.duration);
            if (!clockOverride) layout(); // stay split if override off
            break;
        case "timeup":
            timerEl.textContent = "TIME UP"; nameEl.textContent = d.name || ''; statusEl.textContent = "Time is up!"; speak(`${d.name} - Time is up!`);
            break;
        case "pause": statusEl.textContent = "⏸️ Paused"; break;
        case "resume":
            statusEl.textContent = "▶️ Resumed"; timerEl.textContent = formatTime(d.duration); checkBlink(d.duration); break;
        case "background": applyBackground(d.name); break;
        case "theme": applyTheme(d.name); break;
        case "cover": document.getElementById("cover").style.display = "block"; break;
        case "uncover": document.getElementById("cover").style.display = "none"; break;
        case "logo": document.getElementById("logo").style.display = "block"; break;
        case "unlogo": document.getElementById("logo").style.display = "none"; break;

        // New robust clock API
        case "clock-override":
            clockOverride = (d.name === 'on');
            layout(); // full-screen clock => hide activity panel; off => restore split
            break;
        case "clock-tick":
            bigClockEl.textContent = d.name || bigClockEl.textContent;
            break;

        // Backward compatibility with older primary
        case "clock":
            clockOverride = true; layout(); bigClockEl.textContent = d.name || ''; break;
        case "unclock":
            clockOverride = false; layout(); break;
    }
});

// Keep the bottom clock alive when override is OFF
setInterval(() => {
    if (!clockOverride) {
        const now = new Date();
        bigClockEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    }
}, 1000);

// Initial
applyBackground(backgroundImage);
applyTheme(localStorage.getItem("theme") || "dark");
layout();
>>>>>>> efe036b (Add new codes plus updates)

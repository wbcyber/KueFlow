const timerEl = document.getElementById("timer");
const nameEl = document.getElementById("activity-name");
const statusEl = document.getElementById("status");
const bigClockEl = document.getElementById("big-clock");
const body = document.body;

let backgroundImage = localStorage.getItem("bg") || "";
let clockOverride = false;
let timeupStartedAt = null;
let timeupInterval = null;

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
    body.classList.toggle("fullclock", clockOverride);
}

function checkBlink(secondsLeft) {
    if (secondsLeft <= 150) {
        timerEl.classList.add("blink");
    } else {
        timerEl.classList.remove("blink");
    }
}

function clearTimeupDisplay() {
    if (timeupInterval) {
        clearInterval(timeupInterval);
        timeupInterval = null;
    }
    timeupStartedAt = null;
    timerEl.classList.remove("blink");
}

function startTimeupDisplay() {
    clearTimeupDisplay();
    timeupStartedAt = Date.now();
    timerEl.classList.add("blink");
    timeupInterval = setInterval(() => {
        const elapsedSeconds = Math.floor((Date.now() - timeupStartedAt) / 1000);
        if (elapsedSeconds >= 300) {
            timerEl.textContent = `-${formatTime(elapsedSeconds)}`;
        }
    }, 1000);
}

function speak(text) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

function setClockHtml(timeString) {

    if (!timeString) return;

    let main = timeString;
    let ampm = "";

    const match = timeString.match(/\s?(AM|PM|am|pm)$/);

    if (match) {

        ampm = match[1].toUpperCase();
        main = timeString.replace(/\s?(AM|PM|am|pm)$/, "").trim();

    } else {

        const parts = timeString.trim().split(/\s+/);

        if (parts.length > 1) {
            ampm = parts.pop().toUpperCase();
            main = parts.join(" ");
        }

    }

    bigClockEl.innerHTML = ampm
        ? `${main} <span class="ampm">${ampm}</span>`
        : `${main}`;

}

/* =======================================================
   ELECTRON IPC
======================================================= */

function handleProjectorMessage(d) {

    // Keep overtime visible through appearance-only updates. Any new projector
    // content or display mode ends the overtime display and its interval.
    if (!["timeup", "background", "theme", "clock-tick"].includes(d.type)) {
        clearTimeupDisplay();
    }

    switch (d.type) {

        case "activity":
            timerEl.textContent = formatTime(d.duration);
            nameEl.textContent = d.name || "";
            statusEl.textContent = "";
            checkBlink(d.duration);
            if (!clockOverride) layout();
            break;

        case "timeup":
            timerEl.textContent = "TIME UP";
            nameEl.textContent = d.name || "";
            statusEl.textContent = "Time is up!";
            startTimeupDisplay();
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

        case "clock-override":
            clockOverride = d.name === "on";
            layout();
            break;

        case "clock-tick":
            setClockHtml(d.name || bigClockEl.textContent);
            break;

        case "clock":
            clockOverride = true;
            layout();
            setClockHtml(d.name || "");
            break;

        case "unclock":
            clockOverride = false;
            layout();
            break;
    }
}

// Electron IPC
if (window.electron && window.electron.onProjectorMessage) {
    window.electron.onProjectorMessage(handleProjectorMessage);
}

// Preview iframe (Browser postMessage)
window.addEventListener("message", (e) => {
    handleProjectorMessage(e.data || {});
});

/* =======================================================
   LOCAL CLOCK
======================================================= */

function updateLocalClock() {

    if (!clockOverride) {

        const now = new Date();

        const timeString = now.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });

        setClockHtml(timeString);

    }

}

updateLocalClock();

setInterval(updateLocalClock, 1000);

/* =======================================================
   INITIALIZE
======================================================= */

applyBackground(backgroundImage);

applyTheme(localStorage.getItem("theme") || "dark");

layout();

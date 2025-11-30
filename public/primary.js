<<<<<<< HEAD
/* ===================== STATE ===================== */
let projectorWindow = null;
let activities = JSON.parse(localStorage.getItem('activities') || '[]'); // {name,duration,startTime,status,folderId,order}
let folders = JSON.parse(localStorage.getItem('folders') || '[]');       // {id,name,color,icon,default,order}
let settings = JSON.parse(localStorage.getItem('settings') || '{}');     // {darkMode, defaultFolderId, defaultSort, animations}
let currentTimer = null, currentIndex = null, remainingSeconds = 0;
let isDark = (settings.darkMode !== undefined) ? settings.darkMode : (localStorage.getItem('theme') === 'dark');
let selectedBackground = localStorage.getItem('bg') || '';
let serviceStartTime = localStorage.getItem('serviceStartTime') || '';
let editIndex = null, isCovered = false, isLogo = false, isClockShown = false, clockInterval = null;
let preview = document.getElementById('projector-preview');
let currentFolderId = localStorage.getItem('currentFolderId') || settings.defaultFolderId || 'default';
let folderToDelete = null;

/* ===================== DEFAULT FOLDER & ORDER BOOTSTRAP ===================== */
/*function ensureDefaultFolder() {
  if (!folders.some(f => f.id === 'default')) {
    folders.unshift({ id: 'default', name: 'General', color: '#5e72e4', icon: '⭐', default: true, order: 0 });
    saveFolders();
  }
  folders.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).forEach((f, i) => { f.order = i; });
  saveFolders();
}*/
function ensureDefaultFolder() {
  if (!folders.some(f => f.id === 'default')) {
    folders.unshift({ 
      id: 'default', 
      name: 'General', 
      color: '#5e72e4', 
      icon: '⭐', 
      default: true, 
      order: 0 
    });
    localStorage.setItem('folders', JSON.stringify(folders));
  }
}
function ensureActivityOrders() {
  activities.forEach(a => { if (!a.folderId) a.folderId = 'default'; });
  const byFolder = {};
  activities.forEach(a => { (byFolder[a.folderId] = byFolder[a.folderId] || []).push(a); });
  Object.keys(byFolder).forEach(fid => {
    byFolder[fid].sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER))
      .forEach((a, idx) => { if (a.order == null || isNaN(a.order)) a.order = idx; });
  });
  localStorage.setItem('activities', JSON.stringify(activities));
}
/*function ensureActivityOrders() {
  activities.forEach(a => { if (!a.folderId) a.folderId = 'default'; });
  const byFolder = {};
  activities.forEach((a) => { (byFolder[a.folderId] = byFolder[a.folderId] || []).push(a); });
  Object.keys(byFolder).forEach(fid => {
    byFolder[fid]
      .sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER))
      .forEach((a, idx) => { if (a.order == null || isNaN(a.order)) a.order = idx; });
  });
  saveActivities();
}
*/
ensureDefaultFolder();
ensureActivityOrders();

/* ===================== THEME / SETTINGS ===================== */
const body = document.body;
function applyTheme() {
  body.classList.toggle('theme-light', !isDark);
  body.classList.toggle('theme-dark', isDark);
  const themeBtn = document.getElementById('toggle-theme');
  if (themeBtn) themeBtn.textContent = isDark ? "🌙" : "🔆";
  const foldercolor = document.getElementById('folder-color');
  if (foldercolor) {
    foldercolor.style.color = isDark ? 'purple' : 'black';
  }
   const activitycolor = document.getElementById('Activity-color');
  if (activitycolor) {
    activitycolor.style.color = isDark ? 'purple' : 'black';
  }
  

}
function toggleTheme() {
  isDark = !isDark;
  settings.darkMode = isDark;
  localStorage.setItem('settings', JSON.stringify(settings));
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  applyTheme();
  updateProjector('theme', isDark ? 'dark' : 'light');

  const themeBtn = document.getElementById('toggle-theme');
  themeBtn.textContent = isDark ? "🌙" : "🔆";
}
function applyAnimationPref() {
  const root = document.documentElement;
  root.style.setProperty('--anim-speed', settings.animations === false ? '0s' : '.4s');
}
applyTheme();
if (settings.animations === undefined) settings.animations = true;
applyAnimationPref();

/* ===================== PERSIST HELPERS ===================== */
function saveActivities() { localStorage.setItem('activities', JSON.stringify(activities)); }
function saveFolders() { localStorage.setItem('folders', JSON.stringify(folders)); }
function saveSettings() { localStorage.setItem('settings', JSON.stringify(settings)); }
function setCurrentFolder(id) { currentFolderId = id; localStorage.setItem('currentFolderId', id); renderFolders(); renderActivities(); populateFolderSelect(); populateSettingsFolderSelects(); }

/* ===================== SERVICE START TIME ===================== */
const serviceStartInput = document.getElementById('service-start-time');
serviceStartInput.value = serviceStartTime;
serviceStartInput.onchange = () => { serviceStartTime = serviceStartInput.value; localStorage.setItem('serviceStartTime', serviceStartTime); };

/* ===================== PROJECTOR ===================== */
function openProjector() {
  if (!projectorWindow || projectorWindow.closed) {
    const mainScreenWidth = window.screen.availWidth;
    projectorWindow = window.open('projector.html', 'projectorWindow', 'width=600,height=400,left=' + (mainScreenWidth + 0) + ',top=200');
  } else projectorWindow.focus();
  setTimeout(() => updateProjector('background', selectedBackground), 700);
  setTimeout(() => updateProjector('theme', isDark ? 'dark' : 'light'), 800);
}

function showLogo() { isLogo = !isLogo; updateProjector(isLogo ? 'logo' : 'unlogo'); document.getElementById('logo-btn').style.backgroundColor = isLogo ? 'lightblue' : ''; }
function coverProjector() { isCovered = !isCovered; updateProjector(isCovered ? 'cover' : 'uncover'); document.getElementById('cover-btn').style.backgroundColor = isCovered ? 'lightgrey' : ''; }

// Robust clock override (plus smooth handling)
function toggleClock() {
  const now = new Date();
  const currentTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  isClockShown = !isClockShown;

  if (isClockShown) {
    updateProjector('clock-override', 'on');     // full-screen clock, hide activityPanel
    updateProjector('clock-tick', currentTime);  // immediate first render
    document.getElementById('clock-btn').style.backgroundColor = 'lightgrey';
    if (clockInterval) { clearInterval(clockInterval); }
    clockInterval = setInterval(() => {
      const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
      updateProjector('clock-tick', t);
    }, 1000);
  } else {
    if (clockInterval) { clearInterval(clockInterval); clockInterval = null; }
    document.getElementById('clock-btn').style.backgroundColor = '';
    updateProjector('clock-override', 'off');    // restore split view, show activityPanel
  }
}

/* ===================== ACTIVITY FORM ===================== */
document.getElementById('activity-form').onsubmit = function (e) { e.preventDefault(); addActivity(); };

function populateFolderSelect() {
  const sel = document.getElementById('activity-folder');
  sel.innerHTML = '';
  const sorted = [...folders].sort((a, b) => a.order - b.order);
  sorted.forEach(f => {
    const opt = document.createElement('option');
    opt.value = f.id; opt.textContent = `${f.icon || '📁'} ${f.name}${f.default ? ' (default)' : ''}`;
    if (f.id === (editIndex !== null ? activities[editIndex].folderId : currentFolderId)) opt.selected = true;
    sel.appendChild(opt);
  });
}
populateFolderSelect();

function addActivity() {
  const name = document.getElementById('activity-name').value.trim();
  const minutes = parseInt(document.getElementById('activity-minutes').value) || 0;
  const seconds = parseInt(document.getElementById('activity-seconds').value) || 0;
  const time = minutes * 60 + seconds;
  const start = document.getElementById('activity-start-time').value || null;
  const folderId = document.getElementById('activity-folder').value;
  if (!name || time <= 0) return alert('Enter valid name and duration.');

  let targetIndex = null;
  if (editIndex !== null) {
    const addButton = document.getElementById('add-button');
    if (addButton.textContent === 'Add Extra Time') {
      activities[editIndex].duration += time;
      if (editIndex === currentIndex) remainingSeconds += time;
      updateProjector('activity', activities[editIndex].name, remainingSeconds);
      addButton.textContent = 'Add';
    } else {
      const changedFolder = activities[editIndex].folderId !== folderId;
      activities[editIndex] = { ...activities[editIndex], name, duration: time, startTime: start, folderId };
      if (changedFolder) {
        const maxOrder = Math.max(-1, ...activities.filter(a => a.folderId === folderId).map(a => a.order ?? -1));
        activities[editIndex].order = maxOrder + 1;
      }
    }
    targetIndex = editIndex; editIndex = null; document.getElementById('add-button').textContent = 'Add';
  } else {
    const maxOrder = Math.max(-1, ...activities.filter(a => a.folderId === folderId).map(a => a.order ?? -1));
    activities.push({ name, duration: time, startTime: start, status: 'upcoming', folderId, order: maxOrder + 1 });
    targetIndex = activities.length - 1;
  }

  saveActivities(); renderActivities();
  setTimeout(() => { const items = document.querySelectorAll('#activities .activity'); if (items[targetIndex]) items[targetIndex].scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 100);

  // clear form
  document.getElementById('activity-name').value = '';
  document.getElementById('activity-minutes').value = '';
  document.getElementById('activity-seconds').value = '';
  document.getElementById('activity-start-time').value = '';
  populateFolderSelect();
}

function formatTime(sec) { const m = Math.floor(sec / 60).toString().padStart(2, '0'); const s = (sec % 60).toString().padStart(2, '0'); return `${m}:${s}`; }

function editActivity(index) {
  const a = activities[index];
  document.getElementById('activity-name').value = a.name;
  document.getElementById('activity-minutes').value = Math.floor(a.duration / 60);
  document.getElementById('activity-seconds').value = a.duration % 60;
  document.getElementById('activity-start-time').value = a.startTime || '';
  editIndex = index; populateFolderSelect();
  document.getElementById('add-button').textContent = 'Update';
  document.getElementById('activity-form').scrollIntoView({ behavior: 'smooth' });
  document.getElementById('activity-name').focus();
}
function addExtraTime(index) {
  const a = activities[index];
  document.getElementById('activity-name').value = a.name;
  document.getElementById('activity-minutes').value = '';
  document.getElementById('activity-seconds').value = '';
  document.getElementById('activity-start-time').value = a.startTime || '';
  editIndex = index; populateFolderSelect();
  document.getElementById('add-button').textContent = 'Add Extra Time';
  document.getElementById('activity-form').scrollIntoView({ behavior: 'smooth' });
  document.getElementById('activity-minutes').focus();
}

/* ===================== RENDER ACTIVITIES (order per folder + search + sort pref) ===================== */
const searchInput = document.getElementById('activity-search');
searchInput.addEventListener('input', renderActivities);

function sortActivitiesForFolder(list) {
  const mode = settings.defaultSort || 'custom';
  if (mode === 'alpha') return list.sort((a, b) => a.name.localeCompare(b.name));
  if (mode === 'alphaDesc') return list.sort((a, b) => b.name.localeCompare(a.name));
  return list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)); // custom
}

function renderActivities() {
  const container = document.getElementById('activities');
  container.innerHTML = '';

  const q = (searchInput.value || '').toLowerCase().trim();
  let list = activities
    .map((a, idx) => ({ ...a, _index: idx }))
    .filter(a => a.folderId === currentFolderId && (!q || a.name.toLowerCase().includes(q)));

  list = sortActivitiesForFolder(list);

  list.forEach((activityObj) => {
    const i = activityObj._index, activity = activities[i];
    const div = document.createElement('div');
    div.className = `activity card mb-2 p-3 ${activity.status === 'running' ? 'bg-light-running' : activity.status === 'finished' ? 'bg-light-finished' : 'bg-white'}`;
    div.dataset.index = i;

    const controls = (i === currentIndex && currentTimer)
      ? `<button onclick="pauseActivity()" class="btn btn-warning btn-sm">Pause</button>
       <button onclick="stopActivity()" class="btn btn-danger btn-sm">Stop</button>`
      : (i === currentIndex)
        ? `<button onclick="resumeActivity()" class="btn btn-info btn-sm">Resume</button>
         <button onclick="stopActivity()" class="btn btn-danger btn-sm">Stop</button>`
        : `<button onclick="startActivity(${i})" class="btn btn-purple btn-sm" ${currentIndex !== null ? 'disabled' : ''}>Start</button>`;

    div.innerHTML = `
    <div class="d-flex justify-content-between align-items-center">
      <div>
        <h5 class="mb-1">${activity.name}</h5>
        <div class="small">Status: <strong>${activity.status}</strong> • Start: ${activity.startTime || 'N/A'}</div>
        <span class="badge bg-dark text-white mt-1">${i === currentIndex ? formatTime(remainingSeconds) : formatTime(activity.duration)}</span>
      </div>
      <div class="d-flex gap-2">
        ${controls}
        ${activity.status === 'running' ? '' : `<button onclick="editActivity(${i})" class="btn btn-outline-purple btn-sm">Edit</button>`}
        <button onclick="addExtraTime(${i})" class="btn btn-outline-success btn-sm">Extra</button>
        <button onclick="deleteActivity(${i})" class="btn btn-outline-secondary btn-sm" ${i === currentIndex ? 'disabled' : ''}>Delete</button>
      </div>
    </div>`;
    container.appendChild(div);
  });

  // Sortable drag only when in "custom" sort and no search
  if (!q && (settings.defaultSort || 'custom') === 'custom' && list.length) {
    Sortable.create(container, {
      animation: settings.animations === false ? 0 : 150,
      onEnd: function (e) {
        const from = e.oldIndex, to = e.newIndex;
        const moving = list.splice(from, 1)[0];
        list.splice(to, 0, moving);
        list.forEach((item, idx) => { activities[item._index].order = idx; });
        saveActivities(); renderActivities();
      }
    });
  }
}

/* ===================== ACTIVITY CONTROLS ===================== */
function startActivity(index) {
  if (currentTimer || activities[index].status === 'running') return;
  activities.forEach((a, i) => a.status = (i === index ? 'running' : (a.status === 'finished' ? 'finished' : 'upcoming')));
  currentIndex = index; remainingSeconds = activities[index].duration;
  updateProjector('activity', activities[index].name, remainingSeconds);
  runTimer(); renderActivities();
}
function runTimer() {
  currentTimer = setInterval(() => {
    remainingSeconds--;
    updateProjector('activity', activities[currentIndex].name, remainingSeconds);
    renderActivities();
    if (remainingSeconds <= 0) stopActivity(true);
  }, 1000);
}
function pauseActivity() { clearInterval(currentTimer); currentTimer = null; updateProjector('pause'); renderActivities(); }
function resumeActivity() { if (currentTimer || currentIndex === null) return; runTimer(); updateProjector('resume', activities[currentIndex].name, remainingSeconds); }
function stopActivity(timeup = false) {
  clearInterval(currentTimer); currentTimer = null;
  if (currentIndex !== null) {
    if (timeup) { new Audio('https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg').play(); updateProjector('timeup', activities[currentIndex].name); }
    activities[currentIndex].status = 'finished'; currentIndex = null; renderActivities();
  }
}
function deleteActivity(index) {
  if (index === currentIndex) return alert("Stop activity first.");
  activities.splice(index, 1); saveActivities(); renderActivities();
}

/* ===================== POSTMESSAGE ===================== */
function updateProjector(type, name = '', duration = 0) {
  const payload = { type, name, duration };
  if (projectorWindow && !projectorWindow.closed) { projectorWindow.postMessage(payload, '*'); }
  if (preview && preview.contentWindow) { preview.contentWindow.postMessage(payload, '*'); }
}

/* ===================== BACKGROUNDS ===================== */
function loadBackgrounds() {
  fetch('/backgrounds')
    .then(res => res.json())
    .then(images => {
      const container = document.getElementById('bg-selection'); container.innerHTML = '';
      const none = document.createElement('div');
      none.textContent = 'No Background';
      none.className = 'bg-thumbnail border rounded p-2 d-flex align-items-center justify-content-center';
      none.style.backgroundColor = '#ccc'; none.style.minWidth = '80px';
      if (selectedBackground === '') none.classList.add('selected');
      none.onclick = () => { selectedBackground = ''; localStorage.setItem('bg', ''); updateProjector('background', ''); document.querySelectorAll('.bg-thumbnail').forEach(e => e.classList.remove('selected')); none.classList.add('selected'); };
      container.appendChild(none);

      images.forEach(img => {
        const el = document.createElement('img'); el.src = `backgrounds/${img}`; el.className = 'bg-thumbnail';
        if (`backgrounds/${img}` === selectedBackground) el.classList.add('selected');
        el.onclick = () => { selectedBackground = `backgrounds/${img}`; localStorage.setItem('bg', selectedBackground); updateProjector('background', selectedBackground); document.querySelectorAll('.bg-thumbnail').forEach(e => e.classList.remove('selected')); el.classList.add('selected'); };
        container.appendChild(el);
      });
    });
}

/* ===================== SCHEDULE ===================== */
function checkSchedule() {
  if (!serviceStartTime) return;
  const now = new Date();
  activities.forEach((a, i) => {
    if (a.startTime && a.status === 'upcoming') {
      const [h, m] = a.startTime.split(':').map(Number);
      const scheduled = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0);
      if (now >= scheduled && !currentTimer) startActivity(i);
    }
  });
}

/* ===================== FOLDERS UI (with drag order) ===================== */
function renderFolders() {
  const bar = document.getElementById('folders-bar'); bar.innerHTML = '';
  const sorted = [...folders].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  sorted.forEach(f => {
    const wrap = document.createElement('div');
    wrap.className = `folder-pill ${currentFolderId === f.id ? 'active' : ''}`;
    wrap.setAttribute('data-id', f.id);
    wrap.innerHTML = `
    <span class="folder-dot" style="background:${f.color || '#ddd'}"></span>
    <span class="folder-icon">${f.icon || '📁'}</span>
    <span class="folder-name">${f.name}</span>
    <span class="folder-actions ms-1">
      <button title="Rename" onclick="event.stopPropagation(); renameFolder('${f.id}')">✏️</button>
      ${f.default ? `<button disabled title="Default">🔒</button>` : `<button title="Delete" onclick="event.stopPropagation(); openReassignModal('${f.id}')">🗑️</button>`}
    </span>
  `;
    wrap.onclick = () => setCurrentFolder(f.id);
    bar.appendChild(wrap);
  });

  // Sortable on folders (except default)
  Sortable.create(bar, {
    animation: settings.animations === false ? 0 : 150,
    draggable: '.folder-pill',
    onMove: function (evt) {
      const id = evt.dragged.getAttribute('data-id');
      return id !== 'default';
    },
    onEnd: function () {
      const pills = [...bar.querySelectorAll('.folder-pill')];
      pills.forEach((el, idx) => {
        const id = el.getAttribute('data-id');
        const f = folders.find(x => x.id === id);
        if (f) { f.order = idx; }
      });
      const def = folders.find(f => f.id === 'default'); if (def) { def.order = 0; }
      folders.sort((a, b) => a.order - b.order).forEach((f, i) => { f.order = i; });
      saveFolders(); renderFolders(); populateSettingsFolderSelects();
    }
  });
}

function createFolder() {
  const name = (document.getElementById('new-folder-name').value || '').trim();
  const icon = (document.getElementById('new-folder-icon').value || '📁').trim();
  const color = document.getElementById('new-folder-color').value || '#355cff';
  if (!name) return;

  const id = 'f_' + Math.random().toString(36).slice(2, 9);
  const maxOrder = Math.max(...folders.map(f => f.order ?? 0), 0);
  folders.push({ id, name, icon, color, order: maxOrder + 1 });
  saveFolders();
  document.getElementById('new-folder-name').value = '';
  setCurrentFolder(id);
}

function renameFolder(id) {
  const f = folders.find(x => x.id === id); if (!f) return;
  const newName = prompt('Rename folder:', f.name); if (newName === null) return;
  const newIcon = prompt('Icon (emoji or 1–3 chars):', f.icon || '📁'); if (newIcon === null) return;
  const newColor = prompt('Hex color (e.g. #ff9900):', f.color || '#355cff'); if (newColor === null) return;
  f.name = (newName.trim() || f.name); f.icon = (newIcon.trim() || f.icon); f.color = (/^#([0-9a-f]{3}){1,2}$/i.test(newColor.trim()) ? newColor.trim() : f.color);
  saveFolders(); renderFolders(); populateFolderSelect(); populateSettingsFolderSelects();
}

// --- Delete with reassignment modal ---
function openReassignModal(id) {
  folderToDelete = id;
  const sel = document.getElementById('reassign-target');
  sel.innerHTML = '';
  folders.filter(f => f.id !== id).sort((a, b) => a.order - b.order).forEach(f => {
    const opt = document.createElement('option');
    opt.value = f.id; opt.textContent = `${f.icon || '📁'} ${f.name}`;
    sel.appendChild(opt);
  });
  const modal = document.getElementById('reassign-modal');
  modal.classList.add('show'); modal.setAttribute('aria-hidden', 'false');
}
function closeReassignModal() {
  const modal = document.getElementById('reassign-modal');
  modal.classList.remove('show'); modal.setAttribute('aria-hidden', 'true');
  folderToDelete = null;
}
function confirmReassign() {
  if (!folderToDelete) return;
  const target = document.getElementById('reassign-target').value;
  const maxOrder = Math.max(-1, ...activities.filter(a => a.folderId === target).map(a => a.order ?? -1));
  let cursor = maxOrder + 1;
  activities.forEach(a => {
    if (a.folderId === folderToDelete) { a.folderId = target; a.order = cursor++; }
  });
  folders = folders.filter(f => f.id !== folderToDelete);
  saveActivities(); saveFolders();
  const next = (currentFolderId === folderToDelete) ? target : currentFolderId;
  closeReassignModal();
  setCurrentFolder(next);
}

/* ===================== GLOBAL SETTINGS (drawer) ===================== */
const drawer = document.getElementById('settings-drawer');
const btnOpen = document.getElementById('open-settings');
const btnClose = document.getElementById('close-settings');
const setDark = document.getElementById('set-darkmode');
const setAnims = document.getElementById('set-animations');
const setDefaultFolder = document.getElementById('set-default-folder');
const setDefaultSort = document.getElementById('set-default-sort');
const foldersManage = document.getElementById('folders-manage');
const saveFolderPrefs = document.getElementById('save-folder-prefs');

function populateSettingsFolderSelects() {
  // default folder dropdown
  setDefaultFolder.innerHTML = '';
  const sorted = [...folders].sort((a, b) => a.order - b.order);
  sorted.forEach(f => {
    const opt = document.createElement('option');
    opt.value = f.id; opt.textContent = `${f.icon || '📁'} ${f.name}`;
    setDefaultFolder.appendChild(opt);
  });
  setDefaultFolder.value = settings.defaultFolderId || currentFolderId || 'default';

  // editable list
  foldersManage.innerHTML = '';
  sorted.forEach(f => {
    const row = document.createElement('div');
    row.className = 'd-flex align-items-center gap-2 mb-2';
    row.innerHTML = `
    <span style="width:1.1rem;height:1.1rem;border-radius:50%;background:${f.color || '#ddd'};display:inline-block;border:1px solid rgba(0,0,0,.15)"></span>
    <strong style="min-width:120px">${f.name}${f.default ? ' (default)' : ''}</strong>
    <input data-fid="${f.id}" class="form-control form-control-sm" style="width:5rem" value="${f.icon || '📁'}" title="Icon"/>
    <input data-fid="${f.id}" type="color" class="form-control form-control-sm" style="width:3rem;padding:.2rem" value="${f.color || '#355cff'}" title="Color"/>
  `;
    foldersManage.appendChild(row);
  });
}

btnOpen.addEventListener('click', () => {
  setDark.checked = !!isDark;
  setAnims.checked = settings.animations !== false;
  setDefaultSort.value = settings.defaultSort || 'custom';
  populateSettingsFolderSelects();
  drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false');
});
btnClose.addEventListener('click', () => {
  drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true');
});

saveFolderPrefs.addEventListener('click', () => {
  // read icon + color inputs
  const iconInputs = foldersManage.querySelectorAll('input[type="text"], input:not([type="text"])[data-fid]');
  const iconFields = foldersManage.querySelectorAll('input[type="text"][data-fid]');
  const colorFields = foldersManage.querySelectorAll('input[type="color"][data-fid]');

  iconFields.forEach(inp => {
    const id = inp.getAttribute('data-fid');
    const f = folders.find(x => x.id === id);
    if (f) f.icon = (inp.value || '📁').trim();
  });
  colorFields.forEach(inp => {
    const id = inp.getAttribute('data-fid');
    const f = folders.find(x => x.id === id);
    if (f) f.color = inp.value || f.color;
  });

  // global settings
  isDark = !!setDark.checked;
  settings.darkMode = isDark;
  settings.animations = !!setAnims.checked;
  settings.defaultFolderId = setDefaultFolder.value || 'default';
  settings.defaultSort = setDefaultSort.value || 'custom';

  saveFolders(); saveSettings();
  applyTheme(); applyAnimationPref();
  setCurrentFolder(settings.defaultFolderId);
  updateProjector('theme', isDark ? 'dark' : 'light');

  drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true');
});

/* ===================== INIT ===================== */
const serviceStartTimeFromSettings = settings.defaultFolderId ? settings.defaultFolderId : null; // (placeholder if you later add more defaults)
loadBackgrounds();
if (!folders.find(f => f.id === currentFolderId)) currentFolderId = 'default';
renderFolders();
renderActivities();
populateFolderSelect();
populateSettingsFolderSelects();
// apply default folder/sort on first load
if (settings.defaultFolderId && settings.defaultFolderId !== currentFolderId) setCurrentFolder(settings.defaultFolderId);
if (settings.defaultSort && settings.defaultSort !== 'custom') renderActivities();

=======
/* ===================== STATE ===================== */
let projectorWindow = null;
let activities = JSON.parse(localStorage.getItem('activities') || '[]'); // {name,duration,startTime,status,folderId,order}
let folders = JSON.parse(localStorage.getItem('folders') || '[]');       // {id,name,color,icon,default,order}
let settings = JSON.parse(localStorage.getItem('settings') || '{}');     // {darkMode, defaultFolderId, defaultSort, animations}
let currentTimer = null, currentIndex = null, remainingSeconds = 0;
let isDark = (settings.darkMode !== undefined) ? settings.darkMode : (localStorage.getItem('theme') === 'dark');
let selectedBackground = localStorage.getItem('bg') || '';
let serviceStartTime = localStorage.getItem('serviceStartTime') || '';
let editIndex = null, isCovered = false, isLogo = false, isClockShown = false, clockInterval = null;
let preview = document.getElementById('projector-preview');
let currentFolderId = localStorage.getItem('currentFolderId') || settings.defaultFolderId || 'default';
let folderToDelete = null;

/* ===================== DEFAULT FOLDER & ORDER BOOTSTRAP ===================== */
function ensureDefaultFolder() {
  if (!folders.some(f => f.id === 'default')) {
    folders.unshift({ id: 'default', name: 'General', color: '#5e72e4', icon: '⭐', default: true, order: 0 });
    saveFolders();
  }
  folders.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).forEach((f, i) => { f.order = i; });
  saveFolders();
}
function ensureActivityOrders() {
  activities.forEach(a => { if (!a.folderId) a.folderId = 'default'; });
  const byFolder = {};
  activities.forEach((a) => { (byFolder[a.folderId] = byFolder[a.folderId] || []).push(a); });
  Object.keys(byFolder).forEach(fid => {
    byFolder[fid]
      .sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER))
      .forEach((a, idx) => { if (a.order == null || isNaN(a.order)) a.order = idx; });
  });
  saveActivities();
}
ensureDefaultFolder();
ensureActivityOrders();

/* ===================== THEME / SETTINGS ===================== */
const body = document.body;
function applyTheme() {
  body.classList.toggle('theme-light', !isDark);
  body.classList.toggle('theme-dark', isDark);
}
function toggleTheme() {
  isDark = !isDark;
  settings.darkMode = isDark;
  localStorage.setItem('settings', JSON.stringify(settings));
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  applyTheme();
  updateProjector('theme', isDark ? 'dark' : 'light');
}
function applyAnimationPref() {
  const root = document.documentElement;
  root.style.setProperty('--anim-speed', settings.animations === false ? '0s' : '.4s');
}
applyTheme();
if (settings.animations === undefined) settings.animations = true;
applyAnimationPref();

/* ===================== PERSIST HELPERS ===================== */
function saveActivities() { localStorage.setItem('activities', JSON.stringify(activities)); }
function saveFolders() { localStorage.setItem('folders', JSON.stringify(folders)); }
function saveSettings() { localStorage.setItem('settings', JSON.stringify(settings)); }
function setCurrentFolder(id) { currentFolderId = id; localStorage.setItem('currentFolderId', id); renderFolders(); renderActivities(); populateFolderSelect(); populateSettingsFolderSelects(); }

/* ===================== SERVICE START TIME ===================== */
const serviceStartInput = document.getElementById('service-start-time');
serviceStartInput.value = serviceStartTime;
serviceStartInput.onchange = () => { serviceStartTime = serviceStartInput.value; localStorage.setItem('serviceStartTime', serviceStartTime); };

/* ===================== PROJECTOR ===================== */
function openProjector() {
  if (!projectorWindow || projectorWindow.closed) {
    projectorWindow = window.open('projector.html', 'projectorWindow', 'width=800,height=600');
  } else projectorWindow.focus();
  setTimeout(() => updateProjector('background', selectedBackground), 700);
  setTimeout(() => updateProjector('theme', isDark ? 'dark' : 'light'), 800);
}

function showLogo() { isLogo = !isLogo; updateProjector(isLogo ? 'logo' : 'unlogo'); document.getElementById('logo-btn').style.backgroundColor = isLogo ? 'lightblue' : ''; }
function coverProjector() { isCovered = !isCovered; updateProjector(isCovered ? 'cover' : 'uncover'); document.getElementById('cover-btn').style.backgroundColor = isCovered ? 'lightgrey' : ''; }

// Robust clock override (plus smooth handling)
function toggleClock() {
  const now = new Date();
  const currentTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  isClockShown = !isClockShown;

  if (isClockShown) {
    updateProjector('clock-override', 'on');     // full-screen clock, hide activityPanel
    updateProjector('clock-tick', currentTime);  // immediate first render
    document.getElementById('clock-btn').style.backgroundColor = 'lightgrey';
    if (clockInterval) { clearInterval(clockInterval); }
    clockInterval = setInterval(() => {
      const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
      updateProjector('clock-tick', t);
    }, 1000);
  } else {
    if (clockInterval) { clearInterval(clockInterval); clockInterval = null; }
    document.getElementById('clock-btn').style.backgroundColor = '';
    updateProjector('clock-override', 'off');    // restore split view, show activityPanel
  }
}

/* ===================== ACTIVITY FORM ===================== */
document.getElementById('activity-form').onsubmit = function (e) { e.preventDefault(); addActivity(); };

function populateFolderSelect() {
  const sel = document.getElementById('activity-folder');
  sel.innerHTML = '';
  const sorted = [...folders].sort((a, b) => a.order - b.order);
  sorted.forEach(f => {
    const opt = document.createElement('option');
    opt.value = f.id; opt.textContent = `${f.icon || '📁'} ${f.name}${f.default ? ' (default)' : ''}`;
    if (f.id === (editIndex !== null ? activities[editIndex].folderId : currentFolderId)) opt.selected = true;
    sel.appendChild(opt);
  });
}
populateFolderSelect();

function addActivity() {
  const name = document.getElementById('activity-name').value.trim();
  const minutes = parseInt(document.getElementById('activity-minutes').value) || 0;
  const seconds = parseInt(document.getElementById('activity-seconds').value) || 0;
  const time = minutes * 60 + seconds;
  const start = document.getElementById('activity-start-time').value || null;
  const folderId = document.getElementById('activity-folder').value;
  if (!name || time <= 0) return alert('Enter valid name and duration.');

  let targetIndex = null;
  if (editIndex !== null) {
    const addButton = document.getElementById('add-button');
    if (addButton.textContent === 'Add Extra Time') {
      activities[editIndex].duration += time;
      if (editIndex === currentIndex) remainingSeconds += time;
      updateProjector('activity', activities[editIndex].name, remainingSeconds);
      addButton.textContent = 'Add';
    } else {
      const changedFolder = activities[editIndex].folderId !== folderId;
      activities[editIndex] = { ...activities[editIndex], name, duration: time, startTime: start, folderId };
      if (changedFolder) {
        const maxOrder = Math.max(-1, ...activities.filter(a => a.folderId === folderId).map(a => a.order ?? -1));
        activities[editIndex].order = maxOrder + 1;
      }
    }
    targetIndex = editIndex; editIndex = null; document.getElementById('add-button').textContent = 'Add';
  } else {
    const maxOrder = Math.max(-1, ...activities.filter(a => a.folderId === folderId).map(a => a.order ?? -1));
    activities.push({ name, duration: time, startTime: start, status: 'upcoming', folderId, order: maxOrder + 1 });
    targetIndex = activities.length - 1;
  }

  saveActivities(); renderActivities();
  setTimeout(() => { const items = document.querySelectorAll('#activities .activity'); if (items[targetIndex]) items[targetIndex].scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 100);

  // clear form
  document.getElementById('activity-name').value = '';
  document.getElementById('activity-minutes').value = '';
  document.getElementById('activity-seconds').value = '';
  document.getElementById('activity-start-time').value = '';
  populateFolderSelect();
}

function formatTime(sec) { const m = Math.floor(sec / 60).toString().padStart(2, '0'); const s = (sec % 60).toString().padStart(2, '0'); return `${m}:${s}`; }

function editActivity(index) {
  const a = activities[index];
  document.getElementById('activity-name').value = a.name;
  document.getElementById('activity-minutes').value = Math.floor(a.duration / 60);
  document.getElementById('activity-seconds').value = a.duration % 60;
  document.getElementById('activity-start-time').value = a.startTime || '';
  editIndex = index; populateFolderSelect();
  document.getElementById('add-button').textContent = 'Update';
  document.getElementById('activity-form').scrollIntoView({ behavior: 'smooth' });
  document.getElementById('activity-name').focus();
}
function addExtraTime(index) {
  const a = activities[index];
  document.getElementById('activity-name').value = a.name;
  document.getElementById('activity-minutes').value = '';
  document.getElementById('activity-seconds').value = '';
  document.getElementById('activity-start-time').value = a.startTime || '';
  editIndex = index; populateFolderSelect();
  document.getElementById('add-button').textContent = 'Add Extra Time';
  document.getElementById('activity-form').scrollIntoView({ behavior: 'smooth' });
  document.getElementById('activity-minutes').focus();
}

/* ===================== RENDER ACTIVITIES (order per folder + search + sort pref) ===================== */
const searchInput = document.getElementById('activity-search');
searchInput.addEventListener('input', renderActivities);

function sortActivitiesForFolder(list) {
  const mode = settings.defaultSort || 'custom';
  if (mode === 'alpha') return list.sort((a, b) => a.name.localeCompare(b.name));
  if (mode === 'alphaDesc') return list.sort((a, b) => b.name.localeCompare(a.name));
  return list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)); // custom
}

function renderActivities() {
  const container = document.getElementById('activities');
  container.innerHTML = '';

  const q = (searchInput.value || '').toLowerCase().trim();
  let list = activities
    .map((a, idx) => ({ ...a, _index: idx }))
    .filter(a => a.folderId === currentFolderId && (!q || a.name.toLowerCase().includes(q)));

  list = sortActivitiesForFolder(list);

  list.forEach((activityObj) => {
    const i = activityObj._index, activity = activities[i];
    const div = document.createElement('div');
    div.className = `activity card mb-2 p-3 ${activity.status === 'running' ? 'bg-light-running' : activity.status === 'finished' ? 'bg-light-finished' : 'bg-white'}`;
    div.dataset.index = i;

    const controls = (i === currentIndex && currentTimer)
      ? `<button onclick="pauseActivity()" class="btn btn-warning btn-sm">Pause</button>
       <button onclick="stopActivity()" class="btn btn-danger btn-sm">Stop</button>`
      : (i === currentIndex)
        ? `<button onclick="resumeActivity()" class="btn btn-info btn-sm">Resume</button>
         <button onclick="stopActivity()" class="btn btn-danger btn-sm">Stop</button>`
        : `<button onclick="startActivity(${i})" class="btn btn-success btn-sm" ${currentIndex !== null ? 'disabled' : ''}>Start</button>`;

    div.innerHTML = `
    <div class="d-flex justify-content-between align-items-center">
      <div>
        <h5 class="mb-1">${activity.name}</h5>
        <div class="small">Status: <strong>${activity.status}</strong> • Start: ${activity.startTime || 'N/A'}</div>
        <span class="badge bg-dark text-white mt-1">${i === currentIndex ? formatTime(remainingSeconds) : formatTime(activity.duration)}</span>
      </div>
      <div class="d-flex gap-2">
        ${controls}
        ${activity.status === 'running' ? '' : `<button onclick="editActivity(${i})" class="btn btn-outline-primary btn-sm">Edit</button>`}
        <button onclick="addExtraTime(${i})" class="btn btn-outline-success btn-sm">Extra</button>
        <button onclick="deleteActivity(${i})" class="btn btn-outline-secondary btn-sm" ${i === currentIndex ? 'disabled' : ''}>Delete</button>
      </div>
    </div>`;
    container.appendChild(div);
  });

  // Sortable drag only when in "custom" sort and no search
  if (!q && (settings.defaultSort || 'custom') === 'custom' && list.length) {
    Sortable.create(container, {
      animation: settings.animations === false ? 0 : 150,
      onEnd: function (e) {
        const from = e.oldIndex, to = e.newIndex;
        const moving = list.splice(from, 1)[0];
        list.splice(to, 0, moving);
        list.forEach((item, idx) => { activities[item._index].order = idx; });
        saveActivities(); renderActivities();
      }
    });
  }
}

/* ===================== ACTIVITY CONTROLS ===================== */
function startActivity(index) {
  if (currentTimer || activities[index].status === 'running') return;
  activities.forEach((a, i) => a.status = (i === index ? 'running' : (a.status === 'finished' ? 'finished' : 'upcoming')));
  currentIndex = index; remainingSeconds = activities[index].duration;
  updateProjector('activity', activities[index].name, remainingSeconds);
  runTimer(); renderActivities();
}
function runTimer() {
  currentTimer = setInterval(() => {
    remainingSeconds--;
    updateProjector('activity', activities[currentIndex].name, remainingSeconds);
    renderActivities();
    if (remainingSeconds <= 0) stopActivity(true);
  }, 1000);
}
function pauseActivity() { clearInterval(currentTimer); currentTimer = null; updateProjector('pause'); renderActivities(); }
function resumeActivity() { if (currentTimer || currentIndex === null) return; runTimer(); updateProjector('resume', activities[currentIndex].name, remainingSeconds); }
function stopActivity(timeup = false) {
  clearInterval(currentTimer); currentTimer = null;
  if (currentIndex !== null) {
    if (timeup) { new Audio('https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg').play(); updateProjector('timeup', activities[currentIndex].name); }
    activities[currentIndex].status = 'finished'; currentIndex = null; renderActivities();
  }
}
function deleteActivity(index) {
  if (index === currentIndex) return alert("Stop activity first.");
  activities.splice(index, 1); saveActivities(); renderActivities();
}

/* ===================== POSTMESSAGE ===================== */
function updateProjector(type, name = '', duration = 0) {
  const payload = { type, name, duration };
  if (projectorWindow && !projectorWindow.closed) { projectorWindow.postMessage(payload, '*'); }
  if (preview && preview.contentWindow) { preview.contentWindow.postMessage(payload, '*'); }
}

/* ===================== BACKGROUNDS ===================== */
function loadBackgrounds() {
  fetch('/backgrounds')
    .then(res => res.json())
    .then(images => {
      const container = document.getElementById('bg-selection'); container.innerHTML = '';
      const none = document.createElement('div');
      none.textContent = 'No Background';
      none.className = 'bg-thumbnail border rounded p-2 d-flex align-items-center justify-content-center';
      none.style.backgroundColor = '#ccc'; none.style.minWidth = '80px';
      if (selectedBackground === '') none.classList.add('selected');
      none.onclick = () => { selectedBackground = ''; localStorage.setItem('bg', ''); updateProjector('background', ''); document.querySelectorAll('.bg-thumbnail').forEach(e => e.classList.remove('selected')); none.classList.add('selected'); };
      container.appendChild(none);

      images.forEach(img => {
        const el = document.createElement('img'); el.src = `backgrounds/${img}`; el.className = 'bg-thumbnail';
        if (`backgrounds/${img}` === selectedBackground) el.classList.add('selected');
        el.onclick = () => { selectedBackground = `backgrounds/${img}`; localStorage.setItem('bg', selectedBackground); updateProjector('background', selectedBackground); document.querySelectorAll('.bg-thumbnail').forEach(e => e.classList.remove('selected')); el.classList.add('selected'); };
        container.appendChild(el);
      });
    });
}

/* ===================== SCHEDULE ===================== */
function checkSchedule() {
  if (!serviceStartTime) return;
  const now = new Date();
  activities.forEach((a, i) => {
    if (a.startTime && a.status === 'upcoming') {
      const [h, m] = a.startTime.split(':').map(Number);
      const scheduled = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0);
      if (now >= scheduled && !currentTimer) startActivity(i);
    }
  });
}

/* ===================== FOLDERS UI (with drag order) ===================== */
function renderFolders() {
  const bar = document.getElementById('folders-bar'); bar.innerHTML = '';
  const sorted = [...folders].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  sorted.forEach(f => {
    const wrap = document.createElement('div');
    wrap.className = `folder-pill ${currentFolderId === f.id ? 'active' : ''}`;
    wrap.setAttribute('data-id', f.id);
    wrap.innerHTML = `
    <span class="folder-dot" style="background:${f.color || '#ddd'}"></span>
    <span class="folder-icon">${f.icon || '📁'}</span>
    <span class="folder-name">${f.name}</span>
    <span class="folder-actions ms-1">
      <button title="Rename" onclick="event.stopPropagation(); renameFolder('${f.id}')">✏️</button>
      ${f.default ? `<button disabled title="Default">🔒</button>` : `<button title="Delete" onclick="event.stopPropagation(); openReassignModal('${f.id}')">🗑️</button>`}
    </span>
  `;
    wrap.onclick = () => setCurrentFolder(f.id);
    bar.appendChild(wrap);
  });

  // Sortable on folders (except default)
  Sortable.create(bar, {
    animation: settings.animations === false ? 0 : 150,
    draggable: '.folder-pill',
    onMove: function (evt) {
      const id = evt.dragged.getAttribute('data-id');
      return id !== 'default';
    },
    onEnd: function () {
      const pills = [...bar.querySelectorAll('.folder-pill')];
      pills.forEach((el, idx) => {
        const id = el.getAttribute('data-id');
        const f = folders.find(x => x.id === id);
        if (f) { f.order = idx; }
      });
      const def = folders.find(f => f.id === 'default'); if (def) { def.order = 0; }
      folders.sort((a, b) => a.order - b.order).forEach((f, i) => { f.order = i; });
      saveFolders(); renderFolders(); populateSettingsFolderSelects();
    }
  });
}

function createFolder() {
  const name = (document.getElementById('new-folder-name').value || '').trim();
  const icon = (document.getElementById('new-folder-icon').value || '📁').trim();
  const color = document.getElementById('new-folder-color').value || '#355cff';
  if (!name) return;

  const id = 'f_' + Math.random().toString(36).slice(2, 9);
  const maxOrder = Math.max(...folders.map(f => f.order ?? 0), 0);
  folders.push({ id, name, icon, color, order: maxOrder + 1 });
  saveFolders();
  document.getElementById('new-folder-name').value = '';
  setCurrentFolder(id);
}

function renameFolder(id) {
  const f = folders.find(x => x.id === id); if (!f) return;
  const newName = prompt('Rename folder:', f.name); if (newName === null) return;
  const newIcon = prompt('Icon (emoji or 1–3 chars):', f.icon || '📁'); if (newIcon === null) return;
  const newColor = prompt('Hex color (e.g. #ff9900):', f.color || '#355cff'); if (newColor === null) return;
  f.name = (newName.trim() || f.name); f.icon = (newIcon.trim() || f.icon); f.color = (/^#([0-9a-f]{3}){1,2}$/i.test(newColor.trim()) ? newColor.trim() : f.color);
  saveFolders(); renderFolders(); populateFolderSelect(); populateSettingsFolderSelects();
}

// --- Delete with reassignment modal ---
function openReassignModal(id) {
  folderToDelete = id;
  const sel = document.getElementById('reassign-target');
  sel.innerHTML = '';
  folders.filter(f => f.id !== id).sort((a, b) => a.order - b.order).forEach(f => {
    const opt = document.createElement('option');
    opt.value = f.id; opt.textContent = `${f.icon || '📁'} ${f.name}`;
    sel.appendChild(opt);
  });
  const modal = document.getElementById('reassign-modal');
  modal.classList.add('show'); modal.setAttribute('aria-hidden', 'false');
}
function closeReassignModal() {
  const modal = document.getElementById('reassign-modal');
  modal.classList.remove('show'); modal.setAttribute('aria-hidden', 'true');
  folderToDelete = null;
}
function confirmReassign() {
  if (!folderToDelete) return;
  const target = document.getElementById('reassign-target').value;
  const maxOrder = Math.max(-1, ...activities.filter(a => a.folderId === target).map(a => a.order ?? -1));
  let cursor = maxOrder + 1;
  activities.forEach(a => {
    if (a.folderId === folderToDelete) { a.folderId = target; a.order = cursor++; }
  });
  folders = folders.filter(f => f.id !== folderToDelete);
  saveActivities(); saveFolders();
  const next = (currentFolderId === folderToDelete) ? target : currentFolderId;
  closeReassignModal();
  setCurrentFolder(next);
}

/* ===================== GLOBAL SETTINGS (drawer) ===================== */
const drawer = document.getElementById('settings-drawer');
const btnOpen = document.getElementById('open-settings');
const btnClose = document.getElementById('close-settings');
const setDark = document.getElementById('set-darkmode');
const setAnims = document.getElementById('set-animations');
const setDefaultFolder = document.getElementById('set-default-folder');
const setDefaultSort = document.getElementById('set-default-sort');
const foldersManage = document.getElementById('folders-manage');
const saveFolderPrefs = document.getElementById('save-folder-prefs');

function populateSettingsFolderSelects() {
  // default folder dropdown
  setDefaultFolder.innerHTML = '';
  const sorted = [...folders].sort((a, b) => a.order - b.order);
  sorted.forEach(f => {
    const opt = document.createElement('option');
    opt.value = f.id; opt.textContent = `${f.icon || '📁'} ${f.name}`;
    setDefaultFolder.appendChild(opt);
  });
  setDefaultFolder.value = settings.defaultFolderId || currentFolderId || 'default';

  // editable list
  foldersManage.innerHTML = '';
  sorted.forEach(f => {
    const row = document.createElement('div');
    row.className = 'd-flex align-items-center gap-2 mb-2';
    row.innerHTML = `
    <span style="width:1.1rem;height:1.1rem;border-radius:50%;background:${f.color || '#ddd'};display:inline-block;border:1px solid rgba(0,0,0,.15)"></span>
    <strong style="min-width:120px">${f.name}${f.default ? ' (default)' : ''}</strong>
    <input data-fid="${f.id}" class="form-control form-control-sm" style="width:5rem" value="${f.icon || '📁'}" title="Icon"/>
    <input data-fid="${f.id}" type="color" class="form-control form-control-sm" style="width:3rem;padding:.2rem" value="${f.color || '#355cff'}" title="Color"/>
  `;
    foldersManage.appendChild(row);
  });
}

btnOpen.addEventListener('click', () => {
  setDark.checked = !!isDark;
  setAnims.checked = settings.animations !== false;
  setDefaultSort.value = settings.defaultSort || 'custom';
  populateSettingsFolderSelects();
  drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false');
});
btnClose.addEventListener('click', () => {
  drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true');
});

saveFolderPrefs.addEventListener('click', () => {
  // read icon + color inputs
  const iconInputs = foldersManage.querySelectorAll('input[type="text"], input:not([type="text"])[data-fid]');
  const iconFields = foldersManage.querySelectorAll('input[type="text"][data-fid]');
  const colorFields = foldersManage.querySelectorAll('input[type="color"][data-fid]');

  iconFields.forEach(inp => {
    const id = inp.getAttribute('data-fid');
    const f = folders.find(x => x.id === id);
    if (f) f.icon = (inp.value || '📁').trim();
  });
  colorFields.forEach(inp => {
    const id = inp.getAttribute('data-fid');
    const f = folders.find(x => x.id === id);
    if (f) f.color = inp.value || f.color;
  });

  // global settings
  isDark = !!setDark.checked;
  settings.darkMode = isDark;
  settings.animations = !!setAnims.checked;
  settings.defaultFolderId = setDefaultFolder.value || 'default';
  settings.defaultSort = setDefaultSort.value || 'custom';

  saveFolders(); saveSettings();
  applyTheme(); applyAnimationPref();
  setCurrentFolder(settings.defaultFolderId);
  updateProjector('theme', isDark ? 'dark' : 'light');

  drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true');
});

/* ===================== INIT ===================== */
const serviceStartTimeFromSettings = settings.defaultFolderId ? settings.defaultFolderId : null; // (placeholder if you later add more defaults)
loadBackgrounds();
if (!folders.find(f => f.id === currentFolderId)) currentFolderId = 'default';
renderFolders();
renderActivities();
populateFolderSelect();
populateSettingsFolderSelects();
// apply default folder/sort on first load
if (settings.defaultFolderId && settings.defaultFolderId !== currentFolderId) setCurrentFolder(settings.defaultFolderId);
if (settings.defaultSort && settings.defaultSort !== 'custom') renderActivities();

>>>>>>> efe036b (Add new codes plus updates)
setInterval(checkSchedule, 10000);
let currentTasks = [];
let activeFilter = null;
let activeViewFilter = 'all'; // 'all' or 'high'
let activeTab = 'timeline'; // 'timeline' or 'calendar'
let currentWeekOffset = 0;
let completedTasks = JSON.parse(localStorage.getItem('completedTasks') || '[]');
let activeReminders = JSON.parse(localStorage.getItem('activeReminders') || '{}');
let searchQuery = "";

const SAMPLES = [
    "Need to finish my data structures assignment due tomorrow at 4 PM. My dad wants me to review an LIC life insurance policy by Friday. Going to the college gym tonight for leg day (gotta hit that 70kg goal). Also it's my friend's birthday today and I need a gift! Plus study for digital logic K-maps on Thursday.",
    "I am completely overwhelmed today. By 2 PM I absolutely must present the marketing roadmap slides to the leadership team. Before that, I need to pick up organic eggs, milk, and whole wheat bread from Trader Joe's. I also promised Sarah I'd send over the Q3 budget spreadsheet draft by 5 PM today. And John's birthday party is tonight at 8 PM - need to find the gift cards we bought him.",
    "Major deadline week! Submit the physics lab report by midnight, email Professor Henderson about the chemistry project extension ASAP. Need to schedule a dentist appointment, buy groceries (chicken breast, spinach, sweet potatoes), and run 5k tonight. Oh, and call mom for her anniversary at 6 PM!"
];
let sampleIndex = 0;

function toggleDrawer(open) {
    const drawer = document.getElementById('agentDrawer');
    if (open) {
        drawer.classList.remove('translate-x-full');
    } else {
        drawer.classList.add('translate-x-full');
    }
}

function loadSample(source) {
    const input = source === 'landing' ? document.getElementById('landingInput') : document.getElementById('brainDumpInput');
    if (!input) return;
    input.value = SAMPLES[sampleIndex];
    sampleIndex = (sampleIndex + 1) % SAMPLES.length;
    input.focus();
}

function showNotificationToast(title, message, isError = false) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `rounded-2xl p-4 flex flex-col gap-1.5 min-w-[280px] border-l-4 transition-all duration-300 transform translate-x-12 opacity-0 pointer-events-auto glass-panel-heavy ${isError ? 'border-l-red-500' : 'border-l-blue-500'}`;
    toast.innerHTML = `
        <div class="text-left">
            <span class="text-[9px] font-bold ${isError ? 'text-red-500' : 'text-blue-500'} uppercase tracking-wider">${isError ? '⚠️ Error' : 'ℹ️ Notification'}</span>
            <h4 class="text-xs font-bold text-gray-900 leading-snug mt-0.5">${title}</h4>
            <p class="text-[11px] text-gray-500 mt-0.5 leading-normal">${message}</p>
        </div>
    `;
    
    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.remove('translate-x-12', 'opacity-0');
    }, 100);
    
    // Auto-dismiss after 5s
    setTimeout(() => {
        toast.classList.add('translate-x-12', 'opacity-0');
        setTimeout(() => { toast.remove(); }, 400);
    }, 5000);
}

function copyDraft() {
    const draftText = document.getElementById('drawerDraft');
    if (!draftText) return;
    
    // Modern clipboard API with execCommand fallback
    navigator.clipboard.writeText(draftText.value)
        .then(() => {
            showNotificationToast('Clipboard Copy', 'Plan draft successfully copied to clipboard!');
        })
        .catch(() => {
            draftText.select();
            document.execCommand('copy');
            showNotificationToast('Clipboard Copy', 'Plan draft successfully copied to clipboard!');
        });
}

function setFilter(category) {
    if (activeFilter === category) {
        activeFilter = null;
    } else {
        activeFilter = category;
    }
    updateFilterUI();
    renderTasks();
}

function updateFilterUI() {
    const categories = ['Academic', 'Fitness', 'Personal'];
    categories.forEach(cat => {
        const el = document.getElementById(`filter-${cat.toLowerCase()}`);
        if (!el) return;
        if (activeFilter === cat) {
            el.className = "bg-gray-150/80 px-4 py-3 rounded-2xl border-2 border-gray-900 min-w-[160px] cursor-pointer transition glass-panel-heavy";
        } else {
            el.className = "px-4 py-3 rounded-2xl border border-gray-200/50 min-w-[160px] cursor-pointer hover:shadow-md transition glass-panel";
        }
    });
}

function updateFilterCounts() {
    const categories = ['Academic', 'Fitness', 'Personal'];
    categories.forEach(cat => {
        const countEl = document.getElementById(`count-${cat.toLowerCase()}`);
        if (!countEl) return;
        const count = currentTasks.filter(t => {
            const taskCat = (t.category || "General").trim().replace(/[^a-zA-Z0-9\s-]/g, '').trim().toLowerCase();
            return taskCat === cat.toLowerCase() && !completedTasks.includes(t.id);
        }).length;
        
        let label = "Assignments, Quizzes";
        if (cat === 'Fitness') label = "Workouts, Goals";
        if (cat === 'Personal') label = "Errands, Family";
        
        countEl.innerHTML = `<span class="font-bold text-gray-900">${count}</span> ${count === 1 ? 'Task' : 'Tasks'} • <span class="text-gray-400 text-xs">${label}</span>`;
    });
}

function setViewFilter(view) {
    activeViewFilter = view;
    
    // If we are currently on the add-task greeting tab, switch back to timeline
    if (activeTab === 'add-task') {
        activeTab = 'timeline';
    }
    
    // Sync DOM display
    const landingCont = document.getElementById('landingView');
    const filtersCont = document.getElementById('filterPillsContainer');
    const timelineCont = document.getElementById('timelineContainer');
    const calendarCont = document.getElementById('calendarContainer');
    const bottomBar = document.getElementById('dashboardInputBar');
    
    if (landingCont && filtersCont && timelineCont && calendarCont && bottomBar) {
        landingCont.classList.add('hidden');
        filtersCont.classList.remove('hidden');
        bottomBar.classList.remove('hidden');
        
        if (activeTab === 'calendar') {
            calendarCont.classList.remove('hidden');
            timelineCont.classList.add('hidden');
        } else {
            timelineCont.classList.remove('hidden');
            calendarCont.classList.add('hidden');
        }
    }
    
    // Update navigation styles
    const allBtn = document.getElementById('view-all');
    const highBtn = document.getElementById('view-high');
    
    if (!allBtn || !highBtn) return;
    
    if (view === 'high') {
        allBtn.className = "w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-xl text-sm font-medium text-gray-600 cursor-pointer transition text-left focus:outline-none";
        highBtn.className = "w-full flex items-center gap-3 px-3 py-2 bg-gray-100 rounded-xl text-sm font-medium text-gray-900 cursor-pointer transition text-left focus:outline-none";
    } else {
        allBtn.className = "w-full flex items-center gap-3 px-3 py-2 bg-gray-100 rounded-xl text-sm font-medium text-gray-900 cursor-pointer transition text-left focus:outline-none";
        highBtn.className = "w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-xl text-sm font-medium text-gray-600 cursor-pointer transition text-left focus:outline-none";
    }
    
    renderTasks();
}

// Notifications management
function toggleNotifications(forceState) {
    const dropdown = document.getElementById('noti-dropdown');
    if (!dropdown) return;
    
    if (forceState === false || !dropdown.classList.contains('hidden')) {
        dropdown.classList.add('hidden');
    } else {
        dropdown.classList.remove('hidden');
    }
}

function clearNotifications() {
    const notiBadge = document.getElementById('noti-badge');
    if (notiBadge) notiBadge.classList.add('hidden');
    toggleNotifications(false);
}

function updateNotifications() {
    const notiBadge = document.getElementById('noti-badge');
    const notiList = document.getElementById('noti-list');
    if (!notiBadge || !notiList) return;
    
    const highTasks = currentTasks.filter(t => t.priority === 'High' && !completedTasks.includes(t.id));
    
    if (highTasks.length > 0) {
        notiBadge.textContent = highTasks.length;
        notiBadge.classList.remove('hidden');
        
        notiList.innerHTML = highTasks.map(t => `
            <div class="p-2.5 rounded-xl hover:bg-red-50/50 border border-transparent hover:border-red-100 transition flex flex-col gap-0.5 cursor-pointer text-left" onclick="openAndExecute('${t.id}')">
                <span class="text-xs font-bold text-red-600 flex items-center gap-1">🚨 Urgent Task</span>
                <p class="text-xs text-gray-700 font-semibold leading-tight line-clamp-2">${t.title}</p>
                <span class="text-[10px] text-gray-400 font-mono mt-0.5">${t.suggested_time || 'ASAP'}</span>
            </div>
        `).join('');
    } else {
        notiBadge.classList.add('hidden');
        notiList.innerHTML = `
            <div class="py-6 flex flex-col items-center justify-center text-center text-gray-450">
                <span class="text-lg">✅</span>
                <p class="text-xs font-semibold mt-1">No urgent notifications.</p>
            </div>
        `;
    }
}

function openAndExecute(taskId) {
    toggleNotifications(false);
    runAgent(taskId);
}

// Close notifications dropdown when clicking outside
document.addEventListener('click', function(e) {
    const dropdown = document.getElementById('noti-dropdown');
    if (!dropdown || dropdown.classList.contains('hidden')) return;
    
    const button = dropdown.previousElementSibling;
    if (!dropdown.contains(e.target) && !button.contains(e.target)) {
        dropdown.classList.add('hidden');
    }
});

// Storing and Loading Tasks local persistence
function saveTasks() {
    localStorage.setItem('currentTasks', JSON.stringify(currentTasks));
}

function loadTasks() {
    currentTasks = JSON.parse(localStorage.getItem('currentTasks') || '[]');
    
    // UI session restore: show landing view tab if no tasks exist, otherwise show timeline
    if (currentTasks.length > 0) {
        switchTab('timeline');
    } else {
        switchTab('add-task');
    }
    
    updateFilterCounts();
    updateNotifications();
}

// Format time
function formatTime(date) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
}

// Toggle Reminder panel
function toggleReminderPanel(event, taskId) {
    event.stopPropagation();
    const panel = document.getElementById(`reminder-panel-${taskId}`);
    if (panel) {
        panel.classList.toggle('hidden');
    }
}

// Set relative reminder alert
function setQuickReminder(taskId, minutes) {
    const alertTime = new Date(Date.now() + minutes * 60 * 1000);
    activeReminders[taskId] = alertTime.toISOString();
    localStorage.setItem('activeReminders', JSON.stringify(activeReminders));
    
    // Request permission if not asked yet
    if (window.Notification && Notification.permission === 'default') {
        Notification.requestPermission();
    }
    
    renderTasks();
}

// Set custom time reminder alert
function setCustomTimeReminder(taskId) {
    const timeInput = document.getElementById(`time-input-${taskId}`);
    if (!timeInput || !timeInput.value) return;
    
    const [hours, minutes] = timeInput.value.split(':').map(Number);
    const alertTime = new Date();
    alertTime.setHours(hours, minutes, 0, 0);
    
    if (alertTime.getTime() <= Date.now()) {
        alertTime.setDate(alertTime.getDate() + 1);
    }
    
    activeReminders[taskId] = alertTime.toISOString();
    localStorage.setItem('activeReminders', JSON.stringify(activeReminders));
    
    if (window.Notification && Notification.permission === 'default') {
        Notification.requestPermission();
    }
    
    renderTasks();
}

// Cancel reminder alert
function cancelReminder(taskId) {
    delete activeReminders[taskId];
    localStorage.setItem('activeReminders', JSON.stringify(activeReminders));
    renderTasks();
}

// Background scheduler checker
function checkReminders() {
    const now = Date.now();
    let updated = false;
    
    for (const [taskId, timeStr] of Object.entries(activeReminders)) {
        const alertTime = new Date(timeStr).getTime();
        if (now >= alertTime) {
            delete activeReminders[taskId];
            updated = true;
            
            const task = currentTasks.find(t => t.id === taskId);
            if (task && !completedTasks.includes(taskId)) {
                triggerReminderAlert(task);
            }
        }
    }
    
    if (updated) {
        localStorage.setItem('activeReminders', JSON.stringify(activeReminders));
        renderTasks();
    }
}
setInterval(checkReminders, 5000);

// Trigger native alerts + visual HTML toasts
function triggerReminderAlert(task) {
    if (window.Notification && Notification.permission === 'granted') {
        try {
            const noti = new Notification("Last-Minute Life Saver Alert", {
                body: `Reminder: Have you completed "${task.title}"?`,
                requireInteraction: true
            });
            noti.onclick = () => {
                window.focus();
                confirmTaskComplete(task.id);
            };
        } catch (e) {
            console.error("Native notification failed:", e);
        }
    }
    
    const container = document.getElementById('toastContainer');
    if (!container) return;
    
    if (document.getElementById(`toast-${task.id}`)) return;
    
    const toast = document.createElement('div');
    toast.id = `toast-${task.id}`;
    toast.className = "rounded-2xl p-4 flex flex-col gap-3 min-w-[280px] border-l-4 border-l-red-500 transition-all duration-300 transform translate-x-12 opacity-0 pointer-events-auto glass-panel-heavy";
    toast.innerHTML = `
        <div class="text-left">
            <span class="text-[10px] font-bold text-red-500 uppercase tracking-wider">⏳ Alert Reminder</span>
            <h4 class="text-sm font-bold text-gray-900 leading-snug mt-0.5">${task.title}</h4>
            <p class="text-xs text-gray-500 mt-0.5">Time reached! Have you completed this?</p>
        </div>
        <div class="flex gap-2 justify-end">
            <button onclick="snoozeReminder('${task.id}')" class="px-3 py-1 hover:bg-gray-150 text-xs font-semibold text-gray-700 rounded-lg border border-gray-250 cursor-pointer focus:outline-none">Snooze 5m</button>
            <button onclick="confirmTaskComplete('${task.id}', event)" class="px-3 py-1 bg-gray-900 hover:bg-black text-xs font-semibold text-white rounded-lg cursor-pointer focus:outline-none">Done</button>
        </div>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.remove('translate-x-12', 'opacity-0');
    }, 100);
}

function snoozeReminder(taskId) {
    dismissToast(taskId);
    setQuickReminder(taskId, 5);
}

// iOS-style physics sparkle completion celebration burst
function createSparkleBurst(x, y) {
    const colors = ['#1A73E8', '#137333', '#B06000', '#7E22CE', '#EA4335', '#FBBC05'];
    const numParticles = 14;
    
    for (let i = 0; i < numParticles; i++) {
        const particle = document.createElement('div');
        particle.className = 'sparkle-particle';
        
        // Random color selection
        const color = colors[Math.floor(Math.random() * colors.length)];
        particle.style.backgroundColor = color;
        
        // Initial coordinates (centered on click/target)
        particle.style.left = `${x}px`;
        particle.style.top = `${y}px`;
        
        // Random radial physics vectors
        const angle = Math.random() * Math.PI * 2;
        const distance = 35 + Math.random() * 65; // Distance in pixels
        const dx = Math.cos(angle) * distance;
        const dy = Math.sin(angle) * distance;
        
        particle.style.setProperty('--dx', `${dx}px`);
        particle.style.setProperty('--dy', `${dy}px`);
        
        document.body.appendChild(particle);
        
        // Garbage collect particles when animation finishes
        setTimeout(() => {
            particle.remove();
        }, 700);
    }
}

function confirmTaskComplete(taskId, event) {
    dismissToast(taskId);
    
    // Trigger celebratory particle burst if click coordinate is present
    if (event && event.clientX && event.clientY) {
        createSparkleBurst(event.clientX, event.clientY);
    } else {
        // Fallback: burst from middle of screen if triggered programmatically
        createSparkleBurst(window.innerWidth / 2, window.innerHeight / 2);
    }

    if (!completedTasks.includes(taskId)) {
        completedTasks.push(taskId);
        localStorage.setItem('completedTasks', JSON.stringify(completedTasks));
    }
    renderTasks();
    updateFilterCounts();
    updateNotifications();
}

function undoCompletion(taskId) {
    completedTasks = completedTasks.filter(id => id !== taskId);
    localStorage.setItem('completedTasks', JSON.stringify(completedTasks));
    renderTasks();
    updateFilterCounts();
    updateNotifications();
}

function dismissToast(taskId) {
    const toast = document.getElementById(`toast-${taskId}`);
    if (toast) {
        toast.classList.add('translate-x-12', 'opacity-0');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }
}

// Check configuration
async function checkApiConfig() {
    const apiStatusEl = document.getElementById('api-status');
    if (!apiStatusEl) return;
    
    try {
        const response = await fetch("/api/config-check");
        const data = await response.json();
        
        if (data.configured) {
            const providerName = data.provider === 'openrouter' ? 'Gemini 2.5 (OpenRouter)' : 'Gemini 2.5 (Native)';
            apiStatusEl.className = "flex items-center gap-2 text-xs font-medium text-green-600 bg-green-50 px-3 py-2 rounded-lg";
            apiStatusEl.innerHTML = `<span class="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span> ${providerName} Active`;
            apiStatusEl.title = `Active AI Provider: ${data.mode || 'Cloud AI'}`;
        } else {
            apiStatusEl.className = "flex items-center gap-2 text-xs font-medium text-blue-600 bg-blue-50 px-3 py-2 rounded-lg";
            apiStatusEl.innerHTML = `<span class="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></span> Local Engine Active`;
            apiStatusEl.title = "Running on zero-downtime local NLP parser. Add GEMINI_API_KEY or OPENROUTER_API_KEY in Vercel settings to activate Cloud AI.";
        }
    } catch (e) {
        console.error("Config check error:", e);
        apiStatusEl.className = "flex items-center gap-2 text-xs font-medium text-red-600 bg-red-50 px-3 py-2 rounded-lg";
        apiStatusEl.innerHTML = `<span class="w-2.5 h-2.5 rounded-full bg-red-500"></span> Server Offline`;
    }
}

// Global Unscramble executor
async function executeUnscramble(sourceInputId) {
    const text = document.getElementById(sourceInputId).value.trim();
    if (!text) return;

    // Sync input box contents between landing and dashboard
    document.getElementById('landingInput').value = text;
    document.getElementById('brainDumpInput').value = text;

    const isLanding = sourceInputId === 'landingInput';

    // Set loading indicator on buttons
    const dashBtn = document.getElementById('unscrambleBtn');
    const landingBtn = document.getElementById('landingSubmitBtn');
    
    if (dashBtn) {
        dashBtn.disabled = true;
        dashBtn.innerText = "Working...";
    }
    if (landingBtn) {
        landingBtn.disabled = true;
        landingBtn.innerText = "Working...";
    }
    
    const container = document.getElementById('timelineContainer');
    if (isLanding) {
        container.innerHTML = `<p class="col-span-full text-center text-gray-500 mt-10 animate-pulse font-medium">Analyzing schedule vectors...</p>`;
    }

    try {
        const response = await fetch('/api/unscramble', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        });
        
        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.detail || "Server error occurred");
        }
        
        const data = await response.json();
        
        // Ensure tasks have unique IDs using timestamp to avoid collisions on append
        const newTasks = (data.tasks || []).map((t, idx) => ({
            ...t,
            id: t.id || `task-${Date.now()}-${idx}`
        }));
        
        if (isLanding && currentTasks.length === 0) {
            // Reset completed list and reminders on fresh landing dump
            currentTasks = newTasks;
            completedTasks = [];
            localStorage.setItem('completedTasks', JSON.stringify(completedTasks));
            activeReminders = {};
            localStorage.setItem('activeReminders', JSON.stringify(activeReminders));
        } else {
            // Append tasks to existing ones on dashboard prompt updates or "+ Add Task" submissions
            currentTasks = [...currentTasks, ...newTasks];
        }
        
        activeFilter = null;
        activeViewFilter = 'all';
        switchTab('timeline');
        updateFilterUI();
        updateFilterCounts();
        updateNotifications();
        saveTasks();
        
        if (!isLanding) {
            document.getElementById('brainDumpInput').value = '';
        }
    } catch (error) {
        showNotificationToast('API Error', error.message, true);
        if (isLanding) {
            container.innerHTML = `
                <div class="col-span-full flex flex-col items-center justify-center text-red-500 py-20 text-center">
                    <span class="text-4xl mb-4">⚠️</span>
                    <p class="text-sm font-semibold">Failed to unscramble chaos</p>
                    <p class="text-xs text-gray-500 mt-2 max-w-md leading-relaxed">${error.message}</p>
                </div>
            `;
        }
    } finally {
        if (dashBtn) {
            dashBtn.disabled = false;
            dashBtn.innerText = "Unscramble";
        }
        if (landingBtn) {
            landingBtn.disabled = false;
            landingBtn.innerText = "Unscramble";
        }
    }
}

// Entry point event listeners
document.getElementById('unscrambleBtn').addEventListener('click', () => executeUnscramble('brainDumpInput'));
document.getElementById('brainDumpInput').addEventListener('keypress', (e) => { if (e.key === 'Enter') executeUnscramble('brainDumpInput'); });

const landingSubmitBtn = document.getElementById('landingSubmitBtn');
if (landingSubmitBtn) {
    landingSubmitBtn.addEventListener('click', () => executeUnscramble('landingInput'));
}
const landingInput = document.getElementById('landingInput');
if (landingInput) {
    landingInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') executeUnscramble('landingInput'); });
}

const searchInput = document.getElementById('search-input');
if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim().toLowerCase();
        renderTasks();
    });
}

function renderTasks() {
    if (activeTab === 'calendar') {
        renderCalendarView();
        return;
    }

    const container = document.getElementById('timelineContainer');
    container.innerHTML = '';

    let filteredTasks = activeFilter 
        ? currentTasks.filter(t => {
            const cat = (t.category || "General").trim().replace(/[^a-zA-Z0-9\s-]/g, '').trim().toLowerCase();
            return cat === activeFilter.toLowerCase() || cat.startsWith(activeFilter.toLowerCase());
          })
        : currentTasks;

    if (activeViewFilter === 'high') {
        filteredTasks = filteredTasks.filter(t => (t.priority || '').toLowerCase() === 'high');
    }

    if (searchQuery) {
        filteredTasks = filteredTasks.filter(t => 
            (t.title || '').toLowerCase().includes(searchQuery) ||
            (t.original_context || '').toLowerCase().includes(searchQuery)
        );
    }

    if (filteredTasks.length === 0) {
        container.innerHTML = `<p class="col-span-full text-center text-gray-500 mt-10">${activeViewFilter === 'high' ? 'No High Priority tasks identified.' : (activeFilter ? `No tasks found in category "${activeFilter}".` : 'No tasks identified.')}</p>`;
        return;
    }

    const sortedTasks = [...filteredTasks].sort((a, b) => {
        const priorityWeight = { 'High': 3, 'Medium': 2, 'Low': 1 };
        return priorityWeight[b.priority] - priorityWeight[a.priority];
    });

    sortedTasks.forEach((task, idx) => {
        let badgeColor = "bg-gray-100 text-gray-600";
        if (task.priority === 'High') badgeColor = "bg-red-50 text-red-600 border border-red-100";
        if (task.priority === 'Medium') badgeColor = "bg-amber-50 text-amber-600 border border-amber-100";
        if (task.priority === 'Low') badgeColor = "bg-green-50 text-green-600 border border-green-100";

        let categoryLabel = (task.category || "General").trim();
        categoryLabel = categoryLabel.replace(/[^a-zA-Z0-9\s-]/g, '').trim();
        if (!categoryLabel) categoryLabel = "General";

        const isCompleted = completedTasks.includes(task.id);
        const hasReminder = activeReminders[task.id];
        
        let reminderText = "";
        if (hasReminder) {
            const timeDate = new Date(hasReminder);
            reminderText = `⏰ ${formatTime(timeDate)}`;
        }

        let cardStyle = "rounded-3xl p-6 transition-all duration-200 flex flex-col justify-between min-h-[200px] glass-panel task-card-appear";
        if (isCompleted) {
            cardStyle = "rounded-3xl p-6 shadow-none opacity-60 grayscale-[15%] transition-all duration-200 flex flex-col justify-between min-h-[200px] glass-panel";
        }

        container.innerHTML += `
            <div class="${cardStyle}" style="animation-delay: ${idx * 0.05}s">
                <div>
                    <div class="flex justify-between items-start mb-3">
                        <span class="text-xs font-semibold px-2.5 py-1 rounded-full ${badgeColor}">${task.priority}</span>
                        
                        <div class="flex gap-1.5 items-center">
                            ${!isCompleted ? `
                                <button onclick="toggleReminderPanel(event, '${task.id}')" class="text-[10px] font-semibold px-2 py-1 rounded-lg bg-gray-50/50 hover:bg-gray-150/80 border border-gray-200 text-gray-500 hover:text-gray-900 transition flex items-center gap-1 cursor-pointer focus:outline-none" title="Set Alert Reminder">
                                    🔔 ${reminderText || 'Set Alert'}
                                </button>
                            ` : ''}
                            
                            <span class="text-xs font-medium text-gray-400 bg-gray-50/50 px-2 py-1 rounded-lg">${task.suggested_time || 'Pending'}</span>
                        </div>
                    </div>
                    
                    <h3 class="text-base font-bold leading-tight mb-2 ${isCompleted ? 'line-through text-gray-400' : 'text-gray-900'}">${task.title}</h3>
                    <p class="text-xs text-gray-400 uppercase font-semibold tracking-wider">${categoryLabel}</p>
                    
                    ${!isCompleted ? `
                        <div id="reminder-panel-${task.id}" class="hidden mt-3 pt-3 border-t border-gray-150/40 flex flex-col gap-2 text-left">
                            <div class="flex items-center justify-between">
                                <span class="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Set Task Reminder Alert</span>
                                ${hasReminder ? `<button onclick="cancelReminder('${task.id}')" class="text-[10px] text-red-500 hover:underline cursor-pointer focus:outline-none">Cancel</button>` : ''}
                            </div>
                            
                            ${hasReminder ? `
                                <p class="text-xs text-green-600 bg-green-50/30 p-2 rounded-lg border border-green-100 flex items-center gap-1.5 font-medium">
                                    <span>⏰</span> Alerting at <strong>${formatTime(new Date(hasReminder))}</strong>
                                </p>
                            ` : `
                                <div class="flex flex-wrap gap-1.5 mt-1 font-sans">
                                    <button onclick="setQuickReminder('${task.id}', 1)" class="text-[9px] font-bold bg-white/50 hover:bg-white/80 px-2 py-1 rounded-md border border-gray-250 cursor-pointer focus:outline-none">In 1m (Test)</button>
                                    <button onclick="setQuickReminder('${task.id}', 5)" class="text-[9px] font-bold bg-white/50 hover:bg-white/80 px-2 py-1 rounded-md border border-gray-250 cursor-pointer focus:outline-none">In 5m</button>
                                    <button onclick="setQuickReminder('${task.id}', 15)" class="text-[9px] font-bold bg-white/50 hover:bg-white/80 px-2 py-1 rounded-md border border-gray-250 cursor-pointer focus:outline-none">In 15m</button>
                                    <button onclick="setQuickReminder('${task.id}', 30)" class="text-[9px] font-bold bg-white/50 hover:bg-white/80 px-2 py-1 rounded-md border border-gray-250 cursor-pointer focus:outline-none">In 30m</button>
                                </div>
                                <div class="flex items-center gap-2 mt-1">
                                    <span class="text-[9px] text-gray-400 font-bold uppercase">Time:</span>
                                    <input type="time" id="time-input-${task.id}" onchange="setCustomTimeReminder('${task.id}')" class="text-[10px] border border-gray-200 rounded-md p-1 bg-white/50 focus:outline-none w-24">
                                </div>
                            `}
                        </div>
                    ` : ''}
                </div>
                
                ${isCompleted ? `
                    <div class="mt-4 flex items-center justify-between gap-2 bg-green-50/70 px-4 py-2.5 rounded-xl border border-green-100">
                        <span class="text-xs font-semibold text-green-700 flex items-center gap-1.5 select-none">
                            <span>✓</span> Completed
                        </span>
                        <button onclick="undoCompletion('${task.id}')" class="text-[10px] text-gray-450 hover:text-gray-700 hover:underline cursor-pointer focus:outline-none">Undo</button>
                    </div>
                ` : `
                    <div class="mt-4 flex gap-2 w-full">
                        <button onclick="confirmTaskComplete('${task.id}', event)" class="flex-grow bg-gray-900 hover:bg-black text-white text-xs font-bold py-2.5 rounded-xl transition flex items-center justify-center gap-1 cursor-pointer focus:outline-none" title="Mark as Completed">
                            ✓ Complete
                        </button>
                        <button onclick="runAgent('${task.id}')" class="px-4 bg-gray-50 hover:bg-gray-150 text-gray-700 text-xs font-semibold py-2.5 rounded-xl transition flex items-center justify-center gap-1 cursor-pointer focus:outline-none" title="Generate AI Plan">
                            ✨ Plan
                        </button>
                    </div>
                `}
            </div>
        `;
    });
}

async function runAgent(taskId) {
    const task = currentTasks.find(t => t.id === taskId);
    if (!task) return;

    document.getElementById('drawerTaskTitle').innerText = task.title;
    document.getElementById('drawerSteps').innerHTML = `<p class="text-sm text-blue-500 animate-pulse font-medium">Generating plan vectors...</p>`;
    document.getElementById('drawerDraft').value = "Waiting...";
    toggleDrawer(true);

    try {
        const response = await fetch('/api/action-plan', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                title: task.title, 
                original_context: task.original_context || '',
                context: task.original_context || '' 
            })
        });
        
        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.detail || "Server error occurred");
        }
        
        const data = await response.json();

        const stepsContainer = document.getElementById('drawerSteps');
        stepsContainer.innerHTML = '';
        
        const steps = [data.step_1, data.step_2, data.step_3].filter(Boolean);
        steps.forEach((step, idx) => {
            stepsContainer.innerHTML += `
                <div class="bg-gray-50 p-3 rounded-xl flex gap-3 border border-gray-100 text-left">
                    <span class="bg-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-gray-900 shadow-sm shrink-0 border border-gray-100">${idx + 1}</span>
                    <p class="text-sm text-gray-700 mt-0.5 leading-relaxed">${step}</p>
                </div>
            `;
        });

        document.getElementById('drawerDraft').value = data.draft || "No draft provided.";
    } catch (error) {
        document.getElementById('drawerSteps').innerHTML = `
            <div class="text-red-500 text-xs flex flex-col gap-1">
                <span class="font-bold">Plan Generation Failed</span>
                <span>${error.message}</span>
            </div>
        `;
        document.getElementById('drawerDraft').value = "";
    }
}

// Tab switcher: toggles calendar view vs standard card list vs landing input
function switchTab(tab) {
    activeTab = tab;
    const timelineBtn = document.getElementById('tab-timeline');
    const calendarBtn = document.getElementById('tab-calendar');
    
    const landingCont = document.getElementById('landingView');
    const filtersCont = document.getElementById('filterPillsContainer');
    const timelineCont = document.getElementById('timelineContainer');
    const calendarCont = document.getElementById('calendarContainer');
    const bottomBar = document.getElementById('dashboardInputBar');
    const allBtn = document.getElementById('view-all');
    const highBtn = document.getElementById('view-high');
    
    if (!landingCont || !filtersCont || !timelineCont || !calendarCont || !bottomBar) return;

    // Reset visibility of all containers
    landingCont.classList.add('hidden');
    filtersCont.classList.add('hidden');
    timelineCont.classList.add('hidden');
    calendarCont.classList.add('hidden');
    bottomBar.classList.add('hidden');

    const addTaskBtn = document.getElementById('btn-add-task');
    
    if (tab === 'add-task') {
        landingCont.classList.remove('hidden');
        if (addTaskBtn) {
            addTaskBtn.className = "flex items-center gap-2 px-4 py-2.5 bg-[#1A73E8] hover:bg-[#1557B0] rounded-xl text-xs font-bold text-white transition cursor-pointer mb-5 w-full justify-center shadow-md border border-[#1A73E8] focus:outline-none select-none";
        }
        if (timelineBtn && calendarBtn) {
            timelineBtn.className = "px-4 py-2 hover:bg-gray-50 text-gray-600 text-xs font-semibold rounded-lg cursor-pointer transition focus:outline-none";
            calendarBtn.className = "px-4 py-2 hover:bg-gray-50 text-gray-600 text-xs font-semibold rounded-lg cursor-pointer transition focus:outline-none";
        }
        if (allBtn && highBtn) {
            allBtn.className = "w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-xl text-sm font-medium text-gray-600 cursor-pointer transition text-left focus:outline-none";
            highBtn.className = "w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-xl text-sm font-medium text-gray-600 cursor-pointer transition text-left focus:outline-none";
        }
    } else if (tab === 'calendar') {
        filtersCont.classList.remove('hidden');
        calendarCont.classList.remove('hidden');
        bottomBar.classList.remove('hidden');
        if (addTaskBtn) {
            addTaskBtn.className = "flex items-center gap-2 px-4 py-2.5 bg-[#E8F0FE] hover:bg-[#D2E3FC] rounded-xl text-xs font-bold text-[#1A73E8] transition cursor-pointer mb-5 w-full justify-center shadow-sm border border-[#ADCCF9] focus:outline-none select-none";
        }
        if (timelineBtn && calendarBtn) {
            timelineBtn.className = "px-4 py-2 hover:bg-gray-50 text-gray-600 text-xs font-semibold rounded-lg cursor-pointer transition focus:outline-none";
            calendarBtn.className = "px-4 py-2 bg-white text-gray-900 text-xs font-bold rounded-lg shadow-sm cursor-pointer transition focus:outline-none";
        }
        setViewFilter(activeViewFilter);
        renderCalendarView();
    } else {
        // 'timeline' tab
        filtersCont.classList.remove('hidden');
        timelineCont.classList.remove('hidden');
        bottomBar.classList.remove('hidden');
        if (addTaskBtn) {
            addTaskBtn.className = "flex items-center gap-2 px-4 py-2.5 bg-[#E8F0FE] hover:bg-[#D2E3FC] rounded-xl text-xs font-bold text-[#1A73E8] transition cursor-pointer mb-5 w-full justify-center shadow-sm border border-[#ADCCF9] focus:outline-none select-none";
        }
        if (timelineBtn && calendarBtn) {
            timelineBtn.className = "px-4 py-2 bg-white text-gray-900 text-xs font-bold rounded-lg shadow-sm cursor-pointer transition focus:outline-none";
            calendarBtn.className = "px-4 py-2 hover:bg-gray-50 text-gray-600 text-xs font-semibold rounded-lg cursor-pointer transition focus:outline-none";
        }
        setViewFilter(activeViewFilter);
        renderTasks();
    }
}

function shiftWeek(offset) {
    currentWeekOffset += offset;
    renderCalendarView();
}

// Scans task context for days to map it to correct column
function getTaskTargetDate(task) {
    const text = ((task.original_context || '') + ' ' + (task.title || '')).toLowerCase();
    const now = new Date();
    const todayDay = now.getDay(); // 0 is Sun, 1 is Mon, etc.
    
    const target = new Date();
    
    if (text.includes('tomorrow')) {
        target.setDate(now.getDate() + 1);
    } else if (text.includes('today') || text.includes('tonight')) {
        // Keep today
    } else if (text.includes('monday') || text.includes('mon')) {
        const diff = (1 - todayDay + 7) % 7;
        target.setDate(now.getDate() + (diff === 0 ? 0 : diff));
    } else if (text.includes('tuesday') || text.includes('tue')) {
        const diff = (2 - todayDay + 7) % 7;
        target.setDate(now.getDate() + (diff === 0 ? 0 : diff));
    } else if (text.includes('wednesday') || text.includes('wed')) {
        const diff = (3 - todayDay + 7) % 7;
        target.setDate(now.getDate() + (diff === 0 ? 0 : diff));
    } else if (text.includes('thursday') || text.includes('thu')) {
        const diff = (4 - todayDay + 7) % 7;
        target.setDate(now.getDate() + (diff === 0 ? 0 : diff));
    } else if (text.includes('friday') || text.includes('fri')) {
        const diff = (5 - todayDay + 7) % 7;
        target.setDate(now.getDate() + (diff === 0 ? 0 : diff));
    } else if (text.includes('saturday') || text.includes('sat')) {
        const diff = (6 - todayDay + 7) % 7;
        target.setDate(now.getDate() + (diff === 0 ? 0 : diff));
    } else if (text.includes('sunday') || text.includes('sun')) {
        const diff = (0 - todayDay + 7) % 7;
        target.setDate(now.getDate() + (diff === 0 ? 0 : diff));
    }
    
    target.setHours(0, 0, 0, 0);
    return target;
}

// Google Calendar Style week renderer
function renderCalendarView() {
    const startOfWeek = new Date();
    const dayOfWeek = startOfWeek.getDay(); // 0 is Sun, 1 is Mon
    const diff = startOfWeek.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Monday start
    startOfWeek.setDate(diff + (currentWeekOffset * 7));
    startOfWeek.setHours(0, 0, 0, 0);
    
    const weekDays = [];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const dayNames = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
    
    for (let i = 0; i < 7; i++) {
        const d = new Date(startOfWeek.getTime());
        d.setDate(startOfWeek.getDate() + i);
        weekDays.push(d);
    }
    
    // 1. Render month year header
    const firstDay = weekDays[0];
    const lastDay = weekDays[6];
    let monthYearText = `${monthNames[firstDay.getMonth()]} ${firstDay.getFullYear()}`;
    if (firstDay.getMonth() !== lastDay.getMonth()) {
        monthYearText = `${monthNames[firstDay.getMonth()]} - ${monthNames[lastDay.getMonth()]} ${lastDay.getFullYear()}`;
    }
    document.getElementById('calendar-month-year').textContent = monthYearText;
    
    // 2. Render week day headers (with today highlight)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const headerDaysContainer = document.getElementById('calendar-days-header');
    headerDaysContainer.innerHTML = weekDays.map((day, idx) => {
        const isToday = day.getTime() === today.getTime();
        const dayNum = day.getDate();
        const todayClass = isToday ? "bg-blue-600 text-white rounded-full w-7 h-7 flex items-center justify-center mx-auto mt-0.5 shadow-sm" : "";
        return `
            <div class="flex flex-col text-center">
                <span class="text-[10px] text-gray-400 font-bold select-none">${dayNames[idx]}</span>
                <span class="text-sm font-extrabold ${isToday ? '' : 'text-gray-700'}">${isToday ? `<span class="${todayClass}">${dayNum}</span>` : dayNum}</span>
            </div>
        `;
    }).join('');
    
    // 3. Render hours list on the left column (spaced 35px each)
    const hoursContainer = document.getElementById('calendar-hours-column');
    hoursContainer.innerHTML = '';
    for (let h = 0; h < 24; h++) {
        const ampm = h >= 12 ? 'PM' : 'AM';
        const hr = h % 12 === 0 ? 12 : h % 12;
        hoursContainer.innerHTML += `
            <div style="height: 35px; line-height: 20px;" class="select-none">${hr}:00 ${ampm}</div>
        `;
    }
    
    // 4. Render horizontal grid lines
    const gridLinesContainer = document.getElementById('calendar-grid-lines');
    gridLinesContainer.innerHTML = '';
    for (let h = 0; h < 24; h++) {
        gridLinesContainer.innerHTML += `
            <div style="top: ${h * 35}px;" class="absolute left-0 right-0 border-t border-gray-100 h-px"></div>
        `;
    }
    
    // 5. Clear column slots
    for (let i = 0; i < 7; i++) {
        document.getElementById(`cal-col-${i}`).innerHTML = '';
    }
    
    // 6. Map and Render Events absolutely in columns
    let filteredTasks = activeFilter 
        ? currentTasks.filter(t => {
            const cat = (t.category || "General").trim().replace(/[^a-zA-Z0-9\s-]/g, '').trim().toLowerCase();
            return cat === activeFilter.toLowerCase() || cat.startsWith(activeFilter.toLowerCase());
          })
        : currentTasks;

    if (activeViewFilter === 'high') {
        filteredTasks = filteredTasks.filter(t => (t.priority || '').toLowerCase() === 'high');
    }

    if (searchQuery) {
        filteredTasks = filteredTasks.filter(t => 
            (t.title || '').toLowerCase().includes(searchQuery) ||
            (t.original_context || '').toLowerCase().includes(searchQuery)
        );
    }

    filteredTasks.forEach(task => {
        const targetDate = getTaskTargetDate(task);
        const colIndex = weekDays.findIndex(d => d.getTime() === targetDate.getTime());
        
        if (colIndex !== -1) {
            // Parse time
            let startHour = 9; // Default 9 AM
            let startMinutes = 0;
            
            if (task.suggested_time) {
                const timeMatch = task.suggested_time.match(/(\d{1,2}):(\d{2})/);
                if (timeMatch) {
                    startHour = parseInt(timeMatch[1], 10);
                    startMinutes = parseInt(timeMatch[2], 10);
                } else {
                    const ampmMatch = task.suggested_time.match(/(\d{1,2})\s*(pm|am)/i);
                    if (ampmMatch) {
                        let hr = parseInt(ampmMatch[1], 10);
                        const isPm = ampmMatch[2].toLowerCase() === 'pm';
                        if (isPm && hr < 12) hr += 12;
                        if (!isPm && hr === 12) hr = 0;
                        startHour = hr;
                    }
                }
            }
            
            // Parse duration
            let durationHours = 1.0;
            if (task.time_estimate) {
                const hrMatch = task.time_estimate.match(/(\d+)\s*(hour|hr)/i);
                const minMatch = task.time_estimate.match(/(\d+)\s*(min)/i);
                if (hrMatch) {
                    durationHours = parseFloat(hrMatch[1]);
                } else if (minMatch) {
                    durationHours = parseFloat(minMatch[1]) / 60.0;
                }
            }
            if (durationHours < 0.75) durationHours = 0.75; // min height
            
            const top = (startHour + startMinutes / 60.0) * 35;
            const height = durationHours * 35;
            
            // Determine category color classes matching Google Calendar colors
            let categoryLabel = (task.category || "General").trim();
            categoryLabel = categoryLabel.replace(/[^a-zA-Z0-9\s-]/g, '').trim();
            
            let colorClasses = "bg-[#E8F0FE] border-l-[#1A73E8] text-[#1A73E8] hover:bg-[#D2E3FC]"; // Academic/Blue
            if (categoryLabel.toLowerCase() === 'fitness') {
                colorClasses = "bg-[#E6F4EA] border-l-[#137333] text-[#137333] hover:bg-[#CEEAD6]"; // Green
            } else if (categoryLabel.toLowerCase() === 'personal') {
                colorClasses = "bg-[#FEF7E0] border-l-[#B06000] text-[#B06000] hover:bg-[#FFE0B2]"; // Yellow/Orange
            } else if (categoryLabel.toLowerCase() === 'work') {
                colorClasses = "bg-[#F3E8FF] border-l-[#7E22CE] text-[#7E22CE] hover:bg-[#E9D5FF]"; // Purple
            } else if (categoryLabel.toLowerCase() === 'finance') {
                colorClasses = "bg-[#ECEFF1] border-l-[#37474F] text-[#37474F] hover:bg-[#CFD8DC]"; // Slate
            }
            
            const isCompleted = completedTasks.includes(task.id);
            
            const col = document.getElementById(`cal-col-${colIndex}`);
            col.innerHTML += `
                <div onclick="runAgent('${task.id}')" style="top: ${top}px; height: ${height}px;" class="absolute left-1 right-1 rounded-md px-2 py-1 text-[11px] font-semibold border-l-4 leading-tight shadow-sm overflow-hidden flex flex-col justify-between cursor-pointer hover:shadow transition ${colorClasses} ${isCompleted ? 'opacity-50 grayscale-[15%] line-through border-l-gray-400 bg-gray-100 text-gray-400 hover:bg-gray-150' : ''}">
                    <div class="overflow-hidden">
                        <div class="flex justify-between items-center text-[9px] uppercase tracking-wider mb-0.5 opacity-80 select-none">
                            <span>${task.priority}</span>
                            <span>${task.suggested_time}</span>
                        </div>
                        <div class="font-bold truncate select-none">${task.title}</div>
                    </div>
                    ${isCompleted ? `
                        <span class="text-[9px] text-green-600 font-bold self-end bg-green-50 px-1 rounded select-none">✓ Done</span>
                    ` : `
                        <span class="text-[9px] font-bold self-end uppercase tracking-wider opacity-85 select-none">${categoryLabel}</span>
                    `}
                </div>
            `;
        }
    });
}

// Sidebar Add Task navigation trigger
function showLandingView() {
    switchTab('add-task');
}

// Exit landing screen and return to active dashboard
function exitLandingView() {
    switchTab('timeline');
}

// Initial session restoration & configuration check
checkConfig();
loadTasks();

// ==========================================
// 🎙️ VOICE ENGINE (WEB SPEECH API)
// ==========================================
function bindVoiceRecognition(micBtnId, inputId) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const micBtn = document.getElementById(micBtnId);
    
    if (!SpeechRecognition) {
        if (micBtn) micBtn.style.display = 'none'; // Hide if browser doesn't support Web Speech API
        return;
    }

    const input = document.getElementById(inputId);
    if (!micBtn || !input) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'en-US';

    const originalPlaceholder = input.placeholder;
    let isListening = false;

    // Toggle recording on click
    micBtn.addEventListener('click', () => {
        if (isListening) {
            recognition.stop();
        } else {
            try {
                input.placeholder = "Requesting microphone access...";
                recognition.start();
            } catch (e) {
                console.error("Speech recognition start failed:", e);
            }
        }
    });

    // Visual feedback while listening
    recognition.onstart = () => {
        isListening = true;
        micBtn.classList.add('text-red-500', 'animate-pulse');
        input.value = "";
        input.placeholder = "Listening... Speak your chaos 🎙️";
    };

    // Capture audio transcription and auto-submit
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        input.value = transcript;
        
        // Auto-submit 500ms after you stop talking
        setTimeout(() => executeUnscramble(inputId), 500); 
    };

    // Handle microphone permissions error
    recognition.onerror = (event) => {
        console.error("Speech Recognition Error:", event.error);
        if (event.error === 'not-allowed') {
            showNotificationToast('Mic Permission', 'Microphone permission denied. Please allow mic access in browser settings.', true);
        }
    };

    // Reset UI when done
    recognition.onend = () => {
        isListening = false;
        micBtn.classList.remove('text-red-500', 'animate-pulse');
        input.placeholder = originalPlaceholder;
    };
}

// Bind Voice Recognition to Stage 1 and Stage 2 inputs
bindVoiceRecognition('landingMicBtn', 'landingInput');
bindVoiceRecognition('dashboardMicBtn', 'brainDumpInput');

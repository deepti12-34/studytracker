import { Storage } from './storage.js';
import { TodoModule } from './todo.js';
import { PomodoroModule } from './pomodoro.js';
import { RemindersModule } from './reminders.js';
import { QuizModule } from './quiz.js';
import { FlashcardModule } from './flashcards.js';

// Navigation handling
function setupNavigation() {
  const sidebarLinks = document.querySelectorAll('.sidebar-nav-link');
  const sections = document.querySelectorAll('.app-section');

  sidebarLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetSectionId = link.getAttribute('href').replace('#', '');
      
      // Update active state in sidebar
      sidebarLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');

      // Show target section, hide others
      sections.forEach(section => {
        if (section.id === targetSectionId) {
          section.classList.remove('hidden');
          // Perform view adjustments if needed
          if (targetSectionId === 'dashboard') {
            updateDashboardStats();
          }
        } else {
          section.classList.add('hidden');
        }
      });
    });
  });
}

// Request Notification Permission
function setupNotificationBanner() {
  const banner = document.getElementById('notification-permission-banner');
  const grantBtn = document.getElementById('notification-grant-btn');
  const closeBtn = document.getElementById('notification-close-btn');

  if (Notification.permission === 'default') {
    banner?.classList.remove('hidden');
  }

  grantBtn?.addEventListener('click', () => {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        banner?.classList.add('hidden');
        new Notification('Success!', {
          body: 'Study Planner notifications are now enabled.',
          icon: 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=128&h=128&fit=crop'
        });
      }
    });
  });

  closeBtn?.addEventListener('click', () => {
    banner?.classList.add('hidden');
  });
}

// Dashboard statistics calculator
export function updateDashboardStats() {
  const tasks = TodoModule.getTasks();
  const reminders = RemindersModule.getReminders();
  const quizzes = QuizModule.getQuizzes();
  const decks = FlashcardModule.getDecks();
  const pomoStats = Storage.get('pomodoro_stats', { completedSessions: 0 });

  // 1. Task calculations
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.completed).length;
  const taskProgressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  const tasksCountEl = document.getElementById('dash-tasks-count');
  const tasksProgressEl = document.getElementById('dash-tasks-progress-fill');
  const tasksPctTextEl = document.getElementById('dash-tasks-pct-text');
  
  if (tasksCountEl) tasksCountEl.textContent = `${completedTasks}/${totalTasks} Tasks`;
  if (tasksProgressEl) tasksProgressEl.style.width = `${taskProgressPct}%`;
  if (tasksPctTextEl) tasksPctTextEl.textContent = `${taskProgressPct}% completed`;

  // 2. Pomodoro focus calculation
  const focusCountEl = document.getElementById('dash-focus-count');
  if (focusCountEl) focusCountEl.textContent = `${pomoStats.completedSessions} Sessions`;

  // 3. Reminders calculation
  const activeReminders = reminders.filter(r => !r.triggered).length;
  const remindersCountEl = document.getElementById('dash-reminders-count');
  if (remindersCountEl) remindersCountEl.textContent = `${activeReminders} Active`;

  // 4. Flashcard cards calculations
  let totalCards = 0;
  let masteredCards = 0;
  decks.forEach(d => {
    totalCards += d.cards.length;
    masteredCards += d.cards.filter(c => c.mastered).length;
  });
  const cardsCountEl = document.getElementById('dash-cards-count');
  if (cardsCountEl) cardsCountEl.textContent = `${masteredCards}/${totalCards} Mastered`;

  // 5. Render dashboard dynamic widgets (Upcoming tasks & Upcoming reminders)
  const taskListEl = document.getElementById('dash-upcoming-tasks');
  const reminderListEl = document.getElementById('dash-upcoming-reminders');

  if (taskListEl) {
    const incompleteTasks = tasks.filter(t => !t.completed).slice(0, 3);
    if (incompleteTasks.length === 0) {
      taskListEl.innerHTML = '<p class="dash-empty-text">No pending tasks. Great job!</p>';
    } else {
      taskListEl.innerHTML = incompleteTasks.map(t => {
        let dateStr = '';
        if (t.dueDate) {
          const dateObj = new Date(t.dueDate);
          dateStr = dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        }
        return `
          <div class="dash-list-item">
            <span class="dash-item-indicator priority-${t.priority}"></span>
            <div class="dash-item-details">
              <span class="dash-item-title">${TodoModule.escapeHtml(t.text)}</span>
              <span class="dash-item-subtitle">${t.category} ${dateStr ? `• Due ${dateStr}` : ''}</span>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  if (reminderListEl) {
    const activeRems = reminders.filter(r => !r.triggered).slice(0, 3);
    if (activeRems.length === 0) {
      reminderListEl.innerHTML = '<p class="dash-empty-text">No active reminders set.</p>';
    } else {
      reminderListEl.innerHTML = activeRems.map(r => {
        const dateObj = new Date(r.datetime);
        const dateStr = dateObj.toLocaleDateString(undefined, { 
          month: 'short', 
          day: 'numeric', 
          hour: '2-digit', 
          minute: '2-digit' 
        });
        return `
          <div class="dash-list-item">
            <div class="dash-item-details">
              <span class="dash-item-title">${RemindersModule.escapeHtml(r.text)}</span>
              <span class="dash-item-subtitle">${dateStr} (${r.repeat})</span>
            </div>
          </div>
        `;
      }).join('');
    }
  }
}

// Bind to window to allow modules to refresh stats
window.updateDashboardStats = updateDashboardStats;

// Setup quick actions on the dashboard page
function setupDashboardQuickActions() {
  document.getElementById('dash-btn-focus')?.addEventListener('click', () => {
    document.querySelector('.sidebar-nav-link[href="#pomodoro"]').click();
  });
  document.getElementById('dash-btn-task')?.addEventListener('click', () => {
    document.querySelector('.sidebar-nav-link[href="#todo"]').click();
  });
  document.getElementById('dash-btn-quiz')?.addEventListener('click', () => {
    document.querySelector('.sidebar-nav-link[href="#quiz"]').click();
  });
  document.getElementById('dash-btn-deck')?.addEventListener('click', () => {
    document.querySelector('.sidebar-nav-link[href="#flashcards"]').click();
  });
}

// Dom Ready Initializer
window.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupNotificationBanner();
  setupDashboardQuickActions();

  // Initialize Modules
  TodoModule.init();
  PomodoroModule.init();
  RemindersModule.init();
  QuizModule.init();
  FlashcardModule.init();

  // Draw dashboard items first time
  updateDashboardStats();
});

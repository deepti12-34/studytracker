import { Storage } from './storage.js';

let reminders = Storage.get('reminders', []);
let reminderCheckInterval = null;

export const RemindersModule = {
  init() {
    this.render();
    this.setupEventListeners();
    this.startReminderChecker();
  },

  getReminders() {
    return reminders;
  },

  save() {
    Storage.set('reminders', reminders);
    if (window.updateDashboardStats) {
      window.updateDashboardStats();
    }
  },

  addReminder(text, datetime, repeat) {
    if (!text.trim() || !datetime) return;
    
    const reminder = {
      id: 'rem_' + Date.now(),
      text: text.trim(),
      datetime: new Date(datetime).toISOString(),
      repeat: repeat || 'once', // 'once', 'daily', 'weekly'
      triggered: false
    };

    reminders.push(reminder);
    this.save();
    this.render();
  },

  deleteReminder(id) {
    reminders = reminders.filter(r => r.id !== id);
    this.save();
    this.render();
  },

  playReminderSound() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const now = ctx.currentTime;
      
      const playTone = (freq, start, duration) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        osc.frequency.setValueAtTime(freq, start);
        gainNode.gain.setValueAtTime(0, start);
        gainNode.gain.linearRampToValueAtTime(0.25, start + 0.05);
        gainNode.gain.setValueAtTime(0.25, start + duration - 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.001, start + duration);
        osc.start(start);
        osc.stop(start + duration);
      };

      // Play alert pattern: two high-pitched double-beeps
      playTone(880, now, 0.12);
      playTone(880, now + 0.18, 0.12);
      
      playTone(880, now + 0.5, 0.12);
      playTone(880, now + 0.68, 0.12);
    } catch (e) {
      console.warn('Audio reminder block:', e);
    }
  },

  triggerReminder(reminder) {
    // 1. Play sound
    this.playReminderSound();

    // 2. Trigger notification
    if (Notification.permission === 'granted') {
      new Notification('Study Reminder!', {
        body: reminder.text,
        icon: 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=128&h=128&fit=crop'
      });
    } else {
      // In-app alert modal if permission denied
      this.showInAppAlert(reminder.text);
    }

    // 3. Mark triggered or update recurring time
    if (reminder.repeat === 'once') {
      reminder.triggered = true;
    } else if (reminder.repeat === 'daily') {
      const nextDate = new Date(reminder.datetime);
      nextDate.setDate(nextDate.getDate() + 1);
      reminder.datetime = nextDate.toISOString();
    } else if (reminder.repeat === 'weekly') {
      const nextDate = new Date(reminder.datetime);
      nextDate.setDate(nextDate.getDate() + 7);
      reminder.datetime = nextDate.toISOString();
    }

    this.save();
    this.render();
  },

  showInAppAlert(message) {
    const alertContainer = document.getElementById('in-app-reminder-alert');
    if (!alertContainer) return;

    const alertBox = document.createElement('div');
    alertBox.className = 'reminder-popup-toast';
    alertBox.innerHTML = `
      <div class="reminder-popup-header">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="alert-icon animate-bounce"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
        <strong>Reminder Alert!</strong>
        <button class="reminder-popup-close">&times;</button>
      </div>
      <div class="reminder-popup-body">
        ${this.escapeHtml(message)}
      </div>
    `;

    alertBox.querySelector('.reminder-popup-close').addEventListener('click', () => {
      alertBox.remove();
    });

    alertContainer.appendChild(alertBox);
    // Auto-remove after 10 seconds
    setTimeout(() => {
      if (alertBox.parentElement) {
        alertBox.remove();
      }
    }, 10000);
  },

  startReminderChecker() {
    if (reminderCheckInterval) clearInterval(reminderCheckInterval);
    
    // Check every 10 seconds for tight reaction speed
    reminderCheckInterval = setInterval(() => {
      const now = new Date();
      let changed = false;

      reminders.forEach(reminder => {
        if (!reminder.triggered) {
          const reminderTime = new Date(reminder.datetime);
          // Trigger if time matches or is in the past (e.g. if page was reload)
          if (reminderTime <= now) {
            this.triggerReminder(reminder);
            changed = true;
          }
        }
      });

      if (changed) {
        this.save();
        this.render();
      }
    }, 10000);
  },

  setupEventListeners() {
    const form = document.getElementById('reminder-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = document.getElementById('reminder-text').value;
        const datetime = document.getElementById('reminder-time').value;
        const repeat = document.getElementById('reminder-repeat').value;

        this.addReminder(text, datetime, repeat);
        form.reset();
      });
    }

    const list = document.getElementById('reminders-list');
    if (list) {
      list.addEventListener('click', (e) => {
        const deleteBtn = e.target.closest('.reminder-delete');
        if (deleteBtn) {
          const item = deleteBtn.closest('.reminder-item');
          if (item) {
            this.deleteReminder(item.dataset.id);
          }
        }
      });
    }
  },

  render() {
    const list = document.getElementById('reminders-list');
    if (!list) return;

    // Filter out triggered single reminders for display
    const activeReminders = reminders.filter(r => !r.triggered);

    if (activeReminders.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="empty-icon"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          <p>No active reminders. Add one above to keep on schedule!</p>
        </div>
      `;
      return;
    }

    // Sort by datetime ascending
    activeReminders.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));

    list.innerHTML = activeReminders.map(r => {
      const dateObj = new Date(r.datetime);
      const isPast = dateObj < new Date();
      const dateStr = dateObj.toLocaleDateString(undefined, { 
        month: 'short', 
        day: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
      });

      return `
        <div class="reminder-item ${isPast ? 'past-due' : ''}" data-id="${r.id}">
          <div class="reminder-icon-container">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          </div>
          <div class="reminder-content">
            <span class="reminder-text">${this.escapeHtml(r.text)}</span>
            <div class="reminder-meta">
              <span class="reminder-time-tag">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                ${dateStr}
              </span>
              ${r.repeat !== 'once' ? `
                <span class="reminder-repeat-tag">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
                  Repeats ${r.repeat}
                </span>
              ` : ''}
            </div>
          </div>
          <button class="reminder-delete" aria-label="Delete Reminder">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
          </button>
        </div>
      `;
    }).join('');
  },

  escapeHtml(string) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return string.replace(/[&<>"']/g, function(m) { return map[m]; });
  }
};

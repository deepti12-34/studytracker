import { Storage } from './storage.js';

let settings = Storage.get('pomodoro_settings', {
  work: 25,
  short: 5,
  long: 15,
  autoStart: false
});

let stats = Storage.get('pomodoro_stats', {
  completedSessions: 0,
  history: [] // entries like { date: 'YYYY-MM-DD', count: 1 }
});

let timerInterval = null;
let isRunning = false;
let currentMode = 'work'; // 'work', 'short', 'long'
let timeLeft = settings.work * 60;
let totalDuration = settings.work * 60;

export const PomodoroModule = {
  init() {
    this.resetTimer();
    this.setupEventListeners();
    this.updateDisplay();
    this.renderStats();
  },

  playNotificationSound() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      // Dual-tone synthesizer alert
      const playTone = (freq, startTime, duration, type = 'sine') => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        
        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(0.2, startTime + 0.05);
        gainNode.gain.setValueAtTime(0.2, startTime + duration - 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      // Play short chime sequence
      const now = ctx.currentTime;
      playTone(523.25, now, 0.15, 'triangle'); // C5
      playTone(659.25, now + 0.12, 0.15, 'triangle'); // E5
      playTone(783.99, now + 0.24, 0.15, 'triangle'); // G5
      playTone(1046.50, now + 0.36, 0.4, 'sine'); // C6
    } catch (err) {
      console.warn('AudioContext playback blocked or failed:', err);
    }
  },

  sendWebNotification(title, body) {
    if (Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=128&h=128&fit=crop'
      });
    }
  },

  updateDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    
    const minStr = String(minutes).padStart(2, '0');
    const secStr = String(seconds).padStart(2, '0');
    
    const minutesEl = document.getElementById('pomo-minutes');
    const secondsEl = document.getElementById('pomo-seconds');
    if (minutesEl) minutesEl.textContent = minStr;
    if (secondsEl) secondsEl.textContent = secStr;

    // Update browser tab title
    const modeLabel = currentMode === 'work' ? 'Focus' : 'Break';
    document.title = `${minStr}:${secStr} - ${modeLabel} | Study Planner`;

    // Update visual circle SVG
    const circle = document.getElementById('pomo-progress-ring');
    if (circle) {
      const radius = circle.r.baseVal.value;
      const circumference = radius * 2 * Math.PI;
      const progress = timeLeft / totalDuration;
      const strokeDashoffset = circumference * (1 - progress);
      circle.style.strokeDashoffset = strokeDashoffset;
    }
  },

  startTimer() {
    if (isRunning) return;
    isRunning = true;
    
    // Toggle UI state
    document.getElementById('pomo-start-pause')?.classList.add('running');
    const btnText = document.getElementById('pomo-btn-text');
    if (btnText) btnText.textContent = 'Pause';
    
    timerInterval = setInterval(() => {
      if (timeLeft > 0) {
        timeLeft--;
        this.updateDisplay();
      } else {
        this.timerCompleted();
      }
    }, 1000);
  },

  pauseTimer() {
    if (!isRunning) return;
    isRunning = false;
    clearInterval(timerInterval);
    
    document.getElementById('pomo-start-pause')?.classList.remove('running');
    const btnText = document.getElementById('pomo-btn-text');
    if (btnText) btnText.textContent = 'Start';
  },

  resetTimer() {
    this.pauseTimer();
    timeLeft = settings[currentMode] * 60;
    totalDuration = timeLeft;
    this.updateDisplay();
  },

  timerCompleted() {
    this.pauseTimer();
    this.playNotificationSound();
    
    if (currentMode === 'work') {
      this.sendWebNotification('Focus Session Complete!', 'Time for a well-deserved break.');
      this.logStats();
      currentMode = 'short'; // Switch to break automatically
    } else {
      this.sendWebNotification('Break Time Over!', 'Let\'s get back to focusing.');
      currentMode = 'work';
    }

    // Toggle active state styling on mode tags
    this.updateActiveModeTab();

    timeLeft = settings[currentMode] * 60;
    totalDuration = timeLeft;
    this.updateDisplay();

    if (settings.autoStart) {
      setTimeout(() => this.startTimer(), 1000);
    }
  },

  switchMode(mode) {
    if (currentMode === mode && isRunning) return;
    currentMode = mode;
    this.updateActiveModeTab();
    this.resetTimer();
  },

  updateActiveModeTab() {
    const tabs = ['work', 'short', 'long'];
    tabs.forEach(t => {
      const btn = document.getElementById(`pomo-mode-${t}`);
      if (btn) {
        if (t === currentMode) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      }
    });
  },

  logStats() {
    stats.completedSessions++;
    
    const today = new Date().toISOString().split('T')[0];
    const historyEntry = stats.history.find(h => h.date === today);
    if (historyEntry) {
      historyEntry.count++;
    } else {
      stats.history.push({ date: today, count: 1 });
    }
    
    // Limit history length to last 30 days
    if (stats.history.length > 30) {
      stats.history.shift();
    }

    Storage.set('pomodoro_stats', stats);
    this.renderStats();

    if (window.updateDashboardStats) {
      window.updateDashboardStats();
    }
  },

  renderStats() {
    const totalEl = document.getElementById('pomo-stats-total');
    if (totalEl) {
      totalEl.textContent = stats.completedSessions;
    }
  },

  setupEventListeners() {
    const playPauseBtn = document.getElementById('pomo-start-pause');
    if (playPauseBtn) {
      playPauseBtn.addEventListener('click', () => {
        if (isRunning) {
          this.pauseTimer();
        } else {
          this.startTimer();
        }
      });
    }

    const resetBtn = document.getElementById('pomo-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => this.resetTimer());
    }

    const modeWork = document.getElementById('pomo-mode-work');
    const modeShort = document.getElementById('pomo-mode-short');
    const modeLong = document.getElementById('pomo-mode-long');

    if (modeWork) modeWork.addEventListener('click', () => this.switchMode('work'));
    if (modeShort) modeShort.addEventListener('click', () => this.switchMode('short'));
    if (modeLong) modeLong.addEventListener('click', () => this.switchMode('long'));

    // Config form
    const configForm = document.getElementById('pomo-settings-form');
    if (configForm) {
      // Set initial fields
      document.getElementById('pomo-set-work').value = settings.work;
      document.getElementById('pomo-set-short').value = settings.short;
      document.getElementById('pomo-set-long').value = settings.long;
      document.getElementById('pomo-set-autostart').checked = settings.autoStart;

      configForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const w = parseInt(document.getElementById('pomo-set-work').value) || 25;
        const s = parseInt(document.getElementById('pomo-set-short').value) || 5;
        const l = parseInt(document.getElementById('pomo-set-long').value) || 15;
        const auto = document.getElementById('pomo-set-autostart').checked;

        settings = { work: w, short: s, long: l, autoStart: auto };
        Storage.set('pomodoro_settings', settings);
        
        // Reset current view with new settings
        this.resetTimer();
        
        // Trigger alert banner
        const toast = document.getElementById('pomo-toast');
        if (toast) {
          toast.classList.add('visible');
          setTimeout(() => toast.classList.remove('visible'), 2500);
        }
      });
    }
  }
};

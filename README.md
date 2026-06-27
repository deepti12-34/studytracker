# StudyTracker - Your Ultimate AI-Powered Study Companion

Welcome to **StudyTracker**, a premium, high-fidelity single-page web application designed to optimize your study habits, manage tasks, track focus sessions, and reinforce learning through flashcards and quizzes.

This application is built with zero external framework dependencies using **Vanilla HTML5, CSS3, and ES6 JavaScript Modules**, ensuring lightning-fast load times and seamless offline capabilities.

---

## 🗺️ System Architecture & File Structure

Here is a visual outline of how the modules interact with the main application page and the browser's local storage:

```mermaid
graph TD
    A[index.html - View Shell] --> B[app.js - Coordinator & Router]
    B --> C[todo.js - Task Manager]
    B --> D[pomodoro.js - Focus Timer]
    B --> E[flashcards.js - Flashcard Decks]
    B --> F[quizzes.js - Custom Exams]
    B --> G[reminders.js - Scheduled Alarms]
    
    B <--> H[(Browser LocalStorage)]
    C <--> H
    D <--> H
    E <--> H
    F <--> H
    G <--> H
    
    G --> I[HTML5 Notification API]
    G --> J[In-App Custom Modal Dialog]
    D --> K[Web Audio API Tone Synth]
```

### File Layout
- `/index.html`: Entry view structure, side nav bar, and dynamic modal dialog overlays.
- `/style.css`: Design system rules (glassmorphic dark/light styles, theme custom variables, layout grids, 3D transform animations).
- `/src/app.js`: Root bootstrapper. Handles router, theme toggles, dashboard metrics consolidation, and global local storage saves.
- `/src/todo.js`: Manages tasks addition, priority weights, due dates, categories, and item completions.
- `/src/pomodoro.js`: Implements the session intervals, countdown clock, SVG progress ring, and beep tones.
- `/src/flashcards.js`: Manages creating decks, card editor lists, 3D flipping card mechanics, and study summary views.
- `/src/quizzes.js`: Handles quiz creation UI, play session answer selections, and scoring.
- `/src/reminders.js`: Active alarm checking interval running every 5 seconds, triggering alerts on expiration.

---

## 🔄 Core Feature Workflows

### 1. Pomodoro Timer State Transition
```mermaid
stateDiagram-v2
    [*] --> FocusMode : Default Mode
    FocusMode --> FocusRunning : Click Start
    FocusRunning --> FocusPaused : Click Pause
    FocusPaused --> FocusRunning : Click Resume
    FocusRunning --> BreakMode : Timer Reaches 0:00 (Play Beep Sound)
    BreakMode --> BreakRunning : Click Start
    BreakRunning --> FocusMode : Timer Reaches 0:00
    
    FocusRunning --> FocusMode : Click Reset
    BreakRunning --> BreakMode : Click Reset
```

### 2. Flashcard Active Recall Loop
```mermaid
graph LR
    A[Decks Grid] -->|Click Study| B[Load Card 1]
    B -->|Click Card or press Space| C[Flip Card - Show Answer]
    C -->|Choose Rating| D{Knew It?}
    D -->|Yes| E[Increment Known count]
    D -->|No| F[Increment Review count]
    E --> G[Increment Card Index]
    F --> G
    G --> H{More Cards left?}
    H -->|Yes| B
    H -->|No| I[Show Study Score Summary]
    I -->|Click Finish| A
```

### 3. Active Background Reminders Checking
```mermaid
graph TD
    A[Schedule Reminder Form] -->|Save| B[Add to State & localstorage]
    C[Every 5 Seconds Interval Check] --> D{Any Reminder Time <= Now?}
    D -->|No| C
    D -->|Yes| E{Triggered already?}
    E -->|Yes| C
    E -->|No| F[Set triggered = true]
    F --> G[Fire Alarm Visual Modal]
    F --> H[Play Web Audio Tone]
    F --> I[Send OS Desktop Notification]
    G & H & I --> J[Update Dashboard Next Alarm display]
    J --> C
```

---

## 📖 Detailed User Guide

### 📋 To-Do List Module
1. **Create Tasks**: Click **Create Task** to open the dialog. Set a title, due date, category tag (e.g., *Maths*), and priority weight.
2. **Filters & Sorting**: Use the sidebar options to filter by category or priority status (High/Medium/Low) or sort the list chronologically by due date.
3. **Completions**: Click the checkmark box on a task to complete it. Staged analytics are recalculated and update the Dashboard progress circle immediately.

### ⏱️ Pomodoro Focus Timer
1. **Session Length**: The default configuration is *25 mins Focus*, *5 mins Short Break*, and *15 mins Long Break*. Custom lengths can be configured by clicking the **Settings Gear** button.
2. **Alerts**: Upon completion of a focus block, a triple-tone synthesizer plays, an in-app visual modal alert pops up, and the view switches to break mode.

### 🎴 Flashcard Learning Decks
1. **Deck Creator**: Create flashcard categories (e.g. *Biology*, *French Vocab*).
2. **Adding Cards**: Click **Edit** on a deck to add term definitions and question/answer pairs.
3. **Study Session**: Click **Study** to begin. The card appears in a glass box. Click it to trigger a 3D flip card transition. Rate your retention by choosing **I Knew It!** or **Need Review Again** to track metrics.

### ✍️ Quiz Maker System
1. **Quiz Setup**: Create custom quizzes and click **Edit** to insert questions.
2. **Types**: Supports Multiple Choice (4 choices) or True/False questions.
3. **Exam Session**: Click **Take Quiz** to run. Options show visual correct (green) or incorrect (red) feedback immediately after a selection is made.

### 🔔 Custom Alarm Reminders
1. **Adding Reminders**: Fill out the alarm form with a title and date/time.
2. **OS Desktop Notifications**: Click **Enable Desktop Alerts** to permit the browser to send system alerts even when working on other browser tabs.

---

## 🚀 Setting Up Locally & Remote Pushing

### A. Run Locally
To run the project, serve the directory using any HTTP server:
- If Node is installed: `npx http-server`
- If Python is installed: `python -m http.server 8000`
- Open `http://localhost:8000/` in your browser.

### B. Push to GitHub
If you want to push this code to a remote repository on GitHub:
1. Initialize the repository:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: StudyTracker application"
   ```
2. Configure remote link:
   ```bash
   git remote add origin https://github.com/your-username/studytracker.git
   git branch -M main
   ```
3. Push to your account:
   ```bash
   git push -u origin main
   ```

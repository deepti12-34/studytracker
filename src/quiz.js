import { Storage } from './storage.js';

// Pre-seeded starter quizzes so the user has content immediately
const seedQuizzes = [
  {
    id: 'quiz_seed_1',
    title: 'Effective Memory & Study Techniques',
    questions: [
      {
        question: 'What is the "Spaced Repetition" learning technique based on?',
        options: [
          'Studying for 10 hours straight before an exam',
          'Reviewing information at increasing intervals over time',
          'Reading the same textbook chapter 5 times in a row',
          'Writing summary notes in different colored inks'
        ],
        correct: 1
      },
      {
        question: 'Which method uses a 25-minute study block followed by a 5-minute break?',
        options: [
          'Leitner System',
          'Feynman Technique',
          'Pomodoro Technique',
          'SQ3R Method'
        ],
        correct: 2
      },
      {
        question: 'The Feynman Technique is best summarized by which action?',
        options: [
          'Explaining a concept in simple terms as if teaching a child',
          'Creating visual mind maps for every textbook chapter',
          'Memorizing raw facts using mnemonic acronyms',
          'Solving as many practice exam papers as possible'
        ],
        correct: 0
      }
    ]
  },
  {
    id: 'quiz_seed_2',
    title: 'Web Development Core Basics',
    questions: [
      {
        question: 'What does CSS stand for?',
        options: [
          'Creative Style Sheets',
          'Computer Style Sheets',
          'Cascading Style Sheets',
          'Colorful Style Sheets'
        ],
        correct: 2
      },
      {
        question: 'Which HTML5 element is used to represent self-contained composition (e.g. blog post)?',
        options: [
          '<section>',
          '<article>',
          '<div>',
          '<aside>'
        ],
        correct: 1
      },
      {
        question: 'Which of the following is NOT a JavaScript primitive data type?',
        options: [
          'String',
          'Boolean',
          'Array',
          'Undefined'
        ],
        correct: 2
      }
    ]
  }
];

let quizzes = Storage.get('quizzes', seedQuizzes);

// Active quiz playing state
let activeQuiz = null;
let currentQuestionIndex = 0;
let score = 0;
let userAnswers = []; // records selected indices

export const QuizModule = {
  init() {
    this.renderQuizList();
    this.setupEventListeners();
  },

  getQuizzes() {
    return quizzes;
  },

  save() {
    Storage.set('quizzes', quizzes);
    if (window.updateDashboardStats) {
      window.updateDashboardStats();
    }
  },

  addQuiz(title, questions) {
    if (!title.trim() || !questions.length) return;
    const newQuiz = {
      id: 'quiz_' + Date.now(),
      title: title.trim(),
      questions
    };
    quizzes.push(newQuiz);
    this.save();
    this.renderQuizList();
  },

  deleteQuiz(id) {
    quizzes = quizzes.filter(q => q.id !== id);
    this.save();
    this.renderQuizList();
  },

  setupEventListeners() {
    // Nav to Creator
    const newQuizBtn = document.getElementById('quiz-btn-new');
    if (newQuizBtn) {
      newQuizBtn.addEventListener('click', () => {
        this.showView('creator');
      });
    }

    // Back to List buttons
    document.querySelectorAll('.quiz-btn-back').forEach(btn => {
      btn.addEventListener('click', () => {
        activeQuiz = null;
        this.showView('list');
        this.renderQuizList();
      });
    });

    // Handle play interaction click (options)
    const optionsContainer = document.getElementById('quiz-play-options');
    if (optionsContainer) {
      optionsContainer.addEventListener('click', (e) => {
        const optionBtn = e.target.closest('.quiz-option-btn');
        if (!optionBtn || optionBtn.disabled) return;

        const selectedIdx = parseInt(optionBtn.dataset.index);
        this.handleAnswerSelection(selectedIdx);
      });
    }

    // Next Question Button
    const nextBtn = document.getElementById('quiz-play-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        this.goToNextQuestion();
      });
    }

    // Creator logic: Add Question card
    const addQCardBtn = document.getElementById('quiz-creator-add-q');
    if (addQCardBtn) {
      addQCardBtn.addEventListener('click', () => {
        this.addQuestionFieldToCreator();
      });
    }

    // Save Quiz Form
    const creatorForm = document.getElementById('quiz-creator-form');
    if (creatorForm) {
      creatorForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveCreatedQuiz();
      });
    }
  },

  showView(viewName) {
    const views = ['list', 'play', 'results', 'creator'];
    views.forEach(v => {
      const container = document.getElementById(`quiz-view-${v}`);
      if (container) {
        if (v === viewName) {
          container.classList.remove('hidden');
        } else {
          container.classList.add('hidden');
        }
      }
    });
  },

  renderQuizList() {
    const container = document.getElementById('quiz-list-container');
    if (!container) return;

    if (quizzes.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="empty-icon"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>
          <p>No quizzes available yet. Create one to test your learning!</p>
        </div>
      `;
      return;
    }

    container.innerHTML = quizzes.map(q => `
      <div class="quiz-card" data-id="${q.id}">
        <div class="quiz-card-info">
          <h3>${this.escapeHtml(q.title)}</h3>
          <span class="quiz-card-qcount">${q.questions.length} Questions</span>
        </div>
        <div class="quiz-card-actions">
          <button class="quiz-card-btn-play btn-glow" aria-label="Start Quiz">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            Start
          </button>
          ${!q.id.startsWith('quiz_seed_') ? `
            <button class="quiz-card-btn-delete" aria-label="Delete Quiz">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          ` : '<span class="preset-tag">Preset</span>'}
        </div>
      </div>
    `).join('');

    // Attach listeners dynamically
    container.querySelectorAll('.quiz-card').forEach(card => {
      const qid = card.dataset.id;
      
      card.querySelector('.quiz-card-btn-play').addEventListener('click', () => {
        this.startQuiz(qid);
      });

      const delBtn = card.querySelector('.quiz-card-btn-delete');
      if (delBtn) {
        delBtn.addEventListener('click', () => {
          this.deleteQuiz(qid);
        });
      }
    });
  },

  startQuiz(id) {
    activeQuiz = quizzes.find(q => q.id === id);
    if (!activeQuiz) return;

    currentQuestionIndex = 0;
    score = 0;
    userAnswers = [];

    const titleEl = document.getElementById('quiz-play-title');
    if (titleEl) titleEl.textContent = activeQuiz.title;

    this.showView('play');
    this.renderCurrentQuestion();
  },

  renderCurrentQuestion() {
    if (!activeQuiz) return;
    const question = activeQuiz.questions[currentQuestionIndex];
    
    // Progress UI
    const progressText = document.getElementById('quiz-play-progress-text');
    const progressBar = document.getElementById('quiz-play-progress-fill');
    
    const count = activeQuiz.questions.length;
    const percent = ((currentQuestionIndex) / count) * 100;
    
    if (progressText) progressText.textContent = `Question ${currentQuestionIndex + 1} of ${count}`;
    if (progressBar) progressBar.style.width = `${percent}%`;

    // Question title
    const qTextEl = document.getElementById('quiz-play-qtext');
    if (qTextEl) qTextEl.textContent = question.question;

    // Options list
    const optionsContainer = document.getElementById('quiz-play-options');
    if (optionsContainer) {
      optionsContainer.innerHTML = question.options.map((opt, idx) => `
        <button class="quiz-option-btn" data-index="${idx}">
          <span class="quiz-option-letter">${String.fromCharCode(65 + idx)}</span>
          <span class="quiz-option-text">${this.escapeHtml(opt)}</span>
        </button>
      `).join('');
    }

    // Hide Next Button initially
    const nextBtn = document.getElementById('quiz-play-next');
    if (nextBtn) {
      nextBtn.classList.add('hidden');
      nextBtn.textContent = (currentQuestionIndex === count - 1) ? 'Finish Quiz' : 'Next Question';
    }
  },

  handleAnswerSelection(selectedIdx) {
    const question = activeQuiz.questions[currentQuestionIndex];
    const isCorrect = selectedIdx === question.correct;
    
    userAnswers.push(selectedIdx);
    if (isCorrect) {
      score++;
    }

    // Disable all options and show colors
    const optionsContainer = document.getElementById('quiz-play-options');
    const buttons = optionsContainer.querySelectorAll('.quiz-option-btn');
    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === question.correct) {
        btn.classList.add('correct');
      } else if (idx === selectedIdx) {
        btn.classList.add('incorrect');
      }
    });

    // Reveal next button
    const nextBtn = document.getElementById('quiz-play-next');
    if (nextBtn) {
      nextBtn.classList.remove('hidden');
    }
  },

  goToNextQuestion() {
    currentQuestionIndex++;
    if (currentQuestionIndex < activeQuiz.questions.length) {
      this.renderCurrentQuestion();
    } else {
      this.finishQuiz();
    }
  },

  finishQuiz() {
    this.showView('results');
    
    const scoreValEl = document.getElementById('quiz-result-score');
    const totalValEl = document.getElementById('quiz-result-total');
    const percentageEl = document.getElementById('quiz-result-percentage');
    const feedbackEl = document.getElementById('quiz-result-feedback');

    const total = activeQuiz.questions.length;
    const pct = Math.round((score / total) * 100);

    if (scoreValEl) scoreValEl.textContent = score;
    if (totalValEl) totalValEl.textContent = total;
    if (percentageEl) percentageEl.textContent = `${pct}%`;

    // Visual score ring update
    const ring = document.getElementById('quiz-result-ring');
    if (ring) {
      const radius = ring.r.baseVal.value;
      const circumference = radius * 2 * Math.PI;
      const dashOffset = circumference * (1 - (score / total));
      ring.style.strokeDashoffset = dashOffset;
    }

    let feedback = '';
    if (pct === 100) {
      feedback = 'Perfect Score! You\'ve mastered this topic.';
    } else if (pct >= 80) {
      feedback = 'Great job! You have a solid grasp of these concepts.';
    } else if (pct >= 50) {
      feedback = 'Good attempt. A bit more review and you will master this!';
    } else {
      feedback = 'Don\'t give up. Spend some time studying the cards and try again.';
    }

    if (feedbackEl) feedbackEl.textContent = feedback;

    // Retry and Done triggers
    const retryBtn = document.getElementById('quiz-result-btn-retry');
    if (retryBtn) {
      retryBtn.onclick = () => this.startQuiz(activeQuiz.id);
    }
  },

  addQuestionFieldToCreator() {
    const list = document.getElementById('quiz-creator-questions-list');
    if (!list) return;

    const qCount = list.querySelectorAll('.quiz-creator-qcard').length;
    const qCard = document.createElement('div');
    qCard.className = 'quiz-creator-qcard glass-panel';
    qCard.innerHTML = `
      <div class="qcard-header">
        <h4>Question ${qCount + 1}</h4>
        ${qCount > 0 ? `<button type="button" class="qcard-remove-btn">&times;</button>` : ''}
      </div>
      <div class="form-group">
        <label>Question Text</label>
        <input type="text" class="qcard-question-text" required placeholder="e.g. What is 2 + 2?">
      </div>
      <div class="qcard-options-grid">
        <div class="form-group">
          <label>Option A</label>
          <input type="text" class="qcard-opt-0" required placeholder="Option A">
        </div>
        <div class="form-group">
          <label>Option B</label>
          <input type="text" class="qcard-opt-1" required placeholder="Option B">
        </div>
        <div class="form-group">
          <label>Option C</label>
          <input type="text" class="qcard-opt-2" required placeholder="Option C">
        </div>
        <div class="form-group">
          <label>Option D</label>
          <input type="text" class="qcard-opt-3" required placeholder="Option D">
        </div>
      </div>
      <div class="form-group">
        <label>Correct Option</label>
        <select class="qcard-correct" required>
          <option value="0">Option A</option>
          <option value="1">Option B</option>
          <option value="2">Option C</option>
          <option value="3">Option D</option>
        </select>
      </div>
    `;

    // Remove Q card logic
    const removeBtn = qCard.querySelector('.qcard-remove-btn');
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        qCard.remove();
        this.renumberCreatorQuestions();
      });
    }

    list.appendChild(qCard);
  },

  renumberCreatorQuestions() {
    const list = document.getElementById('quiz-creator-questions-list');
    const cards = list.querySelectorAll('.quiz-creator-qcard');
    cards.forEach((card, idx) => {
      card.querySelector('h4').textContent = `Question ${idx + 1}`;
    });
  },

  saveCreatedQuiz() {
    const titleInput = document.getElementById('quiz-creator-title');
    const title = titleInput.value;

    const list = document.getElementById('quiz-creator-questions-list');
    const cards = list.querySelectorAll('.quiz-creator-qcard');
    const questions = [];

    cards.forEach(card => {
      const qText = card.querySelector('.qcard-question-text').value;
      const o0 = card.querySelector('.qcard-opt-0').value;
      const o1 = card.querySelector('.qcard-opt-1').value;
      const o2 = card.querySelector('.qcard-opt-2').value;
      const o3 = card.querySelector('.qcard-opt-3').value;
      const correctIdx = parseInt(card.querySelector('.qcard-correct').value);

      questions.push({
        question: qText,
        options: [o0, o1, o2, o3],
        correct: correctIdx
      });
    });

    this.addQuiz(title, questions);
    
    // Clear and redirect
    titleInput.value = '';
    list.innerHTML = '';
    this.addQuestionFieldToCreator(); // seed first empty question card
    this.showView('list');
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

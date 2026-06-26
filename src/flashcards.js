import { Storage } from './storage.js';

const seedDecks = [
  {
    id: 'deck_seed_1',
    title: 'Study & Cognition Key Terms',
    cards: [
      {
        front: 'Active Recall',
        back: 'A testing method where you actively stimulate your memory for a piece of information, rather than passively reading it.',
        mastered: false
      },
      {
        front: 'Leitner System',
        back: 'A flashcard study method using boxes representing learning intervals. Correct answers move cards up, incorrect ones send them back.',
        mastered: false
      },
      {
        front: 'Spaced Repetition',
        back: 'An learning technique that schedules review sessions right at the point you are about to forget the information.',
        mastered: false
      },
      {
        front: 'Cognitive Load Theory',
        back: 'The amount of mental effort being used in the working memory, which has a finite capacity.',
        mastered: false
      }
    ]
  }
];

let decks = Storage.get('flashcard_decks', seedDecks);

let activeDeck = null;
let currentCardIndex = 0;
let reviewList = []; // tracks indexes of cards that need review
let masteredList = []; // tracks indexes of cards that are mastered in this session

export const FlashcardModule = {
  init() {
    this.renderDeckList();
    this.setupEventListeners();
  },

  getDecks() {
    return decks;
  },

  save() {
    Storage.set('flashcard_decks', decks);
    if (window.updateDashboardStats) {
      window.updateDashboardStats();
    }
  },

  addDeck(title, cards) {
    if (!title.trim() || !cards.length) return;
    const newDeck = {
      id: 'deck_' + Date.now(),
      title: title.trim(),
      cards
    };
    decks.push(newDeck);
    this.save();
    this.renderDeckList();
  },

  deleteDeck(id) {
    decks = decks.filter(d => d.id !== id);
    this.save();
    this.renderDeckList();
  },

  setupEventListeners() {
    // Nav to Creator
    const newDeckBtn = document.getElementById('deck-btn-new');
    if (newDeckBtn) {
      newDeckBtn.addEventListener('click', () => {
        this.showView('creator');
      });
    }

    // Back to List
    document.querySelectorAll('.deck-btn-back').forEach(btn => {
      btn.addEventListener('click', () => {
        activeDeck = null;
        this.showView('list');
        this.renderDeckList();
      });
    });

    // Flip card trigger
    const flashcardWidget = document.getElementById('flashcard-widget');
    if (flashcardWidget) {
      flashcardWidget.addEventListener('click', (e) => {
        // Only flip if not clicking action buttons
        if (!e.target.closest('.card-action-btn')) {
          flashcardWidget.classList.toggle('flipped');
        }
      });
    }

    // Need Review button
    const reviewBtn = document.getElementById('card-btn-review');
    if (reviewBtn) {
      reviewBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleCardFeedback(false);
      });
    }

    // Learned button
    const learnedBtn = document.getElementById('card-btn-learned');
    if (learnedBtn) {
      learnedBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleCardFeedback(true);
      });
    }

    // Add card in creator
    const creatorAddCardBtn = document.getElementById('deck-creator-add-card');
    if (creatorAddCardBtn) {
      creatorAddCardBtn.addEventListener('click', () => {
        this.addCardFieldToCreator();
      });
    }

    // Creator Form
    const creatorForm = document.getElementById('deck-creator-form');
    if (creatorForm) {
      creatorForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveCreatedDeck();
      });
    }
  },

  showView(viewName) {
    const views = ['list', 'play', 'results', 'creator'];
    views.forEach(v => {
      const container = document.getElementById(`deck-view-${v}`);
      if (container) {
        if (v === viewName) {
          container.classList.remove('hidden');
        } else {
          container.classList.add('hidden');
        }
      }
    });
  },

  renderDeckList() {
    const container = document.getElementById('deck-list-container');
    if (!container) return;

    if (decks.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="empty-icon"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M6 6h10M6 10h10"/></svg>
          <p>No flashcard decks found. Create one to kickstart learning!</p>
        </div>
      `;
      return;
    }

    container.innerHTML = decks.map(d => `
      <div class="deck-card" data-id="${d.id}">
        <div class="deck-card-info">
          <h3>${this.escapeHtml(d.title)}</h3>
          <span class="deck-card-count">${d.cards.length} Cards</span>
        </div>
        <div class="deck-card-actions">
          <button class="deck-card-btn-play btn-glow" aria-label="Study Deck">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            Study
          </button>
          ${!d.id.startsWith('deck_seed_') ? `
            <button class="deck-card-btn-delete" aria-label="Delete Deck">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          ` : '<span class="preset-tag">Preset</span>'}
        </div>
      </div>
    `).join('');

    // Attach list events
    container.querySelectorAll('.deck-card').forEach(card => {
      const did = card.dataset.id;
      card.querySelector('.deck-card-btn-play').addEventListener('click', () => {
        this.startStudySession(did);
      });
      const delBtn = card.querySelector('.deck-card-btn-delete');
      if (delBtn) {
        delBtn.addEventListener('click', () => {
          this.deleteDeck(did);
        });
      }
    });
  },

  startStudySession(id) {
    activeDeck = decks.find(d => d.id === id);
    if (!activeDeck) return;

    currentCardIndex = 0;
    reviewList = [];
    masteredList = [];

    const titleEl = document.getElementById('deck-play-title');
    if (titleEl) titleEl.textContent = activeDeck.title;

    this.showView('play');
    this.renderCurrentCard();
  },

  renderCurrentCard() {
    if (!activeDeck) return;
    const card = activeDeck.cards[currentCardIndex];
    
    // Progress
    const progressText = document.getElementById('deck-play-progress-text');
    const progressBar = document.getElementById('deck-play-progress-fill');
    
    const count = activeDeck.cards.length;
    const percent = ((currentCardIndex) / count) * 100;
    
    if (progressText) progressText.textContent = `Card ${currentCardIndex + 1} of ${count}`;
    if (progressBar) progressBar.style.width = `${percent}%`;

    // Visual cards
    const widget = document.getElementById('flashcard-widget');
    if (widget) {
      widget.classList.remove('flipped'); // Reset flip state
    }

    const frontVal = document.getElementById('card-front-value');
    const backVal = document.getElementById('card-back-value');

    if (frontVal) frontVal.textContent = card.front;
    if (backVal) backVal.textContent = card.back;
  },

  handleCardFeedback(isMastered) {
    if (isMastered) {
      masteredList.push(currentCardIndex);
      activeDeck.cards[currentCardIndex].mastered = true;
    } else {
      reviewList.push(currentCardIndex);
      activeDeck.cards[currentCardIndex].mastered = false;
    }

    // Save state back to lists
    this.save();

    // Move to next card
    currentCardIndex++;
    if (currentCardIndex < activeDeck.cards.length) {
      this.renderCurrentCard();
    } else {
      this.finishSession();
    }
  },

  finishSession() {
    this.showView('results');

    const totalEl = document.getElementById('deck-result-total');
    const masteredEl = document.getElementById('deck-result-mastered');
    const reviewEl = document.getElementById('deck-result-review');
    const actionFeedbackEl = document.getElementById('deck-result-feedback');

    const total = activeDeck.cards.length;
    const masteredCount = masteredList.length;
    const reviewCount = reviewList.length;

    if (totalEl) totalEl.textContent = total;
    if (masteredEl) masteredEl.textContent = masteredCount;
    if (reviewEl) reviewEl.textContent = reviewCount;

    let feed = '';
    if (masteredCount === total) {
      feed = 'Excellent Work! You\'ve mastered all cards in this deck.';
    } else if (masteredCount >= total / 2) {
      feed = 'Good job! Keep reviewing the remaining terms to perfect your score.';
    } else {
      feed = 'Keep practicing! Reviewing these cards repeatedly builds stronger memory pathways.';
    }

    if (actionFeedbackEl) actionFeedbackEl.textContent = feed;

    const restartBtn = document.getElementById('deck-result-btn-retry');
    if (restartBtn) {
      restartBtn.onclick = () => this.startStudySession(activeDeck.id);
    }
  },

  addCardFieldToCreator() {
    const list = document.getElementById('deck-creator-cards-list');
    if (!list) return;

    const count = list.querySelectorAll('.deck-creator-card').length;
    const cardEl = document.createElement('div');
    cardEl.className = 'deck-creator-card glass-panel';
    cardEl.innerHTML = `
      <div class="qcard-header">
        <h4>Card ${count + 1}</h4>
        ${count > 0 ? `<button type="button" class="qcard-remove-btn">&times;</button>` : ''}
      </div>
      <div class="form-group">
        <label>Front / Question</label>
        <input type="text" class="card-front-input" required placeholder="e.g. Active Recall">
      </div>
      <div class="form-group">
        <label>Back / Definition</label>
        <textarea class="card-back-input" required placeholder="e.g. A learning technique where memory is actively stimulated..." rows="3"></textarea>
      </div>
    `;

    // Remove logic
    const removeBtn = cardEl.querySelector('.qcard-remove-btn');
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        cardEl.remove();
        this.renumberCreatorCards();
      });
    }

    list.appendChild(cardEl);
  },

  renumberCreatorCards() {
    const list = document.getElementById('deck-creator-cards-list');
    const cards = list.querySelectorAll('.deck-creator-card');
    cards.forEach((card, idx) => {
      card.querySelector('h4').textContent = `Card ${idx + 1}`;
    });
  },

  saveCreatedDeck() {
    const titleInput = document.getElementById('deck-creator-title');
    const title = titleInput.value;

    const list = document.getElementById('deck-creator-cards-list');
    const cardElements = list.querySelectorAll('.deck-creator-card');
    const cards = [];

    cardElements.forEach(el => {
      const front = el.querySelector('.card-front-input').value;
      const back = el.querySelector('.card-back-input').value;
      cards.push({ front, back, mastered: false });
    });

    this.addDeck(title, cards);

    // Clear and redirect
    titleInput.value = '';
    list.innerHTML = '';
    this.addCardFieldToCreator(); // Seed empty card field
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

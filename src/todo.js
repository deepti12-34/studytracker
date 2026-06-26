import { Storage } from './storage.js';

let tasks = Storage.get('todo', []);

export const TodoModule = {
  init() {
    this.render();
    this.setupEventListeners();
  },

  getTasks() {
    return tasks;
  },

  save() {
    Storage.set('todo', tasks);
    // Trigger dashboard updates if needed
    if (window.updateDashboardStats) {
      window.updateDashboardStats();
    }
  },

  addTask(text, priority, category, dueDate) {
    if (!text.trim()) return;
    const task = {
      id: 'task_' + Date.now(),
      text: text.trim(),
      completed: false,
      priority: priority || 'medium',
      category: category || 'Study',
      dueDate: dueDate || ''
    };
    tasks.push(task);
    this.save();
    this.render();
  },

  toggleTask(id) {
    tasks = tasks.map(task => 
      task.id === id ? { ...task, completed: !task.completed } : task
    );
    this.save();
    this.render();
  },

  deleteTask(id) {
    tasks = tasks.filter(task => task.id !== id);
    this.save();
    this.render();
  },

  clearCompleted() {
    tasks = tasks.filter(task => !task.completed);
    this.save();
    this.render();
  },

  setupEventListeners() {
    const form = document.getElementById('todo-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('todo-input');
        const priority = document.getElementById('todo-priority').value;
        const category = document.getElementById('todo-category').value;
        const dueDate = document.getElementById('todo-due-date').value;
        
        this.addTask(input.value, priority, category, dueDate);
        input.value = '';
        document.getElementById('todo-due-date').value = '';
      });
    }

    // Delegation for dynamic items
    const list = document.getElementById('todo-list');
    if (list) {
      list.addEventListener('click', (e) => {
        const target = e.target;
        const item = target.closest('.todo-item');
        if (!item) return;
        const id = item.dataset.id;

        if (target.classList.contains('todo-checkbox') || target.closest('.todo-checkbox')) {
          this.toggleTask(id);
        } else if (target.classList.contains('todo-delete') || target.closest('.todo-delete')) {
          this.deleteTask(id);
        }
      });
    }

    // Filter controls
    const filters = ['todo-filter-status', 'todo-filter-priority', 'todo-filter-category', 'todo-search'];
    filters.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', () => this.render());
        el.addEventListener('input', () => this.render());
      }
    });

    const clearBtn = document.getElementById('todo-clear-completed');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => this.clearCompleted());
    }
  },

  render() {
    const list = document.getElementById('todo-list');
    if (!list) return;

    // Read filters
    const statusFilter = document.getElementById('todo-filter-status')?.value || 'all';
    const priorityFilter = document.getElementById('todo-filter-priority')?.value || 'all';
    const categoryFilter = document.getElementById('todo-filter-category')?.value || 'all';
    const searchQuery = (document.getElementById('todo-search')?.value || '').toLowerCase();

    // Filter tasks
    const filteredTasks = tasks.filter(task => {
      const matchesStatus = 
        statusFilter === 'all' || 
        (statusFilter === 'active' && !task.completed) || 
        (statusFilter === 'completed' && task.completed);
      
      const matchesPriority = 
        priorityFilter === 'all' || 
        task.priority === priorityFilter;

      const matchesCategory = 
        categoryFilter === 'all' || 
        task.category === categoryFilter;

      const matchesSearch = 
        task.text.toLowerCase().includes(searchQuery) || 
        task.category.toLowerCase().includes(searchQuery);

      return matchesStatus && matchesPriority && matchesCategory && matchesSearch;
    });

    // Sort: incomplete first, then by priority (high > medium > low), then by date
    const priorityWeight = { high: 3, medium: 2, low: 1 };
    filteredTasks.sort((a, b) => {
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      const weightDiff = priorityWeight[b.priority] - priorityWeight[a.priority];
      if (weightDiff !== 0) return weightDiff;
      if (a.dueDate && b.dueDate) {
        return new Date(a.dueDate) - new Date(b.dueDate);
      }
      return a.dueDate ? -1 : (b.dueDate ? 1 : 0);
    });

    // Render HTML
    if (filteredTasks.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="empty-icon"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>
          <p>No tasks found. Try adding a task or changing your filters!</p>
        </div>
      `;
      return;
    }

    list.innerHTML = filteredTasks.map(task => {
      const isOverdue = task.dueDate && new Date(task.dueDate) < new Date().setHours(0,0,0,0) && !task.completed;
      let dateString = '';
      if (task.dueDate) {
        const dateObj = new Date(task.dueDate);
        dateString = dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      }

      return `
        <div class="todo-item ${task.completed ? 'completed' : ''} priority-${task.priority}" data-id="${task.id}">
          <div class="todo-checkbox-wrapper">
            <button class="todo-checkbox" aria-label="Toggle Complete">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="check-icon"><polyline points="20 6 9 17 4 12"/></svg>
            </button>
          </div>
          <div class="todo-content">
            <span class="todo-text">${this.escapeHtml(task.text)}</span>
            <div class="todo-meta">
              <span class="todo-tag category-tag">${task.category}</span>
              <span class="todo-tag priority-tag">${task.priority}</span>
              ${task.dueDate ? `
                <span class="todo-tag date-tag ${isOverdue ? 'overdue' : ''}">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  ${dateString} ${isOverdue ? '(Overdue)' : ''}
                </span>
              ` : ''}
            </div>
          </div>
          <button class="todo-delete" aria-label="Delete Task">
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

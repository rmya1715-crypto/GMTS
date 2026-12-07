import { useState, useEffect } from 'react';
import CalendarView from './components/CalendarView.jsx';
import TaskForm from './components/TaskForm.jsx';
import TaskList from './components/TaskList.jsx';
import NotificationSettings from './components/NotificationSettings.jsx';
import WeeklyPlanner from './components/WeeklyPlanner.jsx';
import ProductivityAnalytics from './components/ProductivityAnalytics.jsx';
import { loadTasks, saveTasks } from './services/taskStorage.js';
import ChatBot from './components/ChatBot.jsx';

const SAMPLE_TASKS_VERSION = 1;
const CATEGORIES = ['Academic', 'Training', 'Personal'];

const SAMPLE_TASKS = [
  {
    id: crypto.randomUUID(),
    title: 'Biology lab report',
    description: 'BIO 201 - Lab 04',
    dueDate: '2026-10-22',
    priority: 'high',
    category: 'Academic',
    completed: false,
  },
  {
    id: crypto.randomUUID(),
    title: 'Strength & conditioning',
    description: 'Team workout - Athletics center',
    dueDate: '2026-10-22',
    priority: 'high',
    category: 'Training',
    completed: false,
  },
  {
    id: crypto.randomUUID(),
    title: 'Read chapter 6',
    description: 'PSY 210 - Cognitive psychology',
    dueDate: '2026-10-22',
    priority: 'medium',
    category: 'Academic',
    completed: false,
  },
  {
    id: crypto.randomUUID(),
    title: 'Pick up new running shoes',
    description: 'Campus sports store',
    dueDate: '2026-10-23',
    priority: 'low',
    category: 'Personal',
    completed: false,
  },
  {
    id: crypto.randomUUID(),
    title: 'Calculus problem set',
    description: 'MATH 120 - Week 08',
    dueDate: '2026-10-23',
    priority: 'high',
    category: 'Academic',
    completed: false,
  },
  {
    id: crypto.randomUUID(),
    title: 'Away game vs. Westfield',
    description: 'Soccer - arrive 60 min early',
    dueDate: '2026-10-24',
    priority: 'medium',
    category: 'Training',
    completed: false,
  },
  {
    id: crypto.randomUUID(),
    title: 'Book academic advising',
    description: 'Fall semester check-in',
    dueDate: '2026-10-21',
    priority: 'medium',
    category: 'Personal',
    completed: true,
  },
];

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getInitialTasks() {
  const stored = loadTasks();

  if (stored === null || stored.version !== SAMPLE_TASKS_VERSION) {
    saveTasks(SAMPLE_TASKS, SAMPLE_TASKS_VERSION);
    return SAMPLE_TASKS;
  }

  return stored.tasks.map((task) => ({
    ...task,
    category: task.category || 'Academic',
    subtasks: task.subtasks || [],
  }));
}

function formatDate(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function App() {
  const [tasks, setTasks] = useState(getInitialTasks);
  const [editingTask, setEditingTask] = useState(null);
  const [activeView, setActiveView] = useState('tasks');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [taskFilter, setTaskFilter] = useState('All tasks');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(() => new Date());

  const today = toDateKey(currentDate);

  // Automatically update the dashboard date.
  useEffect(() => {
    const refreshDate = () => {
      setCurrentDate(new Date());
    };

    const interval = setInterval(refreshDate, 60000);

    window.addEventListener('focus', refreshDate);

    document.addEventListener(
      'visibilitychange',
      refreshDate
    );

    return () => {
      clearInterval(interval);

      window.removeEventListener('focus', refreshDate);

      document.removeEventListener(
        'visibilitychange',
        refreshDate
      );
    };
  }, []);

  // Create or update tasks.
  function handleSave(taskData) {
    let updatedTasks;

    if (editingTask) {
      updatedTasks = tasks.map((task) =>
        task.id === editingTask.id
          ? { ...task, ...taskData }
          : task
      );
    } else {
      updatedTasks = [
        ...tasks,
        {
          id: crypto.randomUUID(),
          ...taskData,
          completed: false,
          subtasks: taskData.subtasks || [],
        },
      ];
    }

    setTasks(updatedTasks);
    saveTasks(updatedTasks, SAMPLE_TASKS_VERSION);
    setEditingTask(null);
    setIsFormOpen(false);
  }

  function handleEdit(task) {
    setEditingTask(task);
    setIsFormOpen(true);
  }

  function handleCancelEdit() {
    setEditingTask(null);
    setIsFormOpen(false);
  }

  // Delete tasks and update analytics and reminders.
  function handleDelete(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this task?'
    );

    if (!confirmed) {
      return;
    }

    const updatedTasks = tasks.filter(
      (task) => task.id !== id
    );

    setTasks(updatedTasks);
    saveTasks(updatedTasks, SAMPLE_TASKS_VERSION);

    if (editingTask && editingTask.id === id) {
      handleCancelEdit();
    }
  }

  // Complete or reopen tasks.
  function handleToggleComplete(id) {
    const updatedTasks = tasks.map((task) =>
      task.id === id
        ? { ...task, completed: !task.completed }
        : task
    );

    setTasks(updatedTasks);
    saveTasks(updatedTasks, SAMPLE_TASKS_VERSION);
  }

  // Add assignment subtasks.
  function handleAddSubtask(taskId, title) {
    const updatedTasks = tasks.map((task) =>
      task.id === taskId
        ? {
            ...task,
            subtasks: [
              ...(task.subtasks || []),
              {
                id: crypto.randomUUID(),
                title,
                completed: false,
              },
            ],
          }
        : task
    );

    setTasks(updatedTasks);
    saveTasks(updatedTasks, SAMPLE_TASKS_VERSION);
  }

  // Complete or reopen subtasks.
  function handleToggleSubtaskComplete(taskId, subtaskId) {
    const updatedTasks = tasks.map((task) =>
      task.id === taskId
        ? {
            ...task,
            subtasks: (task.subtasks || []).map(
              (subtask) =>
                subtask.id === subtaskId
                  ? {
                      ...subtask,
                      completed: !subtask.completed,
                    }
                  : subtask
            ),
          }
        : task
    );

    setTasks(updatedTasks);
    saveTasks(updatedTasks, SAMPLE_TASKS_VERSION);
  }

  // Calculate category totals.
  const categoryCounts = Object.fromEntries(
    CATEGORIES.map((category) => [
      category,
      tasks.filter(
        (task) => task.category === category
      ).length,
    ])
  );

  // Filter tasks by category and status.
  const visibleTasks = tasks.filter((task) => {
    const matchesCategory =
      selectedCategory === 'All' ||
      task.category === selectedCategory;

    const matchesFilter =
      taskFilter === 'All tasks' ||
      (taskFilter === 'Today' &&
        task.dueDate === today) ||
      (taskFilter === 'Upcoming' &&
        task.dueDate > today &&
        !task.completed) ||
      (taskFilter === 'Completed' &&
        task.completed);

    return matchesCategory && matchesFilter;
  });

  // Find the next upcoming assignment.
  const nextTask = tasks
    .filter(
      (task) =>
        task.dueDate >= today && !task.completed
    )
    .sort((first, second) =>
      first.dueDate.localeCompare(second.dueDate)
    )[0];

  return (
    <div className="app-shell">

      {/* Sidebar */}

      <aside className="sidebar">

        <div className="brand">
          <span className="brand-mark">T</span>
          Taskflow
          <span className="brand-dot" />
        </div>

        <p className="sidebar-label">
          Your workspace
        </p>

        <nav
          className="primary-nav"
          aria-label="Workspace views"
        >

          {/* My Tasks */}

          <button
            className={
              activeView === 'tasks'
                ? 'nav-link active'
                : 'nav-link'
            }
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setActiveView('tasks');
            }}
          >
            <span className="nav-icon">▦</span>
            <span>My tasks</span>

            <span className="nav-count">
              {tasks.length}
            </span>
          </button>

          {/* Calendar */}

          <button
            className={
              activeView === 'calendar'
                ? 'nav-link active'
                : 'nav-link'
            }
            type="button"
            onClick={() => setActiveView('calendar')}
          >
            <span className="nav-icon">▤</span>
            <span>Calendar</span>
          </button>

          {/* Weekly Study Planner */}

          <button
            className={
              activeView === 'planner'
                ? 'nav-link active'
                : 'nav-link'
            }
            type="button"
            onClick={() => setActiveView('planner')}
          >
            <span className="nav-icon">◷</span>
            <span>Study planner</span>
          </button>

          {/* Productivity Analytics */}

          <button
            className={
              activeView === 'analytics'
                ? 'nav-link active'
                : 'nav-link'
            }
            type="button"
            onClick={() => setActiveView('analytics')}
          >
            <span className="nav-icon">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 3v18h18" />
                <path d="M7 16v-4" />
                <path d="M12 16V8" />
                <path d="M17 16V5" />
              </svg>
            </span>

            <span>Productivity Analytics</span>
          </button>

        </nav>

        {/* Categories */}

        <p className="sidebar-label category-heading">
          My categories
        </p>

        <nav
          className="category-nav"
          aria-label="Filter by category"
        >
          {CATEGORIES.map((category) => (
            <button
              key={category}
              className={
                selectedCategory === category
                  ? 'category-link selected'
                  : 'category-link'
              }
              type="button"
              onClick={() => {
                setSelectedCategory(category);
                setActiveView('tasks');
              }}
            >
              <span
                className={`category-dot ${category.toLowerCase()}`}
              />

              {category}

              <span className="category-count">
                {categoryCounts[category]}
              </span>
            </button>
          ))}
        </nav>

        <div className="sidebar-note">
          <span className="note-spark">✳</span>

          <strong>A little help goes far.</strong>

          <p>
            From your first task to a full semester.
            Just ask.
          </p>

          <button
            type="button"
            onClick={() => {
              setActiveView('tasks');
              setEditingTask(null);
              setIsFormOpen(true);
            }}
          >
            Add a task
            <span aria-hidden="true">↗</span>
          </button>
        </div>

        <div className="profile-row">
          <span className="avatar">AJ</span>

          <span>
            <strong>Alex Johnson</strong>
            <small>Student-athlete</small>
          </span>
        </div>

      </aside>

      {/* Main Workspace */}

      <div className="workspace">

        {/* Top Navigation Bar */}

        <header className="topbar">

          <div className="breadcrumb">
            <span>⌂</span>
            <span>Workspace</span>
            <span>›</span>

            <strong>
              {activeView === 'calendar'
                ? 'Calendar'
                : activeView === 'planner'
                ? 'Study planner'
                : activeView === 'analytics'
                ? 'Productivity Analytics'
                : 'My tasks'}
            </strong>
          </div>

          {/* Live Date and Notification Bell */}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
            }}
          >
            <time>
              {formatDate(currentDate)}
            </time>

            <NotificationSettings tasks={tasks} />

          </div>

        </header>

        {/* Dashboard */}

        <main className="dashboard">

          <div className="welcome-row">

            <div>

              <p className="eyebrow">
                {activeView === 'analytics'
                  ? 'Understand your progress. Build better habits.'
                  : 'A little structure. More room for everything you do.'}
              </p>

              <h1>
                {activeView === 'calendar'
                  ? 'Your calendar'
                  : activeView === 'planner'
                  ? 'Your study planner'
                  : activeView === 'analytics'
                  ? 'Your productivity'
                  : 'Find your flow, Alex'}

                {' '}

                <span aria-hidden="true">
                  {activeView === 'calendar'
                    ? '▦'
                    : activeView === 'planner'
                    ? '◷'
                    : activeView === 'analytics'
                    ? '↗'
                    : '✳'}
                </span>
              </h1>

              <p className="welcome-caption">
                {activeView === 'calendar'
                  ? 'Your tasks, right where they belong.'
                  : activeView === 'analytics'
                  ? 'Track your performance and celebrate your progress.'
                  : 'Make space for what matters today.'}
              </p>

            </div>

            <button
              className="create-button"
              type="button"
              onClick={() => {
                setEditingTask(null);
                setIsFormOpen(true);
              }}
            >
              <span aria-hidden="true">+</span>
              Create task
            </button>

          </div>

          {/* Dashboard Statistics */}

          {activeView !== 'analytics' && (
            <section
              className="stats-grid"
              aria-label="Task summary"
            >

              {/* Open Tasks */}

              <article className="stat-card">

                <div className="stat-label">
                  Open tasks
                  <span className="stat-icon">▦</span>
                </div>

                <div className="stat-value">
                  {
                    tasks.filter(
                      (task) => !task.completed
                    ).length
                  }

                  <small>
                    {' '}across{' '}
                    {
                      CATEGORIES.filter(
                        (category) =>
                          categoryCounts[category] > 0
                      ).length
                    }
                    {' '}categories
                  </small>
                </div>

              </article>

              {/* Due Today */}

              <article className="stat-card">

                <div className="stat-label">
                  Due today
                  <span className="stat-icon">▧</span>
                </div>

                <div className="stat-value">
                  {
                    tasks.filter(
                      (task) =>
                        task.dueDate === today &&
                        !task.completed
                    ).length
                  }

                  <small>
                    {' '}let's make a plan
                  </small>
                </div>

              </article>

              {/* In Progress */}

              <article className="stat-card">

                <div className="stat-label">
                  In progress
                  <span className="stat-icon">◷</span>
                </div>

                <div className="stat-value">
                  {
                    tasks.filter(
                      (task) => !task.completed
                    ).length
                  }

                  <small>
                    {' '}keep the momentum
                  </small>
                </div>

              </article>

              {/* Completed */}

              <article className="stat-card">

                <div className="stat-label">
                  Completed
                  <span className="stat-icon">✓</span>
                </div>

                <div className="stat-value">
                  {
                    tasks.filter(
                      (task) => task.completed
                    ).length
                  }

                  <small>
                    {' '}nice work so far
                  </small>
                </div>

              </article>

            </section>
          )}

          {/* Calendar, Study Planner, Analytics, or Task View */}

          {activeView === 'calendar' ? (

            <CalendarView
              tasks={tasks}
              today={today}
              onEdit={handleEdit}
            />

          ) : activeView === 'planner' ? (

            <WeeklyPlanner
              tasks={tasks}
              today={today}
              onEdit={handleEdit}
            />

          ) : activeView === 'analytics' ? (

            <ProductivityAnalytics tasks={tasks} />

          ) : (

            <div className="content-grid">

              {/* Task List */}

              <section className="task-section">

                <div className="section-heading">

                  <div>

                    <h2>
                      {selectedCategory === 'All'
                        ? 'My tasks'
                        : selectedCategory}
                    </h2>

                    <span className="result-count">
                      {visibleTasks.length} open
                    </span>

                  </div>

                  <button
                    className="filter-button"
                    type="button"
                    onClick={() =>
                      setTaskFilter(
                        taskFilter === 'All tasks'
                          ? 'Upcoming'
                          : 'All tasks'
                      )
                    }
                  >
                    <span aria-hidden="true">☷</span>

                    {' '}

                    {taskFilter === 'Upcoming'
                      ? 'Upcoming'
                      : 'Filter'}
                  </button>

                </div>

                {/* Task Status Filters */}

                <div
                  className="task-tabs"
                  role="tablist"
                  aria-label="Task status filter"
                >
                  {[
                    'All tasks',
                    'Today',
                    'Upcoming',
                    'Completed',
                  ].map((filter) => (
                    <button
                      key={filter}
                      className={
                        taskFilter === filter
                          ? 'task-tab active'
                          : 'task-tab'
                      }
                      type="button"
                      role="tab"
                      aria-selected={
                        taskFilter === filter
                      }
                      onClick={() =>
                        setTaskFilter(filter)
                      }
                    >
                      {filter}
                    </button>
                  ))}
                </div>

                <div className="task-table-head">
                  <span>Task name</span>
                  <span>Category</span>
                  <span>Due date</span>
                  <span>Priority</span>
                  <span>Status</span>
                  <span>Actions</span>
                </div>

                <TaskList
                  tasks={visibleTasks}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onToggleComplete={
                    handleToggleComplete
                  }
                  onAddSubtask={handleAddSubtask}
                  onToggleSubtaskComplete={
                    handleToggleSubtaskComplete
                  }
                />

              </section>

              {/* Insights Column */}

              <aside className="insights-column">

                <section className="spotlight-card">

                  <p className="spotlight-kicker">
                    UP NEXT

                    {nextTask?.dueDate === today
                      ? ' · TODAY'
                      : ''}
                  </p>

                  <h2>
                    {nextTask?.title ||
                      'A clear calendar'}
                  </h2>

                  <p>
                    {nextTask?.description ||
                      'You have room to plan something new.'}
                  </p>

                  {nextTask && (
                    <div className="spotlight-meta">
                      ◷ {nextTask.dueDate}
                      {' · '}
                      {nextTask.category}
                    </div>
                  )}

                  {nextTask && (
                    <button
                      type="button"
                      onClick={() =>
                        handleEdit(nextTask)
                      }
                    >
                      View task

                      <span aria-hidden="true">
                        ↗
                      </span>
                    </button>
                  )}

                </section>

                {/* Category Summary */}

                <section className="rhythm-card">

                  <div className="rhythm-heading">
                    <h2>Your categories</h2>

                    <span aria-hidden="true">
                      ↗
                    </span>
                  </div>

                  {CATEGORIES.map((category) => (
                    <button
                      className="category-progress"
                      key={category}
                      type="button"
                      onClick={() =>
                        setSelectedCategory(category)
                      }
                    >
                      <span>

                        <i
                          className={`category-dot ${category.toLowerCase()}`}
                        />

                        {category}

                      </span>

                      <strong>
                        {categoryCounts[category]}
                      </strong>

                    </button>
                  ))}

                  <p className="rhythm-caption">
                    Small steps add up.
                    You're doing great.
                  </p>

                </section>

                {/* Calendar Shortcut */}

                <button
                  className="calendar-shortcut"
                  type="button"
                  onClick={() =>
                    setActiveView('calendar')
                  }
                >
                  ▦

                  <span>See your calendar</span>

                  <span aria-hidden="true">
                    →
                  </span>
                </button>

                {/* Productivity Analytics Shortcut */}

                <button
                  className="calendar-shortcut"
                  type="button"
                  onClick={() =>
                    setActiveView('analytics')
                  }
                >
                  ↗

                  <span>View your productivity</span>

                  <span aria-hidden="true">
                    →
                  </span>
                </button>

              </aside>

            </div>

          )}

        </main>

      </div>

      {/* Create and Edit Task Modal */}

      {isFormOpen && (

        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              handleCancelEdit();
            }
          }}
        >

          <section
            className="task-modal"
            role="dialog"
            aria-modal="true"
            aria-label={
              editingTask
                ? 'Edit task'
                : 'Create task'
            }
          >

            <button
              className="modal-close"
              type="button"
              onClick={handleCancelEdit}
            >
              Close
            </button>

            <TaskForm
              onSubmit={handleSave}
              editingTask={editingTask}
              onCancel={handleCancelEdit}
            />

          </section>

        </div>

      )}

      {/* AI Assistant Chatbot */}

      <ChatBot tasks={tasks} today={today} />

    </div>
  );
}

export default App;
import { useState, useEffect } from 'react';
import './ProductivityAnalytics.css';

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export default function ProductivityAnalytics({ tasks = [] }) {
  const [category, setCategory] = useState('All');
  const [today, setToday] = useState(
    () => getDateKey(new Date())
  );

  useEffect(() => {
    const refreshDate = () => {
      setToday(getDateKey(new Date()));
    };

    const interval = setInterval(refreshDate, 60000);

    window.addEventListener('focus', refreshDate);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', refreshDate);
    };
  }, []);

  const categories = [
    'Academic',
    'Training',
    'Personal',
  ];

  const filteredTasks =
    category === 'All'
      ? tasks
      : tasks.filter(
          (task) => task.category === category
        );

  const total = filteredTasks.length;

  const completed = filteredTasks.filter(
    (task) => task.completed
  ).length;

  const pending = filteredTasks.filter(
    (task) => !task.completed
  ).length;

  const overdue = filteredTasks.filter(
    (task) =>
      !task.completed &&
      task.dueDate &&
      task.dueDate < today
  ).length;

  const dueToday = filteredTasks.filter(
    (task) =>
      !task.completed &&
      task.dueDate === today
  ).length;

  const completionRate =
    total === 0
      ? 0
      : Math.round((completed / total) * 100);

  const allSubtasks = filteredTasks.flatMap(
    (task) => task.subtasks || []
  );

  const completedSubtasks = allSubtasks.filter(
    (subtask) => subtask.completed
  ).length;

  const subtaskRate =
    allSubtasks.length === 0
      ? 0
      : Math.round(
          (completedSubtasks / allSubtasks.length) * 100
        );

  const categoryStats = categories.map((name) => {
    const categoryTasks = tasks.filter(
      (task) => task.category === name
    );

    const finished = categoryTasks.filter(
      (task) => task.completed
    ).length;

    return {
      name,
      total: categoryTasks.length,
      completed: finished,
      percentage:
        categoryTasks.length === 0
          ? 0
          : Math.round(
              (finished / categoryTasks.length) * 100
            ),
    };
  });

  const priorityStats = ['high', 'medium', 'low'].map(
    (priority) => ({
      name: priority,
      count: filteredTasks.filter(
        (task) =>
          String(task.priority).toLowerCase() === priority
      ).length,
    })
  );

  const upcomingTasks = filteredTasks
    .filter(
      (task) =>
        !task.completed &&
        task.dueDate &&
        task.dueDate >= today
    )
    .sort((a, b) =>
      a.dueDate.localeCompare(b.dueDate)
    )
    .slice(0, 5);

  let feedback = 'Start completing assignments to track your progress.';

  if (total > 0) {
    if (completionRate === 100) {
      feedback = 'Excellent work! All assignments are completed.';
    } else if (completionRate >= 75) {
      feedback = 'Great progress! Keep up the momentum.';
    } else if (completionRate >= 50) {
      feedback = 'You are making steady progress.';
    } else {
      feedback = 'Focus on completing your upcoming assignments.';
    }
  }

  const cards = [
    {
      label: 'Total assignments',
      value: total,
      icon: '▦',
      color: 'purple',
    },
    {
      label: 'Completed',
      value: completed,
      icon: '✓',
      color: 'green',
    },
    {
      label: 'Pending',
      value: pending,
      icon: '◷',
      color: 'blue',
    },
    {
      label: 'Overdue',
      value: overdue,
      icon: '!',
      color: 'red',
    },
    {
      label: 'Due today',
      value: dueToday,
      icon: '▤',
      color: 'orange',
    },
  ];

  return (
    <section className="pa-container">

      <div className="pa-header">
        <div>
          <span className="pa-eyebrow">
            YOUR PERFORMANCE
          </span>

          <h2>Productivity Analytics</h2>

          <p>
            Track your assignments, progress, and
            productivity in real time.
          </p>
        </div>

        <select
          className="pa-select"
          aria-label="Filter analytics by category"
          value={category}
          onChange={(event) =>
            setCategory(event.target.value)
          }
        >
          <option value="All">All categories</option>

          {categories.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {/* Summary Cards */}

      <div className="pa-stats-grid">
        {cards.map((card) => (
          <article
            className="pa-stat-card"
            key={card.label}
          >
            <div className="pa-stat-heading">
              <span>{card.label}</span>

              <span
                className={`pa-icon pa-${card.color}`}
                aria-hidden="true"
              >
                {card.icon}
              </span>
            </div>

            <strong>{card.value}</strong>
          </article>
        ))}
      </div>

      <div className="pa-content-grid">

        {/* Completion Rate */}

        <article className="pa-card">
          <h3>Assignment completion</h3>

          <div className="pa-completion">

            <div
              className="pa-ring"
              role="img"
              aria-label={`${completionRate}% of assignments completed`}
              style={{
                background: `conic-gradient(
                  #6366f1 ${completionRate}%,
                  var(--pa-track) ${completionRate}%
                )`,
              }}
            >
              <div className="pa-ring-center">
                <strong>{completionRate}%</strong>
                <span>Completed</span>
              </div>
            </div>

            <div className="pa-completion-info">
              <h4>
                {completed} of {total} assignments
              </h4>

              <p>{feedback}</p>

              <span className="pa-status">
                Live productivity tracking
              </span>
            </div>

          </div>
        </article>

        {/* Subtask Progress */}

        <article className="pa-card">
          <h3>Subtask progress</h3>

          <div className="pa-large-value">
            {subtaskRate}%
          </div>

          <p>
            {completedSubtasks} of {allSubtasks.length}
            {' '}subtasks completed
          </p>

          <div
            className="pa-progress-track"
            role="progressbar"
            aria-label="Subtask completion"
            aria-valuenow={subtaskRate}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="pa-progress-fill pa-green-fill"
              style={{ width: `${subtaskRate}%` }}
            />
          </div>

          <p className="pa-muted">
            Break large assignments into smaller goals
            to stay organized.
          </p>
        </article>

        {/* Category Productivity */}

        <article className="pa-card">
          <h3>Productivity by category</h3>

          <p className="pa-muted">
            Completion rates across all categories.
          </p>

          {categoryStats.map((item) => (
            <div
              className="pa-category-row"
              key={item.name}
            >
              <div className="pa-progress-label">
                <strong>{item.name}</strong>

                <span>{item.percentage}%</span>
              </div>

              <div
                className="pa-progress-track"
                role="progressbar"
                aria-label={`${item.name} completion`}
                aria-valuenow={item.percentage}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`pa-progress-fill pa-category-${item.name.toLowerCase()}`}
                  style={{
                    width: `${item.percentage}%`,
                  }}
                />
              </div>

              <small>
                {item.completed} of {item.total}
                {' '}assignments completed
              </small>
            </div>
          ))}
        </article>

        {/* Priority Breakdown */}

        <article className="pa-card">
          <h3>Assignment priorities</h3>

          {priorityStats.map((item) => (
            <div
              className="pa-category-row"
              key={item.name}
            >
              <div className="pa-progress-label">
                <strong className="pa-capitalize">
                  {item.name} priority
                </strong>

                <span>{item.count}</span>
              </div>

              <div className="pa-progress-track">
                <div
                  className={`pa-progress-fill pa-priority-${item.name}`}
                  style={{
                    width: `${
                      total === 0
                        ? 0
                        : (item.count / total) * 100
                    }%`,
                  }}
                />
              </div>
            </div>
          ))}
        </article>

        {/* Upcoming Assignments */}

        <article className="pa-card pa-full-width">
          <h3>Upcoming assignments</h3>

          {upcomingTasks.length === 0 ? (
            <div className="pa-empty">
              No upcoming assignments.
            </div>
          ) : (
            upcomingTasks.map((task) => (
              <div
                className="pa-task-row"
                key={task.id}
              >
                <div>
                  <strong>{task.title}</strong>

                  <small>
                    {task.category || 'Academic'}
                  </small>
                </div>

                <span
                  className={`pa-priority-badge pa-badge-${String(
                    task.priority
                  ).toLowerCase()}`}
                >
                  {task.priority || 'Not set'}
                </span>

                <span className="pa-task-date">
                  {task.dueDate === today
                    ? 'Due today'
                    : task.dueDate}
                </span>
              </div>
            ))
          )}
        </article>

      </div>

      <div className="pa-footer">
        <span className="pa-live-dot" />

        Analytics automatically update as your
        assignments change.
      </div>

    </section>
  );
}
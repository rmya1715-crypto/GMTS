
import { useState, useEffect, useRef } from 'react';
import './NotificationSettings.css';

const STORAGE_KEY = 'gmts-notification-settings';

const DEFAULT_SETTINGS = {
  enabled: true,
  daysBefore: 2,
  overdueEnabled: true,
};

// Load saved notification preferences
function loadSettings() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY)
    );

    return {
      ...DEFAULT_SETTINGS,
      ...saved,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// Calculate days until an assignment deadline
function getDaysUntil(dateString, currentDate = new Date()) {
  if (!dateString) return null;

  const dueDate = new Date(dateString + 'T00:00:00');

  if (Number.isNaN(dueDate.getTime())) return null;

  const today = new Date(currentDate);
  today.setHours(0, 0, 0, 0);

  return Math.round(
    (dueDate - today) / 86400000
  );
}

function NotificationSettings({ tasks = [] }) {
  const [settings, setSettings] = useState(loadSettings);
  const [saved, setSaved] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [storageError, setStorageError] = useState('');
  const [currentDate, setCurrentDate] = useState(new Date());

  const notificationRef = useRef(null);
  const bellRef = useRef(null);

  // Automatically update reminders every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);

    function refreshDate() {
      setCurrentDate(new Date());
    }

    window.addEventListener('focus', refreshDate);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', refreshDate);
    };
  }, []);

  // Automatically save notification preferences
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(settings)
      );

      setStorageError('');
    } catch {
      setStorageError(
        'Unable to save notification preferences.'
      );
    }
  }, [settings]);

  // Close notification panel when clicking outside
  useEffect(() => {
    if (!isOpen) return;

    function handleOutsideClick(event) {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        bellRef.current?.focus();
      }
    }

    document.addEventListener(
      'mousedown',
      handleOutsideClick
    );

    document.addEventListener(
      'keydown',
      handleEscape
    );

    return () => {
      document.removeEventListener(
        'mousedown',
        handleOutsideClick
      );

      document.removeEventListener(
        'keydown',
        handleEscape
      );
    };
  }, [isOpen]);

  // Update individual notification preferences
  function updateSetting(name, value) {
    setSettings((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSaved(false);
  }

  // Manually save notification preferences
  function saveSettings() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(settings)
      );

      setSaved(true);
      setStorageError('');
    } catch {
      setSaved(false);

      setStorageError(
        'Unable to save notification preferences.'
      );
    }
  }

  // Automatically calculate assignment reminders
  const reminders = settings.enabled
    ? tasks
        .filter((task) => {
          if (task.completed || !task.dueDate) {
            return false;
          }

          const days = getDaysUntil(
            task.dueDate,
            currentDate
          );

          if (days === null) return false;

          return days < 0
            ? settings.overdueEnabled
            : days <= settings.daysBefore;
        })
        .sort(
          (a, b) =>
            getDaysUntil(a.dueDate, currentDate) -
            getDaysUntil(b.dueDate, currentDate)
        )
    : [];

  return (
    <div
      className="ns-notification-wrapper"
      ref={notificationRef}
    >

      {/* Top-right notification bell */}

      <button
        ref={bellRef}
        type="button"
        className="ns-bell-button"
        aria-label={`Notifications: ${reminders.length} active reminders`}
        aria-expanded={isOpen}
        aria-controls="notification-panel"
        title="Notifications"
        onClick={() =>
          setIsOpen((previous) => !previous)
        }
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>

        {reminders.length > 0 && (
          <span className="ns-notification-count">
            {reminders.length > 99
              ? '99+'
              : reminders.length}
          </span>
        )}
      </button>

      {/* Notification popup panel */}

      <section
        id="notification-panel"
        className="ns-card ns-popup"
        hidden={!isOpen}
        aria-label="Notification settings"
      >

        {/* Close button */}

        <button
          type="button"
          className="ns-close-button"
          aria-label="Close notifications"
          onClick={() => {
            setIsOpen(false);
            bellRef.current?.focus();
          }}
        >
          ×
        </button>

        {/* Notification header */}

        <div className="ns-header">
          <div className="ns-header-icon">🔔</div>

          <div className="ns-heading">
            <h2>Notifications</h2>
            <p>Manage your academic reminders</p>
          </div>

          <span
            className={`ns-status ${
              settings.enabled
                ? 'active'
                : 'inactive'
            }`}
          >
            {settings.enabled
              ? 'Active'
              : 'Disabled'}
          </span>
        </div>

        {/* Notification preferences */}

        <div className="ns-section-label">
          NOTIFICATION PREFERENCES
        </div>

        <div className="ns-setting-row">
          <div className="ns-setting-icon">🔔</div>

          <div className="ns-setting-info">
            <h4>Assignment reminders</h4>
            <p>Stay on top of upcoming deadlines.</p>
          </div>

          <label className="ns-switch">
            <input
              type="checkbox"
              aria-label="Enable assignment reminders"
              checked={settings.enabled}
              onChange={(event) =>
                updateSetting(
                  'enabled',
                  event.target.checked
                )
              }
            />

            <span className="ns-slider"></span>
          </label>
        </div>

        {/* Reminder timing */}

        <div className="ns-setting-row">
          <div className="ns-setting-icon">📅</div>

          <div className="ns-setting-info">
            <h4>Reminder timing</h4>
            <p>Choose when to receive reminders.</p>
          </div>

          <select
            className="ns-select"
            aria-label="Reminder timing"
            value={settings.daysBefore}
            disabled={!settings.enabled}
            onChange={(event) =>
              updateSetting(
                'daysBefore',
                Number(event.target.value)
              )
            }
          >
            <option value={0}>On the due date</option>
            <option value={1}>1 day before</option>
            <option value={2}>2 days before</option>
            <option value={3}>3 days before</option>
            <option value={5}>5 days before</option>
            <option value={7}>7 days before</option>
            <option value={14}>14 days before</option>
            <option value={30}>30 days before</option>
          </select>
        </div>

        {/* Overdue alerts */}

        <div className="ns-setting-row">
          <div className="ns-setting-icon">⚠️</div>

          <div className="ns-setting-info">
            <h4>Overdue alerts</h4>
            <p>Get reminded about missed deadlines.</p>
          </div>

          <label className="ns-switch">
            <input
              type="checkbox"
              aria-label="Enable overdue alerts"
              checked={settings.overdueEnabled}
              disabled={!settings.enabled}
              onChange={(event) =>
                updateSetting(
                  'overdueEnabled',
                  event.target.checked
                )
              }
            />

            <span className="ns-slider"></span>
          </label>
        </div>

        {/* Save preferences */}

        <button
          type="button"
          className={`ns-save-button ${
            saved ? 'saved' : ''
          }`}
          onClick={saveSettings}
        >
          {saved
            ? '✓ Preferences saved'
            : 'Save preferences'}
        </button>

        {storageError ? (
          <p
            role="alert"
            style={{
              color: '#dc2626',
              textAlign: 'center',
              fontSize: '13px',
            }}
          >
            {storageError}
          </p>
        ) : (
          <p
            className="ns-success-message"
            role="status"
          >
            {saved
              ? 'Your notification preferences have been saved.'
              : 'Your preferences are automatically saved.'}
          </p>
        )}

        {/* Live assignment reminders */}

        <div className="ns-reminder-header">
          <h3>Assignment reminders</h3>

          <span>
            {reminders.length}{' '}
            {reminders.length === 1
              ? 'reminder'
              : 'reminders'}
          </span>
        </div>

        <p
          style={{
            fontSize: '12px',
            color: 'var(--ns-muted)',
            marginBottom: '15px',
          }}
        >
          ● Reminders automatically update as you
          plan and complete assignments.
        </p>

        {/* Notification status */}

        {!settings.enabled ? (
          <div className="ns-empty">
            <span>🔕</span>

            <h4>Notifications disabled</h4>

            <p>
              Enable reminders to view your deadlines.
            </p>
          </div>
        ) : reminders.length === 0 ? (
          <div className="ns-empty">
            <span>✓</span>

            <h4>You're all caught up!</h4>

            <p>
              No assignments match your current
              reminder preferences.
            </p>
          </div>
        ) : (
          <div className="ns-reminder-list">

            {reminders.map((task) => {
              const days = getDaysUntil(
                task.dueDate,
                currentDate
              );

              const status =
                days < 0
                  ? 'overdue'
                  : days === 0
                  ? 'today'
                  : 'upcoming';

              return (
                <div
                  key={task.id}
                  className={`ns-reminder ${status}`}
                >
                  <div className="ns-reminder-icon">
                    {days < 0 ? '!' : '◷'}
                  </div>

                  <div className="ns-reminder-info">
                    <h4>{task.title}</h4>

                    <p>
                      {days < 0
                        ? `${Math.abs(days)} day(s) overdue`
                        : days === 0
                        ? 'Assignment is due today'
                        : days === 1
                        ? 'Assignment is due tomorrow'
                        : `Due in ${days} day(s)`}
                    </p>

                    <p>
                      Deadline: {task.dueDate}
                    </p>
                  </div>

                  <span
                    className={`ns-badge ${status}`}
                  >
                    {days < 0
                      ? 'Overdue'
                      : days === 0
                      ? 'Due today'
                      : days === 1
                      ? 'Tomorrow'
                      : 'Upcoming'}
                  </span>
                </div>
              );
            })}

          </div>
        )}
      </section>
    </div>
  );
}

export default NotificationSettings;

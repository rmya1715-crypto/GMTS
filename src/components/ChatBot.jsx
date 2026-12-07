import { useState, useRef, useEffect } from 'react';

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

function addDays(dateKey, days) {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function sortOpenTasks(tasks) {
  return tasks
    .filter((task) => !task.completed)
    .sort((first, second) => {
      const firstDate = first.dueDate || '9999-12-31';
      const secondDate = second.dueDate || '9999-12-31';

      if (firstDate !== secondDate) {
        return firstDate.localeCompare(secondDate);
      }

      return (PRIORITY_ORDER[first.priority] ?? 1) - (PRIORITY_ORDER[second.priority] ?? 1);
    });
}

function formatTask(task) {
  const hours = task.estimatedHours ? `, ${task.estimatedHours}h` : '';
  return `${task.title} (due ${task.dueDate || 'no date'}, ${task.priority} priority${hours})`;
}

function pickIntent(question) {
  const text = (question || '').toLowerCase();

  if (text.includes('prior') || text.includes('first') || text.includes('order')) {
    return 'prioritize';
  }
  if (text.includes('progress') || text.includes('doing') || text.includes('done')) {
    return 'progress';
  }
  if (text.includes('due') || text.includes('week') || text.includes('today')) {
    return 'due';
  }
  if (text.includes('study') || text.includes('plan') || text.includes('hour')) {
    return 'study';
  }
  return 'help';
}

function localAnswer(intent, question, tasks, today) {
  const kind = intent || pickIntent(question);
  const open = sortOpenTasks(tasks);
  const doneCount = tasks.filter((task) => task.completed).length;
  const overdue = open.filter((task) => task.dueDate && task.dueDate < today);
  const nextWeek = addDays(today, 7);
  const dueSoon = open.filter(
    (task) => task.dueDate && task.dueDate >= today && task.dueDate <= nextWeek
  );

  if (kind === 'prioritize') {
    if (open.length === 0) {
      return 'You have no open tasks. Nice work!';
    }
    const lines = open.slice(0, 6).map((task, index) => `${index + 1}. ${formatTask(task)}`);
    return `Here is the order I would do them in (earliest deadline first, then priority):\n${lines.join('\n')}`;
  }

  if (kind === 'progress') {
    const lines = [
      `You have ${tasks.length} tasks: ${doneCount} done and ${open.length} still open.`,
    ];
    if (overdue.length > 0) {
      lines.push(`Overdue: ${overdue.map((task) => task.title).join(', ')}.`);
    }
    if (dueSoon.length > 0) {
      lines.push(`Due in the next 7 days: ${dueSoon.map((task) => task.title).join(', ')}.`);
    }
    lines.push(open.length === 0 ? 'Everything is finished. Great job!' : 'Tip: start with the earliest deadline.');
    return lines.join('\n');
  }

  if (kind === 'due') {
    if (overdue.length === 0 && dueSoon.length === 0) {
      return 'Nothing is due in the next 7 days. You have room to get ahead.';
    }
    const lines = [];
    if (overdue.length > 0) {
      lines.push(`Overdue:\n${overdue.map((task) => `- ${formatTask(task)}`).join('\n')}`);
    }
    if (dueSoon.length > 0) {
      lines.push(`Due in the next 7 days:\n${dueSoon.map((task) => `- ${formatTask(task)}`).join('\n')}`);
    }
    return lines.join('\n\n');
  }

  if (kind === 'study') {
    const withHours = open.filter((task) => Number(task.estimatedHours) > 0);
    const total = withHours.reduce((sum, task) => sum + Number(task.estimatedHours), 0);
    if (withHours.length === 0) {
      return 'None of your open tasks have an estimated time yet. Edit a task and add one, then ask me again.';
    }
    const lines = withHours.map((task) => `- ${task.title}: ${task.estimatedHours}h (due ${task.dueDate || 'no date'})`);
    return `You have about ${total}h of estimated study time:\n${lines.join('\n')}\nSpread it across the days before each deadline. The Study planner page shows it by week.`;
  }

  return 'I can help you prioritize tasks, check your progress, see what is due this week, and look at your study time. Try one of the shortcuts below.';
}

function ChatBot({ tasks, today }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, isOpen]);

  async function send(content, label, intent) {
    if (isLoading) {
      return;
    }

    const nextMessages = [...messages, { role: 'user', content, label: label || content }];
    setMessages(nextMessages);
    setIsLoading(true);

    let reply;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          today,
          messages: nextMessages.slice(-10).map(({ role, content: text }) => ({ role, content: text })),
          tasks: tasks.map((task) => ({
            title: task.title,
            dueDate: task.dueDate,
            category: task.category,
            priority: task.priority,
            estimatedHours: task.estimatedHours || 0,
            completed: Boolean(task.completed),
          })),
        }),
      });

      if (!response.ok) {
        throw new Error(`status-${response.status}`);
      }

      const data = await response.json();
      reply = data.reply;

      if (!reply) {
        throw new Error('empty-reply');
      }
    } catch (error) {
      console.warn('AI service unavailable, using built-in answers:', error.message);
      reply = localAnswer(intent, content, tasks, today);
    }

    setMessages([...nextMessages, { role: 'assistant', content: reply }]);
    setIsLoading(false);
  }

  function handleSend(event) {
    event.preventDefault();
    const text = input.trim();

    if (!text) {
      return;
    }

    setInput('');
    send(text);
  }

  return (
    <>
      {isOpen && (
        <section className="chat-panel" aria-label="Taskflow assistant">
          <header className="chat-header">
            <strong>Taskflow assistant</strong>
            <button type="button" aria-label="Close chat" onClick={() => setIsOpen(false)}>✕</button>
          </header>

          <div className="chat-messages">
            <p className="chat-bubble assistant">
              Hi! Ask me anything about your tasks, or tap a shortcut below.
            </p>
            {messages.map((message, index) => (
              <p className={`chat-bubble ${message.role}`} key={index}>
                {message.label || message.content}
              </p>
            ))}
            {isLoading && <p className="chat-bubble assistant">Thinking…</p>}
            <div ref={bottomRef} />
          </div>

          <div className="chat-quick">
            <button
              type="button"
              disabled={isLoading}
              onClick={() =>
                send(
                  'Look at my open tasks and tell me the order I should do them in, with a one-line reason for each.',
                  'Prioritize my tasks',
                  'prioritize'
                )
              }
            >
              Prioritize my tasks
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() =>
                send(
                  'Give me a short progress check: how many tasks are done, what is overdue or due soon, and one tip.',
                  'Check my progress',
                  'progress'
                )
              }
            >
              Check my progress
            </button>
          </div>

          <form className="chat-input-row" onSubmit={handleSend}>
            <input
              type="text"
              placeholder="Ask about your tasks…"
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
            <button type="submit" disabled={isLoading}>Send</button>
          </form>
        </section>
      )}

      <button
        className="chat-fab"
        type="button"
        aria-label={isOpen ? 'Close assistant' : 'Open assistant'}
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? '✕' : '✳'}
      </button>
    </>
  );
}

export default ChatBot;
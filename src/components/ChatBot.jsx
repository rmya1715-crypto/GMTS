import { useState, useRef, useEffect } from 'react';

const GROQ_KEY = import.meta.env.VITE_GROQ_API_KEY;
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'openai/gpt-oss-20b';

function describeTasks(tasks) {
  if (tasks.length === 0) {
    return '(no tasks yet)';
  }

  return tasks
    .map(
      (task) =>
        `- ${task.title} | due ${task.dueDate || 'no date'} | ${task.category} | priority ${task.priority} | est ${task.estimatedHours || 0}h | ${task.completed ? 'done' : 'open'}`
    )
    .join('\n');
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

  async function send(content, label) {
    if (isLoading) {
      return;
    }

    const nextMessages = [...messages, { role: 'user', content, label: label || content }];
    setMessages(nextMessages);
    setIsLoading(true);

    try {
      if (!GROQ_KEY) {
        throw new Error('missing-key');
      }

      const response = await fetch(GROQ_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${GROQ_KEY}`,
        },
        body: JSON.stringify({
          model: MODEL,
          max_completion_tokens: 800,
          messages: [
            {
              role: 'system',
              content:
                `You are the Taskflow assistant inside a student task-planning app. ` +
                `Help students plan their week, prioritize tasks, and manage study time. ` +
                `Keep answers short (under 150 words), friendly, and in plain text with no markdown. ` +
                `Today's date is ${today}.\n\nThe student's tasks:\n${describeTasks(tasks)}`,
            },
            ...nextMessages.slice(-10).map(({ role, content: text }) => ({ role, content: text })),
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`status-${response.status}`);
      }

      const data = await response.json();
      const reply = data.choices?.[0]?.message?.content?.trim() || 'Hmm, I have no answer for that.';
      setMessages([...nextMessages, { role: 'assistant', content: reply }]);
    } catch (error) {
      console.error(error);
      let text = 'Sorry, I could not reach the assistant. Please try again.';
      if (error.message === 'missing-key') {
        text = 'The AI key is missing. Add VITE_GROQ_API_KEY to .env and restart npm run dev.';
      } else if (error.message === 'status-401') {
        text = 'The AI key was rejected. Check the key in .env.';
      } else if (error.message === 'status-429') {
        text = 'Too many requests right now. Wait a minute and try again.';
      }
      setMessages([...nextMessages, { role: 'assistant', content: text }]);
    } finally {
      setIsLoading(false);
    }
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
                  'Prioritize my tasks'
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
                  'How am I doing?'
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
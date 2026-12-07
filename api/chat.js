const MODEL = 'openai/gpt-oss-20b';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

function describeTasks(tasks) {
  if (tasks.length === 0) {
    return '(no tasks yet)';
  }

  return tasks
    .map(
      (task) =>
        `- ${String(task.title).slice(0, 100)} | due ${task.dueDate || 'no date'} | ${task.category} | priority ${task.priority} | est ${task.estimatedHours || 0}h | ${task.completed ? 'done' : 'open'}`
    )
    .join('\n');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Use POST.' });
  }

  const key = process.env.GROQ_API_KEY;

  if (!key) {
    return res.status(500).json({ error: 'GROQ_API_KEY is not set on the server.' });
  }

  const body = req.body || {};
  const today = String(body.today || '').slice(0, 10);
  const tasks = Array.isArray(body.tasks) ? body.tasks.slice(0, 50) : [];
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter((message) => ['user', 'assistant'].includes(message.role) && typeof message.content === 'string')
    .slice(-10)
    .map((message) => ({ role: message.role, content: message.content.slice(0, 1000) }));

  if (messages.length === 0) {
    return res.status(400).json({ error: 'No messages.' });
  }

  try {
    const response = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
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
          ...messages,
        ],
      }),
    });

    if (!response.ok) {
      return res.status(502).json({ error: 'The AI service returned an error.' });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content?.trim();
    return res.status(200).json({ reply: reply || '' });
  } catch {
    return res.status(502).json({ error: 'Could not reach the AI service.' });
  }
}
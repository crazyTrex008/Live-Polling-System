import React, { useContext, useEffect, useState } from 'react';
import { SocketContext } from '../App.jsx';
import ChatPanel from './ChatPanel.jsx';

export default function Teacher() {
  const socket = useContext(SocketContext);

  const [students, setStudents] = useState([]);
  const [poll, setPoll] = useState(null);
  const [history, setHistory] = useState([]);

  const [form, setForm] = useState({
    question: '',
    duration: 60,
    options: [{ text: '' }, { text: '' }],
    correct: [false, false],
  });

  const [showHistory, setShowHistory] = useState(false);

  // Chat
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTab, setChatTab] = useState('chat');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');

  // Timer
  const [secondsLeft, setSecondsLeft] = useState(null);

  // --- Socket listeners ---
  useEffect(() => {
    // Always request a snapshot when teacher mounts
    if (socket?.connected === false) socket.connect();
    socket.emit('teacher:get_state');

    socket.on('state:init', (s) => {
      setStudents(s.students);
      setPoll(s.poll);
      setHistory(s.history || []);
    });
    socket.on('students:update', setStudents);
    socket.on('poll:new', (p) => setPoll(p));
    socket.on('poll:update', ({ results }) =>
      setPoll((prev) => ({ ...prev, results }))
    );
    socket.on('poll:closed', ({ summary }) => {
      setPoll((p) => ({ ...p, isOpen: false }));
      setHistory((h) => [summary, ...h]);
      setSecondsLeft(null);
    });

    // Mark teacher’s own messages
    socket.on('chat:message', (m) =>
      setMessages((ms) => [...ms, { ...m, me: m.from === 'Teacher' }])
    );

    return () => {
      socket.off('state:init');
      socket.off('students:update');
      socket.off('poll:new');
      socket.off('poll:update');
      socket.off('poll:closed');
      socket.off('chat:message');
    };
  }, [socket]);

  // Countdown
  useEffect(() => {
    if (!poll?.isOpen) return;
    const end = poll.startedAt + poll.duration * 1000;
    const id = setInterval(
      () => setSecondsLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))),
      500
    );
    return () => clearInterval(id);
  }, [poll]);

  const canAsk = !poll || !poll.isOpen;

  const createPoll = () => {
    if (!form.question.trim()) return;
    const options = form.options
      .map((o, i) => ({
        text: o.text.trim(),
        correct: form.correct[i] || false,
      }))
      .filter((o) => o.text);

    socket.emit('teacher:create_poll', {
      question: form.question,
      options,
      duration: Number(form.duration) || 60,
    });
  };

  const closePoll = () => socket.emit('teacher:close_poll');
  const kick = (studentId) => socket.emit('teacher:kick', { studentId });

  const send = () => {
    if (text.trim()) {
      socket.emit('chat:message', { from: 'Teacher', text });
      setText('');
    }
  };

  const handleToggleHistory = () => {
    setShowHistory((v) => !v);
    setTimeout(() => {
      const el = document.getElementById('history');
      if (el && !showHistory) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  };

  return (
    <>
      <div className="container">
        {/* Header */}
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
          <div className="row" style={{ gap: 8 }}>
            <span className="pill">✚ Intervue Poll</span>
            <strong>Teacher</strong>
          </div>

          {/* View / Hide history */}
          <button className="btn history" onClick={handleToggleHistory}>
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" stroke="currentColor" strokeWidth="2"/>
              <circle cx="12" cy="12" r="3" fill="currentColor" />
            </svg>
            {showHistory ? 'Hide' : 'View'} Poll history
          </button>
        </div>

        {canAsk ? (
          // Create poll view
          <div className="grid" style={{ gridTemplateColumns: '1.35fr .65fr' }}>
            <div className="card">
              <h2>Let’s <span style={{ color: '#000' }}>Get Started</span></h2>
              <p className="lead">Create a question, set a timer and add options.</p>

              <div className="row" style={{ justifyContent: 'space-between', marginTop: 12 }}>
                <label style={{ fontWeight: 800 }}>Enter your question</label>
                <select
                  value={form.duration}
                  onChange={(e) => setForm((f) => ({ ...f, duration: Number(e.target.value) }))}
                  style={{ width: 160 }}
                >
                  {[15, 30, 45, 60, 90].map((s) => (
                    <option key={s} value={s}>{s} seconds</option>
                  ))}
                </select>
              </div>

              <textarea
                rows={5}
                placeholder="Type your question…"
                value={form.question}
                onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))}
              />

              <div className="row" style={{ marginTop: 12 }}>
                <strong>Edit Options</strong>
                <div style={{ flex: 1 }} />
                <strong>Is it Correct?</strong>
              </div>

              <div className="grid" style={{ marginTop: 8 }}>
                {form.options.map((o, i) => (
                  <div key={i} className="row" style={{ gap: 14 }}>
                    <div className="pill" style={{ padding: '4px 10px' }}>{i + 1}</div>
                    <div style={{ flex: 1 }}>
                      <input
                        placeholder={`Option ${i + 1}`}
                        value={o.text}
                        onChange={(e) => {
                          const options = [...form.options];
                          options[i].text = e.target.value;
                          setForm((f) => ({ ...f, options }));
                        }}
                      />
                    </div>
                    <div className="row" style={{ gap: 10, minWidth: 190 }}>
                      <label className="row" style={{ gap: 6 }}>
                        <input
                          type="radio"
                          name={`c${i}`}
                          checked={!!form.correct[i]}
                          onChange={() => {
                            const c = [...form.correct];
                            c[i] = true;
                            setForm((f) => ({ ...f, correct: c }));
                          }}
                        /> Yes
                      </label>
                      <label className="row" style={{ gap: 6 }}>
                        <input
                          type="radio"
                          name={`c${i}`}
                          checked={!form.correct[i]}
                          onChange={() => {
                            const c = [...form.correct];
                            c[i] = false;
                            setForm((f) => ({ ...f, correct: c }));
                          }}
                        /> No
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              <div className="row" style={{ marginTop: 20, justifyContent: 'space-between' }}>
                {form.options.length < 6 ? (
                  <button
                    className="btn ghost"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        options: [...f.options, { text: '' }],
                        correct: [...f.correct, false],
                      }))
                    }
                  >
                    + Add More option
                  </button>
                ) : <span />}
                <button className="btn ask" onClick={createPoll}>🚀 Ask Question</button>
              </div>
            </div>

            <div className="card">
              <h3>Participants</h3>
              <p className="lead">{students.length} joined</p>
              <div className="grid">
                {students.map((s) => (
                  <div key={s.id} className="row" style={{ justifyContent: 'space-between' }}>
                    <span>{s.name}</span>
                    {!s.kicked ? (
                      <span className="kick" onClick={() => kick(s.id)}>Kick out</span>
                    ) : <span className="lead">(kicked)</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          // Live results view
          <div className="card" style={{ maxWidth: 820 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div className="row" style={{ gap: 8 }}>
                <strong>Live Poll</strong>
                <span className="timer">⏱ {secondsLeft ?? poll?.duration}s</span>
              </div>
            </div>

            <div className="qhead"><strong>{poll?.question}</strong></div>

            <div className="results">
              {(poll?.options || []).map((o, i) => {
                const pct = poll?.results?.percents?.[i] ?? 0;
                return (
                  <div key={i} className="result-row">
                    <div className="meta">
                      <span>{o.text}</span>
                      <span className="lead">{pct}%</span>
                    </div>
                    <div className="bar"><span style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
            </div>

            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn ghost close" onClick={closePoll}>Close</button>
            </div>
          </div>
        )}

        {showHistory && history.length > 0 && (
          <section id="history" className="card" style={{ marginTop: 18 }}>
            <h3>View Poll History</h3>
            <div className="grid" style={{ marginTop: 10 }}>
              {history.map((h, idx) => (
                <div className="card" key={h.id} style={{ background: '#fbfbfe' }}>
                  <h4>Question {history.length - idx}</h4>
                  <div className="qhead"><strong>{h.question}</strong></div>
                  {(h.options || []).map((o, i) => (
                    <div key={i} className="row" style={{ gap: 8, alignItems: 'center' }}>
                      <span className="pill">{i + 1}</span>
                      <span className="lead" style={{ flex: 1 }}>{o.text}</span>
                      <span className="pill">{h.results?.percents?.[i] ?? 0}%</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {!chatOpen && <button className="fab" onClick={() => setChatOpen(true)}>💬</button>}
      {chatOpen && (
        <ChatPanel
          openTab={chatTab}
          setOpenTab={setChatTab}
          messages={messages}
          text={text}
          setText={setText}
          onSend={send}
          participants={students}
          canKick
          onKick={kick}
          onClose={() => setChatOpen(false)}
        />
      )}
    </>
  );
}

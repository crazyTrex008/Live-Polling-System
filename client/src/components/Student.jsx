// client/src/components/Student.jsx
import React, { useContext, useEffect, useState } from 'react';
import { SocketContext } from '../App.jsx';
import ChatPanel from './ChatPanel.jsx';

function useTimer(startedAt, duration) {
  const [left, setLeft] = useState(duration || 0);
  useEffect(() => {
    if (!startedAt || !duration) return;
    const end = startedAt + duration * 1000;
    const id = setInterval(() => {
      setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    }, 500);
    return () => clearInterval(id);
  }, [startedAt, duration]);
  return left ?? 0;
}

export default function Student({ onBack }) {
  const socket = useContext(SocketContext);

  // flow state
  const [name, setName] = useState(localStorage.getItem('studentName') || '');
  const [joined, setJoined] = useState(false);
  const [poll, setPoll] = useState(null);
  const [selected, setSelected] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [kicked, setKicked] = useState(false);

  // NEW: participants for ChatPanel
  const [participants, setParticipants] = useState([]);

  // chat
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTab, setChatTab] = useState('chat');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');

  // socket wiring (robust)
  useEffect(() => {
    if (socket?.connected === false) socket.connect();

    const onInit = (s) => {
      setPoll(s.poll || null);
      setParticipants(s.students || []);              // NEW
    };
    const onNew = (p) => { setPoll(p); setSelected(null); setSubmitted(false); };
    const onUpdate = ({ results }) => setPoll(prev => (prev ? { ...prev, results } : prev));
    const onClosed = () => setPoll(prev => (prev ? { ...prev, isOpen: false } : prev));
    const onChat = (m) => setMessages(ms => [...ms, { ...m, me: m.from === name }]);
    const onKicked = () => setKicked(true);

    const onStudents = (list) => setParticipants(list); // NEW

    socket.on('state:init', onInit);
    socket.on('poll:new', onNew);
    socket.on('poll:update', onUpdate);
    socket.on('poll:closed', onClosed);
    socket.on('chat:message', onChat);
    socket.on('kicked', onKicked);
    socket.on('students:update', onStudents);          // NEW

    return () => {
      socket.off('state:init', onInit);
      socket.off('poll:new', onNew);
      socket.off('poll:update', onUpdate);
      socket.off('poll:closed', onClosed);
      socket.off('chat:message', onChat);
      socket.off('kicked', onKicked);
      socket.off('students:update', onStudents);       // NEW
    };
  }, [socket, name]);

  const join = () => {
    if (!name.trim()) return;
    localStorage.setItem('studentName', name);
    socket.emit('student:join', { name });
    setJoined(true);
  };

  const submit = () => {
    if (selected === null || !poll?.isOpen) return;
    socket.emit('student:submit', { optionIndex: selected });
    setSubmitted(true);
  };

  const send = () => {
    if (!text.trim()) return;
    socket.emit('chat:message', { from: name || 'Student', text });
    setText('');
  };

  const left = useTimer(poll?.startedAt ?? 0, poll?.duration ?? 0);

  /* -------------------- UI states -------------------- */

  if (kicked) {
    return (
      <div className="container center">
        <div className="card" style={{ maxWidth: 720, textAlign: 'center' }}>
          <span className="pill">✚ Intervue Poll</span>
          <h1>You’ve been <span style={{ color: 'var(--danger)' }}>Kicked out</span>!</h1>
          <p className="lead">Looks like the teacher removed you from the poll system. Please try again sometime.</p>
          <button className="btn ghost" onClick={onBack}>Back</button>
        </div>
      </div>
    );
  }

  if (!joined) {
    // Student – enter name
    return (
      <div className="container center">
        <div className="card" style={{ maxWidth: 720 }}>
          <div className="row" style={{ justifyContent: 'center', marginBottom: 10 }}>
            <span className="pill">✚ Intervue Poll</span>
          </div>
          <h1>Let’s <span style={{ color: '#000' }}>Get Started</span></h1>
          <p className="lead">Enter your name to participate in live polls</p>
          <input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
          <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
            <button className="btn lg" onClick={join}>Continue</button>
          </div>
        </div>
      </div>
    );
  }

  if (!poll || poll.isOpen === false) {
    // Waiting screen (no active poll yet)
    return (
      <>
        <div className="container center">
          <div className="row" style={{ justifyContent: 'center', marginBottom: 14 }}>
            <span className="pill">✚ Intervue Poll</span>
          </div>
          <div className="row" style={{ gap: 14, alignItems: 'center' }}>
            <div className="pill" style={{ width: 44, height: 44, borderRadius: '50%', display: 'grid', placeItems: 'center' }}>C</div>
            <h2>Wait for the teacher to ask questions..</h2>
          </div>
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
            participants={participants}       // NEW
            onClose={() => setChatOpen(false)}
          />
        )}
      </>
    );
  }

  // Active poll
  return (
    <>
      <div className="container">
        <div className="card qwrap">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <div className="row" style={{ gap: 10 }}>
              <strong>Question 1</strong>
              <span className="timer">⏱ {left}s</span>
            </div>
          </div>

          <div className="qhead"><strong>{poll?.question}</strong></div>

          <div className="options">
            {poll.options.map((o, i) => {
              const isSel = selected === i;
              const pct = submitted ? (poll.results?.percents?.[i] ?? 0) : null;
              return (
                <div
                  key={i}
                  className={`optionBox ${isSel ? 'selected' : ''} ${submitted ? 'disabled' : ''}`}
                  onClick={() => !submitted && setSelected(i)}
                >
                  <span className="num">{i + 1}</span>
                  <span style={{ flex: 1 }}>{o.text}</span>
                  {pct !== null && <span className="pct">{pct}%</span>}
                  <span className="optionRadio" />
                </div>
              );
            })}
          </div>

          <div className="row" style={{ justifyContent: 'center', marginTop: 20 }}>
            <button className="btn lg pill" disabled={selected === null || submitted} onClick={submit}>Submit</button>
          </div>

          {submitted && (
            <p className="lead" style={{ textAlign: 'center', marginTop: 16 }}>
              Wait for the teacher to ask a new question..
            </p>
          )}
        </div>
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
          participants={participants}         // NEW
          onClose={() => setChatOpen(false)}
        />
      )}
    </>
  );
}

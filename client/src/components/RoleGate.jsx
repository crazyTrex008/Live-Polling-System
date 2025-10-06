// client/src/components/RoleGate.jsx
import React, { useState } from 'react';

export default function RoleGate({ onPick }) {
  const [role, setRole] = useState('student'); // default selection

  const Card = ({ active, title, desc, onClick }) => (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onClick()}
      style={{
        border: `2px solid ${active ? '#8b91ff' : '#e6e7ef'}`,
        background: '#fff',
        borderRadius: 14,
        padding: 18,
        cursor: 'pointer',
        boxShadow: active
          ? '0 10px 26px rgba(39,48,255,.12)'
          : '0 8px 22px rgba(16,17,20,.06)',
        outline: 'none',
      }}
    >
      <div style={{ fontWeight: 800, marginBottom: 6 }}>{title}</div>
      <div style={{ color: '#6f7380', fontSize: 14, lineHeight: 1.4 }}>{desc}</div>
    </div>
  );

  return (
    <div className="container center">
      <div className="card" style={{ maxWidth: 820, width: '100%', textAlign: 'center' }}>
        {/* Pill */}
        <div className="row" style={{ justifyContent: 'center', marginBottom: 10 }}>
          <span className="pill">✚ Intervue Poll</span>
        </div>

        {/* Heading */}
        <h1 style={{ fontSize: 36, fontWeight: 800, margin: '6px 0 8px' }}>
          Welcome to the <span style={{ color: '#000' }}>Live Polling System</span>
        </h1>

        {/* Sub text */}
        <p
          style={{
            color: '#6f7380',
            margin: '0 auto 22px',
            fontSize: 16,
            maxWidth: 660,
            lineHeight: 1.5,
          }}
        >
          Please select the role that best describes you to begin using the live polling system
        </p>

        {/* Choice cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 18,
            margin: '8px 0 24px',
            textAlign: 'left',
          }}
        >
          <Card
            active={role === 'student'}
            title="I’m a Student"
            desc="Lorem ipsum is simply dummy text of the printing and typesetting industry"
            onClick={() => setRole('student')}
          />
          <Card
            active={role === 'teacher'}
            title="I’m a Teacher"
            desc="Submit answers and view live poll results in real-time."
            onClick={() => setRole('teacher')}
          />
        </div>

        {/* Continue */}
        <button
          className="btn lg"
          onClick={() => onPick(role)}
          style={{ display: 'inline-block', paddingLeft: 28, paddingRight: 28 }}
        >
          Continue
        </button>
      </div>
    </div>
  );
}

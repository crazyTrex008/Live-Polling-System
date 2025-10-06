import React, { useEffect } from 'react';

export default function ChatPanel({
  openTab = 'chat',
  setOpenTab,
  messages = [],
  text,
  setText,
  onSend,
  participants = [],
  canKick = false,
  onKick,
  onClose,
}) {
  // Close on Esc
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="chat" role="dialog" aria-modal="true" aria-label="Chat">
      <header style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <span>Chat</span>
        <button
          onClick={onClose}
          aria-label="Close chat"
          style={{
            background:'transparent', border:'none', fontSize:20, lineHeight:1,
            cursor:'pointer', color:'#6f7380', padding:4
          }}
        >
          ×
        </button>
      </header>

      <div className="tabs" role="tablist">
        <button
          role="tab"
          aria-selected={openTab==='chat'}
          className="btn ghost"
          style={{border:'none', background:'transparent', padding:0, fontWeight: openTab==='chat'?800:600}}
          onClick={()=> setOpenTab('chat')}
        >Chat</button>

        <button
          role="tab"
          aria-selected={openTab==='people'}
          className="btn ghost"
          style={{border:'none', background:'transparent', padding:0, fontWeight: openTab==='people'?800:600}}
          onClick={()=> setOpenTab('people')}
        >Participants</button>
      </div>

      {openTab==='chat' ? (
        <>
          <div className="messages">
            {messages.map((m) => {
              const mine = !!m.me;
              return (
                <div
                  key={m.id ?? Math.random()}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: mine ? 'flex-end' : 'flex-start',
                    gap: 2,
                  }}
                >
                  {/* Sender name ABOVE bubble */}
                  <span style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: '#6f7380',
                    marginBottom: 2
                  }}>
                    {m.from}
                  </span>

                  {/* Bubble ONLY for text */}
                  <div className={`bubble ${mine ? 'me' : ''}`}>{m.text}</div>
                </div>
              );
            })}
          </div>
          <div className="row" style={{padding:12, borderTop:'1px solid var(--border)'}}>
            <input
              placeholder="Type a message…"
              value={text}
              onChange={e=> setText(e.target.value)}
              onKeyDown={(e)=> { if(e.key==='Enter') onSend?.(); }}
            />
            <button className="btn" onClick={onSend}>Send</button>
          </div>
        </>
      ) : (
        <div className="participants">
          {participants.map(p=> (
            <div key={p.id ?? p.name} className="row" style={{justifyContent:'space-between'}}>
              <span>{p.name}</span>
              {canKick && !p.kicked && <span className="kick" onClick={()=> onKick?.(p.id)}>Kick out</span>}
              {canKick && p.kicked && <span className="lead">(kicked)</span>}
            </div>
          ))}
          {participants.length===0 && <div className="lead">No participants yet.</div>}
        </div>
      )}
    </div>
  );
}

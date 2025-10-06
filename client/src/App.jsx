// client/src/App.jsx
import React, { useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import RoleGate from './components/RoleGate.jsx';
import Teacher from './components/Teacher.jsx';
import Student from './components/Student.jsx';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:4000';
export const SocketContext = React.createContext(null);

export default function App() {
  // ❗ Code Fix A: do NOT read or write localStorage for role
  const [role, setRole] = useState(null);

  // Socket client (stable instance)
  const socket = useMemo(() => io(SERVER_URL, { autoConnect: true }), []);

  return (
    <SocketContext.Provider value={socket}>
      {!role ? (
        <RoleGate onPick={setRole} />
      ) : role === 'teacher' ? (
        <Teacher onBack={() => setRole(null)} />
      ) : (
        <Student onBack={() => setRole(null)} />
      )}
    </SocketContext.Provider>
  );
}

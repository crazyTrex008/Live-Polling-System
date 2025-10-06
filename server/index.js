import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET","POST"] }
});

// In-memory state for a single "room"
const state = {
  students: new Map(), // socketId -> { id, name, kicked: false, socketId }
  poll: null,          // current poll object
  history: []          // array of past poll summaries
};

function getResults(poll) {
  const counts = Array(poll.options.length).fill(0);
  Object.values(poll.votes).forEach(idx => {
    if (typeof idx === 'number' && idx >= 0 && idx < counts.length) counts[idx] += 1;
  });
  const voters = Object.keys(poll.votes).length;
  const total = Math.max(1, voters);
  const percents = counts.map(c => Math.round((c * 100) / total));
  return { counts, total: voters, percents };
}

function summarizePoll(poll) {
  const res = getResults(poll);
  return {
    id: poll.id,
    question: poll.question,
    options: poll.options,
    duration: poll.duration,
    askedAt: poll.startedAt,
    endedAt: poll.closedAt ?? Date.now(),
    results: res
  };
}

function closePoll(reason = "manual") {
  if (!state.poll || !state.poll.isOpen) return;
  state.poll.isOpen = false;
  state.poll.closedAt = Date.now();
  state.poll.closeReason = reason;
  const summary = summarizePoll(state.poll);
  state.history.unshift(summary);
  io.emit('poll:closed', { poll: state.poll, summary });
}

io.on('connection', (socket) => {
  // Provide current snapshot right away
  socket.emit('state:init', {
    students: [...state.students.values()],
    poll: state.poll,
    history: state.history.slice(0, 10)
  });

  // ✅ Teacher can request full state anytime (fix for late joins)
  socket.on('teacher:get_state', () => {
    socket.emit('state:init', {
      students: [...state.students.values()],
      poll: state.poll,
      history: state.history.slice(0, 10)
    });
  });

  // STUDENT JOIN
  socket.on('student:join', ({ name }) => {
    const s = {
      id: uuidv4(),
      name: String(name || 'Student'),
      kicked: false,
      socketId: socket.id
    };
    state.students.set(socket.id, s);
    io.emit('students:update', [...state.students.values()]);
  });

  // STUDENT SUBMIT
  socket.on('student:submit', ({ optionIndex }) => {
    if (!state.poll || !state.poll.isOpen) return;
    const stu = state.students.get(socket.id);
    if (!stu || stu.kicked) return;
    state.poll.votes[stu.id] = optionIndex;
    io.emit('poll:update', { votes: state.poll.votes, results: getResults(state.poll) });
  });

  // TEACHER CREATES POLL
  socket.on('teacher:create_poll', ({ question, options, duration = 60 }) => {
    if (state.poll && state.poll.isOpen) {
      socket.emit('error:cannot_new_question', { reason: 'Previous question still active' });
      return;
    }
    const id = uuidv4();
    const poll = {
      id,
      question: String(question || '').trim(),
      options: (options || []).map(o => ({ text: String(o.text || ''), correct: !!o.correct })),
      startedAt: Date.now(),
      duration: Math.min(Math.max(Number(duration) || 60, 5), 600),
      isOpen: true,
      votes: {}
    };
    state.poll = poll;
    io.emit('poll:new', poll);

    // Timer closes the poll
    setTimeout(() => {
      if (state.poll && state.poll.id === id && state.poll.isOpen) {
        closePoll("timeout");
      }
    }, poll.duration * 1000);
  });

  socket.on('teacher:close_poll', () => closePoll("manual"));

  socket.on('teacher:kick', ({ studentId }) => {
    for (const [sid, s] of state.students.entries()) {
      if (s.id === studentId) {
        s.kicked = true;
        io.to(sid).emit('kicked');
        io.emit('students:update', [...state.students.values()]);
        break;
      }
    }
  });

  socket.on('chat:message', ({ from, text }) => {
    const msg = {
      id: uuidv4(),
      from,
      text: String(text || '').slice(0, 400),
      at: Date.now()
    };
    io.emit('chat:message', msg);
  });

  socket.on('disconnect', () => {
    state.students.delete(socket.id);
    io.emit('students:update', [...state.students.values()]);
  });
});

app.get('/', (_, res) => res.json({ ok: true, message: 'Live Polling Server running' }));
app.get('/health', (_, res) => res.send('ok'));

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));

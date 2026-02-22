import { useEffect, useRef, useState } from 'react';
import Ably from 'ably';

const ABLY_KEY = 'YwsqLA.4od-dw:-h2pqc1TD_dMHjdyWJgq81LfPw94Papmq9qQtexgQ6k'; // get free key from ably.com

const words = [
  'apple',
  'dragon',
  'car',
  'pizza',
  'mountain',
  'camera',
  'robot',
  'football',
];

export default function App() {
  const [name, setName] = useState('');
  const [joined, setJoined] = useState(false);

  const [players, setPlayers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [drawEvents, setDrawEvents] = useState([]);

  const canvasRef = useRef(null);
  const drawing = useRef(false);

  const clientRef = useRef(null);
  const channelRef = useRef(null);

  const [word] = useState(words[Math.floor(Math.random() * words.length)]);

  useEffect(() => {
    if (!joined) return;

    const client = new Ably.Realtime({ key: ABLY_KEY });
    const channel = client.channels.get('pictionary-room');

    clientRef.current = client;
    channelRef.current = channel;

    channel.subscribe('join', (msg) => {
      setPlayers((p) => [...p, msg.data]);
    });

    channel.subscribe('chat', (msg) => {
      setMessages((m) => [...m, msg.data]);
    });

    channel.subscribe('draw', (msg) => {
      const ctx = canvasRef.current.getContext('2d');
      ctx.lineTo(msg.data.x, msg.data.y);
      ctx.stroke();
    });

    channel.publish('join', { name });

    return () => client.close();
  }, [joined]);

  const sendChat = (text) => {
    channelRef.current.publish('chat', { player: name, text });
  };

  const sendDraw = (x, y) => {
    channelRef.current.publish('draw', { x, y });
  };

  const start = () => (drawing.current = true);
  const end = () => (drawing.current = false);

  const move = (e) => {
    if (!drawing.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    sendDraw(e.clientX - rect.left, e.clientY - rect.top);
  };

  if (!joined) {
    return (
      <div style={{ textAlign: 'center', marginTop: 100 }}>
        <h1>Pictionary</h1>
        <input
          placeholder="Enter name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <br />
        <button onClick={() => setJoined(true)}>Join</button>
      </div>
    );
  }

  return (
    <div style={{ padding: 20 }}>
      <h2>Draw & Guess</h2>
      <div>Players: {players.map((p) => p.name).join(', ')}</div>

      <canvas
        ref={canvasRef}
        width={700}
        height={400}
        onMouseDown={start}
        onMouseUp={end}
        onMouseMove={move}
        style={{ border: '2px solid black', background: 'white' }}
      />

      <h3>Chat</h3>
      <Chat messages={messages} sendChat={sendChat} />

      <h3>Word: {word}</h3>
    </div>
  );
}

function Chat({ messages, sendChat }) {
  const [text, setText] = useState('');

  const send = () => {
    if (!text) return;
    sendChat(text);
    setText('');
  };

  return (
    <div>
      <div style={{ height: 150, overflow: 'auto', border: '1px solid #ccc' }}>
        {messages.map((m, i) => (
          <div key={i}>
            <b>{m.player}</b>: {m.text}
          </div>
        ))}
      </div>

      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Guess..."
      />
      <button onClick={send}>Send</button>
    </div>
  );
}

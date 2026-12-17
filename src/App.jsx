import { useEffect, useState } from "react";
import { api } from "./api";
import { HOUSES } from "./content";
import "./App.css";

export default function App() {
  const [role, setRole] = useState(null);
  const [room, setRoom] = useState(null);
  const [code, setCode] = useState("");
  const [santa, setSanta] = useState({ x: 50, y: 50 });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const roomCode = room?.roomCode;

  useEffect(() => {
    if (!roomCode) return;
    const id = setInterval(async () => {
      const data = await api({ action: "get", roomCode, role });
      if (!data.error) setRoom(data);
    }, 1500);
    return () => clearInterval(id);
  }, [roomCode, role]);

  async function start(r) {
    setBusy(true);
    const data = await api(r === "santa"
      ? { action: "create" }
      : { action: "get", roomCode: code.trim(), role: "elf" });
    setBusy(false);
    if (data.error) return setMsg(data.error);
    setMsg("");
    setRole(r);
    setRoom(data);
  }

  function move(e) {
    const box = e.currentTarget.getBoundingClientRect();
    const pos = {
      x: Math.round(((e.clientX - box.left) / box.width) * 100),
      y: Math.round(((e.clientY - box.top) / box.height) * 100),
    };
    setSanta(pos);
    api({ action: "move", roomCode, ...pos });
  }

  async function knock(house) {
    setBusy(true);
    const data = await api({ action: "knock", roomCode, house, who: HOUSES[house].who, fallback: HOUSES[house].line });
    setBusy(false);
    if (!data.error) setRoom(data);
  }

  if (!room) return (
    <main className="app">
      <h1>🎅 Santa Lost in the Fog</h1>
      <p>Two friends, one call. Santa sees the village, the Elf has the clue. Find the right house in 90 seconds, with 3 knocks.</p>
      <button disabled={busy} onClick={() => start("santa")}>I am Santa (create room)</button>
      <p>or</p>
      <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Room code" />
      <button disabled={busy} onClick={() => start("elf")}>Join as Elf</button>
      <p>{msg}</p>
    </main>
  );

  if (room.status === "won" || room.status === "lost") {
    const text = room.status === "won" ? `We saved Christmas with ${room.timeLeft}s left!` : "Santa got lost in the fog!";
    return (
      <main className="app">
        <h1 className="pop">{room.status === "won" ? "🎁🎉" : "🌫️"}</h1>
        <h2>{text}</h2>
        {room.house !== undefined && <p>The right house was {HOUSES[room.house].icon}</p>}
        <button onClick={() => navigator.clipboard.writeText(`${text} Play: ${window.location.href}`)}>Copy to share</button>
        <button onClick={() => window.location.reload()}>Play again</button>
      </main>
    );
  }

  const near = HOUSES.findIndex((h) => Math.hypot(h.x - santa.x, h.y - santa.y) < 10);
  const light = 35 + room.timeLeft * 0.6;
  const at = (x, y) => ({ left: `${x}%`, top: `${y}%` });

  return (
    <main className="app">
      <h3>Room {room.roomCode} · ⏳ {room.timeLeft}s · 🚪 {room.tries}</h3>
      {room.status === "waiting" && <p>{role === "santa" ? "Send this code to your Elf" : "Starting..."}</p>}
      {room.line && <p key={room.line} className="pop bubble">{room.line}</p>}
      {role === "elf" ? (
        <div className="card">
          <h2>📜 Your clue</h2>
          <p>{HOUSES[room.house]?.clue}</p>
          <p>You cannot see the village. Ask Santa what is at each door.</p>
        </div>
      ) : (
        <>
          <div className="village" onClick={move}>
            {HOUSES.map((h, i) => (
              <div key={i} className="item" style={at(h.x, h.y)}>🏠<small>{h.icon}</small></div>
            ))}
            <div className="item santa" style={at(santa.x, santa.y)}>🎅</div>
            <div className="fog" style={{ background: `radial-gradient(circle at ${santa.x}% ${santa.y}%, transparent ${light}px, #1b2438 ${light + 60}px)` }} />
            {Array.from({ length: 25 }, (_, i) => (
              <span key={i} className="snow" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 10) * 0.6}s` }}>❄</span>
            ))}
          </div>
          <button disabled={near < 0 || busy || room.status !== "playing"} onClick={() => knock(near)}>
            {busy ? "Knocking..." : "Knock"}
          </button>
        </>
      )}
    </main>
  );
}
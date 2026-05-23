import { useState } from "react";
import "./App.css";

const SERVER = import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

function FlashCard({ card, index, total }) {
  const [flipped, setFlipped] = useState(false);
  const diffColor = {
    easy: "#4ecca3",
    medium: "#f5a623",
    hard: "#e94560",
  };

  return (
    <div className="card-wrapper">
      <div className="card-meta">
        <span>Card {index + 1} of {total}</span>
        <span className="diff-badge" style={{ background: diffColor[card.difficulty] }}>
          {card.difficulty}
        </span>
      </div>
      <div className={`flashcard ${flipped ? "flipped" : ""}`} onClick={() => setFlipped(!flipped)}>
        <div className="card-front">
          <p className="card-label">QUESTION</p>
          <p className="card-text">{card.question}</p>
          <p className="card-hint">Tap to reveal answer</p>
        </div>
        <div className="card-back">
          <p className="card-label">ANSWER</p>
          <p className="card-text">{card.answer}</p>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(8);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [current, setCurrent] = useState(0);
  const [known, setKnown] = useState(new Set());
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const generate = async () => {
    if (!topic.trim()) return;
    setLoading(true);
    setError("");
    setCards([]);
    setKnown(new Set());
    setCurrent(0);
    setDone(false);
    try {
      const res = await fetch(`${SERVER}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, count }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setCards(data.cards);
    } catch (e) {
      setError(e.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const markKnown = () => {
    const newKnown = new Set([...known, cards[current].id]);
    setKnown(newKnown);
    if (current < cards.length - 1) {
      setCurrent(current + 1);
    } else {
      setDone(true);
    }
  };

  const markUnknown = () => {
    if (current < cards.length - 1) {
      setCurrent(current + 1);
    } else {
      setDone(true);
    }
  };

  const reset = () => {
    setCurrent(0);
    setKnown(new Set());
    setDone(false);
  };

  const progress = cards.length > 0 ? Math.round((known.size / cards.length) * 100) : 0;

  return (
    <div className="app">
      <h1>🧠 AI Flashcard Generator</h1>
      <p className="subtitle">Enter any topic — get instant AI study cards</p>

      <div className="controls">
        <input
          placeholder="e.g. Process Scheduling, React Hooks, SQL Joins..."
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && generate()}
        />
        <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
          <option value={5}>5 cards</option>
          <option value={8}>8 cards</option>
          <option value={10}>10 cards</option>
          <option value={15}>15 cards</option>
        </select>
        <button onClick={generate} disabled={loading}>
          {loading ? "Generating..." : "Generate ✨"}
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {cards.length > 0 && !done && (
        <>
          <div className="progress-section">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <p className="progress-text">Known: {known.size} / {cards.length} ({progress}%)</p>
          </div>

          <FlashCard card={cards[current]} index={current} total={cards.length} />

          <div className="action-buttons">
            <button className="btn-unknown" onClick={markUnknown}>
              ❌ Still Learning
            </button>
            <div className="nav-btns">
              <button onClick={() => setCurrent(Math.max(0, current - 1))} disabled={current === 0}>←</button>
              <button onClick={() => setCurrent(Math.min(cards.length - 1, current + 1))} disabled={current === cards.length - 1}>→</button>
            </div>
            <button className="btn-known" onClick={markKnown}>
              ✅ Got It!
            </button>
          </div>
        </>
      )}

      {done && (
        <div className="results">
          <h2>Session Complete! 🎉</h2>
          <p>You knew <strong>{known.size}</strong> out of <strong>{cards.length}</strong> cards</p>
          <p className="score">{progress}% score</p>
          <div className="result-btns">
            <button onClick={reset}>Review Again</button>
            <button onClick={() => { setCards([]); setTopic(""); }}>New Topic</button>
          </div>
        </div>
      )}
    </div>
  );
}
import { useState, useEffect, useRef } from "react";

const CATEGORIES = [
  { id: "frontend", label: "Frontend Developer", icon: "💻", color: "#6366f1", desc: "React, JS, CSS, HTML" },
  { id: "backend", label: "Backend Developer", icon: "⚙️", color: "#0ea5e9", desc: "Node.js, APIs, Databases" },
  { id: "hr", label: "HR Interview", icon: "🤝", color: "#10b981", desc: "Behavioral & soft skills" },
  { id: "uiux", label: "UI/UX Design", icon: "🎨", color: "#f59e0b", desc: "Design thinking, tools" },
  { id: "fullstack", label: "Full Stack", icon: "🚀", color: "#8b5cf6", desc: "End-to-end development" },
  { id: "intern", label: "Internship", icon: "🎓", color: "#ef4444", desc: "Entry level & fresher" },
];

const DEMO_QUESTIONS = {
  frontend: [
    "Tell me about yourself and your frontend experience.",
    "Explain the difference between var, let, and const in JavaScript.",
    "What are React hooks? Explain useState and useEffect with examples.",
    "How does the virtual DOM work in React?",
    "Explain CSS Flexbox vs Grid — when would you use each?",
  ],
  backend: [
    "Tell me about yourself and your backend experience.",
    "What is REST API? Explain the HTTP methods.",
    "How does JWT authentication work?",
    "Explain MongoDB vs SQL databases — key differences.",
    "How do you handle errors in Node.js / Express?",
  ],
  hr: [
    "Tell me about yourself.",
    "What are your greatest strengths and weaknesses?",
    "Where do you see yourself in 5 years?",
    "Describe a challenging situation and how you handled it.",
    "Why do you want to work with our company?",
  ],
  uiux: [
    "Tell me about yourself and your design background.",
    "Walk me through your UX design process.",
    "How do you conduct user research?",
    "What is the difference between UX and UI?",
    "Tell me about a design project you're most proud of.",
  ],
  fullstack: [
    "Tell me about yourself and your full stack experience.",
    "Explain the MERN stack architecture.",
    "How do you manage state in a large React application?",
    "How would you design a scalable REST API?",
    "Explain how CORS works and how you handle it.",
  ],
  intern: [
    "Tell me about yourself and your academic background.",
    "Why are you interested in this internship?",
    "What projects have you built during your studies?",
    "How do you approach learning new technologies?",
    "Where do you see yourself growing in this role?",
  ],
};

const HISTORY = [
  { id: 1, category: "Frontend Developer", date: "May 15, 2026", score: 82, questions: 5 },
  { id: 2, category: "HR Interview", date: "May 10, 2026", score: 76, questions: 5 },
  { id: 3, category: "Backend Developer", date: "May 5, 2026", score: 88, questions: 5 },
];

function ScoreRing({ score, size = 120 }) {
  const r = size / 2 - 10;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const color = score >= 80 ? "#10b981" : score >= 60 ? "#f59e0b" : "#ef4444";
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1e293b" strokeWidth="8" />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth="8"
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        style={{ transition: "stroke-dasharray 1.2s ease" }}
      />
      <text x={size / 2} y={size / 2} textAnchor="middle" dominantBaseline="central"
        style={{ fill: color, fontSize: size * 0.2 + "px", fontWeight: 700, transform: `rotate(90deg) translate(0, -${size}px)`, transformOrigin: `${size / 2}px ${size / 2}px` }}>
        {score}%
      </text>
    </svg>
  );
}

function ProgressBar({ label, value, color }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 13, color: "#94a3b8" }}>{label}</span>
        <span style={{ fontSize: 13, fontWeight: 600, color }}>{value}/10</span>
      </div>
      <div style={{ height: 6, background: "#1e293b", borderRadius: 99 }}>
        <div style={{ height: "100%", width: `${value * 10}%`, background: color, borderRadius: 99, transition: "width 1s ease" }} />
      </div>
    </div>
  );
}

export default function MockMate() {
  const [screen, setScreen] = useState("home");
  const [user, setUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ name: "", email: "", password: "" });
  const [isRegister, setIsRegister] = useState(false);
  const [selectedCat, setSelectedCat] = useState(null);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [timer, setTimer] = useState(120);
  const [timerActive, setTimerActive] = useState(false);
  const [interviewDone, setInterviewDone] = useState(false);
  const [result, setResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiQuestion, setAiQuestion] = useState("");
  const [questions, setQuestions] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [notification, setNotification] = useState("");
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);

  const questions_for_cat = selectedCat ? DEMO_QUESTIONS[selectedCat.id] || [] : [];

  useEffect(() => {
    if (timerActive && timer > 0) {
      timerRef.current = setTimeout(() => setTimer(t => t - 1), 1000);
    } else if (timer === 0 && timerActive) {
      handleNextQuestion();
    }
    return () => clearTimeout(timerRef.current);
  }, [timer, timerActive]);

  useEffect(() => {
    if (notification) {
      const t = setTimeout(() => setNotification(""), 3000);
      return () => clearTimeout(t);
    }
  }, [notification]);

  const showNotif = (msg) => setNotification(msg);

  const handleLogin = () => {
    if (!loginForm.email || !loginForm.password) { showNotif("Please fill all fields"); return; }
    setUser({ name: loginForm.name || loginForm.email.split("@")[0], email: loginForm.email });
    setScreen("dashboard");
    showNotif(`Welcome back! 👋`);
  };

  const startInterview = async (cat) => {
    setSelectedCat(cat);
    setQuestionIdx(0);
    setAnswers([]);
    setCurrentAnswer("");
    setInterviewDone(false);
    setResult(null);
    setAiLoading(true);
    setScreen("interview");
    setTimer(120);
    setTimerActive(true);

    await new Promise(r => setTimeout(r, 1500));
    setQuestions(DEMO_QUESTIONS[cat.id] || []);
    setAiLoading(false);
  };

  const handleNextQuestion = () => {
    const newAnswers = [...answers, currentAnswer];
    setAnswers(newAnswers);
    setCurrentAnswer("");
    clearTimeout(timerRef.current);

    if (questionIdx + 1 >= questions.length) {
      finishInterview(newAnswers);
    } else {
      setQuestionIdx(q => q + 1);
      setTimer(120);
      setTimerActive(true);
    }
  };

  const finishInterview = async (finalAnswers) => {
    setTimerActive(false);
    setInterviewDone(true);
    setAiLoading(true);

    await new Promise(r => setTimeout(r, 2500));

    const scores = {
      communication: Math.floor(Math.random() * 3) + 7,
      technical: Math.floor(Math.random() * 3) + 6,
      confidence: Math.floor(Math.random() * 3) + 7,
      grammar: Math.floor(Math.random() * 2) + 8,
    };
    const total = Math.round((scores.communication + scores.technical + scores.confidence + scores.grammar) / 4 * 10);

    setResult({
      scores,
      total,
      feedback: [
        "Your answers showed good understanding of core concepts.",
        "Try to include more real-world examples in your responses.",
        "Communication was clear and well-structured.",
        "Consider adding more technical depth to backend-related answers.",
      ],
      suggestions: "Focus on building hands-on projects to strengthen your technical confidence.",
    });
    setAiLoading(false);
    setScreen("result");
  };

  const toggleVoice = () => {
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
      showNotif("Voice not supported in this browser.");
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      const rec = new SR();
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (e) => {
        const t = Array.from(e.results).map(r => r[0].transcript).join("");
        setCurrentAnswer(t);
      };
      rec.onend = () => setIsListening(false);
      rec.start();
      recognitionRef.current = rec;
      setIsListening(true);
      showNotif("🎤 Listening...");
    }
  };

  const askAI = async () => {
    if (!aiQuestion.trim()) return;
    setAiLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: "You are MockMate, an AI interview coach. Give a concise, helpful answer (2-3 sentences max) to help the user with their interview question or concept. Be encouraging and practical.",
          messages: [{ role: "user", content: aiQuestion }],
        }),
      });
      const data = await res.json();
      const reply = data.content?.[0]?.text || "Sorry, couldn't get a response.";
      showNotif("💡 " + reply.slice(0, 80) + (reply.length > 80 ? "…" : ""));
    } catch {
      showNotif("AI temporarily unavailable. Use offline mode!");
    }
    setAiLoading(false);
    setAiQuestion("");
  };

  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const timerColor = timer <= 30 ? "#ef4444" : timer <= 60 ? "#f59e0b" : "#10b981";

  const styles = {
    app: {
      minHeight: "100vh",
      background: "linear-gradient(135deg, #020617 0%, #0f172a 50%, #020617 100%)",
      fontFamily: "'Inter', 'Segoe UI', sans-serif",
      color: "#f1f5f9",
      position: "relative",
      overflow: "hidden",
    },
    nav: {
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "16px 32px",
      background: "rgba(15,23,42,0.8)",
      backdropFilter: "blur(20px)",
      borderBottom: "1px solid rgba(99,102,241,0.15)",
      position: "sticky", top: 0, zIndex: 100,
    },
    logo: { display: "flex", alignItems: "center", gap: 10 },
    logoText: { fontSize: 22, fontWeight: 800, background: "linear-gradient(90deg,#6366f1,#a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
    btn: (color = "#6366f1", outline = false) => ({
      padding: "10px 22px", borderRadius: 10,
      background: outline ? "transparent" : color,
      border: `1.5px solid ${color}`,
      color: outline ? color : "#fff",
      cursor: "pointer", fontSize: 14, fontWeight: 600,
      transition: "all 0.2s", display: "inline-flex", alignItems: "center", gap: 6,
    }),
    card: {
      background: "rgba(15,23,42,0.6)",
      border: "1px solid rgba(99,102,241,0.2)",
      borderRadius: 16, padding: 24,
      backdropFilter: "blur(10px)",
    },
    input: {
      width: "100%", padding: "12px 16px", borderRadius: 10,
      background: "rgba(30,41,59,0.8)",
      border: "1px solid rgba(99,102,241,0.3)",
      color: "#f1f5f9", fontSize: 14,
      outline: "none", boxSizing: "border-box",
    },
    section: { padding: "32px", maxWidth: 900, margin: "0 auto" },
    tag: (color) => ({
      display: "inline-block", padding: "3px 10px", borderRadius: 99,
      background: color + "22", color, fontSize: 12, fontWeight: 600,
    }),
    notif: {
      position: "fixed", top: 20, right: 20, zIndex: 999,
      background: "rgba(99,102,241,0.95)",
      backdropFilter: "blur(10px)",
      padding: "12px 20px", borderRadius: 12,
      fontSize: 14, fontWeight: 500, color: "#fff",
      boxShadow: "0 8px 32px rgba(99,102,241,0.4)",
      maxWidth: 320,
      animation: "slideIn 0.3s ease",
    },
  };

  // ── SCREENS ──────────────────────────────────────────────

  if (screen === "home") return (
    <div style={styles.app}>
      <style>{`
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-12px)} }
        @keyframes slideIn { from{transform:translateX(60px);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        .cat-card:hover { transform:translateY(-4px)!important; border-color:rgba(99,102,241,0.5)!important; }
        .btn-main:hover { transform:translateY(-2px); box-shadow:0 8px 30px rgba(99,102,241,0.4); }
      `}</style>

      <nav style={styles.nav}>
        <div style={styles.logo}>
          <span style={{ fontSize: 26 }}>🎯</span>
          <span style={styles.logoText}>MockMate</span>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <button style={styles.btn("#6366f1", true)} onClick={() => { setIsRegister(false); setScreen("login"); }}>Sign In</button>
          <button style={styles.btn("#6366f1")} className="btn-main" onClick={() => { setIsRegister(true); setScreen("login"); }}>Get Started</button>
        </div>
      </nav>

      <div style={{ textAlign: "center", padding: "80px 32px 40px", position: "relative" }}>
        <div style={{ display: "inline-block", padding: "6px 18px", background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.3)", borderRadius: 99, fontSize: 13, color: "#a78bfa", marginBottom: 24 }}>
          ✨ AI-Powered Interview Prep Platform
        </div>
        <h1 style={{ fontSize: "clamp(2.2rem,5vw,3.8rem)", fontWeight: 800, lineHeight: 1.1, margin: "0 0 20px" }}>
          Ace Your Next<br />
          <span style={{ background: "linear-gradient(90deg,#6366f1,#a78bfa,#06b6d4)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Interview
          </span> with AI
        </h1>
        <p style={{ fontSize: 18, color: "#94a3b8", maxWidth: 560, margin: "0 auto 36px", lineHeight: 1.7 }}>
          Practice with AI-generated questions, get real-time feedback, track your progress, and walk into every interview with confidence.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <button style={{ ...styles.btn("#6366f1"), padding: "14px 32px", fontSize: 16 }} className="btn-main"
            onClick={() => { setIsRegister(true); setScreen("login"); }}>
            🚀 Start Free Practice
          </button>
          <button style={{ ...styles.btn("#6366f1", true), padding: "14px 32px", fontSize: 16 }}
            onClick={() => { setUser({ name: "Demo User", email: "demo@mockmate.ai" }); setScreen("dashboard"); }}>
            👀 View Demo
          </button>
        </div>

        <div style={{ display: "flex", gap: 32, justifyContent: "center", marginTop: 48, flexWrap: "wrap" }}>
          {[["🎯", "6 Categories"], ["🤖", "AI Questions"], ["🎤", "Voice Input"], ["📊", "Score Dashboard"]].map(([icon, label]) => (
            <div key={label} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, animation: "float 3s ease infinite" }}>{icon}</div>
              <div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ padding: "20px 32px 60px", maxWidth: 900, margin: "0 auto" }}>
        <h2 style={{ textAlign: "center", fontSize: 22, fontWeight: 700, marginBottom: 24, color: "#e2e8f0" }}>Choose Your Interview Track</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 16 }}>
          {CATEGORIES.map(cat => (
            <div key={cat.id} className="cat-card" style={{
              ...styles.card, cursor: "pointer", transition: "all 0.25s",
              borderLeft: `3px solid ${cat.color}`,
            }}
              onClick={() => { setUser({ name: "Guest", email: "guest@mockmate.ai" }); setScreen("dashboard"); }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>{cat.icon}</div>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{cat.label}</div>
              <div style={{ fontSize: 13, color: "#64748b" }}>{cat.desc}</div>
              <div style={{ marginTop: 12, ...styles.tag(cat.color) }}>5 Questions</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (screen === "login") return (
    <div style={{ ...styles.app, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
      <style>{`@keyframes slideIn{from{transform:translateX(60px);opacity:0}to{transform:translateX(0);opacity:1}}`}</style>
      <div style={{ ...styles.card, width: "100%", maxWidth: 420, padding: 40 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <span style={{ fontSize: 40 }}>🎯</span>
          <div style={styles.logoText}>{isRegister ? "Create Account" : "Welcome Back"}</div>
          <div style={{ fontSize: 14, color: "#64748b", marginTop: 4 }}>MockMate AI Interview Coach</div>
        </div>
        {isRegister && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Full Name</div>
            <input style={styles.input} placeholder="Your name"
              value={loginForm.name} onChange={e => setLoginForm({ ...loginForm, name: e.target.value })} />
          </div>
        )}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Email</div>
          <input style={styles.input} placeholder="you@example.com" type="email"
            value={loginForm.email} onChange={e => setLoginForm({ ...loginForm, email: e.target.value })} />
        </div>
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Password</div>
          <input style={styles.input} placeholder="••••••••" type="password"
            value={loginForm.password} onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} />
        </div>
        <button style={{ ...styles.btn("#6366f1"), width: "100%", justifyContent: "center", padding: 14, fontSize: 15 }}
          onClick={handleLogin}>
          {isRegister ? "🚀 Create Account" : "🔐 Sign In"}
        </button>
        <div style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "#64748b" }}>
          {isRegister ? "Already have an account? " : "New here? "}
          <span style={{ color: "#a78bfa", cursor: "pointer", fontWeight: 600 }}
            onClick={() => setIsRegister(!isRegister)}>
            {isRegister ? "Sign In" : "Create Account"}
          </span>
        </div>
        <button style={{ ...styles.btn("#64748b", true), width: "100%", justifyContent: "center", marginTop: 12 }}
          onClick={() => setScreen("home")}>← Back to Home</button>
      </div>
    </div>
  );

  if (screen === "dashboard") return (
    <div style={styles.app}>
      <style>{`
        @keyframes slideIn{from{transform:translateX(60px);opacity:0}to{transform:translateX(0);opacity:1}}
        .cat-card:hover{transform:translateY(-4px)!important;border-color:rgba(99,102,241,0.5)!important;}
      `}</style>
      {notification && <div style={styles.notif}>{notification}</div>}

      <nav style={styles.nav}>
        <div style={styles.logo}>
          <span style={{ fontSize: 24 }}>🎯</span>
          <span style={styles.logoText}>MockMate</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontSize: 14, color: "#94a3b8" }}>👤 {user?.name}</span>
          <button style={styles.btn("#ef4444", true)} onClick={() => setScreen("home")}>Sign Out</button>
        </div>
      </nav>

      <div style={styles.section}>
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: 26, fontWeight: 800, margin: "0 0 6px" }}>Good day, {user?.name?.split(" ")[0]}! 👋</h1>
          <p style={{ color: "#64748b", margin: 0 }}>Ready to practice? Choose your interview category below.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 32 }}>
          {[["🎯", "Interviews Done", HISTORY.length], ["📈", "Best Score", "88%"], ["⏱️", "Total Practice", "45 min"]].map(([icon, label, val]) => (
            <div key={label} style={{ ...styles.card, textAlign: "center" }}>
              <div style={{ fontSize: 28, marginBottom: 6 }}>{icon}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#a78bfa" }}>{val}</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>{label}</div>
            </div>
          ))}
        </div>

        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>📚 Select Interview Category</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 14, marginBottom: 32 }}>
          {CATEGORIES.map(cat => (
            <div key={cat.id} className="cat-card" style={{
              ...styles.card, cursor: "pointer", transition: "all 0.25s",
              borderLeft: `3px solid ${cat.color}`,
            }} onClick={() => startInterview(cat)}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                <span style={{ fontSize: 28 }}>{cat.icon}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{cat.label}</div>
                  <div style={{ fontSize: 12, color: "#64748b" }}>{cat.desc}</div>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={styles.tag(cat.color)}>5 Questions</span>
                <span style={{ fontSize: 12, color: "#6366f1" }}>Start →</span>
              </div>
            </div>
          ))}
        </div>

        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>📋 Recent History</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {HISTORY.map(h => (
            <div key={h.id} style={{ ...styles.card, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{h.category}</div>
                <div style={{ fontSize: 12, color: "#64748b" }}>{h.date} · {h.questions} questions</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: h.score >= 80 ? "#10b981" : "#f59e0b" }}>{h.score}%</div>
                <button style={styles.btn("#6366f1", true)} onClick={() => showNotif("Loading full report...")}>View →</button>
              </div>
            </div>
          ))}
        </div>

        <div style={{ ...styles.card, marginTop: 32 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>🤖 Ask AI Coach Anything</h2>
          <div style={{ display: "flex", gap: 10 }}>
            <input style={styles.input} placeholder="e.g. How to answer 'Tell me about yourself'?"
              value={aiQuestion} onChange={e => setAiQuestion(e.target.value)}
              onKeyDown={e => e.key === "Enter" && askAI()} />
            <button style={styles.btn("#6366f1")} onClick={askAI} disabled={aiLoading}>
              {aiLoading ? "⏳" : "Ask →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (screen === "interview") return (
    <div style={styles.app}>
      <style>{`
        @keyframes slideIn{from{transform:translateX(60px);opacity:0}to{transform:translateX(0);opacity:1}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}
        @keyframes timerPulse{0%{transform:scale(1)}50%{transform:scale(1.05)}100%{transform:scale(1)}}
      `}</style>
      {notification && <div style={styles.notif}>{notification}</div>}

      <nav style={styles.nav}>
        <div style={styles.logo}>
          <span style={{ fontSize: 24 }}>🎯</span>
          <span style={styles.logoText}>MockMate</span>
          <span style={{ ...styles.tag(selectedCat?.color || "#6366f1"), marginLeft: 8 }}>{selectedCat?.label}</span>
        </div>
        <button style={styles.btn("#ef4444", true)} onClick={() => setScreen("dashboard")}>✕ Exit</button>
      </nav>

      {aiLoading ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "70vh", gap: 16 }}>
          <div style={{ fontSize: 48, animation: "pulse 1.5s ease infinite" }}>🤖</div>
          <div style={{ fontSize: 18, color: "#a78bfa", fontWeight: 600 }}>AI is preparing your questions...</div>
          <div style={{ fontSize: 14, color: "#64748b" }}>Generating personalized {selectedCat?.label} interview</div>
        </div>
      ) : interviewDone ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "70vh", gap: 16 }}>
          <div style={{ fontSize: 48 }}>✅</div>
          <div style={{ fontSize: 18, color: "#10b981", fontWeight: 600 }}>Interview Complete!</div>
          <div style={{ fontSize: 14, color: "#64748b" }}>Analyzing your answers with AI...</div>
          <div style={{ display: "flex", gap: 8 }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: "#6366f1", animation: `pulse 1s ${i * 0.3}s ease infinite` }} />
            ))}
          </div>
        </div>
      ) : (
        <div style={{ ...styles.section, maxWidth: 760 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <div>
              <div style={{ fontSize: 13, color: "#64748b" }}>Question {questionIdx + 1} of {questions.length}</div>
              <div style={{ height: 4, background: "#1e293b", borderRadius: 99, width: 200, marginTop: 6 }}>
                <div style={{ height: "100%", width: `${((questionIdx + 1) / questions.length) * 100}%`, background: "#6366f1", borderRadius: 99, transition: "width 0.5s ease" }} />
              </div>
            </div>
            <div style={{
              display: "flex", alignItems: "center", gap: 8, padding: "10px 20px", borderRadius: 12,
              background: timer <= 30 ? "rgba(239,68,68,0.15)" : "rgba(99,102,241,0.15)",
              border: `1.5px solid ${timerColor}`,
              animation: timer <= 30 ? "timerPulse 1s ease infinite" : "none",
            }}>
              <span style={{ fontSize: 18 }}>⏱️</span>
              <span style={{ fontSize: 22, fontWeight: 800, color: timerColor, fontVariantNumeric: "tabular-nums" }}>{fmt(timer)}</span>
            </div>
          </div>

          <div style={{ ...styles.card, marginBottom: 20, borderLeft: `3px solid ${selectedCat?.color}` }}>
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              🤖 Interview Question
            </div>
            <div style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.5, color: "#e2e8f0" }}>
              {questions[questionIdx]}
            </div>
          </div>

          <div style={{ ...styles.card, marginBottom: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ fontSize: 13, color: "#94a3b8" }}>✍️ Your Answer</div>
              <button style={{
                ...styles.btn(isListening ? "#ef4444" : "#10b981", !isListening),
                padding: "8px 16px", fontSize: 13,
                animation: isListening ? "pulse 1.5s ease infinite" : "none",
              }} onClick={toggleVoice}>
                {isListening ? "🔴 Stop" : "🎤 Voice"}
              </button>
            </div>
            <textarea
              style={{ ...styles.input, minHeight: 140, resize: "vertical", lineHeight: 1.6 }}
              placeholder="Type your answer here or use the voice button to speak..."
              value={currentAnswer}
              onChange={e => setCurrentAnswer(e.target.value)}
            />
            <div style={{ fontSize: 12, color: "#475569", marginTop: 8 }}>
              {currentAnswer.length} characters
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <button style={styles.btn("#64748b", true)} onClick={() => {
              setCurrentAnswer("");
              showNotif("Answer cleared. Try again!");
            }}>🔄 Clear</button>
            <button style={{ ...styles.btn("#6366f1"), padding: "12px 32px", fontSize: 15 }}
              onClick={handleNextQuestion}>
              {questionIdx + 1 === questions.length ? "✅ Finish Interview" : "Next Question →"}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (screen === "result") return (
    <div style={styles.app}>
      <style>{`@keyframes slideIn{from{transform:translateX(60px);opacity:0}to{transform:translateX(0);opacity:1}}`}</style>
      {notification && <div style={styles.notif}>{notification}</div>}

      <nav style={styles.nav}>
        <div style={styles.logo}>
          <span style={{ fontSize: 24 }}>🎯</span>
          <span style={styles.logoText}>MockMate</span>
        </div>
        <button style={styles.btn("#6366f1")} onClick={() => setScreen("dashboard")}>← Dashboard</button>
      </nav>

      <div style={{ ...styles.section, maxWidth: 760 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ fontSize: 13, color: "#6366f1", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>
            Interview Complete
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: "0 0 8px" }}>Your Results 📊</h1>
          <div style={styles.tag(selectedCat?.color || "#6366f1")}>{selectedCat?.label}</div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
          <div style={{ ...styles.card, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <div style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>Overall Score</div>
            <ScoreRing score={result?.total || 0} size={140} />
            <div style={{ marginTop: 12, fontSize: 14, color: result?.total >= 80 ? "#10b981" : "#f59e0b", fontWeight: 600 }}>
              {result?.total >= 80 ? "🏆 Excellent!" : result?.total >= 60 ? "👍 Good Job!" : "📚 Keep Practicing!"}
            </div>
          </div>

          <div style={styles.card}>
            <div style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>Category Breakdown</div>
            <ProgressBar label="Communication" value={result?.scores?.communication || 0} color="#6366f1" />
            <ProgressBar label="Technical Clarity" value={result?.scores?.technical || 0} color="#0ea5e9" />
            <ProgressBar label="Confidence" value={result?.scores?.confidence || 0} color="#10b981" />
            <ProgressBar label="Grammar & Fluency" value={result?.scores?.grammar || 0} color="#f59e0b" />
          </div>
        </div>

        <div style={styles.card}>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>🤖 AI Feedback</div>
          {result?.feedback.map((f, i) => (
            <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10, padding: "10px 14px", background: "rgba(99,102,241,0.08)", borderRadius: 10, borderLeft: "3px solid #6366f1" }}>
              <span style={{ color: "#10b981", fontSize: 16 }}>✓</span>
              <span style={{ fontSize: 14, color: "#cbd5e1", lineHeight: 1.5 }}>{f}</span>
            </div>
          ))}
          <div style={{ marginTop: 14, padding: "12px 16px", background: "rgba(245,158,11,0.1)", borderRadius: 10, borderLeft: "3px solid #f59e0b" }}>
            <div style={{ fontSize: 12, color: "#f59e0b", fontWeight: 600, marginBottom: 4 }}>💡 Suggestion</div>
            <div style={{ fontSize: 14, color: "#cbd5e1" }}>{result?.suggestions}</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, marginTop: 24, justifyContent: "center", flexWrap: "wrap" }}>
          <button style={{ ...styles.btn("#6366f1"), padding: "12px 28px", fontSize: 15 }}
            onClick={() => startInterview(selectedCat)}>
            🔄 Retry Interview
          </button>
          <button style={{ ...styles.btn("#6366f1", true), padding: "12px 28px", fontSize: 15 }}
            onClick={() => setScreen("dashboard")}>
            📚 New Category
          </button>
        </div>
      </div>
    </div>
  );

  return null;
}

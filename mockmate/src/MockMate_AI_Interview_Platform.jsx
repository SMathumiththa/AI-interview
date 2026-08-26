import { useState, useEffect, useRef } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import * as mammoth from "mammoth/mammoth.browser.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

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
  const [verificationRequested, setVerificationRequested] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [selectedCat, setSelectedCat] = useState(null);
  const [cvFileName, setCvFileName] = useState("");
  const [cvText, setCvText] = useState("");
  const [candidateProfile, setCandidateProfile] = useState({ name: "", email: "", phone: "", skills: [], summary: "", suggestedCategory: null });
  const [history, setHistory] = useState([]);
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

  useEffect(() => {
    if (!user?.email) return undefined;
    fetch(`/api/interviews?email=${encodeURIComponent(user.email)}`)
      .then((response) => response.json())
      .then((data) => setHistory(data.interviews || []))
      .catch(() => showNotif("Unable to load interview history."));
    return undefined;
  }, [user?.email]);

  const showNotif = (msg) => setNotification(msg);

  const parseCvText = (rawText) => {
    const normalized = rawText
      .replace(/\r/g, " ")
      .replace(/\uFFFD/g, " ")
      .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, " ");
    const cleaned = normalized.replace(/\s+/g, " ").trim();

    if (!cleaned || cleaned.length < 25 || !/[A-Za-z]{3,}/.test(cleaned)) {
      return { name: "", email: "", phone: "", skills: [], summary: "", suggestedCategory: null };
    }

    const email = [...cleaned.matchAll(/[a-z0-9._%+\-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)]
      .map((match) => match[0])
      .find((value) => value.includes(".") && value.length > 8) || "";

    const namePatterns = [
      /(?:candidate\s*name|full\s*name|name)\s*[:\-]?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})/gi,
      /(^|\n)\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})\s*\n\s*(?:[A-Z0-9._%+\-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\+?\d)/gi,
    ];

    let name = "";
    for (const pattern of namePatterns) {
      const match = cleaned.match(pattern);
      if (match) {
        const candidate = match[0].replace(/^(?:candidate\s*name|full\s*name|name)\s*[:\-]?\s*/i, "").trim();
        const extracted = candidate.split(/\s+/).slice(0, 4).join(" ");
        if (extracted && !/\d|@|\||\/|\\/.test(extracted)) {
          name = extracted;
          break;
        }
      }
    }

    if (!name) {
      const fallback = [...cleaned.matchAll(/([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})/g)]
        .map((match) => match[1])
        .filter((value) => value.length > 2 && !/^(CV|Resume|Profile|Skills|Education|Experience|Contact|Address|Summary)$/i.test(value))
        .find(Boolean);
      if (fallback) name = fallback;
    }

    const phone = [...cleaned.matchAll(/(?:\+?\d{1,3}[\s.-]?)?(?:\d{3}[\s.-]?){2}\d{4}/g)]
      .map((match) => match[0].replace(/[^\d]/g, ""))
      .find((value) => value.length >= 10 && value.length <= 15) || "";

    const categoryKeywords = {
      frontend: ["react", "javascript", "html", "css", "typescript", "redux", "frontend", "ui", "component", "dom"],
      backend: ["node", "express", "api", "database", "sql", "mongodb", "backend", "rest", "java", "python", "microservices", "postgres", "redis"],
      hr: ["recruitment", "talent", "onboarding", "employee", "hr", "interview", "communications", "leadership", "training"],
      uiux: ["figma", "ux", "ui", "wireframe", "prototype", "design", "user research", "design thinking", "adobe"],
      fullstack: ["react", "node", "express", "mongodb", "api", "javascript", "typescript", "full stack", "database", "frontend", "backend"],
      intern: ["internship", "fresher", "college", "student", "projects", "learning", "intern", "graduate"],
    };

    const categoryScores = Object.entries(categoryKeywords).map(([key, words]) => ({
      key,
      score: words.reduce((count, word) => count + (cleaned.toLowerCase().includes(word.toLowerCase()) ? 1 : 0), 0),
    }));

    const suggestedCategory = categoryScores
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)[0]?.key || null;

    const detectedSkills = Object.entries(categoryKeywords)
      .flatMap(([key, words]) => words.filter((word) => cleaned.toLowerCase().includes(word.toLowerCase())))
      .filter((value, index, list) => list.indexOf(value) === index)
      .slice(0, 12);

    return {
      name,
      email,
      phone,
      skills: detectedSkills,
      summary: cleaned.slice(0, 220) || "",
      suggestedCategory: detectedSkills.length > 0 ? suggestedCategory : null,
    };
  };

  const extractPdfText = async (file) => {
    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => item.str).join(" "));
    }
    return pages.join("\n");
  };

  const extractDocxText = async (file) => {
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return result.value;
  };

  const extractLegacyDocText = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch("/api/cv/extract-doc", { method: "POST", body: formData });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Could not read this DOC file.");
    return data.text || "";
  };

  const handleCvUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setCvFileName(file.name);
      const extension = file.name.toLowerCase().split(".").pop();
      let text = "";
      if (extension === "pdf") text = await extractPdfText(file);
      else if (extension === "docx") text = await extractDocxText(file);
      else if (extension === "doc") text = await extractLegacyDocText(file);
      else text = await file.text();
      const parsed = parseCvText(text);
      setCvText(text);

      if (!parsed.name && !parsed.email && !parsed.phone && !parsed.skills.length) {
        setCandidateProfile({ name: "", email: "", phone: "", skills: [], summary: "", suggestedCategory: null });
        showNotif("This file does not contain readable CV text. Upload a text resume or paste the text manually.");
        return;
      }

      setCandidateProfile({
        name: user?.name || loginForm.name || parsed.name || "",
        email: parsed.email || loginForm.email || "",
        phone: parsed.phone || "",
        skills: parsed.skills || [],
        summary: parsed.summary || "",
        suggestedCategory: parsed.suggestedCategory,
      });
      if (parsed.name && !user?.name && !loginForm.name.trim()) {
        setLoginForm((prev) => ({ ...prev, name: parsed.name }));
      }
      if (parsed.email) {
        setLoginForm((prev) => ({ ...prev, email: parsed.email }));
      }
      if (parsed.suggestedCategory) {
        const matched = CATEGORIES.find((cat) => cat.id === parsed.suggestedCategory);
        if (matched) {
          setSelectedCat(matched);
        }
      }
      showNotif("CV uploaded and profile auto-filled.");
    } catch (error) {
      setCvText("");
      setCandidateProfile({ name: "", email: "", phone: "", skills: [], summary: "", suggestedCategory: null });
      showNotif(error.message || "Unable to read this CV file.");
    }
  };

  const validateRegistration = () => {
    const errors = {};
    const emailIsValid = /^\S+@\S+\.\S+$/.test(loginForm.email.trim());
    const passwordChecks = {
      length: loginForm.password.length >= 8,
      uppercase: /[A-Z]/.test(loginForm.password),
      lowercase: /[a-z]/.test(loginForm.password),
      number: /\d/.test(loginForm.password),
      special: /[^A-Za-z0-9]/.test(loginForm.password),
    };
    if (!loginForm.name.trim()) errors.name = "Enter your full name.";
    if (!emailIsValid) errors.email = "Enter a valid email address, e.g. name@example.com.";
    if (Object.values(passwordChecks).some(check => !check)) errors.password = "Password must meet all requirements below.";
    setFormErrors(errors);
    return { errors, passwordChecks };
  };

  const requestVerificationCode = async () => {
    const { errors } = validateRegistration();
    if (Object.keys(errors).length) return;
    setIsSendingCode(true);
    try {
      const response = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginForm.email, name: loginForm.name, password: loginForm.password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not send verification code.");
      setVerificationRequested(true);
      if (data.demoCode) {
        showNotif(`Demo code: ${data.demoCode}. Use it to verify your account.`);
      } else {
        showNotif(`6-digit code sent to ${loginForm.email}`);
      }
    } catch (error) {
      showNotif(error.message);
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleLogin = async () => {
    if (isRegister) {
      const { errors } = validateRegistration();
      if (Object.keys(errors).length) return;
    } else {
      const errors = {};
      if (!/^\S+@\S+\.\S+$/.test(loginForm.email.trim())) errors.email = "Enter a valid email address.";
      if (!loginForm.password) errors.password = "Enter your password.";
      setFormErrors(errors);
      if (Object.keys(errors).length) return;
    }
    if (isRegister && !verificationRequested) { await requestVerificationCode(); return; }
    if (isRegister) {
      if (!/^\d{6}$/.test(verificationCode)) { showNotif("Enter the 6-digit verification code"); return; }
      setIsSendingCode(true);
      try {
        const response = await fetch("/api/auth/verify-code", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: loginForm.email, code: verificationCode }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Verification failed.");
      } catch (error) {
        showNotif(error.message);
        setIsSendingCode(false);
        return;
      }
      setIsSendingCode(false);
    } else {
      setIsSendingCode(true);
      try {
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: loginForm.email, password: loginForm.password }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Login failed.");
        setUser(data.user);
        setScreen("dashboard");
        showNotif("Welcome back! 👋");
      } catch (error) {
        showNotif(error.message);
      } finally {
        setIsSendingCode(false);
      }
      return;
    }
    setUser({ name: loginForm.name || loginForm.email.split("@")[0], email: loginForm.email });
    setScreen("dashboard");
    showNotif(isRegister ? "Email verified. Welcome to MockMate! 👋" : "Welcome back! 👋");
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
    if (!currentAnswer.trim()) {
      setTimerActive(false);
      showNotif("Please type or speak an answer before continuing.");
      return;
    }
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
    const answeredQuestions = finalAnswers.filter((answer) => answer?.trim()).length;
    if (answeredQuestions === 0) {
      setInterviewDone(false);
      setAiLoading(false);
      setScreen("dashboard");
      showNotif("Interview not completed. Answer at least one question to receive results.");
      return;
    }
    setInterviewDone(true);
    setAiLoading(true);

    await new Promise(r => setTimeout(r, 2500));

    const answerText = finalAnswers.filter((answer) => answer?.trim()).join(" ");
    const wordCount = answerText.split(/\s+/).filter(Boolean).length;
    const technicalTerms = ["react", "javascript", "node", "api", "database", "sql", "mongodb", "python", "java", "design", "figma", "research"]
      .filter((term) => answerText.toLowerCase().includes(term)).length;
    const scores = {
      communication: Math.min(10, 4 + Math.floor(wordCount / 35)),
      technical: Math.min(10, 4 + technicalTerms),
      confidence: Math.min(10, 4 + Math.floor(wordCount / 30)),
      grammar: Math.min(10, 4 + Math.min(6, answerText.split(/[.!?]/).filter(Boolean).length)),
    };
    const total = Math.round((scores.communication + scores.technical + scores.confidence + scores.grammar) / 4 * 10);
    const categoryGuidance = {
      frontend: "Mention the tools you used, your approach, and one real project example.",
      backend: "Explain the API or database concept clearly and include error handling or security.",
      hr: "Use a real example with the situation, your action, and the result.",
      uiux: "Describe the user problem, design process, and how you validated the solution.",
      fullstack: "Connect the frontend, backend, database, and deployment choices in one example.",
      intern: "Explain what you learned, what you built, and how you would improve.",
    };
    const modelAnswer = (question) => {
      const normalizedQuestion = question.toLowerCase();
      if (normalizedQuestion.includes("tell me about yourself")) return "I am a backend developer who works with Node.js, Express, APIs, and databases. I built projects where I designed REST endpoints, validated requests, and handled errors. I enjoy solving backend problems and would bring practical project experience to this role.";
      if (normalizedQuestion.includes("rest api")) return "A REST API lets clients communicate with a server using HTTP. GET reads data, POST creates data, PUT or PATCH updates data, and DELETE removes data. A good API validates input, returns useful status codes, and protects private routes with authentication.";
      if (normalizedQuestion.includes("jwt")) return "After a successful login, the server signs a JWT containing the user's identity and sends it to the client. The client sends it with later requests in the Authorization header. The server verifies the signature and expiry before allowing access, and sensitive tokens must be protected.";
      if (normalizedQuestion.includes("mongodb vs sql")) return "SQL databases store structured data in related tables with a fixed schema and are strong for joins and transactions. MongoDB stores flexible documents and is useful when data changes shape or needs to scale horizontally. I would choose based on relationships, consistency, and query needs.";
      if (normalizedQuestion.includes("handle errors")) return "In Node.js and Express, I validate input, use centralized error middleware, return the correct HTTP status, and log the full error securely. I avoid exposing stack traces to users and handle async errors so one failed request does not crash the server.";
      return categoryGuidance[selectedCat?.id] || "Explain the idea clearly, describe what you did, and finish with a real result or lesson learned.";
    };
    const answerReport = finalAnswers.map((answer, index) => {
      const answerWords = (answer?.trim() || "").split(/\s+/).filter(Boolean).length;
      const answerHasLetters = /[A-Za-z]{3,}/.test(answer || "");
      return {
        question: questions[index],
        answer: answer?.trim() || "",
        status: answerWords < 8 || !answerHasLetters ? "Needs correction" : "Answer reviewed",
        guidance: modelAnswer(questions[index]),
      };
    });

    setResult({
      scores,
      total,
      answerReport,
      feedback: [
        answerReport.some((item) => item.status === "Needs correction")
          ? "Some answers were too short or did not address the question. Review the model answers below and try again."
          : "Your answers addressed the questions. Compare them with the model answers below to improve precision.",
        "Use a clear structure: explain the concept, describe your approach, and give one real example.",
        "For technical questions, mention the important steps, trade-offs, and how you handle errors or security.",
      ],
      suggestions: "Focus on building hands-on projects to strengthen your technical confidence.",
    });
    try {
      const response = await fetch("/api/interviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user?.email,
          category: selectedCat?.label || "Interview",
          answers: finalAnswers,
          scores,
          total,
        }),
      });
      if (!response.ok) throw new Error("Could not save interview result.");
      setHistory((previous) => [{
        id: Date.now(),
        category: selectedCat?.label || "Interview",
        date: new Date().toISOString().slice(0, 10),
        questions: finalAnswers.length,
        score: total,
      }, ...previous]);
    } catch (error) {
      showNotif(error.message);
    }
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
    const question = aiQuestion.toLowerCase();
    const reply = question.includes("tell me about yourself")
      ? "Use this structure: your current role or education, two relevant skills, one project result, and why you fit this role. Keep it focused to about 60 seconds."
      : question.includes("react")
        ? "Explain the problem first, then name the React feature you used, how state or props moved, and the result. Add one project example."
        : question.includes("api") || question.includes("backend")
          ? "Start with the purpose, describe the request and response flow, then mention validation, authentication, error handling, and one practical example."
          : question.includes("strength") || question.includes("weakness")
            ? "Give one honest strength with evidence. For a weakness, explain the action you are taking to improve and the progress you have made."
            : "Build your answer with three parts: explain the idea simply, describe what you did, and finish with the result or lesson learned.";
    showNotif("💡 " + reply);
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
    fieldError: { color: "#f87171", fontSize: 11, marginTop: 6, lineHeight: 1.4 },
    passwordHints: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 10px", marginTop: 8, fontSize: 11, lineHeight: 1.4 },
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
              onClick={() => { setIsRegister(true); setScreen("login"); }}>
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
            <input style={{ ...styles.input, borderColor: formErrors.name ? "#ef4444" : undefined }} placeholder="Your name"
              value={loginForm.name} onChange={e => { setLoginForm({ ...loginForm, name: e.target.value }); setFormErrors({ ...formErrors, name: "" }); }} />
            {formErrors.name && <div style={styles.fieldError}>{formErrors.name}</div>}
          </div>
        )}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Email</div>
          <input style={{ ...styles.input, borderColor: formErrors.email ? "#ef4444" : undefined }} placeholder="you@example.com" type="email"
            value={loginForm.email} onChange={e => { setLoginForm({ ...loginForm, email: e.target.value }); setFormErrors({ ...formErrors, email: "" }); }} />
          {formErrors.email && <div style={styles.fieldError}>{formErrors.email}</div>}
        </div>
          <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Password</div>
          <input style={{ ...styles.input, borderColor: formErrors.password ? "#ef4444" : undefined }} placeholder="••••••••" type="password"
            value={loginForm.password} onChange={e => { setLoginForm({ ...loginForm, password: e.target.value }); setFormErrors({ ...formErrors, password: "" }); }} />
          {isRegister ? (
            <div style={styles.passwordHints}>
              <span style={{ color: loginForm.password.length >= 8 ? "#10b981" : "#64748b" }}>• 8+ characters</span>
              <span style={{ color: /[A-Z]/.test(loginForm.password) ? "#10b981" : "#64748b" }}>• Uppercase letter</span>
              <span style={{ color: /[a-z]/.test(loginForm.password) ? "#10b981" : "#64748b" }}>• Lowercase letter</span>
              <span style={{ color: /\d/.test(loginForm.password) ? "#10b981" : "#64748b" }}>• Number</span>
              <span style={{ color: /[^A-Za-z0-9]/.test(loginForm.password) ? "#10b981" : "#64748b" }}>• Special character</span>
              {formErrors.password && <div style={{ ...styles.fieldError, gridColumn: "1 / -1" }}>{formErrors.password}</div>}
            </div>
          ) : formErrors.password && <div style={styles.fieldError}>{formErrors.password}</div>}
        </div>
        {isRegister && verificationRequested && (
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>6-Digit Email Code</div>
            <input style={{ ...styles.input, letterSpacing: "0.35em", fontSize: 18, textAlign: "center" }} placeholder="000000" inputMode="numeric" maxLength={6}
              value={verificationCode} onChange={e => setVerificationCode(e.target.value.replace(/\D/g, ""))} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
              <span style={{ fontSize: 12, color: "#64748b" }}>Check your inbox for the code.</span>
              <button type="button" style={{ border: 0, background: "none", color: "#a78bfa", cursor: "pointer", fontSize: 12 }} onClick={requestVerificationCode} disabled={isSendingCode}>Resend code</button>
            </div>
          </div>
        )}
        <button style={{ ...styles.btn("#6366f1"), width: "100%", justifyContent: "center", padding: 14, fontSize: 15 }}
          onClick={handleLogin} disabled={isSendingCode}>
          {isSendingCode ? "⏳ Please wait..." : isRegister ? (verificationRequested ? "✅ Verify & Create Account" : "📩 Send Verification Code") : "🔐 Sign In"}
        </button>
        <div style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "#64748b" }}>
          {isRegister ? "Already have an account? " : "New here? "}
          <span style={{ color: "#a78bfa", cursor: "pointer", fontWeight: 600 }}
            onClick={() => { setIsRegister(!isRegister); setVerificationRequested(false); setVerificationCode(""); setFormErrors({}); }}>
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
          {[["🎯", "Interviews Done", history.length], ["📈", "Best Score", history.length ? `${Math.max(...history.map((item) => Number(item.score) || 0))}%` : "--"], ["⏱️", "Total Practice", `${history.length * 10} min`]].map(([icon, label, val]) => (
            <div key={label} style={{ ...styles.card, textAlign: "center" }}>
              <div style={{ fontSize: 28, marginBottom: 6 }}>{icon}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#a78bfa" }}>{val}</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>{label}</div>
            </div>
          ))}
        </div>

        <div style={{ ...styles.card, marginBottom: 28 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.08em" }}>Candidate Profile</div>
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>CV Upload & Auto Fill</h2>
            </div>
            <label style={{ ...styles.btn("#6366f1"), cursor: "pointer" }}>
              {cvFileName ? "Replace CV" : "Upload CV"}
              <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={handleCvUpload} style={{ display: "none" }} />
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16, marginTop: 16 }}>
            <div>
              <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Candidate Name</div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{user?.name || candidateProfile.name || loginForm.name || "Not detected yet"}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Email</div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{candidateProfile.email || loginForm.email || "Not detected yet"}</div>
            </div>
          </div>

          {candidateProfile.skills.length > 0 && (
            <div style={{ marginTop: 18 }}>
              <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>Detected Skills</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {candidateProfile.skills.map((skill) => (
                  <span key={skill} style={{ ...styles.tag("#10b981"), fontSize: 11 }}>{skill}</span>
                ))}
              </div>
            </div>
          )}

          {candidateProfile.summary && (
            <div style={{ marginTop: 18 }}>
              <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>Resume Snapshot</div>
              <div style={{ color: "#cbd5e1", fontSize: 13, lineHeight: 1.6 }}>{candidateProfile.summary}</div>
            </div>
          )}

          {candidateProfile.suggestedCategory && (
            <div style={{ marginTop: 18, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Suggested role match</div>
                <div style={{ fontWeight: 700 }}>{CATEGORIES.find((cat) => cat.id === candidateProfile.suggestedCategory)?.label}</div>
              </div>
              <button style={styles.btn("#10b981", true)} onClick={() => {
                const matched = CATEGORIES.find((cat) => cat.id === candidateProfile.suggestedCategory);
                if (matched) {
                  setSelectedCat(matched);
                  showNotif(`${matched.label} selected from your CV.`);
                }
              }}>
                Use suggested category
              </button>
            </div>
          )}
        </div>

        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>📚 Select Interview Category</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 14, marginBottom: 32 }}>
          {CATEGORIES.map(cat => (
            <div key={cat.id} className="cat-card" style={{
              ...styles.card, cursor: "pointer", transition: "all 0.25s",
              borderLeft: `3px solid ${cat.color}`,
              border: selectedCat?.id === cat.id ? `1.5px solid ${cat.color}` : "1px solid rgba(99,102,241,0.2)",
            }} onClick={() => {
              setSelectedCat(cat);
              showNotif(`${cat.label} selected.`);
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                <span style={{ fontSize: 28 }}>{cat.icon}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{cat.label}</div>
                  <div style={{ fontSize: 12, color: "#64748b" }}>{cat.desc}</div>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={styles.tag(cat.color)}>5 Questions</span>
                <span style={{ fontSize: 12, color: selectedCat?.id === cat.id ? "#a78bfa" : "#6366f1" }}>
                  {selectedCat?.id === cat.id ? "Selected" : "Start →"}
                </span>
              </div>
            </div>
          ))}
        </div>

        {selectedCat && (
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
            <button style={{ ...styles.btn("#6366f1"), padding: "12px 28px" }} onClick={() => startInterview(selectedCat)}>
              Start {selectedCat.label} interview →
            </button>
          </div>
        )}

        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>📋 Recent History</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {history.length === 0 ? (
            <div style={{ ...styles.card, color: "#64748b", fontSize: 13 }}>No interviews completed yet.</div>
          ) : history.map(h => (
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

  if (screen === "admin") return (
    <div style={styles.app}>
      <style>{`
        @keyframes slideIn{from{transform:translateX(60px);opacity:0}to{transform:translateX(0);opacity:1}}
        .admin-row:hover{background:rgba(99,102,241,0.08)!important;}
      `}</style>
      {notification && <div style={styles.notif}>{notification}</div>}

      <nav style={styles.nav}>
        <div style={styles.logo}>
          <span style={{ fontSize: 24 }}>🎯</span>
          <span style={styles.logoText}>MockMate</span>
          <span style={{ ...styles.tag("#f59e0b"), marginLeft: 8 }}>Admin Console</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 14, color: "#94a3b8" }}>🔐 Administrator</span>
          <button style={styles.btn("#6366f1", true)} onClick={() => { setUser({ name: "Admin", email: "admin@mockmate.ai" }); setScreen("dashboard"); }}>← User App</button>
          <button style={styles.btn("#ef4444", true)} onClick={() => { setUser(null); setScreen("home"); }}>Sign Out</button>
        </div>
      </nav>

      <div style={{ ...styles.section, maxWidth: 1120 }}>
        <div style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 13, color: "#f59e0b", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>Platform Overview</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: "0 0 6px" }}>Admin Dashboard</h1>
          <p style={{ color: "#64748b", margin: 0 }}>Monitor MockMate activity, users, and interview performance.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 14, marginBottom: 28 }}>
          {[["👥", "Total Users", "1,248", "+12.5%", "#6366f1"], ["🎤", "Interviews Taken", "3,864", "+18.2%", "#0ea5e9"], ["📊", "Average Score", "78.6%", "+4.8%", "#10b981"], ["⚡", "Active Today", "96", "+8.1%", "#f59e0b"]].map(([icon, label, value, change, color]) => (
            <div key={label} style={styles.card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <span style={{ fontSize: 26 }}>{icon}</span>
                <span style={{ ...styles.tag(color), fontSize: 11 }}>{change}</span>
              </div>
              <div style={{ fontSize: 25, fontWeight: 800, marginTop: 14 }}>{value}</div>
              <div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>{label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: 18, marginBottom: 28 }}>
          <div style={styles.card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <h2 style={{ fontSize: 17, margin: 0 }}>📈 Weekly Activity</h2>
              <span style={{ fontSize: 12, color: "#64748b" }}>Last 7 days</span>
            </div>
            <div style={{ height: 180, display: "flex", alignItems: "flex-end", gap: 12, padding: "12px 4px 0", borderBottom: "1px solid #1e293b" }}>
              {[42, 58, 49, 76, 64, 88, 72].map((height, index) => (
                <div key={index} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  <div style={{ width: "100%", height: `${height}%`, minHeight: 18, background: `linear-gradient(180deg, ${index === 5 ? "#f59e0b" : "#6366f1"}, rgba(99,102,241,0.35))`, borderRadius: "6px 6px 0 0" }} />
                  <span style={{ fontSize: 11, color: "#64748b" }}>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index]}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={styles.card}>
            <h2 style={{ fontSize: 17, margin: "0 0 18px" }}>🎯 Category Performance</h2>
            {["Frontend Developer", "Backend Developer", "HR Interview", "Full Stack"].map((category, index) => {
              const value = [84, 79, 76, 72][index];
              return <div key={category} style={{ marginBottom: 15 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}><span style={{ color: "#cbd5e1" }}>{category}</span><strong style={{ color: "#a78bfa" }}>{value}%</strong></div>
                <div style={{ height: 7, background: "#1e293b", borderRadius: 99 }}><div style={{ height: "100%", width: `${value}%`, background: index === 0 ? "#10b981" : "#6366f1", borderRadius: 99 }} /></div>
              </div>;
            })}
          </div>
        </div>

        <div style={styles.card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2 style={{ fontSize: 17, margin: 0 }}>👥 Recent Users</h2>
            <button style={styles.btn("#6366f1", true)} onClick={() => showNotif("User management is ready for backend connection.")}>View All →</button>
          </div>
          <div style={{ overflowX: "auto" }}>
            {["Priya Sharma", "Arun Kumar", "Sarah Wilson", "David Chen"].map((name, index) => (
              <div key={name} className="admin-row" style={{ display: "grid", gridTemplateColumns: "2fr 1.3fr 1fr 0.8fr", gap: 12, alignItems: "center", padding: "13px 10px", borderTop: "1px solid rgba(99,102,241,0.12)", minWidth: 560 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}><span style={{ width: 30, height: 30, display: "grid", placeItems: "center", borderRadius: "50%", background: ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b"][index] + "33", color: ["#a78bfa", "#38bdf8", "#34d399", "#fbbf24"][index], fontWeight: 700 }}>{name.charAt(0)}</span><span style={{ fontSize: 14 }}>{name}</span></div>
                <span style={{ fontSize: 13, color: "#94a3b8" }}>{["Frontend", "Backend", "UI/UX", "Full Stack"][index]}</span>
                <span style={{ fontSize: 13, color: "#64748b" }}>{["2 min ago", "18 min ago", "1 hr ago", "3 hrs ago"][index]}</span>
                <span style={{ ...styles.tag(index === 0 ? "#10b981" : "#6366f1"), textAlign: "center" }}>{index === 0 ? "Active" : "Member"}</span>
              </div>
            ))}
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

        <div style={{ ...styles.card, marginTop: 20 }}>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>📝 Answer Report</div>
          {result?.answerReport?.map((item, index) => (
            <div key={index} style={{ padding: "12px 0", borderBottom: index === result.answerReport.length - 1 ? 0 : "1px solid rgba(148,163,184,0.12)" }}>
              <div style={{ fontSize: 13, color: "#e2e8f0", fontWeight: 600 }}>Q{index + 1}. {item.question}</div>
              <div style={{ fontSize: 13, color: item.status === "Answer reviewed" ? "#10b981" : "#f59e0b", marginTop: 8 }}>{item.status}</div>
              <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 6 }}>Your answer: {item.answer}</div>
              <div style={{ fontSize: 13, color: "#cbd5e1", marginTop: 6 }}>Proper answer example: {item.guidance}</div>
            </div>
          ))}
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

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Activity, ArrowLeft, ArrowRight, Award, Bell, BookOpen, Brain, CalendarDays,
  Check, CheckCircle2, ChevronRight, CircleHelp, Clock3, FileText, Filter, Flag,
  Flame, GraduationCap, Home, Library, LogIn, LogOut, Menu, MessageCircle,
  Plus, RotateCcw, Search, Settings, ShieldCheck, Sparkles, Target, Trophy,
  Upload, UserRound, X, Zap, ChartNoAxesCombined, ClipboardCheck, LockKeyhole,
} from "lucide-react";
import { demoAlerts, demoQuestions, subjects as demoSubjects, demoSubjectsProgress, studyTips, type Question } from "./data";
import { isSupabaseConfigured, supabase, type AppRole } from "./lib/supabase";

type Page =
  | "home" | "questions" | "professor" | "mock" | "profile" | "errors"
  | "radar" | "plan" | "essay" | "exam" | "admin" | "onboarding";
type UserInfo = { id: string; email: string; name: string; role: AppRole; demo?: boolean };
type Attempt = { id: string; questionId: string; correct: boolean; subject: string; at: string };

const navItems: { id: Page; label: string; icon: typeof Home; group: string }[] = [
  { id: "home", label: "Início", icon: Home, group: "Estudar" },
  { id: "questions", label: "Questões", icon: BookOpen, group: "Estudar" },
  { id: "professor", label: "Professor de Bolso", icon: Brain, group: "Estudar" },
  { id: "mock", label: "Simulados", icon: ClipboardCheck, group: "Estudar" },
  { id: "errors", label: "Caderno de erros", icon: RotateCcw, group: "Minha evolução" },
  { id: "plan", label: "Plano de estudo", icon: CalendarDays, group: "Minha evolução" },
  { id: "radar", label: "Radar de edital", icon: Bell, group: "Minha evolução" },
  { id: "essay", label: "Redação", icon: FileText, group: "Minha evolução" },
  { id: "exam", label: "Modo prova real", icon: Clock3, group: "Minha evolução" },
  { id: "profile", label: "Meu perfil", icon: UserRound, group: "Conta" },
];

const readLocal = <T,>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback;
  } catch {
    return fallback;
  }
};

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand">
      <div className="brand-mark"><GraduationCap size={25} strokeWidth={2.4} /></div>
      {!compact && <div className="brand-copy"><strong>concurseiro<span> de bolso</span></strong><small>Seu professor de bolso</small></div>}
    </div>
  );
}

function Progress({ value, tone = "yellow" }: { value: number; tone?: "yellow" | "blue" | "green" }) {
  return <div className={`progress-track ${tone}`}><span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}

function PageTitle({ eyebrow, title, description, action }: { eyebrow?: string; title: ReactNode; description?: string; action?: ReactNode }) {
  return <div className="page-title"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action && <div className="page-title-action">{action}</div>}</div>;
}

function Stat({ icon: Icon, label, value, note, tone = "navy" }: { icon: typeof Target; label: string; value: string; note: string; tone?: string }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19} /></div><div><span>{label}</span><strong>{value}</strong><small>{note}</small></div></div>;
}

export default function App() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [authMode, setAuthMode] = useState<"login" | "signup" | "reset">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [page, setPage] = useState<Page>("home");
  const [resolving, setResolving] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [track, setTrack] = useState(() => readLocal("cb_track", {
    area: "PF", role: "Agente", state: "Nacional", board: "Ainda não definida",
    examDate: "", minutes: 90, goal: 10, difficulties: ["Direito Constitucional", "Raciocínio Lógico"],
  }));
  const [onboardingDone, setOnboardingDone] = useState(() => readLocal("cb_onboarding", false));
  const [attempts, setAttempts] = useState<Attempt[]>(() => readLocal("cb_attempts", []));
  const [questionBank, setQuestionBank] = useState<Question[]>(demoQuestions);
  const [serverFeedback, setServerFeedback] = useState<{ is_correct: boolean; correct_index: number; explanation: string } | null>(null);
  const [errorIds, setErrorIds] = useState<string[]>(() => readLocal("cb_errors", []));
  const [streak] = useState(() => readLocal("cb_streak", 4));
  const [points, setPoints] = useState(() => readLocal("cb_points", 180));
  const [selectedSubject, setSelectedSubject] = useState("Todas");
  const [searchTerm, setSearchTerm] = useState("");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [sessionGoal, setSessionGoal] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);
  const [questionMode, setQuestionMode] = useState<"practice" | "mission" | "errors" | "mock" | "exam">("practice");
  const [explanationStyle, setExplanationStyle] = useState<"short" | "full" | "simple">("full");
  const [tutorSubject, setTutorSubject] = useState("Português");
  const [tutorMessage, setTutorMessage] = useState("");
  const [tutorReply, setTutorReply] = useState("");
  const [tutorLoading, setTutorLoading] = useState(false);
  const [mockSize, setMockSize] = useState(50);
  const [examMinutes, setExamMinutes] = useState(120);
  const [examSeconds, setExamSeconds] = useState(120 * 60);
  const [examRunning, setExamRunning] = useState(false);
  const [examMarked, setExamMarked] = useState<string[]>([]);
  const [examIndex, setExamIndex] = useState(0);
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>({});
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [essayTheme, setEssayTheme] = useState("Os desafios da segurança pública na sociedade contemporânea");
  const [essayText, setEssayText] = useState("");
  const [essaySaved, setEssaySaved] = useState(false);
  const [noticeFile, setNoticeFile] = useState<File | null>(null);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [bannerMessage, setBannerMessage] = useState("");

  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return; }
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      if (data.session?.user) await loadProfile(data.session.user.id, data.session.user.email ?? "");
      setAuthLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) await loadProfile(session.user.id, session.user.email ?? "");
      else setUser(null);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  async function loadProfile(id: string, email: string) {
    if (!supabase) return;
    const { data } = await supabase.from("profiles").select("full_name, role").eq("id", id).maybeSingle();
    setUser({ id, email, name: data?.full_name || email.split("@")[0], role: (data?.role === "admin" ? "admin" : "student") });
    const { data: rows, error } = await supabase.from("questions")
      .select("id, statement, alternatives, organization, role_name, exam_board, exam_year, difficulty, question_type, source_reference, subject:subjects(name), topic:topics(name)")
      .eq("status", "approved").eq("is_published", true).limit(500);
    if (!error && rows?.length) {
      const mapped = rows.map((row: any) => {
        const subject = Array.isArray(row.subject) ? row.subject[0] : row.subject;
        const topic = Array.isArray(row.topic) ? row.topic[0] : row.topic;
        const alternatives = Array.isArray(row.alternatives) ? row.alternatives.map((item: any) =>
          typeof item === "string" ? item : String(item?.text ?? item?.label ?? "")
        ) : [];
        return {
          id: row.id, area: "Banco publicado", subject: subject?.name ?? "Geral",
          topic: topic?.name ?? "Assunto não informado", difficulty: row.difficulty ?? "Médio",
          board: row.exam_board ?? "Banca não informada", year: row.exam_year ?? 0,
          organization: row.organization ?? "Órgão não informado", role: row.role_name ?? "Cargo não informado",
          kind: row.question_type === "previous_exam" && row.source_reference ? "Prova anterior" : "Treino demonstrativo",
          source: row.source_reference ?? null, isRemote: true, statement: row.statement,
          options: alternatives, answer: -1, explanation: "",
        } as Question;
      }).filter((q: Question) => q.options.length > 1 && q.statement);
      if (mapped.length) setQuestionBank(mapped);
    }
  }

  useEffect(() => {
    localStorage.setItem("cb_track", JSON.stringify(track));
    localStorage.setItem("cb_onboarding", JSON.stringify(onboardingDone));
  }, [track, onboardingDone]);
  useEffect(() => { localStorage.setItem("cb_attempts", JSON.stringify(attempts)); }, [attempts]);
  useEffect(() => { localStorage.setItem("cb_errors", JSON.stringify(errorIds)); }, [errorIds]);
  useEffect(() => { localStorage.setItem("cb_points", JSON.stringify(points)); }, [points]);
  useEffect(() => {
    const handler = (event: Event) => { event.preventDefault(); setInstallPrompt(event); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  useEffect(() => {
    if (!examRunning) return;
    const timer = window.setInterval(() => setExamSeconds((seconds) => {
      if (seconds <= 1) { window.clearInterval(timer); setExamRunning(false); setBannerMessage("Tempo encerrado. Revise suas respostas antes de finalizar."); return 0; }
      return seconds - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [examRunning]);

  const activeQuestions = useMemo(() => {
    const base = questionMode === "errors" ? questionBank.filter((q) => errorIds.includes(q.id)) : questionBank;
    if (questionMode === "errors") return base;
    if (selectedSubject !== "Todas" && page === "questions") return base.filter((q) => q.subject === selectedSubject);
    if (searchTerm.trim() && page === "questions") {
      const term = searchTerm.toLowerCase();
      return base.filter((q) => `${q.statement} ${q.subject} ${q.topic} ${q.organization}`.toLowerCase().includes(term));
    }
    return base;
  }, [questionMode, errorIds, selectedSubject, page, searchTerm, questionBank]);

  const currentQuestion: Question | undefined = activeQuestions.length ? activeQuestions[questionIndex % activeQuestions.length] : undefined;
  const correctTotal = attempts.filter((a) => a.correct).length;
  const accuracy = attempts.length ? Math.round((correctTotal / attempts.length) * 100) : 0;
  const todayAttempts = attempts.filter((a) => new Date(a.at).toDateString() === new Date().toDateString()).length;
  const countdown = track.examDate ? Math.max(0, Math.ceil((new Date(track.examDate).getTime() - Date.now()) / 86400000)) : null;
  const progressToday = Math.min(100, Math.round((todayAttempts / Number(track.goal || 10)) * 100));
  const isDemo = Boolean(user?.demo);

  async function authenticate(event: FormEvent) {
    event.preventDefault(); setAuthError(""); setAuthMessage("");
    if (!supabase) { setAuthError("Configure o Supabase para usar e-mail e senha. Por enquanto, entre no modo demonstração."); return; }
    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email: authEmail, password: authPassword, options: { data: { full_name: authName } } });
        if (error) throw error;
        if (data.session?.user) await loadProfile(data.session.user.id, authEmail);
        else setAuthMessage("Cadastro recebido. Confira seu e-mail para confirmar a conta.");
      } else if (authMode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(authEmail, { redirectTo: window.location.origin });
        if (error) throw error;
        setAuthMessage("Enviamos as instruções de recuperação para seu e-mail, se ele estiver cadastrado.");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword });
        if (error) throw error;
        if (data.user) await loadProfile(data.user.id, authEmail);
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Não foi possível concluir a autenticação.");
    }
  }

  function enterDemo() {
    setUser({ id: "demo-local", email: "estudante@demo.local", name: "Estudante", role: "student", demo: true });
    setAuthError(""); setAuthMessage("");
    if (!onboardingDone) setPage("onboarding");
  }

  async function signOut() {
    if (supabase && !isDemo) await supabase.auth.signOut();
    setUser(null); setPage("home"); setAuthPassword("");
  }

  async function saveOnboarding(event: FormEvent) {
    event.preventDefault();
    setOnboardingDone(true); setPage("home");
    if (supabase && user && !isDemo) {
      const { error } = await supabase.from("tracks").insert({
        user_id: user.id, title: `${track.area} — ${track.role}`, area: track.area,
        role_name: track.role, state_name: track.state, exam_board: track.board,
        exam_date: track.examDate || null, minutes_per_day: Number(track.minutes),
        daily_goal: Number(track.goal), difficult_subjects: track.difficulties, is_active: true,
      });
      if (error) setBannerMessage("Preferências salvas neste dispositivo; não foi possível gravar a trilha no banco. Confira a configuração Supabase.");
    }
  }

  function startSession(mode: typeof questionMode, target: number) {
    const available = mode === "errors" ? questionBank.filter((q) => errorIds.includes(q.id)) : questionBank;
    if (!available.length) { setBannerMessage("Seu caderno está vazio. Responda algumas questões e os erros entrarão aqui automaticamente."); setPage("errors"); return; }
    const cappedTarget = Math.min(target, available.length);
    setQuestionMode(mode); setResolving(true); setSessionGoal(cappedTarget); setSessionCount(0); setSessionCorrect(0); setServerFeedback(null);
    setQuestionIndex(0); setSelectedOption(null); setSubmitted(false); setSessionDone(false);
    setPage("questions");
  }

  async function recordAnswer() {
    if (!currentQuestion || selectedOption === null || submitted) return;
    let correct = selectedOption === currentQuestion.answer;
    if (currentQuestion.isRemote) {
      if (!supabase || !user || isDemo) {
        setBannerMessage("Entre com sua conta para registrar a resposta no banco.");
        return;
      }
      const { data, error } = await supabase.rpc("submit_question_answer", {
        p_question_id: currentQuestion.id,
        p_selected_index: selectedOption,
        p_elapsed_seconds: 0,
        p_mode: questionMode,
      });
      const payload = Array.isArray(data) ? data[0] : data;
      if (error || !payload) {
        setBannerMessage(error?.message || "Não foi possível corrigir esta questão. Confira a função SQL submit_question_answer.");
        return;
      }
      correct = Boolean(payload.is_correct);
      setServerFeedback({
        is_correct: correct,
        correct_index: Number(payload.correct_index),
        explanation: String(payload.explanation ?? ""),
      });
    }
    const attempt: Attempt = {
      id: `${currentQuestion.id}-${Date.now()}`, questionId: currentQuestion.id,
      correct, subject: currentQuestion.subject, at: new Date().toISOString(),
    };
    setAttempts((items) => [...items, attempt]);
    setSessionCount((count) => count + 1);
    if (correct) {
      setSessionCorrect((count) => count + 1);
      setErrorIds((items) => items.filter((id) => id !== currentQuestion.id));
      setPoints((value) => value + 10);
    } else {
      setErrorIds((items) => items.includes(currentQuestion.id) ? items : [...items, currentQuestion.id]);
    }
    if (!currentQuestion.isRemote && supabase && user && !isDemo && currentQuestion.id.match(/^[0-9a-f-]{36}$/i)) {
      void supabase.from("question_attempts").insert({
        user_id: user.id, question_id: currentQuestion.id, selected_index: selectedOption,
        is_correct: correct, mode: questionMode,
      });
    }
    setSubmitted(true);
  }

  function nextQuestion() {
    if (sessionGoal > 0 && sessionCount >= sessionGoal) {
      setSessionDone(true); setSessionGoal(0); return;
    }
    const nextIndex = questionIndex + 1;
    if (nextIndex >= activeQuestions.length && questionMode === "errors") {
      setSessionDone(true); setSessionGoal(0); return;
    }
    setQuestionIndex(nextIndex);
    setSelectedOption(null); setSubmitted(false); setServerFeedback(null);
  }

  async function askProfessor(event: FormEvent) {
    event.preventDefault();
    if (!tutorMessage.trim()) return;
    setTutorLoading(true); setTutorReply("");
    if (!supabase || !user || isDemo) {
      setTutorReply("O Professor de Bolso ainda não está conectado a um serviço de IA neste ambiente de demonstração. Sua dúvida foi recebida apenas nesta tela. Para ativar respostas, conecte o Supabase e configure a Edge Function com a chave do provedor em Secrets — nunca no navegador.");
      setTutorLoading(false); return;
    }
    const { data, error } = await supabase.functions.invoke(import.meta.env.VITE_AI_FUNCTION_NAME || "study-assistant", {
      body: { message: tutorMessage, subject: tutorSubject, level: "complete" },
    });
    if (error || data?.error) setTutorReply(data?.error || "Não foi possível consultar o professor agora. Tente novamente mais tarde.");
    else setTutorReply(data?.answer || "A função retornou sem uma explicação. Confira o adaptador do provedor.");
    setTutorLoading(false);
  }

  async function saveEssay() {
    setEssaySaved(false);
    if (supabase && user && !isDemo) {
      const { error } = await supabase.from("essays").insert({ user_id: user.id, theme: essayTheme, content: essayText });
      if (error) { setBannerMessage("Não foi possível salvar no Supabase. Revise as políticas e tente novamente."); return; }
    } else {
      localStorage.setItem("cb_essay", essayText);
    }
    setEssaySaved(true);
  }

  async function uploadNotice() {
    if (!noticeFile) return;
    if (supabase && user && !isDemo) {
      const path = `${user.id}/notices/${Date.now()}-${noticeFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error } = await supabase.storage.from("student-files").upload(path, noticeFile);
      if (error) { setBannerMessage("Upload não concluído. Verifique o bucket privado e as políticas de armazenamento."); return; }
      setBannerMessage("Edital recebido para análise. A extração automática ainda precisa ser configurada.");
    } else {
      setBannerMessage("Edital selecionado no modo demonstração; conecte o Supabase para armazenar o arquivo.");
    }
  }

  async function installApp() {
    if (!installPrompt) { setBannerMessage("No menu do navegador, escolha “Instalar aplicativo” ou “Adicionar à tela inicial”."); return; }
    await installPrompt.prompt(); setInstallPrompt(null);
  }

  function renderAuth() {
    return (
      <div className="auth-shell">
        <div className="auth-left">
          <Brand />
          <div className="auth-message"><div className="auth-kicker"><span /> SUA ROTINA, SUA CONQUISTA</div>
            <h1>Um passo de cada vez.<br /><mark>Uma questão de cada vez.</mark></h1>
            <p>Organize seus estudos, entenda seus erros e chegue mais preparado no dia da prova.</p>
            <div className="auth-features"><span><CheckCircle2 size={17} /> Questões e simulados</span><span><CheckCircle2 size={17} /> Revisão inteligente</span><span><CheckCircle2 size={17} /> Plano de estudos</span></div>
          </div>
          <div className="auth-foot">Concurseiro de Bolso <span>•</span> Estude com propósito.</div>
        </div>
        <div className="auth-right"><div className="auth-card">
          <div className="mobile-auth-brand"><Brand /></div>
          <div className="eyebrow">{authMode === "signup" ? "COMECE SUA JORNADA" : authMode === "reset" ? "RECUPERAR ACESSO" : "BEM-VINDO DE VOLTA"}</div>
          <h2>{authMode === "signup" ? "Crie sua conta" : authMode === "reset" ? "Redefina sua senha" : "Entre na sua conta"}</h2>
          <p className="muted">{authMode === "signup" ? "Seu próximo passo começa por aqui." : authMode === "reset" ? "Vamos enviar um link para seu e-mail." : "Continue de onde sua preparação parou."}</p>
          <form onSubmit={authenticate} className="form-stack">
            {authMode === "signup" && <label>Seu nome<input value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="Como podemos chamar você?" required /></label>}
            <label>E-mail<input type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="voce@email.com" required /></label>
            {authMode !== "reset" && <label>Senha<input type="password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" minLength={6} required /></label>}
            {authMode === "login" && <button type="button" className="text-link align-right" onClick={() => setAuthMode("reset")}>Esqueci minha senha</button>}
            {authError && <div className="alert error">{authError}</div>}
            {authMessage && <div className="alert success">{authMessage}</div>}
            <button className="btn btn-yellow btn-full" type="submit">{authMode === "signup" ? "Criar conta" : authMode === "reset" ? "Enviar link de recuperação" : "Entrar"} <ArrowRight size={17} /></button>
          </form>
          <div className="auth-switch">{authMode === "signup" ? "Já tem uma conta?" : "Ainda não tem uma conta?"} <button className="text-link" onClick={() => { setAuthMode(authMode === "signup" ? "login" : "signup"); setAuthError(""); setAuthMessage(""); }}>{authMode === "signup" ? "Entrar" : "Criar conta"}</button></div>
          {authMode === "reset" && <button className="text-link back-link" onClick={() => setAuthMode("login")}><ArrowLeft size={15} /> Voltar ao login</button>}
          <div className="auth-divider"><span>ou</span></div>
          <button className="btn btn-outline btn-full" onClick={enterDemo}>Explorar em modo demonstração</button>
          <small className="demo-note">{isSupabaseConfigured ? "O modo demonstração não cria uma conta nem salva dados no servidor." : "Demonstração local. Conecte seu Supabase para habilitar contas reais."}</small>
        </div></div>
      </div>
    );
  }

  function renderOnboarding() {
    return <div className="onboarding-wrap"><div className="onboarding-card">
      <div className="onboarding-brand"><Brand /></div><div className="eyebrow">SUA TRILHA COMEÇA AQUI</div><h1>Vamos montar seu <mark>plano de estudos?</mark></h1>
      <p className="muted">Conte um pouco sobre sua preparação. Você poderá editar tudo depois.</p>
      <form className="onboarding-form" onSubmit={saveOnboarding}>
        <label>Qual concurso você quer?<select value={track.area} onChange={(e) => setTrack({ ...track, area: e.target.value })}>{["PF","PRF","Polícia Civil","Tribunais","Fiscal","Bancário","Outro"].map((v) => <option key={v}>{v}</option>)}</select></label>
        <label>Qual cargo?<input value={track.role} onChange={(e) => setTrack({ ...track, role: e.target.value })} placeholder="Ex.: Agente" required /></label>
        <label>Estado ou órgão<input value={track.state} onChange={(e) => setTrack({ ...track, state: e.target.value })} placeholder="Ex.: Nacional / SC" /></label>
        <label>Banca organizadora<input value={track.board} onChange={(e) => setTrack({ ...track, board: e.target.value })} placeholder="Se já souber" /></label>
        <label>Data prevista da prova<input type="date" value={track.examDate} onChange={(e) => setTrack({ ...track, examDate: e.target.value })} /></label>
        <label>Tempo disponível por dia<select value={track.minutes} onChange={(e) => setTrack({ ...track, minutes: Number(e.target.value) })}>{[30,45,60,90,120,180].map((n) => <option value={n} key={n}>{n} minutos</option>)}</select></label>
        <label>Meta diária de questões<select value={track.goal} onChange={(e) => setTrack({ ...track, goal: Number(e.target.value) })}>{[10,20,50].map((n) => <option value={n} key={n}>{n} questões</option>)}</select></label>
        <fieldset><legend>Quais matérias são mais difíceis?</legend><div className="chip-select">{demoSubjects.map((s) => <button type="button" key={s} className={track.difficulties.includes(s) ? "chip selected" : "chip"} onClick={() => setTrack({ ...track, difficulties: track.difficulties.includes(s) ? track.difficulties.filter((x: string) => x !== s) : [...track.difficulties, s] })}>{track.difficulties.includes(s) && <Check size={13} />}{s}</button>)}</div></fieldset>
        <button type="submit" className="btn btn-yellow btn-full">Salvar minha trilha <ArrowRight size={17} /></button>
      </form>
      <button className="text-link" onClick={() => { setOnboardingDone(true); setPage("home"); }}>Pular por enquanto</button>
    </div></div>;
  }

  function renderHome() {
    return <>
      <div className="welcome-row"><div><div className="eyebrow">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" }).toUpperCase()}</div><h1>Olá, {user?.name?.split(" ")[0] || "concurseiro"}! <span className="wave">✦</span></h1><p className="muted">Sua aprovação é construída na constância. Vamos estudar?</p></div><button className="profile-avatar" onClick={() => setPage("profile")}>{(user?.name?.[0] || "E").toUpperCase()}</button></div>
      <div className="track-banner"><div className="track-symbol"><ShieldCheck size={25} /></div><div className="track-copy"><small>SUA TRILHA ATIVA</small><strong>{track.area} <span>•</span> {track.role}</strong><span>{track.state} · {track.board}</span><span>{countdown === null ? "Data da prova não informada" : countdown === 0 ? "Prova hoje ou data já alcançada" : `Faltam ${countdown} dias para a prova`}</span></div><button className="track-edit" onClick={() => setPage("onboarding")}>Editar trilha <ArrowRight size={15} /></button></div>
      <div className="hero-grid">
        <section className="mission-card"><div className="mission-top"><span className="mission-tag"><Zap size={14} /> MISSÃO DO DIA</span><span className="mission-count">{todayAttempts}/{track.goal} questões</span></div>
          <h2>Seu foco de hoje:<br /><mark>fazer acontecer.</mark></h2><p>Uma sessão consistente vale mais que esperar o momento perfeito.</p>
          <div className="mission-progress"><Progress value={progressToday} /><span>{progressToday}% da meta concluída</span></div>
          <div className="mission-actions"><button className="btn btn-yellow" onClick={() => startSession("mission", Number(track.goal))}>Começar missão <ArrowRight size={17} /></button><div className="goal-pills">{[10,20,50].map((n) => <button key={n} className={Number(track.goal) === n ? "goal-pill active" : "goal-pill"} onClick={() => setTrack({ ...track, goal: n })}>{n}</button>)}</div></div>
          {demoQuestions.length < Number(track.goal) && <small className="subtle-note">Base demonstrativa: {demoQuestions.length} questões únicas disponíveis. Conteúdo real amplia suas missões.</small>}
        </section>
        <div className="streak-card"><div className="streak-icon"><Flame size={24} /></div><span>SUA SEQUÊNCIA</span><strong>{streak} dias</strong><p>Um dia de cada vez. Você está construindo um hábito.</p><div className="week-dots">{["S","T","Q","Q","S","S","D"].map((d,i) => <span className={i < streak % 7 ? "done" : ""} key={i}>{d}</span>)}</div></div>
      </div>
      <div className="stats-grid">
        <Stat icon={Target} label="Questões respondidas" value={String(attempts.length)} note="Neste dispositivo" tone="blue" />
        <Stat icon={CheckCircle2} label="Taxa de acerto" value={`${accuracy}%`} note="Com base no seu histórico" tone="green" />
        <Stat icon={Award} label="Pontos acumulados" value={String(points)} note="Continue avançando" tone="yellow" />
        <Stat icon={RotateCcw} label="Revisões pendentes" value={String(errorIds.length)} note="No caderno de erros" tone="navy" />
      </div>
      <div className="content-grid home-content">
        <section className="panel"><div className="panel-heading"><div><h3>Evolução por matéria</h3><p>Indicadores demonstrativos até registrar seu histórico.</p></div><button className="text-link" onClick={() => setPage("plan")}>Ver plano <ArrowRight size={14} /></button></div>
          <div className="subject-bars">{demoSubjectsProgress.map((s) => <div className="subject-bar" key={s.name}><div><span>{s.name}</span><strong>{attempts.length ? Math.max(0, Math.min(100, s.value + (accuracy - 60))) : s.value}%</strong></div><Progress value={attempts.length ? Math.max(0, Math.min(100, s.value + (accuracy - 60))) : s.value} tone={s.color === "yellow" ? "yellow" : "blue"} /></div>)}</div>
          <div className="demo-disclaimer"><CircleHelp size={15} /> Barras iniciais são exemplos, não dados oficiais ou desempenho real.</div>
        </section>
        <section className="panel ranking-panel"><div className="panel-heading"><div><h3>Seu progresso</h3><p>Consistência antes de competição.</p></div><Trophy size={20} className="panel-accent" /></div><div className="rank-number">{attempts.length ? `+${attempts.length * 3}%` : "—"}</div><p className="rank-description">Evolução calculada com seu histórico local.</p><div className="rank-foot"><span><Flame size={15} /> {streak} dias de sequência</span><span><Zap size={15} /> {points} pontos</span></div></section>
      </div>
      <div className="section-head"><div><div className="eyebrow">CONTINUE EM FRENTE</div><h2>Seus atalhos</h2></div></div>
      <div className="shortcut-grid">
        {[{id:"professor" as Page,icon:Brain,title:"Professor de Bolso",sub:"Tire dúvidas por matéria"},{id:"mock" as Page,icon:ClipboardCheck,title:"Simulados",sub:"Treine seu ritmo"},{id:"essay" as Page,icon:FileText,title:"Redação",sub:"Pratique sua escrita"},{id:"radar" as Page,icon:Bell,title:"Radar de edital",sub:"Acompanhe suas fontes"}].map((item) => <button className="shortcut-card" key={item.id} onClick={() => setPage(item.id)}><span><item.icon size={21} /></span><strong>{item.title}</strong><small>{item.sub}</small><ChevronRight size={16} className="shortcut-arrow" /></button>)}
      </div>
    </>;
  }

  function renderQuestions() {
    if (sessionDone) return <div className="result-card"><div className="result-icon"><Award size={30} /></div><div className="eyebrow">SESSÃO CONCLUÍDA</div><h1>Bom trabalho!</h1><p>Você respondeu {sessionCount} questão(ões) nesta sessão demonstrativa.</p><div className="result-stats"><div><strong>{sessionCorrect}</strong><span>Acertos</span></div><div><strong>{sessionCount - sessionCorrect}</strong><span>Erros</span></div><div><strong>{sessionCount ? Math.round(sessionCorrect / sessionCount * 100) : 0}%</strong><span>Aproveitamento</span></div></div><button className="btn btn-yellow" onClick={() => { setSessionDone(false); setSessionGoal(0); setPage("home"); }}>Voltar ao início</button></div>;
    if (currentQuestion && questionMode !== "practice" && !activeQuestions.length) return <div className="empty-state"><BookOpen size={28} /><h3>Nenhuma questão disponível</h3><p>Responda algumas questões para começar a preencher seu caderno.</p><button className="btn btn-yellow" onClick={() => setPage("questions")}>Explorar questões</button></div>;
    if (page === "questions" && questionMode === "practice" && sessionGoal === 0 && !resolving) return <>
      <PageTitle eyebrow="BANCO DE QUESTÕES" title={<>Pratique até <mark>dominar.</mark></>} description="Filtre por matéria e resolva uma questão por vez. Questões do banco aparecem quando aprovadas e publicadas." action={<button className="btn btn-navy" onClick={() => startSession("errors", errorIds.length)}> <RotateCcw size={16} /> Refazer erros</button>} />
      <div className="filter-panel"><div className="search-field"><Search size={17} /><input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Buscar por assunto, matéria ou palavra..." /></div><select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}><option>Todas</option>{demoSubjects.map((s) => <option key={s}>{s}</option>)}</select><span className="filter-count"><Filter size={15} /> {activeQuestions.length} encontradas</span></div>
      <div className="question-list">{activeQuestions.map((q) => <button className="question-list-item" key={q.id} onClick={() => { setQuestionMode("practice"); setQuestionIndex(Math.max(0, activeQuestions.findIndex((x) => x.id === q.id))); setSelectedOption(null); setSubmitted(false); setServerFeedback(null); setSessionGoal(0); setResolving(true); }}><div className="question-list-top"><span className="tag">{q.subject}</span><span className="tag tag-muted">{q.difficulty}</span><span className="question-type">{q.kind}</span></div><h3>{q.statement}</h3><div className="question-list-foot"><span>{q.topic}</span><span>Resolver <ArrowRight size={14} /></span></div></button>)}</div>
      {activeQuestions.length === 0 && <div className="empty-state"><Search size={24} /><h3>Nenhuma questão encontrada</h3><p>Tente mudar o filtro ou a busca.</p></div>}
      <div className="notice-strip"><CircleHelp size={17} /><span>Questões de demonstração são identificadas como treino. Questões de prova anterior só aparecem com referência cadastrada.</span></div>
    </>;
    if (!currentQuestion) return <div className="empty-state"><BookOpen size={26} /><h3>Sem questões para mostrar</h3><button className="btn btn-yellow" onClick={() => setPage("questions")}>Voltar ao banco</button></div>;
    const correctIndex = currentQuestion.isRemote ? serverFeedback?.correct_index : currentQuestion.answer;
    const isCorrect = currentQuestion.isRemote ? Boolean(serverFeedback?.is_correct) : selectedOption === currentQuestion.answer;
    const explanation = currentQuestion.isRemote ? serverFeedback?.explanation || "Sem explicação cadastrada para esta questão." : currentQuestion.explanation;
    return <>
      <PageTitle eyebrow={questionMode === "mission" ? "MISSÃO DO DIA" : questionMode === "exam" ? "MODO PROVA REAL" : questionMode === "errors" ? "CADERNO DE ERROS" : "RESOLUÇÃO"} title="Hora de colocar em prática" description="Leia com atenção, escolha uma alternativa e confira sua explicação." action={<button className="btn btn-outline" onClick={() => { setSessionGoal(0); setQuestionMode("practice"); setResolving(false); setPage("questions"); }}><X size={16} /> Sair</button>} />
      <div className="resolver-top"><span>Questão {questionIndex + 1}{sessionGoal ? ` de ${sessionGoal}` : ` de ${activeQuestions.length}`}</span><span>{currentQuestion.subject} · {currentQuestion.difficulty}</span></div><Progress value={(sessionCount / Math.max(sessionGoal || activeQuestions.length, 1)) * 100} />
      <div className="resolver-card">
        <div className="resolver-meta"><span>{currentQuestion.topic}</span><span>{currentQuestion.board} · {currentQuestion.year}</span><span>{currentQuestion.kind}</span><span>{currentQuestion.source ? `Fonte: ${currentQuestion.source}` : "Sem fonte cadastrada"}</span></div>
        <h2>{currentQuestion.statement}</h2>
        <div className="option-list">{currentQuestion.options.map((option, index) => <button key={index} disabled={submitted && questionMode !== "exam"} onClick={() => setSelectedOption(index)} className={`option-item ${selectedOption === index ? "selected" : ""} ${submitted && questionMode !== "exam" && index === correctIndex ? "correct" : ""} ${submitted && questionMode !== "exam" && selectedOption === index && !isCorrect ? "incorrect" : ""}`}><span className="option-letter">{String.fromCharCode(65 + index)}</span><span>{option}</span>{submitted && questionMode !== "exam" && index === correctIndex && <CheckCircle2 size={19} />}</button>)}</div>
        {submitted && questionMode !== "exam" && <div className={`answer-feedback ${isCorrect ? "right" : "wrong"}`}><div className="answer-feedback-title">{isCorrect ? <><CheckCircle2 size={19} /> Você acertou!</> : <><CircleHelp size={19} /> Vamos aprender com esse erro.</>}</div><div className="explanation-tabs"><button className={explanationStyle === "short" ? "active" : ""} onClick={() => setExplanationStyle("short")}>Resumida</button><button className={explanationStyle === "full" ? "active" : ""} onClick={() => setExplanationStyle("full")}>Completa</button><button className={explanationStyle === "simple" ? "active" : ""} onClick={() => setExplanationStyle("simple")}>Como se eu tivesse 12 anos</button></div><p>{explanationStyle === "short" ? currentQuestion.explanation.split(".")[0] + "." : explanationStyle === "simple" ? `Pense assim: a questão quer que você identifique a ideia principal. Imagine explicar o assunto para alguém em uma frase simples. ${explanation}` : explanation}</p><small>Questão de treino demonstrativo. Confira sempre a fonte oficial ao estudar legislação e editais.</small></div>}
        <div className="resolver-actions">{!submitted ? <button className="btn btn-yellow" disabled={selectedOption === null} onClick={recordAnswer}>Responder <Check size={17} /></button> : <><button className="btn btn-outline" onClick={() => { if (currentQuestion && !errorIds.includes(currentQuestion.id)) setErrorIds((items) => [...items, currentQuestion.id]); setBannerMessage("Questão salva no caderno de erros."); }}><RotateCcw size={16} /> Salvar para revisar</button><button className="btn btn-yellow" onClick={nextQuestion}>Próxima questão <ArrowRight size={17} /></button></>}</div>
      </div>
    </>;
  }

  function renderProfessor() {
    return <>
      <PageTitle eyebrow="PROFESSOR DE BOLSO" title={<>Aprenda do seu jeito.<br /><mark>No seu ritmo.</mark></>} description="Escolha uma matéria, envie sua dúvida e receba explicações quando a IA estiver configurada." />
      <div className="professor-layout"><section className="professor-main panel"><div className="professor-welcome"><div className="professor-avatar"><Brain size={25} /></div><div><h3>Qual é a sua dúvida de hoje?</h3><p>Você pode perguntar sobre um conceito ou colar uma questão.</p></div></div>
        <form className="tutor-form" onSubmit={askProfessor}><label>Matéria<select value={tutorSubject} onChange={(e) => setTutorSubject(e.target.value)}>{demoSubjects.map((s) => <option key={s}>{s}</option>)}</select></label><label>Sua pergunta<textarea rows={5} value={tutorMessage} onChange={(e) => setTutorMessage(e.target.value)} placeholder="Ex.: Explique a diferença entre ato vinculado e discricionário, com um exemplo prático." /></label><div className="tutor-form-foot"><span><LockKeyhole size={14} /> Sem chave de IA no navegador</span><button className="btn btn-yellow" disabled={!tutorMessage.trim() || tutorLoading}>{tutorLoading ? "Consultando..." : "Enviar dúvida"} <ArrowRight size={16} /></button></div></form>
        {tutorReply && <div className="tutor-reply"><div className="eyebrow">RESPOSTA DO SISTEMA</div><p>{tutorReply}</p></div>}
      </section><aside className="professor-aside"><div className="panel"><h3>Professores por matéria</h3><div className="teacher-list">{demoSubjects.map((s) => <button className={tutorSubject === s ? "teacher-item active" : "teacher-item"} key={s} onClick={() => setTutorSubject(s)}><span><BookOpen size={16} /></span>{s}<ChevronRight size={15} /></button>)}</div></div><div className="panel tip-panel"><div className="tip-icon"><Sparkles size={18} /></div><h3>Olho na pegadinha</h3><p>Palavras que merecem atenção redobrada:</p><div className="trap-words">{["EXCETO","INCORRETA","SOMENTE","SEMPRE","NUNCA"].map((w) => <span key={w}>{w}</span>)}</div><small>Leia o comando antes de analisar as alternativas.</small></div></aside></div>
      <div className="notice-strip"><CircleHelp size={16} /><span>A IA pode errar. Confira leis, artigos, gabaritos e informações de edital nas fontes oficiais. A função de servidor está preparada, mas o adaptador do provedor ainda precisa ser configurado.</span></div>
    </>;
  }

  function renderErrors() {
    const errors = demoQuestions.filter((q) => errorIds.includes(q.id));
    return <><PageTitle eyebrow="REVISÃO INTELIGENTE" title={<>Seu erro pode virar <mark>seu acerto.</mark></>} description="Questões erradas ficam aqui para você revisar em intervalos espaçados." action={<button className="btn btn-yellow" disabled={!errors.length} onClick={() => startSession("errors", errors.length)}><RotateCcw size={16} /> Refazer meus erros</button>} />
      <div className="stats-grid compact-stats"><Stat icon={RotateCcw} label="Questões no caderno" value={String(errors.length)} note="Neste dispositivo" tone="yellow" /><Stat icon={CalendarDays} label="Revisões de hoje" value={String(errors.length)} note="Agenda demonstrativa" tone="blue" /><Stat icon={CheckCircle2} label="Acertos gerais" value={String(correctTotal)} note="Histórico local" tone="green" /></div>
      {errors.length ? <div className="question-list">{errors.map((q) => <div className="question-list-item static" key={q.id}><div className="question-list-top"><span className="tag">{q.subject}</span><span className="tag tag-muted">{q.topic}</span><span className="due-label">Revisar hoje</span></div><h3>{q.statement}</h3><div className="question-list-foot"><span>Revisão espaçada demonstrativa: hoje · +3 dias · +7 dias</span><button className="text-link" onClick={() => { setQuestionMode("errors"); setQuestionIndex(Math.max(0, errors.findIndex((x) => x.id === q.id))); setSubmitted(false); setSelectedOption(null); setSessionGoal(0); setPage("questions"); }}>Revisar <ArrowRight size={14} /></button></div></div>)}</div> : <div className="empty-state"><div className="empty-icon"><CheckCircle2 size={28} /></div><h3>Seu caderno está vazio</h3><p>Continue praticando. As questões erradas serão adicionadas automaticamente.</p><button className="btn btn-yellow" onClick={() => setPage("questions")}>Resolver questões</button></div>}
    </>;
  }

  function renderMock() {
    return <><PageTitle eyebrow="SIMULADOS" title={<>Treine como quem <mark>chega preparado.</mark></>} description="Escolha o formato do treino. Os simulados desta versão usam questões demonstrativas." />
      <div className="mock-grid">{[{n:50,title:"Simulado provável",desc:"Treino completo com 50 questões.",icon:ClipboardCheck},{n:100,title:"Simulado estendido",desc:"Sessão longa com 100 questões.",icon:Target},{n:0,title:"Por matéria",desc:"Foque em um tema específico.",icon:BookOpen},{n:-1,title:"Só meus erros",desc:"Revise os pontos que precisam de atenção.",icon:RotateCcw}].map((m) => <div className="mock-card" key={m.title}><div className="mock-icon"><m.icon size={23} /></div><h3>{m.title}</h3><p>{m.desc}</p>{m.n > 0 ? <button className="btn btn-yellow btn-full" onClick={() => startSession("mock", m.n)}>Começar <ArrowRight size={16} /></button> : <button className="btn btn-outline btn-full" onClick={() => m.n === 0 ? setPage("questions") : startSession("errors", errorIds.length)}>{m.n === 0 ? "Escolher matéria" : "Refazer erros"} <ArrowRight size={16} /></button>}</div>)}</div>
      <div className="panel mock-settings"><div><h3>Modo prova real</h3><p>Sem gabarito durante a prova, com cronômetro e questões para revisar.</p></div><button className="btn btn-navy" onClick={() => { setExamSeconds(examMinutes * 60); setExamMarked([]); setExamAnswers({}); setExamIndex(0); setExamSubmitted(false); setExamRunning(false); setPage("exam"); }}>Configurar prova <ArrowRight size={16} /></button></div>
      <div className="notice-strip"><CircleHelp size={16} /><span>O simulado demonstrativo contém um conjunto curto de questões e não substitui um caderno completo de prova anterior. A nota de corte, quando adicionada, será sempre estimativa.</span></div>
    </>;
  }

  function renderExam() {
    const formatTime = (s: number) => `${String(Math.floor(s / 3600)).padStart(2,"0")}:${String(Math.floor((s % 3600) / 60)).padStart(2,"0")}:${String(s % 60).padStart(2,"0")}`;
    const question = demoQuestions[examIndex];
    const score = demoQuestions.filter((q, i) => examAnswers[i] === q.answer).length;
    if (examSubmitted) return <>
      <PageTitle eyebrow="PROVA ENTREGUE" title={<>Você concluiu seu <mark>treino.</mark></>} description="O gabarito foi liberado após a entrega. Use a correção para orientar sua próxima revisão." />
      <div className="result-card"><div className="result-icon"><Award size={30} /></div><h1>{Math.round(score / demoQuestions.length * 100)}% de aproveitamento</h1><p>Resultado sobre {demoQuestions.length} questões demonstrativas.</p><div className="result-stats"><div><strong>{score}</strong><span>Acertos</span></div><div><strong>{demoQuestions.length - score}</strong><span>Erros</span></div><div><strong>{formatTime(examMinutes * 60 - examSeconds)}</strong><span>Tempo usado</span></div></div><p className="muted small">Não há nota de corte oficial nesta demonstração. Qualquer referência futura será apenas estimativa.</p><button className="btn btn-yellow" onClick={() => { setExamSubmitted(false); setExamAnswers({}); setExamIndex(0); setExamMarked([]); setExamSeconds(examMinutes * 60); setPage("mock"); }}>Voltar aos simulados</button></div>
      <div className="question-list">{demoQuestions.map((q,i) => <div className="question-list-item static" key={q.id}><div className="question-list-top"><span className="tag">{q.subject}</span><span className={examAnswers[i] === q.answer ? "tag tag-success" : "tag tag-wrong"}>{examAnswers[i] === q.answer ? "Acertou" : examAnswers[i] === undefined ? "Sem resposta" : "Errou"}</span></div><h3>{i+1}. {q.statement}</h3><p className="exam-review-explanation">{q.explanation}</p></div>)}</div>
    </>;
    return <>
      <PageTitle eyebrow="MODO PROVA REAL" title={<>Simule o dia da <mark>prova.</mark></>} description="Sem gabarito durante a prova. Navegue entre questões, marque dúvidas e entregue ao final." />
      <div className="exam-config panel"><div className="exam-clock"><Clock3 size={20} /><strong>{formatTime(examSeconds)}</strong><span>tempo restante</span></div><div className="exam-controls"><label>Tempo<select disabled={examRunning} value={examMinutes} onChange={(e) => { setExamMinutes(Number(e.target.value)); setExamSeconds(Number(e.target.value) * 60); }}>{[60,90,120,180,240].map((n) => <option value={n} key={n}>{n} minutos</option>)}</select></label><button className="btn btn-yellow" onClick={() => setExamRunning(!examRunning)}>{examRunning ? "Pausar cronômetro" : "Iniciar cronômetro"}</button><button className="btn btn-outline" onClick={() => { setExamRunning(false); setExamSeconds(examMinutes * 60); setExamMarked([]); setExamAnswers({}); setExamIndex(0); }}>Reiniciar</button></div></div>
      <div className="panel exam-panel"><div className="panel-heading"><div><h3>Questão {examIndex+1} de {demoQuestions.length}</h3><p>{question.subject} · {question.topic}</p></div><button className={examMarked.includes(String(examIndex)) ? "btn btn-marked" : "btn btn-outline"} onClick={() => setExamMarked((items) => items.includes(String(examIndex)) ? items.filter((x) => x !== String(examIndex)) : [...items, String(examIndex)])}><Flag size={16} /> {examMarked.includes(String(examIndex)) ? "Marcada para revisar" : "Marcar para revisar"}</button></div>
        <div className="resolver-meta"><span>{question.difficulty}</span><span>{question.kind}</span><span>{question.board}</span></div><h2 className="exam-question-title">{question.statement}</h2>
        <div className="option-list">{question.options.map((option,index) => <button key={index} className={examAnswers[examIndex] === index ? "option-item selected" : "option-item"} onClick={() => setExamAnswers((answers) => ({...answers,[examIndex]:index}))}><span className="option-letter">{String.fromCharCode(65+index)}</span><span>{option}</span>{examAnswers[examIndex] === index && <Check size={17}/>}</button>)}</div>
        <div className="exam-navigation"><button className="btn btn-outline" disabled={examIndex===0} onClick={() => setExamIndex((i)=>Math.max(0,i-1))}><ArrowLeft size={16}/> Anterior</button><button className="btn btn-outline" disabled={examIndex===demoQuestions.length-1} onClick={() => setExamIndex((i)=>Math.min(demoQuestions.length-1,i+1))}>Próxima <ArrowRight size={16}/></button></div>
      </div>
      <div className="panel"><div className="panel-heading"><div><h3>Cartão de respostas</h3><p>Selecione um número para navegar. Os marcados ficam destacados.</p></div><span className="tag tag-muted">{Object.keys(examAnswers).length}/{demoQuestions.length} respondidas</span></div><div className="exam-numbers">{demoQuestions.map((_,i) => <button key={i} onClick={() => setExamIndex(i)} className={`${examIndex===i ? "current" : ""} ${examAnswers[i] !== undefined ? "answered" : ""} ${examMarked.includes(String(i)) ? "marked" : ""}`}>{i+1}</button>)}</div><div className="exam-submit-row"><span>{examMarked.length} questão(ões) marcadas para revisar.</span><button className="btn btn-yellow" onClick={() => {setExamRunning(false);setExamSubmitted(true);}}>Entregar prova <Check size={16}/></button></div><p className="muted small">Este modo usa questões demonstrativas. A nota de corte, quando configurada, será sempre estimativa e não resultado oficial.</p></div>
    </>;
  }

  function renderRadar() {
    return <><PageTitle eyebrow="RADAR DE EDITAL" title={<>Fique de olho nas <mark>oportunidades.</mark></>} description="Acompanhe alertas com fonte verificável e organize seus editais." action={<button className="btn btn-navy" onClick={() => document.getElementById("notice-upload")?.click()}><Upload size={16} /> Enviar edital PDF</button>} />
      <input id="notice-upload" type="file" accept="application/pdf" hidden onChange={(e) => setNoticeFile(e.target.files?.[0] || null)} />
      {noticeFile && <div className="upload-preview"><FileText size={18} /><span>{noticeFile.name}</span><button className="btn btn-yellow" onClick={uploadNotice}>Enviar arquivo</button></div>}
      <div className="radar-filter"><button className="filter-chip active">Todos</button><button className="filter-chip">Edital publicado</button><button className="filter-chip">Banca definida</button><button className="filter-chip">Inscrições abertas</button></div>
      <div className="alert-list">{demoAlerts.map((a) => <div className="radar-card" key={a.id}><div className="radar-status"><span className="status-dot" />{a.status}</div><h3>{a.title}</h3><div className="radar-meta"><span>{a.organization}</span><span>{a.role}</span><span>{a.date}</span></div><p>{a.description}</p><div className="radar-card-foot"><span className="source-label"><ShieldCheck size={14} /> {a.source ? "Fonte cadastrada" : "Sem fonte oficial cadastrada"}</span><button className="text-link" onClick={() => setPage("onboarding")}>Adicionar à trilha <ArrowRight size={14} /></button></div></div>)}</div>
      <div className="notice-strip"><CircleHelp size={16} /><span>Este radar ainda não contém alertas oficiais em tempo real. Nenhum concurso, prazo ou data de prova será apresentado como confirmado sem link para fonte oficial.</span></div>
    </>;
  }

  function renderPlan() {
    const week = ["Segunda","Terça","Quarta","Quinta","Sexta","Sábado","Domingo"];
    const schedule = ["Português","Direito Constitucional","Informática","Direito Administrativo","Raciocínio Lógico","Revisão de erros","Descanso ativo"];
    return <><PageTitle eyebrow="PLANO DE ESTUDO" title={<>Uma rotina que cabe <mark>na sua vida.</mark></>} description="Sugestão semanal demonstrativa. O plano personalizado avançado depende dos dados do edital e do seu histórico." action={<button className="btn btn-outline" onClick={() => setPage("onboarding")}><Settings size={16} /> Ajustar rotina</button>} />
      <div className="plan-summary"><div><span>Disponibilidade diária</span><strong>{track.minutes} min</strong></div><div><span>Meta de questões</span><strong>{track.goal} por dia</strong></div><div><span>Matérias prioritárias</span><strong>{track.difficulties.length}</strong></div></div>
      <div className="week-grid">{week.map((day,i) => <div className={i === 6 ? "day-card rest" : "day-card"} key={day}><span className="day-label">{day}</span><div className="day-icon">{i === 6 ? <Flame size={18} /> : <BookOpen size={18} />}</div><strong>{schedule[i]}</strong><small>{i === 6 ? "Leitura leve ou descanso" : `${Math.round(Number(track.minutes) / 2)} min · ${Math.round(Number(track.goal) / 2)} questões`}</small><span className="day-check">{i === 0 && todayAttempts > 0 ? "Em andamento" : "Planejado"}</span></div>)}</div>
      <div className="panel"><div className="panel-heading"><div><h3>Próximas revisões</h3><p>Agendamento de exemplo baseado em revisão espaçada.</p></div><RotateCcw size={19} className="panel-accent" /></div><div className="review-timeline"><div><span className="timeline-dot today" /><strong>Hoje</strong><p>Revise suas questões erradas.</p></div><div><span className="timeline-dot" /><strong>Daqui a 3 dias</strong><p>Teste a recuperação dos conceitos estudados.</p></div><div><span className="timeline-dot" /><strong>Daqui a 7 dias</strong><p>Faça uma revisão de consolidação.</p></div></div></div>
    </>;
  }

  function renderEssay() {
    return <><PageTitle eyebrow="REDAÇÃO" title={<>Sua escrita também <mark>evolui.</mark></>} description="Pratique, salve versões e acompanhe sua evolução. A correção automática ainda depende da IA configurada." />
      <div className="essay-layout"><div className="panel essay-editor"><label>Tema da redação<input value={essayTheme} onChange={(e) => setEssayTheme(e.target.value)} /></label><div className="essay-prompt"><span className="tag">TEMA DE TREINO</span><p>{essayTheme}</p><small>Proposta demonstrativa. Não é tema oficial de banca.</small></div><label>Seu texto<textarea rows={16} value={essayText} onChange={(e) => { setEssayText(e.target.value); setEssaySaved(false); }} placeholder="Comece sua redação aqui..." /></label><div className="essay-footer"><span>{essayText.trim() ? essayText.trim().split(/\s+/).length : 0} palavras</span><button className="btn btn-yellow" disabled={!essayText.trim()} onClick={saveEssay}>Salvar redação <Check size={16} /></button></div>{essaySaved && <div className="alert success">Redação salva. A avaliação ainda não foi executada.</div>}</div>
        <aside className="panel essay-guide"><h3>Critérios de avaliação</h3><p>A correção de treino considerará:</p>{["Adequação ao tema","Estrutura e organização","Argumentação","Coesão e coerência","Gramática e clareza","Conclusão / proposta, quando aplicável"].map((c,i) => <div className="rubric-item" key={c}><span>{String(i+1).padStart(2,"0")}</span>{c}</div>)}<div className="demo-disclaimer"><CircleHelp size={14} /> Nota estimada, não oficial.</div><button className="btn btn-outline btn-full" onClick={() => setBannerMessage("O envio de foto/PDF será ativado quando o bucket privado do Supabase estiver configurado.")}><Upload size={16} /> Anexar foto ou PDF</button></aside></div>
    </>;
  }

  function renderProfile() {
    return <><PageTitle eyebrow="MEU PERFIL" title={<>Sua jornada, suas <mark>conquistas.</mark></>} description="Gerencie suas preferências, trilhas e conta." />
      <div className="profile-layout"><section className="panel profile-card"><div className="profile-identity"><div className="profile-avatar large">{(user?.name?.[0] || "E").toUpperCase()}</div><div><h3>{user?.name}</h3><p>{user?.email}</p><span className="tag">{isDemo ? "Modo demonstração" : user?.role === "admin" ? "Administrador" : "Aluno"}</span></div></div><div className="profile-fields"><div><span>Trilha ativa</span><strong>{track.area} · {track.role}</strong></div><div><span>Meta diária</span><strong>{track.goal} questões</strong></div><div><span>Tempo de estudo</span><strong>{track.minutes} minutos/dia</strong></div><div><span>Banca</span><strong>{track.board}</strong></div></div><div className="profile-actions"><button className="btn btn-outline" onClick={() => setPage("onboarding")}><Settings size={16} /> Editar preferências</button><button className="btn btn-outline danger-outline" onClick={signOut}><LogOut size={16} /> Sair da conta</button></div></section>
        <section className="panel"><h3>Seu resumo</h3><div className="profile-summary"><div><strong>{attempts.length}</strong><span>Questões respondidas</span></div><div><strong>{accuracy}%</strong><span>Taxa de acerto</span></div><div><strong>{streak}</strong><span>Dias de sequência</span></div></div><div className="privacy-note"><ShieldCheck size={18} /><div><strong>Seus dados merecem proteção</strong><p>{isDemo ? "Neste modo, os dados permanecem neste navegador." : "Dados pessoais são protegidos por autenticação e políticas de acesso do Supabase."}</p></div></div></section></div>
      {user?.role === "admin" && <button className="btn btn-navy" onClick={() => setPage("admin")}><ShieldCheck size={16} /> Abrir administração</button>}
      <button className="btn btn-outline" onClick={installApp}><Plus size={16} /> Instalar na tela inicial</button>
    </>;
  }

  function renderAdmin() {
    if (user?.role !== "admin") return <div className="empty-state"><LockKeyhole size={28} /><h3>Área restrita</h3><p>Somente administradores autorizados pelo perfil do Supabase podem acessar esta área.</p><button className="btn btn-yellow" onClick={() => setPage("home")}>Voltar</button></div>;
    return <><PageTitle eyebrow="ADMINISTRAÇÃO" title={<>Gerencie o conteúdo <mark>com qualidade.</mark></>} description="Área protegida pelo papel de administrador validado no banco." />
      <div className="admin-grid">{[{title:"Questões",desc:"Cadastre, revise e publique questões.",icon:BookOpen},{title:"Pacotes e matérias",desc:"Organize trilhas, áreas e assuntos.",icon:Library},{title:"Radar e editais",desc:"Cadastre datas e fontes oficiais.",icon:Bell},{title:"Alunos e uso",desc:"Acompanhe uso e evolução geral.",icon:UserRound}].map((x) => <div className="panel admin-card" key={x.title}><x.icon size={22} /><h3>{x.title}</h3><p>{x.desc}</p><span>Estrutura de banco preparada</span></div>)}</div>
      <div className="panel"><h3>Importação de questões</h3><p className="muted">O schema aceita questões com alternativas JSON, gabarito, explicação e fonte. Importe como pendente e publique somente após revisão.</p><div className="admin-checklist"><div><CheckCircle2 size={17} /> Campos de fonte e referência disponíveis</div><div><CheckCircle2 size={17} /> Status pendente / aprovado / rejeitado</div><div><CheckCircle2 size={17} /> Publicação restrita a administradores</div></div><button className="btn btn-outline" onClick={() => setBannerMessage("Consulte docs/SETUP.md para o modelo de importação. A importação CSV pela interface será adicionada em uma próxima etapa.")}><Upload size={16} /> Ver instruções de importação</button></div>
    </>;
  }

  if (authLoading) return <div className="loading-screen"><Brand /><span className="spinner" /><p>Preparando seu espaço de estudos...</p></div>;
  if (!user) return renderAuth();
  if (page === "onboarding") return renderOnboarding();

  const titleByPage: Record<Page,string> = {
    home:"Início", questions:"Questões", professor:"Professor de Bolso", mock:"Simulados", profile:"Meu perfil",
    errors:"Caderno de erros", radar:"Radar de edital", plan:"Plano de estudo", essay:"Redação", exam:"Modo prova real", admin:"Administração", onboarding:"Sua trilha",
  };
  const mobileItems = navItems.filter((item) => ["home","questions","professor","mock","profile"].includes(item.id));
  const groups = ["Estudar","Minha evolução","Conta"];

  return <div className="app-shell">
    <aside className={mobileMenu ? "sidebar mobile-open" : "sidebar"}><div className="sidebar-top"><Brand /><button className="close-sidebar" onClick={() => setMobileMenu(false)}><X size={18} /></button></div>
      <div className="sidebar-track"><div className="mini-track-icon"><ShieldCheck size={18} /></div><div><small>TRILHA ATIVA</small><strong>{track.area} · {track.role}</strong></div><button onClick={() => setPage("onboarding")} aria-label="Editar trilha"><Settings size={15} /></button></div>
      <nav className="sidebar-nav">{groups.map((group) => <div className="nav-group" key={group}><div className="nav-group-title">{group}</div>{navItems.filter((item) => item.group === group).map((item) => <button key={item.id} className={page === item.id ? "nav-item active" : "nav-item"} onClick={() => { setPage(item.id); setMobileMenu(false); setSessionGoal(0); setQuestionMode("practice"); if (item.id === "questions") { setResolving(false); setSessionDone(false); } }}><item.icon size={18} /><span>{item.label}</span>{item.id === "errors" && errorIds.length > 0 && <i>{errorIds.length}</i>}</button>)}</div>)}{user.role === "admin" && <div className="nav-group"><div className="nav-group-title">Gestão</div><button className={page === "admin" ? "nav-item active" : "nav-item"} onClick={() => { setPage("admin"); setMobileMenu(false); }}><ShieldCheck size={18} /><span>Administração</span></button></div>}</nav>
      <div className="sidebar-bottom"><div className="sidebar-user"><div className="profile-avatar small">{(user.name?.[0] || "E").toUpperCase()}</div><div><strong>{user.name}</strong><small>{isDemo ? "Demonstração local" : user.role === "admin" ? "Administrador" : "Aluno"}</small></div><button onClick={signOut} aria-label="Sair"><LogOut size={17} /></button></div><div className="sidebar-foot">Concurseiro de Bolso <span>v0.1 MVP</span></div></div>
    </aside>
    {mobileMenu && <button className="sidebar-overlay" aria-label="Fechar menu" onClick={() => setMobileMenu(false)} />}
    <main className="main-area"><header className="topbar"><button className="mobile-menu-button" onClick={() => setMobileMenu(true)}><Menu size={21} /></button><div className="breadcrumb"><span>Concurseiro de Bolso</span><ChevronRight size={14} /><strong>{titleByPage[page]}</strong></div><div className="topbar-actions"><span className="connection-status"><i /> {isDemo ? "Modo demonstração" : "Conta conectada"}</span><button className="icon-button" onClick={() => setPage("radar")} aria-label="Notificações"><Bell size={18} /></button><button className="top-avatar" onClick={() => setPage("profile")}>{(user.name?.[0] || "E").toUpperCase()}</button></div></header>
      <div className="page-content">{bannerMessage && <div className="global-banner"><span>{bannerMessage}</span><button onClick={() => setBannerMessage("")}><X size={16} /></button></div>}{page === "home" && renderHome()}{page === "questions" && renderQuestions()}{page === "professor" && renderProfessor()}{page === "mock" && renderMock()}{page === "errors" && renderErrors()}{page === "radar" && renderRadar()}{page === "plan" && renderPlan()}{page === "essay" && renderEssay()}{page === "exam" && renderExam()}{page === "profile" && renderProfile()}{page === "admin" && renderAdmin()}</div>
    </main>
    <nav className="mobile-nav">{mobileItems.map((item) => <button key={item.id} className={page === item.id ? "active" : ""} onClick={() => { setPage(item.id); setSessionGoal(0); setQuestionMode("practice"); if (item.id === "questions") setResolving(false); }}><item.icon size={19} /><span>{item.label === "Professor de Bolso" ? "Professor" : item.label}</span></button>)}</nav>
  </div>;
}

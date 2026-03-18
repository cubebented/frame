import { type FormEvent, type MouseEvent as ReactMouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

/* ── Review data ── */
const REVIEWS = [
  { quote: "Frame changed how I build games. What used to take hours now takes minutes.", name: "Alex R.", role: "Game Developer", stars: 5 },
  { quote: "The planning feature is incredible. It actually thinks before writing code.", name: "Jordan M.", role: "Studio Creator", stars: 5 },
  { quote: "I went from barely scripting to publishing my first game in two weeks.", name: "Sam K.", role: "Indie Dev", stars: 5 },
  { quote: "Best AI tool for Roblox, period. Understands Luau better than anything else.", name: "Casey L.", role: "Scripter", stars: 5 },
  { quote: "The debug explanations alone are worth it. Saved me countless hours.", name: "Morgan T.", role: "Game Designer", stars: 4 },
  { quote: "Clean UI, fast responses, and it actually follows through on plans.", name: "Riley P.", role: "Solo Developer", stars: 5 },
  { quote: "My entire team switched to Frame. Productivity went through the roof.", name: "Taylor W.", role: "Studio Lead", stars: 5 },
  { quote: "Finally an AI that understands Roblox's ecosystem natively.", name: "Drew N.", role: "Plugin Dev", stars: 4 },
];

const ROW_1 = REVIEWS.slice(0, 4);
const ROW_2 = REVIEWS.slice(4);

/* ── Star rating ── */
function Stars({ count }: { count: number }) {
  return (
    <div className="auth-review-stars">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path
            d="M6 1l1.35 2.73 3.01.44-2.18 2.12.51 3-2.69-1.41L3.31 9.29l.51-3L1.64 4.17l3.01-.44L6 1z"
            fill={i < count ? "#7a93bb" : "none"}
            stroke={i < count ? "#7a93bb" : "#2e3a50"}
            strokeWidth="0.8"
          />
        </svg>
      ))}
    </div>
  );
}

/* ── Review card ── */
function ReviewCard({ quote, name, role, stars }: (typeof REVIEWS)[number]) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={`auth-review ${expanded ? "auth-review-expanded" : ""}`}
      onClick={() => setExpanded((v) => !v)}
    >
      <Stars count={stars} />
      <p className="auth-review-quote">&ldquo;{quote}&rdquo;</p>
      <div className="auth-review-attr">
        <div className="auth-review-avatar">{name[0]}</div>
        <div>
          <span className="auth-review-name">{name}</span>
          <span className="auth-review-role">{role}</span>
        </div>
      </div>
    </div>
  );
}

/* ── Marquee row ── */
function MarqueeRow({ reviews, direction }: { reviews: typeof REVIEWS; direction: "left" | "right" }) {
  const items = [...reviews, ...reviews];
  return (
    <div className="auth-marquee">
      <div className={`auth-marquee-track ${direction === "right" ? "auth-marquee-reverse" : ""}`}>
        {items.map((r, i) => (
          <ReviewCard key={`${r.name}-${i}`} {...r} />
        ))}
      </div>
    </div>
  );
}

/* ── Dot grid glow hook ── */
function useDotGlow() {
  const ref = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  const handleMove = useCallback((e: globalThis.MouseEvent) => {
    if (!ref.current || !glowRef.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    glowRef.current.style.opacity = "1";
    glowRef.current.style.background = `radial-gradient(320px circle at ${x}px ${y}px, rgba(120,155,220,0.09), transparent 65%)`;
  }, []);

  const handleLeave = useCallback(() => {
    if (glowRef.current) glowRef.current.style.opacity = "0";
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.addEventListener("mousemove", handleMove);
    el.addEventListener("mouseleave", handleLeave);
    return () => {
      el.removeEventListener("mousemove", handleMove);
      el.removeEventListener("mouseleave", handleLeave);
    };
  }, [handleMove, handleLeave]);

  return { containerRef: ref, glowRef };
}

/* ── Button ripple effect ── */
function spawnRipple(e: ReactMouseEvent<HTMLButtonElement>) {
  const btn = e.currentTarget;
  const rect = btn.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const ripple = document.createElement("span");
  ripple.className = "auth-ripple";
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  btn.appendChild(ripple);
  ripple.addEventListener("animationend", () => ripple.remove());
}

/* ── Input burst particles ── */
function spawnBurst(input: HTMLInputElement) {
  const rect = input.getBoundingClientRect();
  const parent = input.closest(".auth-side") || input.parentElement;
  if (!parent) return;
  const parentRect = parent.getBoundingClientRect();

  for (let i = 0; i < 6; i++) {
    const dot = document.createElement("span");
    dot.className = "auth-burst-dot";
    const cx = rect.left + rect.width * Math.random() - parentRect.left;
    const cy = rect.top + rect.height * 0.5 - parentRect.top;
    dot.style.left = `${cx}px`;
    dot.style.top = `${cy}px`;
    dot.style.setProperty("--dx", `${(Math.random() - 0.5) * 60}px`);
    dot.style.setProperty("--dy", `${(Math.random() - 0.8) * 50}px`);
    (parent as HTMLElement).appendChild(dot);
    dot.addEventListener("animationend", () => dot.remove());
  }
}

/* ── Main ── */
export function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const usernameRef = useRef<HTMLInputElement>(null);
  const keystrokeCount = useRef(0);

  const { containerRef, glowRef } = useDotGlow();

  const isRegister = mode === "register";

  useEffect(() => {
    const t = setTimeout(() => usernameRef.current?.focus(), 400);
    return () => clearTimeout(t);
  }, [mode]);

  // Fire burst every few keystrokes
  function handleKeyStroke(e: React.ChangeEvent<HTMLInputElement>, setter: (v: string) => void) {
    setter(e.target.value);
    keystrokeCount.current++;
    if (keystrokeCount.current % 4 === 0) {
      spawnBurst(e.target);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isRegister) {
        await signUp(username, email, password);
      } else {
        await signIn(username, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout">
      {/* ── Left: Brand panel ── */}
      <div className="auth-brand">
        <div className="auth-brand-content">
          <div className="auth-brand-top">
            <h1 className="auth-logo">Frame</h1>
            <p className="auth-tagline">Your partner in Roblox Studio.</p>
          </div>

          <div className="auth-divider" />

          <div className="auth-reviews-section">
            <p className="auth-reviews-label">Loved by developers.</p>
            <div className="auth-reviews-marquees">
              <MarqueeRow reviews={ROW_1} direction="left" />
              <MarqueeRow reviews={ROW_2} direction="right" />
            </div>
            <p className="auth-reviews-cta">Would you like to leave a review?</p>
          </div>
        </div>
      </div>

      {/* ── Right: Auth ── */}
      <div className="auth-side" ref={containerRef}>
        <div className="auth-side-dots" />
        <div className="auth-side-glow" ref={glowRef} />

        <div className="auth-card">
          <h2 className="auth-heading">
            {isRegister ? "Create your account" : "Welcome back"}
          </h2>
          <p className="auth-subheading">
            {isRegister
              ? "Start building with Frame."
              : "Sign in to pick up where you left off."}
          </p>

          {/* Pill toggle */}
          <div className="auth-toggle">
            <div
              className="auth-toggle-track"
              style={{ transform: isRegister ? "translateX(100%)" : "translateX(0)" }}
            />
            <button
              type="button"
              className={`auth-toggle-btn ${!isRegister ? "auth-toggle-active" : ""}`}
              onClick={(e) => { spawnRipple(e); setMode("login"); setError(null); }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-toggle-btn ${isRegister ? "auth-toggle-active" : ""}`}
              onClick={(e) => { spawnRipple(e); setMode("register"); setError(null); }}
            >
              Register
            </button>
          </div>

          {/* Form */}
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-field">
              <label className="auth-label" htmlFor="auth-user">USERNAME</label>
              <input
                ref={usernameRef}
                id="auth-user"
                className="auth-input"
                type="text"
                value={username}
                onChange={(e) => handleKeyStroke(e, setUsername)}
                placeholder="your_username"
                autoComplete="username"
                required
              />
            </div>

            <div className={`auth-collapse ${isRegister ? "auth-collapse-open" : ""}`}>
              <div className="auth-collapse-inner">
                <div className="auth-field">
                  <label className="auth-label" htmlFor="auth-email">EMAIL</label>
                  <input
                    id="auth-email"
                    className="auth-input"
                    type="email"
                    value={email}
                    onChange={(e) => handleKeyStroke(e, setEmail)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required={isRegister}
                    tabIndex={isRegister ? 0 : -1}
                  />
                </div>
              </div>
            </div>

            <div className="auth-field">
              <div className="auth-label-row">
                <label className="auth-label" htmlFor="auth-pw">PASSWORD</label>
                {!isRegister && (
                  <button type="button" className="auth-forgot" tabIndex={-1}>
                    Forgot?
                  </button>
                )}
              </div>
              <div className="auth-pw-wrap">
                <input
                  id="auth-pw"
                  className="auth-input auth-input-pw"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => handleKeyStroke(e, setPassword)}
                  placeholder={isRegister ? "At least 6 characters" : ""}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  required
                />
                <button
                  type="button"
                  className="auth-pw-toggle"
                  onClick={() => setShowPw((v) => !v)}
                  tabIndex={-1}
                  aria-label={showPw ? "Hide password" : "Show password"}
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {error && <p className="auth-error">{error}</p>}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
              onClick={(e) => { if (!loading) spawnRipple(e); }}
            >
              {loading
                ? (isRegister ? "Creating account..." : "Signing in...")
                : (isRegister ? "Create Account" : "Sign In")}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

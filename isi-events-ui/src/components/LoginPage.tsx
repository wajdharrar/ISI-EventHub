import React, { useEffect, useState } from "react";
import {
  LogIn,
  UserPlus,
  ShieldCheck,
  AtSign,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  LifeBuoy,
} from "lucide-react";
import type { User } from "../models/user";
import type { ActiveRole } from "../App";
import { createUser, getUsers, loginUser } from "../services/userService";
import isiLogo from "../assets/logo_isi.png";


interface LoginPageProps {
  onLogin?: (user: User, role: ActiveRole) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [profileType, setProfileType] = useState<"student" | "guest">("student");
  const [dashboardRole, setDashboardRole] = useState<ActiveRole>("PARTICIPANT");

  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [affiliation, setAffiliation] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getUsers()
      .then((res) => {
        setUsers(res.users);
        if (res.users.length > 0) {
          setSelectedUserId(res.users[0].id);
        }
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not load users");
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    try {
      if (mode === "signup") {
        const createdRes = await createUser({
          fullName: fullName.trim(),
          email: email.trim(),
          isExternalParticipant: profileType === "guest",
          university: profileType === "guest" ? "External" : "ISI",
          affiliation: affiliation.trim() || "General",
          password: password.trim(),
          role: dashboardRole,
        });

        const created = createdRes.createUser;
        setUsers((prev) => [...prev, created]);
        setSelectedUserId(created.id);

        onLogin?.(created, dashboardRole);
        return;
      }

      if (mode === "signin") {
        const loginRes = await loginUser({
          email: email.trim(),
          password: password,
        });

        const payload = loginRes.loginUser as unknown as {
          user?: User;
          id?: string;
          fullName?: string;
          email?: string;
          isExternalParticipant?: boolean;
          university?: string;
          affiliation?: string;
          password?: string;
          role?: ActiveRole;
        };

        const loggedInUser: User | undefined =
          payload?.user ??
          (payload?.id
            ? {
                id: payload.id,
                fullName: payload.fullName ?? email.trim().split("@")[0],
                email: payload.email ?? email.trim(),
                isExternalParticipant:
                  payload.isExternalParticipant ?? profileType === "guest",
                university:
                  payload.university ??
                  (profileType === "guest" ? "External" : "ISI"),
                affiliation: payload.affiliation ?? (affiliation.trim() || "General"),
                password: payload.password ?? "",
                role: payload.role ?? dashboardRole,
              }
            : undefined);

        if (!loggedInUser) {
          setError("Signed in, but no user profile was returned.");
          return;
        }

        onLogin?.(loggedInUser, dashboardRole);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    }
  };

  return (
    <div className="isi">
      <div className="card">
        {/* LEFT PANEL */}
        <aside className="side">
          <div className="logo">
            <img className="logo" src={isiLogo} alt="ISI - Institut Supérieur d'Informatique" />
          </div>
          <p className="univ">Université de Tunis El Manar</p>
          <h2 className="school">Institut Supérieur d&apos;Informatique</h2>

          <span className="live"><i /> Academic Core v3.4 Live</span>
          <p className="lead">
            ISI EventHub: The centralized hub for Campus Technical Hackathons,
            Research Seminars, and Annual Open Days (JPO).
          </p>

          <div className="side-foot">
            <span><ShieldCheck size={14} /> ISI IT Infrastructure &amp; Security</span>
            <em>UTM-SEC-ID: 0482</em>
          </div>
        </aside>

        {/* RIGHT PANEL */}
        <section className="main">
          <form className="main-body" onSubmit={handleSubmit}>
            <div className="top">
              <div className="tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "signin"}
                  className={`tab ${mode === "signin" ? "on" : ""}`}
                  onClick={() => setMode("signin")}
                >
                  <LogIn size={14} /> Sign In (Connexion)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "signup"}
                  className={`tab ${mode === "signup" ? "on" : ""}`}
                  onClick={() => setMode("signup")}
                >
                  <UserPlus size={14} /> Create Account
                </button>
              </div>
            </div>

            <h1>Welcome back to ISI EventHub</h1>
            <p className="sub">Select your account and workspace role to continue</p>

            {mode === "signin" ? (
              <div className="field">
                <label htmlFor="email">Email Address</label>
                  <div className="input">
                    <AtSign size={16} />
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="prenom.nom@isi.utm.tn"
                    />
                    </div>
              </div>
            ) : (
              <>
                <div className="field">
                  <label htmlFor="fullName">Full Name</label>
                  <div className="input">
                    <input
                      id="fullName"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Amira Ben Ali"
                    />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="email">Email Address</label>
                  <div className="input">
                    <AtSign size={16} />
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="prenom.nom@isi.utm.tn"
                    />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="affiliation">Affiliation / Department</label>
                  <div className="input">
                    <input
                      id="affiliation"
                      type="text"
                      value={affiliation}
                      onChange={(e) => setAffiliation(e.target.value)}
                      placeholder="Computer Science / Guest"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="field">
              <label htmlFor="dashboardRole">Workspace Role</label>
              <div className="input">
                <select
                  id="dashboardRole"
                  value={dashboardRole}
                  onChange={(e) => setDashboardRole(e.target.value as ActiveRole)}
                >
                  <option value="PARTICIPANT">Participant</option>
                  <option value="ORGANIZER">Organizer</option>
                  <option value="ADMIN">Administrator</option>
                </select>
              </div>
            </div>

            <div className="field">
              <div className="row">
                <label htmlFor="password">Password</label>
                <a className="forgot" href="#forgot">Forgot password?</a>
              </div>
              <div className="input">
                <Lock size={16} />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                />
                <button
                  type="button"
                  className="eye"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="remember">
              <label>
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                Remember this workstation
              </label>
              <span className="session">Session: 8h</span>
            </div>

            {error && <p className="error">{error}</p>}

            <button type="submit" className="submit">
              {mode === "signin" ? "Sign In to ISI EventHub" : "Create Account & Continue"}{" "}
              <ArrowRight size={16} />
            </button>
          </form>

          <footer className="foot">
            <span>
              <ShieldCheck size={14} style={{ flex: "none", marginTop: 1 }} />
              Protected by UTM Information Systems &amp; Cyber Security Directorate
            </span>
            <a href="mailto:support@isi.utm.tn"><LifeBuoy size={13} /> support@isi.utm.tn</a>
          </footer>
        </section>
      </div>
    </div>
  );
}
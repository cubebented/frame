import { type FormEvent, useState } from "react";
import { Check, KeyRound, LogOut, User, X } from "lucide-react";
import { updatePassword, updateUsername, type AuthUser } from "../api/authApi";
import { useAuth } from "../contexts/AuthContext";

type Props = {
  user: AuthUser;
  onClose: () => void;
};

export function AccountSettings({ user, onClose }: Props) {
  const { signOut, refreshUser } = useAuth();

  /* Username */
  const [newUsername, setNewUsername] = useState(user.username);
  const [userMsg, setUserMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [userLoading, setUserLoading] = useState(false);

  /* Password */
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pwLoading, setPwLoading] = useState(false);

  async function handleUsername(e: FormEvent) {
    e.preventDefault();
    if (!newUsername.trim() || newUsername.trim() === user.username) return;
    setUserLoading(true);
    setUserMsg(null);
    try {
      const { token, user: updated } = await updateUsername(newUsername.trim());
      refreshUser(token, updated);
      setUserMsg({ ok: true, text: "Username updated." });
    } catch (err) {
      setUserMsg({ ok: false, text: err instanceof Error ? err.message : "Failed." });
    } finally {
      setUserLoading(false);
    }
  }

  async function handlePassword(e: FormEvent) {
    e.preventDefault();
    if (!curPw || !newPw) return;
    setPwLoading(true);
    setPwMsg(null);
    try {
      await updatePassword(curPw, newPw);
      setPwMsg({ ok: true, text: "Password changed." });
      setCurPw("");
      setNewPw("");
    } catch (err) {
      setPwMsg({ ok: false, text: err instanceof Error ? err.message : "Failed." });
    } finally {
      setPwLoading(false);
    }
  }

  const initials = user.username.slice(0, 2).toUpperCase();

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
        {/* Close */}
        <button className="settings-close" type="button" onClick={onClose}>
          <X size={18} />
        </button>

        <h2 className="settings-title">Account</h2>

        {/* Avatar + info */}
        <div className="settings-profile">
          <div className="settings-avatar">{initials}</div>
          <div className="settings-profile-info">
            <span className="settings-profile-name">{user.username}</span>
            <span className="settings-profile-email">{user.email}</span>
          </div>
        </div>

        <div className="settings-divider" />

        {/* Username */}
        <form className="settings-section" onSubmit={handleUsername}>
          <label className="settings-label">
            <User size={13} />
            Username
          </label>
          <div className="settings-row">
            <input
              className="settings-input"
              type="text"
              value={newUsername}
              onChange={(e) => { setNewUsername(e.target.value); setUserMsg(null); }}
              placeholder="New username"
            />
            <button
              className="settings-save"
              type="submit"
              disabled={userLoading || newUsername.trim() === user.username || !newUsername.trim()}
            >
              {userLoading ? "..." : <Check size={14} />}
            </button>
          </div>
          {userMsg && (
            <p className={`settings-msg ${userMsg.ok ? "settings-msg-ok" : "settings-msg-err"}`}>
              {userMsg.text}
            </p>
          )}
        </form>

        <div className="settings-divider" />

        {/* Password */}
        <form className="settings-section" onSubmit={handlePassword}>
          <label className="settings-label">
            <KeyRound size={13} />
            Change Password
          </label>
          <input
            className="settings-input"
            type="password"
            value={curPw}
            onChange={(e) => { setCurPw(e.target.value); setPwMsg(null); }}
            placeholder="Current password"
            autoComplete="current-password"
          />
          <input
            className="settings-input"
            type="password"
            value={newPw}
            onChange={(e) => { setNewPw(e.target.value); setPwMsg(null); }}
            placeholder="New password (6+ chars)"
            autoComplete="new-password"
          />
          <button
            className="settings-save settings-save-wide"
            type="submit"
            disabled={pwLoading || !curPw || !newPw}
          >
            {pwLoading ? "Changing..." : "Update Password"}
          </button>
          {pwMsg && (
            <p className={`settings-msg ${pwMsg.ok ? "settings-msg-ok" : "settings-msg-err"}`}>
              {pwMsg.text}
            </p>
          )}
        </form>

        <div className="settings-divider" />

        {/* Sign out */}
        <button className="settings-signout" type="button" onClick={signOut}>
          <LogOut size={14} />
          Sign Out
        </button>
      </div>
    </div>
  );
}

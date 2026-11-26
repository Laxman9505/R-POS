import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Button, PasswordField } from "../form-items";
import { PageHeading } from "../ui";
import { readApiError } from "../../helpers/apiError";
import { acceptStaffInvite } from "../../services/accountApi";
import { AuthShell } from "./AuthShell";

export function SetPasswordScreen() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("This invite link is not valid.");
      return;
    }
    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      setError("Password must be at least 8 characters and include a letter and a number.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      const result = await acceptStaffInvite(token, password, confirmPassword);
      setMessage(result.message);
    } catch (caught) {
      setError(readApiError(caught));
      setSaving(false);
    }
  }

  return (
    <AuthShell banner={false}>
      <div className="auth-form">
        <PageHeading title="Set your password" description="Use this password with your username at the register." />
        {message ? (
          <p className="calc-line">{message}</p>
        ) : (
          <form className="form" onSubmit={submit}>
            <PasswordField
              label="Password"
              name="password"
              value={password}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              autoFocus
              error={error}
              onChange={setPassword}
            />
            <PasswordField
              label="Confirm password"
              name="confirmPassword"
              value={confirmPassword}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              onChange={setConfirmPassword}
            />
            <div className="form-actions">
              <Button variant="primary" type="submit" loading={saving}>
                Save password
              </Button>
            </div>
          </form>
        )}
      </div>
    </AuthShell>
  );
}

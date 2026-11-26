import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { clearAuthError, resetPasswordRequest, startPasswordResetRequest, verifyPasswordResetRequest } from "../../Redux/reducers/authenticationReducer";
import { useAppDispatch, useAppSelector } from "../../Redux/hooks";
import { Button, OtpField, PasswordField, TextField } from "../form-items";
import { PageHeading, Steps } from "../ui";
import { AuthShell } from "./AuthShell";

const STEPS = ["Email", "Verify", "Password"] as const;

const COPY = {
  1: ["Reset your password", "Enter the work email for your account."],
  2: ["Verify your email", "Enter the 6-digit code we sent to your inbox."],
  3: ["Choose a new password", "Use this password the next time you sign in."],
} as const;

export function ForgotPasswordScreen() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const loading = useAppSelector((state) => state.authenticationReducer.loading);
  const authError = useAppSelector((state) => state.authenticationReducer.error);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const [title, description] = COPY[step];
  const error = localError || authError;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLocalError("");
    dispatch(clearAuthError());

    if (step === 1) {
      const result = await dispatch(startPasswordResetRequest(email));
      if (startPasswordResetRequest.fulfilled.match(result)) {
        setCode("");
        setStep(2);
      }
      return;
    }

    if (step === 2) {
      if (code.length !== 6) {
        setLocalError("Enter the 6-digit code from your email.");
        return;
      }
      const result = await dispatch(verifyPasswordResetRequest({ email, code }));
      if (verifyPasswordResetRequest.fulfilled.match(result)) {
        setResetToken(result.payload.resetToken);
        setStep(3);
      }
      return;
    }

    if (password !== confirmPassword) {
      setLocalError("Those passwords do not match.");
      return;
    }

    const result = await dispatch(resetPasswordRequest({ resetToken, password }));
    if (resetPasswordRequest.fulfilled.match(result)) {
      navigate("/");
    }
  }

  async function resend() {
    setLocalError("");
    dispatch(clearAuthError());
    const result = await dispatch(startPasswordResetRequest(email));
    if (startPasswordResetRequest.fulfilled.match(result)) {
      setCode("");
    }
  }

  return (
    <AuthShell banner={false}>
      <div className="auth-form">
        <Steps steps={STEPS} current={step} />
        <PageHeading title={title} description={step === 2 ? `Enter the 6-digit code sent to ${email}.` : description} />
        <form className="form" onSubmit={submit}>
          {step === 1 ? (
            <TextField label="Work email" name="email" type="email" value={email} autoComplete="email" placeholder="you@company.com" required autoFocus onChange={setEmail} />
          ) : null}
          {step === 2 ? (
            <>
              <OtpField label="Verification code" value={code} error={error} onChange={setCode} />
              <div className="form-links">
                <Button variant="ghost" loading={loading} onClick={resend}>
                  Resend code
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setStep(1);
                    setCode("");
                    setLocalError("");
                    dispatch(clearAuthError());
                  }}
                >
                  Use a different email
                </Button>
              </div>
            </>
          ) : null}
          {step === 3 ? (
            <>
              <PasswordField
                label="New password"
                name="password"
                value={password}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                required
                minLength={8}
                autoFocus
                onChange={setPassword}
              />
              <PasswordField
                label="Confirm password"
                name="confirmPassword"
                value={confirmPassword}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                required
                minLength={8}
                error={localError}
                onChange={setConfirmPassword}
              />
            </>
          ) : null}
          {step !== 2 && error ? <p className="field-error">{error}</p> : null}
          {step === 2 ? (
            <div className="form-actions">
              <Button variant="primary" type="submit" loading={loading}>
                Verify
              </Button>
            </div>
          ) : (
            <div className="form-actions">
              {step > 1 ? (
                <Button
                  variant="secondary"
                  disabled={loading}
                  onClick={() => {
                    setLocalError("");
                    dispatch(clearAuthError());
                    setStep((step - 1) as 1 | 2 | 3);
                  }}
                >
                  Back
                </Button>
              ) : null}
              <Button variant="primary" type="submit" loading={loading}>
                {step === 3 ? "Save password" : "Continue"}
              </Button>
            </div>
          )}
        </form>
        {step === 1 ? (
          <p className="form-switch">
            Remembered it?{" "}
            <Button variant="ghost" onClick={() => navigate("/login")}>
              Sign in
            </Button>
          </p>
        ) : null}
      </div>
    </AuthShell>
  );
}

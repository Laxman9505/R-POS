import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { clearAuthError, loginRequest, verifyLoginRequest } from "../../Redux/reducers/authenticationReducer";
import { useAppDispatch, useAppSelector } from "../../Redux/hooks";
import { Button, CheckboxField, OtpField, PasswordField, TextField } from "../form-items";
import { PageHeading, Steps } from "../ui";
import { AuthShell } from "./AuthShell";

const STEPS = ["Sign in", "Verify"] as const;

export function LoginScreen() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const loading = useAppSelector((state) => state.authenticationReducer.loading);
  const authError = useAppSelector((state) => state.authenticationReducer.error);
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [rememberDevice, setRememberDevice] = useState(false);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const error = localError || authError;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLocalError("");
    dispatch(clearAuthError());

    if (step === 1) {
      const result = await dispatch(loginRequest({ email, password }));
      if (loginRequest.fulfilled.match(result) && result.payload.login) {
        navigate("/");
        return;
      }
      if (loginRequest.fulfilled.match(result) && result.payload.isOtpSent) {
        setCode("");
        setStep(2);
        return;
      }
      if (loginRequest.fulfilled.match(result)) {
        setLocalError("We could not send the verification email. Try again.");
      }
      return;
    }

    if (code.length !== 6) {
      setLocalError("Enter the 6-digit code from your email.");
      return;
    }

    const result = await dispatch(verifyLoginRequest({ email, code, rememberDevice }));
    if (verifyLoginRequest.fulfilled.match(result)) {
      navigate("/");
    }
  }

  async function resend() {
    setLocalError("");
    dispatch(clearAuthError());
    const result = await dispatch(loginRequest({ email, password }));
    if (loginRequest.fulfilled.match(result) && result.payload.isOtpSent) {
      setCode("");
      return;
    }
    if (loginRequest.fulfilled.match(result)) {
      setLocalError("We could not send the verification email. Try again.");
    }
  }

  return (
    <AuthShell banner={step === 1}>
      <div className="auth-form">
        {step === 2 ? <Steps steps={STEPS} current={step} /> : null}
        <PageHeading
          title={step === 1 ? "Sign in" : "Verify it's you"}
          description={step === 1 ? "Use your work email to open POSApt Retail." : `Enter the 6-digit code sent to ${email}.`}
        />
        <form className="form" onSubmit={submit}>
          {step === 1 ? (
            <>
              <TextField label="Email" name="email" type="email" value={email} autoComplete="username" placeholder="you@company.com" required autoFocus onChange={setEmail} />
              <PasswordField label="Password" name="password" value={password} placeholder="Enter your password" required minLength={8} onChange={setPassword} />
              <div className="form-links form-links-end">
                <Button variant="ghost" onClick={() => navigate("/forgot-password")}>
                  Forgot password?
                </Button>
              </div>
              {error ? <p className="field-error">{error}</p> : null}
              <Button variant="primary" full type="submit" loading={loading}>
                Sign in
              </Button>
            </>
          ) : (
            <>
              <OtpField label="Verification code" value={code} error={error} onChange={setCode} />
              <div className="remember-device">
                <CheckboxField label="Remember this device for 30 days" checked={rememberDevice} onChange={setRememberDevice} />
                <p>Skip the code when you sign in here. You'll still need your password. Only tick this on a device you own.</p>
              </div>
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
                  Use a different account
                </Button>
              </div>
              <div className="form-actions">
                <Button variant="primary" type="submit" loading={loading}>
                  Verify
                </Button>
              </div>
            </>
          )}
        </form>
        {step === 1 ? (
          <p className="form-switch">
            New to POSApt?{" "}
            <Button variant="ghost" onClick={() => navigate("/register")}>
              Register now
            </Button>
          </p>
        ) : null}
      </div>
    </AuthShell>
  );
}

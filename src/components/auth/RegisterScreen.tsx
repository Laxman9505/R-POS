import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { clearAuthError, completeRegistrationRequest, startRegistrationRequest, verifyRegistrationRequest } from "../../Redux/reducers/authenticationReducer";
import { loadRegistrationFormData } from "../../Redux/reducers/formDataReducer";
import { useAppDispatch, useAppSelector } from "../../Redux/hooks";
import { Button, OtpField, PasswordField, SelectField, TextField } from "../form-items";
import { PageHeading, PageLoader, Steps } from "../ui";
import { AuthShell } from "./AuthShell";

const STEPS = ["Email", "Verify", "Password", "Business"] as const;

const COPY = {
  1: ["Create your account", "Start with the work email you will use to sign in."],
  2: ["Verify your email", "Enter the 6-digit code we sent to your inbox."],
  3: ["Choose a password", "This is how you will sign in next time."],
  4: ["Your business", "Registered details for the account you are opening."],
} as const;

export function RegisterScreen() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const loading = useAppSelector((state) => state.authenticationReducer.loading);
  const authError = useAppSelector((state) => state.authenticationReducer.error);
  const formData = useAppSelector((state) => state.formDataReducer);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [registrationToken, setRegistrationToken] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [tradingName, setTradingName] = useState("");
  const [businessNumberValue, setBusinessNumberValue] = useState("");
  const [phone, setPhone] = useState("");
  const [industryId, setIndustryId] = useState("");
  const [locationCountId, setLocationCountId] = useState("");
  const [countryId, setCountryId] = useState("");
  const [locationName, setLocationName] = useState("");
  const [locationPhone, setLocationPhone] = useState("");
  const [street, setStreet] = useState("");
  const [suburb, setSuburb] = useState("");
  const [stateName, setStateName] = useState("");
  const [postcode, setPostcode] = useState("");
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    dispatch(clearAuthError());
    dispatch(loadRegistrationFormData());
  }, [dispatch]);

  useEffect(() => {
    if (!industryId && formData.industries[0]) setIndustryId(formData.industries[0].id);
    if (!countryId && formData.countries[0]) setCountryId(formData.countries[0].id);
    if (!locationCountId && formData.locationCounts[0]) setLocationCountId(formData.locationCounts[0].id);
  }, [countryId, formData.countries, formData.industries, formData.locationCounts, industryId, locationCountId]);

  const country = formData.countries.find((item) => item.id === countryId);
  const businessNumberLabel = country?.businessNumberLabel ?? "Business number";
  const businessNumberDigits = country?.businessNumberDigits ?? null;
  const [title, description] = COPY[step];
  const error = localError || authError;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLocalError("");
    dispatch(clearAuthError());

    if (step === 1) {
      const result = await dispatch(startRegistrationRequest(email));
      if (startRegistrationRequest.fulfilled.match(result)) {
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
      const result = await dispatch(verifyRegistrationRequest({ email, code }));
      if (verifyRegistrationRequest.fulfilled.match(result)) {
        setRegistrationToken(result.payload.registrationToken);
        setStep(3);
      }
      return;
    }

    if (step === 3) {
      if (password !== confirmPassword) {
        setLocalError("Those passwords do not match.");
        return;
      }
      setStep(4);
      return;
    }

    if (businessNumberDigits && businessNumberValue.replace(/\D/g, "").length !== businessNumberDigits) {
      setLocalError(`Enter the ${businessNumberDigits}-digit ${businessNumberLabel}.`);
      return;
    }

    const result = await dispatch(
      completeRegistrationRequest({
        registrationToken,
        fullName,
        password,
        businessName,
        tradingName,
        businessNumber: businessNumberValue,
        phone,
        industryId,
        locationCountId,
        countryId,
        locationName,
        locationPhone,
        street,
        suburb,
        state: stateName,
        postcode,
      }),
    );
    if (completeRegistrationRequest.fulfilled.match(result)) {
      navigate("/");
    }
  }

  async function resend() {
    setLocalError("");
    dispatch(clearAuthError());
    const result = await dispatch(startRegistrationRequest(email));
    if (startRegistrationRequest.fulfilled.match(result)) {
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
              <TextField label="Full name" name="name" value={fullName} autoComplete="name" placeholder="Alex Lee" required autoFocus onChange={setFullName} />
              <PasswordField
                label="Password"
                name="password"
                value={password}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                required
                minLength={8}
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
          {step === 4 ? (
            formData.loading && formData.industries.length === 0 ? (
              <PageLoader label="Loading business details" />
            ) : formData.error && formData.industries.length === 0 ? (
              <>
                <p className="field-error">{formData.error}</p>
                <Button variant="secondary" onClick={() => dispatch(loadRegistrationFormData())}>
                  Try again
                </Button>
              </>
            ) : (
              <>
                <TextField
                  label="Business name"
                  name="businessName"
                  value={businessName}
                  autoComplete="organization"
                  placeholder="Registered business name"
                  required
                  autoFocus
                  onChange={setBusinessName}
                />
                <TextField label="Trading name" name="tradingName" value={tradingName} placeholder="Name customers see, if different" onChange={setTradingName} />
                <div className="form-row">
                  <TextField
                    label={businessNumberLabel}
                    name="businessNumber"
                    value={businessNumberValue}
                    inputMode={businessNumberDigits ? "numeric" : "text"}
                    placeholder={businessNumberDigits ? `${businessNumberDigits} digits` : businessNumberLabel}
                    required
                    onChange={(value) => setBusinessNumberValue(businessNumberDigits ? value.replace(/\D/g, "").slice(0, businessNumberDigits) : value)}
                  />
                  <TextField label="Business phone" name="phone" type="tel" value={phone} autoComplete="tel" placeholder="04xx xxx xxx" required onChange={setPhone} />
                </div>
                <div className="form-row">
                  <SelectField label="Industry" value={industryId} options={formData.industries.map((item) => ({ value: item.id, label: item.name }))} onChange={setIndustryId} />
                  <SelectField
                    label="Number of locations"
                    value={locationCountId}
                    options={formData.locationCounts.map((item) => ({ value: item.id, label: item.name }))}
                    onChange={setLocationCountId}
                  />
                </div>
                <SelectField
                  label="Country"
                  value={countryId}
                  options={formData.countries.map((item) => ({ value: item.id, label: item.name }))}
                  onChange={(value) => {
                    setCountryId(value);
                    setBusinessNumberValue("");
                    setLocalError("");
                  }}
                />
                <p className="form-section">First location</p>
                <TextField label="Location name" name="locationName" value={locationName} placeholder="Bondi store" required onChange={setLocationName} />
                <TextField
                  label="Location phone"
                  name="locationPhone"
                  type="tel"
                  value={locationPhone}
                  autoComplete="tel"
                  placeholder="04xx xxx xxx"
                  required
                  onChange={setLocationPhone}
                />
                <TextField label="Street address" name="street" value={street} autoComplete="street-address" placeholder="120 Campbell Parade" required onChange={setStreet} />
                <div className="form-row">
                  <TextField label="Suburb" name="suburb" value={suburb} autoComplete="address-level2" placeholder="Bondi Beach" required onChange={setSuburb} />
                  <TextField label="State" name="state" value={stateName} autoComplete="address-level1" placeholder="NSW" required onChange={setStateName} />
                </div>
                <TextField label="Postcode" name="postcode" value={postcode} autoComplete="postal-code" placeholder="2026" required onChange={setPostcode} />
              </>
            )
          ) : null}
          {step !== 2 && step !== 3 && error ? <p className="field-error">{error}</p> : null}
          {step === 2 || (step === 4 && formData.industries.length === 0) ? null : (
            <div className="form-actions">
              {step > 1 ? (
                <Button
                  variant="secondary"
                  disabled={loading}
                  onClick={() => {
                    setLocalError("");
                    dispatch(clearAuthError());
                    setStep((step - 1) as 1 | 2 | 3 | 4);
                  }}
                >
                  Back
                </Button>
              ) : null}
              <Button variant="primary" type="submit" loading={loading}>
                {step === 4 ? "Create account" : "Continue"}
              </Button>
            </div>
          )}
          {step === 2 ? (
            <div className="form-actions">
              <Button variant="primary" type="submit" loading={loading}>
                Verify
              </Button>
            </div>
          ) : null}
        </form>
        {step === 1 ? (
          <p className="form-switch">
            Already have an account?{" "}
            <Button variant="ghost" onClick={() => navigate("/login")}>
              Sign in
            </Button>
          </p>
        ) : null}
      </div>
    </AuthShell>
  );
}

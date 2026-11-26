import { useRef } from "react";
import { Field } from "./Field";

type OtpFieldProps = {
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
};

export function OtpField({ label, value, error, onChange }: OtpFieldProps) {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, index) => value[index] ?? "");

  function write(next: string[]) {
    onChange(next.join("").replace(/\D/g, "").slice(0, 6));
  }

  return (
    <Field label={label} error={error}>
      <div className="otp-inputs">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(node) => {
              inputs.current[index] = node;
            }}
            className="field-control"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={1}
            value={digit}
            aria-label={`${label} digit ${index + 1}`}
            autoFocus={index === 0}
            onChange={(event) => {
              const nextDigit = event.target.value.replace(/\D/g, "").slice(-1);
              const next = [...digits];
              next[index] = nextDigit;
              write(next);
              if (nextDigit) inputs.current[index + 1]?.focus();
            }}
            onKeyDown={(event) => {
              if (event.key === "Backspace" && !digits[index]) inputs.current[index - 1]?.focus();
            }}
            onPaste={(event) => {
              event.preventDefault();
              const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6).split("");
              const next = Array.from({ length: 6 }, (_, slot) => pasted[slot] ?? "");
              write(next);
              inputs.current[Math.min(pasted.length, 5)]?.focus();
            }}
          />
        ))}
      </div>
    </Field>
  );
}

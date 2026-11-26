type StepsProps = {
  steps: readonly string[];
  current: number;
};

export function Steps({ steps, current }: StepsProps) {
  return (
    <ol className="steps" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((label, index) => {
        const number = index + 1;
        const state = number === current ? "current" : number < current ? "done" : "";
        return (
          <li key={label} className={state} aria-current={number === current ? "step" : undefined}>
            <span className="step-mark" />
            <span className="step-label">
              <span className="step-num">{number}</span>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

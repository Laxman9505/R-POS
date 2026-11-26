type ScreenLoaderProps = {
  label?: string;
};

export function ScreenLoader({ label = "Loading" }: ScreenLoaderProps) {
  return (
    <div className="screen-loader" role="status" aria-live="polite">
      <span className="page-loader-mark" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

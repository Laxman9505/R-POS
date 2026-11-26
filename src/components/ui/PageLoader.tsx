type PageLoaderProps = {
  label?: string;
};

export function PageLoader({ label = "Loading" }: PageLoaderProps) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <span className="page-loader-mark" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

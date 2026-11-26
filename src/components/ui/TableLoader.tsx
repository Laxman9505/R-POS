type TableLoaderProps = {
  loading: boolean;
  label?: string;
};

export function TableLoader({ loading, label = "Loading" }: TableLoaderProps) {
  if (!loading) {
    return null;
  }
  return (
    <div className="table-loader" role="status" aria-live="polite">
      <span className="page-loader-mark" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

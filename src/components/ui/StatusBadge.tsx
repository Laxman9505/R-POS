type StatusBadgeProps = {
  active: boolean;
};

export function StatusBadge({ active }: StatusBadgeProps) {
  return <span className={active ? "pill" : "pill pill-warn"}>{active ? "Active" : "Inactive"}</span>;
}

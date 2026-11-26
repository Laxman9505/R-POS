type SortHeaderProps = {
  label: string;
  asc: string;
  desc: string;
  sort: string;
  isDefault?: boolean;
  onSort: (sort: string) => void;
};

export function SortHeader({ label, asc, desc, sort, isDefault = false, onSort }: SortHeaderProps) {
  const effective = sort || (isDefault ? asc : "");
  const active = effective === asc || effective === desc;
  const next = effective === asc ? desc : asc;
  const mark = effective === desc ? "↓" : "↑";

  return (
    <th aria-sort={effective === desc ? "descending" : effective === asc ? "ascending" : "none"}>
      <button type="button" className={active ? "sort-button active" : "sort-button"} onClick={() => onSort(next)}>
        {label}
        <span aria-hidden="true">{active ? mark : ""}</span>
      </button>
    </th>
  );
}

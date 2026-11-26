import { useEffect, useMemo, useRef, useState } from "react";
import type { PermissionOption } from "../../services/formDataApi";
import { AREAS } from "./model";

type PermissionPickerProps = {
  permissions: PermissionOption[];
  selected: string[];
  readOnly: boolean;
  onChange: (ids: string[]) => void;
};

type Group = {
  key: string;
  name: string;
  area: string;
  rows: PermissionOption[];
};

const KIND_LABELS: Record<string, string> = {
  view: "View",
  manage: "Manage",
  approve: "Approve",
  adjust: "Adjust",
  issue: "Issue",
  print: "Print",
};

function kindOf(code: string) {
  const action = code.split(".").pop() ?? "";
  return KIND_LABELS[action] ? action : "do";
}

function groupId(group: Group) {
  return `permission-group-${group.key.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;
}

function GroupCheck({ checked, mixed, disabled, label, onChange }: { checked: boolean; mixed: boolean; disabled: boolean; label: string; onChange: () => void }) {
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (box.current) {
      box.current.indeterminate = mixed;
    }
  }, [mixed]);
  return <input ref={box} type="checkbox" aria-label={label} checked={checked} disabled={disabled} onChange={onChange} />;
}

export function PermissionPicker({ permissions, selected, readOnly, onChange }: PermissionPickerProps) {
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("");
  const [onlySelected, setOnlySelected] = useState(false);
  const chosen = useMemo(() => new Set(selected), [selected]);

  const groups = useMemo(() => {
    const ordered = [...permissions].sort((a, b) => a.sortOrder - b.sortOrder);
    const map = new Map<string, Group>();
    for (const permission of ordered) {
      const key = `${permission.area}|${permission.groupName}`;
      const group = map.get(key) ?? { key, name: permission.groupName, area: permission.area, rows: [] };
      group.rows.push(permission);
      map.set(key, group);
    }
    return AREAS.flatMap((item) => [...map.values()].filter((group) => group.area === item.id));
  }, [permissions]);

  const term = search.trim().toLowerCase();
  const visible = groups
    .filter((group) => !area || group.area === area)
    .map((group) => {
      const groupMatch = term.length > 0 && group.name.toLowerCase().includes(term);
      const rows = group.rows.filter(
        (row) =>
          (!onlySelected || chosen.has(row.id)) &&
          (term.length === 0 || groupMatch || row.name.toLowerCase().includes(term) || row.code.toLowerCase().includes(term)),
      );
      return { ...group, rows };
    })
    .filter((group) => group.rows.length > 0);
  const shownIds = visible.flatMap((group) => group.rows.map((row) => row.id));
  const filtering = term.length > 0 || Boolean(area) || onlySelected;

  function setMany(ids: string[], on: boolean) {
    if (readOnly) {
      return;
    }
    const next = new Set(chosen);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    onChange(permissions.filter((permission) => next.has(permission.id)).map((permission) => permission.id));
  }

  function jump(group: Group) {
    document.getElementById(groupId(group))?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const areaCount = (id: string) => {
    const rows = permissions.filter((permission) => !id || permission.area === id);
    return `${rows.filter((row) => chosen.has(row.id)).length}/${rows.length}`;
  };

  return (
    <section className="perm-picker" aria-label="Permissions">
      <div className="perm-head">
        <div>
          <h2>Permissions</h2>
          <p>
            <strong>{chosen.size}</strong> of {permissions.length} selected.{" "}
            {readOnly ? "This role is locked. Its permissions stay as they are." : "Manage covers add, edit and delete. View only lets people look."}
          </p>
        </div>
        {!readOnly ? (
          <div className="perm-bulk">
            <button type="button" className="text-btn" disabled={shownIds.every((id) => chosen.has(id))} onClick={() => setMany(shownIds, true)}>
              {filtering ? "Select shown" : "Select all"}
            </button>
            <button type="button" className="text-btn" disabled={!shownIds.some((id) => chosen.has(id))} onClick={() => setMany(shownIds, false)}>
              {filtering ? "Clear shown" : "Clear all"}
            </button>
          </div>
        ) : null}
      </div>

      <div className="perm-tools">
        <label className="search-field perm-search">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input value={search} placeholder="Search permissions" aria-label="Search permissions" onChange={(event) => setSearch(event.target.value)} />
          {search ? (
            <button type="button" className="perm-search-clear" aria-label="Clear search" onClick={() => setSearch("")}>
              ×
            </button>
          ) : null}
        </label>
        <div className="perm-areas" role="tablist" aria-label="Area">
          {[{ id: "", label: "All" }, ...AREAS].map((item) => (
            <button key={item.id || "all"} type="button" role="tab" aria-selected={area === item.id} className={area === item.id ? "is-active" : undefined} onClick={() => setArea(item.id)}>
              {item.label}
              <span>{areaCount(item.id)}</span>
            </button>
          ))}
        </div>
        <label className="perm-only">
          <input type="checkbox" checked={onlySelected} onChange={(event) => setOnlySelected(event.target.checked)} />
          Selected only
        </label>
      </div>

      <div className="perm-body">
        <nav className="perm-nav" aria-label="Permission groups">
          {visible.map((group) => {
            const all = groups.find((item) => item.key === group.key)!.rows;
            const count = all.filter((row) => chosen.has(row.id)).length;
            return (
              <button key={group.key} type="button" onClick={() => jump(group)}>
                <span>{group.name}</span>
                <span className={count > 0 ? "perm-count has-some" : "perm-count"}>
                  {count}/{all.length}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="perm-groups">
          {visible.length === 0 ? <p className="perm-empty">{onlySelected && !term ? "No permissions selected yet." : "No permissions match that search."}</p> : null}
          {visible.map((group) => {
            const all = groups.find((item) => item.key === group.key)!.rows;
            const ids = all.map((row) => row.id);
            const count = ids.filter((id) => chosen.has(id)).length;
            const areaLabel = AREAS.find((item) => item.id === group.area)?.label;
            return (
              <article key={group.key} id={groupId(group)} className="perm-group">
                <header>
                  <label className="perm-group-title">
                    <GroupCheck
                      checked={count === ids.length}
                      mixed={count > 0 && count < ids.length}
                      disabled={readOnly}
                      label={`Select every ${group.name} permission`}
                      onChange={() => setMany(ids, count < ids.length)}
                    />
                    <span>{group.name}</span>
                  </label>
                  <span className="perm-group-meta">
                    {area ? null : <span>{areaLabel}</span>}
                    <span className={count > 0 ? "perm-count has-some" : "perm-count"}>
                      {count} of {ids.length}
                    </span>
                  </span>
                </header>
                <ul>
                  {group.rows.map((row) => {
                    const kind = kindOf(row.code);
                    return (
                      <li key={row.id}>
                        <label className={chosen.has(row.id) ? "perm-row is-on" : "perm-row"}>
                          <input type="checkbox" checked={chosen.has(row.id)} disabled={readOnly} onChange={() => setMany([row.id], !chosen.has(row.id))} />
                          <span className="perm-name">{row.name}</span>
                          <span className={`perm-kind kind-${kind}`}>{KIND_LABELS[kind] ?? "Action"}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

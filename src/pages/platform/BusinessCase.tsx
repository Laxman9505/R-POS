import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "../../components/form-items";
import { PageHeading, Panel, ScreenLoader, StatusBadge, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { useSwitchBusiness } from "../../hooks/useSwitchBusiness";
import { getPlatformBusiness, type PlatformBusiness } from "../../services/platformApi";
import { ReactivateDialog, SuspendSheet } from "./bits";
import { AuditTable } from "./AuditTable";
import { countText, dateText, statusPill, TAB_PATH, whenText } from "./model";

export default function BusinessCase() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { switchTo, switching } = useSwitchBusiness();
  const [business, setBusiness] = useState<PlatformBusiness | null>(null);
  const [suspending, setSuspending] = useState(false);
  const [reactivating, setReactivating] = useState(false);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    getPlatformBusiness(id)
      .then((result) => live && setBusiness(result))
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(TAB_PATH.businesses);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  if (!business) {
    return <ScreenLoader label="Loading business" />;
  }

  const record = business;
  const active = record.status === "active";

  return (
    <>
      <PageHeading
        backTo={TAB_PATH.businesses}
        backLabel="Platform"
        title={record.name}
        context={record.statusLabel}
        action={
          <div className="platform-actions">
            <Button variant="primary" loading={switching === record.id} onClick={() => switchTo(record.id)}>
              Open business
            </Button>
            <Button variant="secondary" onClick={() => navigate(`/platform/activity?businessId=${record.id}&business=${encodeURIComponent(record.name)}`)}>
              View activity
            </Button>
            {active ? (
              <Button variant="secondary" onClick={() => setSuspending(true)}>
                Suspend
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => setReactivating(true)}>
                Reactivate
              </Button>
            )}
          </div>
        }
      />
      <div className="doc-case">
        {!active ? (
          <p className="notice-row is-bad">
            {`Suspended ${whenText(record.statusChangedAt)}${record.statusChangedByName ? ` by ${record.statusChangedByName}` : ""}. Its staff cannot sign in.${record.statusReason ? ` Reason: ${record.statusReason}` : ""}`}
          </p>
        ) : null}
        <Panel title="Business" action={<span className={statusPill(record.status)}>{record.statusLabel}</span>}>
          <dl className="detail-list">
            <dt>Trading name</dt>
            <dd>{record.tradingName || "—"}</dd>
            <dt>Owner</dt>
            <dd>
              {record.ownerName}
              <span className="cell-sub">{record.ownerEmail}</span>
            </dd>
            <dt>Business number</dt>
            <dd>{record.businessNumber}</dd>
            <dt>Phone</dt>
            <dd>{record.phone}</dd>
            <dt>Industry</dt>
            <dd>{record.industryName}</dd>
            <dt>Country</dt>
            <dd>{record.countryName}</dd>
            <dt>Joined</dt>
            <dd>{dateText(record.createdAt)}</dd>
            <dt>Size</dt>
            <dd>{[countText(record.locationCount, "active store", "active stores"), `${record.staffCount} active staff`, countText(record.productCount, "product", "products")].join(" · ")}</dd>
          </dl>
        </Panel>
        <Panel title="Stores">
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Store</th>
                  <th>Where</th>
                  <th>Active</th>
                </tr>
              </thead>
              <tbody>
                {record.locations.length === 0 ? (
                  <tr>
                    <td className="empty-cell" colSpan={3}>
                      No stores yet.
                    </td>
                  </tr>
                ) : (
                  record.locations.map((location) => (
                    <tr key={location.id}>
                      <td>
                        {location.name}
                        {location.isPrimary ? <span className="cell-sub">Primary store</span> : null}
                      </td>
                      <td>{[location.suburb, location.state].filter(Boolean).join(", ")}</td>
                      <td>
                        <StatusBadge active={location.isActive} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Staff">
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Stores</th>
                  <th>Active</th>
                </tr>
              </thead>
              <tbody>
                {record.staff.length === 0 ? (
                  <tr>
                    <td className="empty-cell" colSpan={4}>
                      No staff yet.
                    </td>
                  </tr>
                ) : (
                  record.staff.map((person) => (
                    <tr key={person.userId}>
                      <td>
                        {person.name}
                        <span className="cell-sub">{person.email}</span>
                      </td>
                      <td>{person.isOwner ? `${person.roleName} · Owner` : person.roleName}</td>
                      <td>{person.allLocations ? "All" : "Selected"}</td>
                      <td>
                        <StatusBadge active={person.isActive} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="History" note="What superadmins did to this business, newest first.">
          <AuditTable rows={record.audit} empty="Nothing recorded yet." />
        </Panel>
      </div>
      <SuspendSheet
        business={suspending ? record : null}
        onClose={() => setSuspending(false)}
        onDone={(next) => {
          setBusiness(next);
          setSuspending(false);
        }}
      />
      <ReactivateDialog
        business={reactivating ? record : null}
        onClose={() => setReactivating(false)}
        onDone={(next) => {
          setBusiness(next);
          setReactivating(false);
        }}
      />
    </>
  );
}

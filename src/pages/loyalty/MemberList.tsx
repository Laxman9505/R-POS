import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CustomerSearch } from "../../components/catalogue/CustomerSearch";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, SelectField, TextField } from "../../components/form-items";
import { Sheet, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import type { LoyaltyFormData } from "../../services/formDataApi";
import { enrolLoyaltyMember, listLoyaltyMembers } from "../../services/loyaltyApi";
import type { ListFilter } from "../../services/listApi";
import { moneyText } from "../inventory/model";
import { MEMBERS, pointsText, stampText } from "./model";

export function MemberList({ data }: { data: LoyaltyFormData }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState("");
  const [tierId, setTierId] = useState("");
  const [enrolling, setEnrolling] = useState(false);
  const load = useCallback((filter: ListFilter) => listLoyaltyMembers({ ...filter, status, tierId }), [status, tierId]);
  const list = usePagedList(load);

  return (
    <>
      <ListToolbar
        value={list.search}
        placeholder="Search name, phone, email or member number"
        onChange={list.setSearch}
        action={
          data.canManage ? (
            <Button icon="add" variant="primary" onClick={() => setEnrolling(true)}>
              Add member
            </Button>
          ) : null
        }
      />
      <div className="filter-row">
        <SelectField
          label="Status"
          value={status}
          options={[
            { value: "", label: "Members" },
            { value: "left", label: "Left the program" },
            { value: "all", label: "Everyone" },
          ]}
          onChange={(value) => {
            setStatus(value);
            list.setPage(1);
          }}
        />
        <SelectField
          label="Starting tier"
          value={tierId}
          options={[{ value: "", label: "Any tier" }, ...data.tiers.map((tier) => ({ value: tier.id ?? "", label: tier.name }))]}
          onChange={(value) => {
            setTierId(value);
            list.setPage(1);
          }}
        />
      </div>
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Number</th>
                <th>Tier</th>
                <th>Points</th>
                <th>Eligible spend</th>
                <th>Last activity</th>
              </tr>
            </thead>
            <tbody>
              {list.result.data.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={6}>
                    {!list.ready ? "Loading members" : list.search || status || tierId ? "No members match. Change the filters." : "No members yet. Add your first member."}
                  </td>
                </tr>
              ) : (
                list.result.data.map((member) => (
                  <tr key={member.id} className="row-link" onClick={() => navigate(`${MEMBERS}/${member.id}`)}>
                    <td>
                      <span className="cell-strong">{member.customerName}</span>
                      {member.contact ? <span className="cell-sub">{member.contact}</span> : null}
                    </td>
                    <td>
                      {member.memberNumber}
                      {member.status === "left" ? <span className="cell-sub">Left the program</span> : null}
                    </td>
                    <td>{member.tierName ?? "—"}</td>
                    <td className="cell-strong">{pointsText(member.points)}</td>
                    <td>{moneyText(member.lifetimeSpend)}</td>
                    <td>{member.lastActivityAt ? stampText(member.lastActivityAt) : stampText(member.joinedAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination list={list} />
      </div>
      <EnrolSheet
        data={data}
        open={enrolling}
        onClose={() => setEnrolling(false)}
        onDone={(id) => {
          setEnrolling(false);
          navigate(`${MEMBERS}/${id}`);
        }}
      />
    </>
  );
}

function EnrolSheet({ data, open, onClose, onDone }: { data: LoyaltyFormData; open: boolean; onClose: () => void; onDone: (id: string) => void }) {
  const toast = useToast();
  const [customer, setCustomer] = useState<{ id: string; name: string } | null>(null);
  const [tierId, setTierId] = useState("");
  const [points, setPoints] = useState(String(data.settings.joiningPoints));
  const [locationId, setLocationId] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!customer) {
      toast.error("Choose the customer to enrol.");
      return;
    }
    if (!(Number(points) >= 0)) {
      toast.error("Joining points must be zero or more.");
      return;
    }
    setBusy(true);
    try {
      const member = await enrolLoyaltyMember({ customerId: customer.id, tierId: tierId || null, joiningPoints: Number(points), preferredLocationId: locationId || null });
      toast.success(`${member.customerName} joined as ${member.memberNumber}.`);
      setCustomer(null);
      onDone(member.id);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      title="Add loyalty member"
      description="Use the customer's record across the till, online, rewards and their member card."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" loading={busy} onClick={save}>
            Add member
          </Button>
        </>
      }
    >
      <div className="form">
        {customer ? (
          <p className="calc-line">
            {customer.name}{" "}
            <button type="button" className="text-btn" onClick={() => setCustomer(null)}>
              Change
            </button>
          </p>
        ) : (
          <CustomerSearch label="Customer" onPick={(hit) => setCustomer({ id: hit.id, name: hit.displayName })} />
        )}
        <p className="calc-line">New customer? Add them in Customers first.</p>
        <div className="form-row">
          <SelectField
            label="Starting tier"
            value={tierId}
            options={[{ value: "", label: "From their spend" }, ...data.tiers.map((tier) => ({ value: tier.id ?? "", label: tier.name }))]}
            onChange={setTierId}
          />
          <TextField label="Joining points" type="number" inputMode="numeric" value={points} onChange={setPoints} />
        </div>
        <SelectField
          label="Preferred store"
          value={locationId}
          options={[{ value: "", label: "All stores" }, ...data.locations.map((location) => ({ value: location.id, label: location.name }))]}
          onChange={setLocationId}
        />
      </div>
    </Sheet>
  );
}

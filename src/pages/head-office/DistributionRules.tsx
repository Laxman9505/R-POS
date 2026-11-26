import { useEffect, useState } from "react";
import { Button, SelectField, Switch } from "../../components/form-items";
import type { DistributionSettings, DistributionTypeRule, OwnerKind } from "../../services/distributionApi";
import type { DistributionContext } from "./DistributionTab";
import { DATA_TYPES, OWNER_KINDS, plural } from "./distribution";

const OWNER_FIELD: Record<OwnerKind, "sendToHeadOffice" | "sendToTrading" | "sendToFranchise"> = {
  head_office: "sendToHeadOffice",
  trading: "sendToTrading",
  franchise: "sendToFranchise",
};

export function DistributionRulesPane({ context }: { context: DistributionContext }) {
  const [draft, setDraft] = useState<DistributionSettings>(context.settings);
  useEffect(() => setDraft(context.settings), [context.settings]);

  const ownerCount = (kind: OwnerKind) => context.formData.locations.filter((location) => location.ownerKind === kind).length;
  const edited = JSON.stringify(draft) !== JSON.stringify(context.settings);

  function setRule(dataType: string, patch: Partial<DistributionTypeRule>) {
    setDraft({
      ...draft,
      types: draft.types.map((rule) => (rule.dataType === dataType ? { ...rule, ...patch } : rule)),
    });
  }

  return (
    <div className="dist-rules">
      <section className="dist-rule">
        <div className="dist-rule-head">
          <p className="form-section">Delivery</p>
        </div>
        <div className="form-row">
          <SelectField
            label="When changes are sent"
            tip="Automatic suits most businesses. Manual lets you check a batch of changes first, then press Send changes."
            value={draft.mode}
            options={context.formData.modes}
            onChange={(mode) => setDraft({ ...draft, mode })}
          />
        </div>
        <Switch
          label="Send to new locations straight away"
          hint={
            draft.sendToNewLocations
              ? "A new location receives everything its owner is allowed as soon as it is added."
              : "A new location starts paused. Turn it on in the Locations tab when it is ready."
          }
          checked={draft.sendToNewLocations}
          onChange={(sendToNewLocations) => setDraft({ ...draft, sendToNewLocations })}
        />
      </section>

      {DATA_TYPES.map((type) => {
        const rule = draft.types.find((entry) => entry.dataType === type.id);
        if (!rule) {
          return null;
        }
        return (
          <section className="dist-rule" key={type.id}>
            <div className="dist-rule-head">
              <Switch
                label={type.label}
                hint={
                  rule.isEnabled
                    ? `Head office ${type.label.toLowerCase()} are sent to the owners turned on below.`
                    : `No location receives head office ${type.label.toLowerCase()}. Locations keep what they already have.`
                }
                checked={rule.isEnabled}
                onChange={(isEnabled) => setRule(type.id, { isEnabled })}
              />
            </div>
            {rule.isEnabled ? (
              <div className="dist-owners">
                {OWNER_KINDS.map((kind) => (
                  <Switch
                    key={kind.id}
                    label={kind.label}
                    hint={`${kind.note} · ${plural(ownerCount(kind.id), "location", "locations")}`}
                    checked={rule[OWNER_FIELD[kind.id]]}
                    onChange={(on) => setRule(type.id, { [OWNER_FIELD[kind.id]]: on })}
                  />
                ))}
              </div>
            ) : null}
          </section>
        );
      })}

      <p className="calc-line">
        Rules are the top level. A location can turn a kind of data off for itself on the Locations tab, and each category, brand or supplier can be limited to some locations on
        the Items tab, but nothing can send data that Rules turn off. Products follow their own Locations tab.
        {context.settings.updatedAt
          ? ` Last changed ${new Date(context.settings.updatedAt).toLocaleString()}${context.settings.updatedByName ? ` by ${context.settings.updatedByName}` : ""}.`
          : ""}
      </p>
      <div className="matrix-save">
        <Button variant="ghost" disabled={!edited || context.busy} onClick={() => setDraft(context.settings)}>
          Discard changes
        </Button>
        <Button variant="primary" loading={context.busy} disabled={!edited} onClick={() => context.saveSettings(draft)}>
          Save rules
        </Button>
      </div>
    </div>
  );
}

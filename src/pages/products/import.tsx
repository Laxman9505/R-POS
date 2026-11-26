import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/form-items";
import { MetricCard, PageHeading, PageLoader, Panel, Tabs, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { readFileBase64 } from "../../helpers/download";
import {
  downloadProductTemplate,
  importProducts,
  previewProductImport,
  type ProductImportFile,
  type ProductImportItem,
  type ProductImportPreview,
  type ProductImportResult,
} from "../../services/productImportApi";
import { moneyText } from "./model";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

const VIEW_TABS = [
  { id: "all", label: "All items" },
  { id: "ready", label: "Ready to import" },
  { id: "skip", label: "Skipped" },
] as const;

const ACTION_LABEL: Record<ProductImportItem["action"], string> = {
  create: "New item",
  update: "Update",
  skip: "Skipped",
};

function actionClass(action: ProductImportItem["action"]) {
  return action === "skip" ? "pill pill-bad" : action === "update" ? "pill pill-warn" : "pill";
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

export default function ProductImport() {
  const navigate = useNavigate();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<ProductImportFile | null>(null);
  const [preview, setPreview] = useState<ProductImportPreview | null>(null);
  const [result, setResult] = useState<ProductImportResult | null>(null);
  const [view, setView] = useState("all");
  const [reading, setReading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [downloading, setDownloading] = useState(false);

  async function template() {
    setDownloading(true);
    try {
      await downloadProductTemplate();
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setDownloading(false);
    }
  }

  async function choose(chosen: File | undefined) {
    if (!chosen) {
      return;
    }
    if (!chosen.name.toLowerCase().endsWith(".xlsx")) {
      toast.error("Choose an Excel (.xlsx) file.");
      return;
    }
    if (chosen.size > MAX_FILE_BYTES) {
      toast.error("The file must be 5MB or smaller.");
      return;
    }
    setReading(true);
    setResult(null);
    try {
      const request = { fileName: chosen.name, fileBase64: await readFileBase64(chosen) };
      const checked = await previewProductImport(request);
      setFile(request);
      setPreview(checked);
      setView("all");
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setReading(false);
    }
  }

  async function runImport() {
    if (!file) {
      return;
    }
    setImporting(true);
    try {
      const done = await importProducts(file);
      setResult(done);
      setPreview(null);
      setFile(null);
      toast.success(`Imported ${plural(done.itemsCreated + done.itemsUpdated, "item", "items")}.`);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setImporting(false);
    }
  }

  function startAgain() {
    setFile(null);
    setPreview(null);
    setResult(null);
    input.current?.click();
  }

  const ready = preview ? preview.itemsToCreate + preview.itemsToUpdate : 0;
  const shownItems = preview
    ? preview.items.filter((item) => (view === "ready" ? item.action !== "skip" : view === "skip" ? item.action === "skip" : true))
    : [];

  return (
    <>
      <PageHeading
        backTo="/products"
        backLabel="Products"
        title="Import products"
        action={
          <>
            <Button icon="download" variant="secondary" loading={downloading} onClick={template}>
              Download template
            </Button>
            {preview ? (
              <Button icon="upload" variant="secondary" disabled={reading || importing} onClick={startAgain}>
                Choose another file
              </Button>
            ) : null}
            {preview ? (
              <Button icon="import" variant="primary" loading={importing} disabled={ready === 0 || preview.fileErrors.length > 0} onClick={runImport}>
                {ready === 0 ? "Nothing to import" : `Import ${plural(ready, "item", "items")}`}
              </Button>
            ) : null}
          </>
        }
      />
      <input
        ref={input}
        hidden
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={(event) => {
          void choose(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      {reading ? (
        <section className="dash-grid">
          <Panel>
            <PageLoader label="Checking the file" />
          </Panel>
        </section>
      ) : null}

      {!reading && !preview && !result ? (
        <section className="dash-grid">
          <Panel title="Upload a product file" note="Nothing is saved until you check the preview and choose Import.">
            <div className="form">
              <p className="calc-line">One row is one SKU. Rows with the same Item code become one item with several variations, such as sizes or colours.</p>
              <p className="calc-line">A matching Item code updates that item. Empty cells keep the current value. Missing categories, brands and options are created.</p>
              <p className="calc-line">Tax classes must already exist. Kits and opening stock are not imported.</p>
              <div className="heading-actions">
                <Button icon="upload" variant="primary" onClick={() => input.current?.click()}>
                  Choose Excel file
                </Button>
              </div>
            </div>
          </Panel>
        </section>
      ) : null}

      {!reading && result ? (
        <>
          <section className="metric-grid">
            <MetricCard label="Items created" value={String(result.itemsCreated)} detail={plural(result.skusCreated, "new SKU", "new SKUs")} />
            <MetricCard label="Items updated" value={String(result.itemsUpdated)} detail={plural(result.skusUpdated, "SKU updated", "SKUs updated")} />
            <MetricCard label="Items skipped" value={String(result.itemsSkipped)} detail="Fix them in the file and import again" />
            <MetricCard label="Status" value="Done" detail="Products are ready to use" />
          </section>
          <section className="dash-grid">
            <Panel
              title="Import finished"
              action={
                <div className="heading-actions">
                  <Button icon="upload" variant="secondary" onClick={startAgain}>
                    Import another file
                  </Button>
                  <Button variant="primary" onClick={() => navigate("/products")}>
                    Back to products
                  </Button>
                </div>
              }
            >
              {result.skippedItems.length === 0 ? (
                <p className="calc-line">Every item in the file was imported.</p>
              ) : (
                <ItemTable items={result.skippedItems} />
              )}
            </Panel>
          </section>
        </>
      ) : null}

      {!reading && preview ? (
        <>
          <section className="metric-grid">
            <MetricCard label="New items" value={String(preview.itemsToCreate)} detail={plural(preview.skusToCreate, "new SKU", "new SKUs")} />
            <MetricCard label="Items to update" value={String(preview.itemsToUpdate)} detail={plural(preview.skusToUpdate, "SKU to update", "SKUs to update")} />
            <MetricCard label="Skipped" value={String(preview.itemsSkipped)} detail="Items with a problem are not imported" />
            <MetricCard label="Rows read" value={String(preview.totalRows)} detail={preview.fileName} />
          </section>
          <section className="dash-grid">
            {preview.fileErrors.length > 0 ? (
              <Panel title="The file cannot be imported">
                {preview.fileErrors.map((message) => (
                  <p className="field-error" key={message}>
                    {message}
                  </p>
                ))}
              </Panel>
            ) : null}
            {preview.categoriesToCreate.length + preview.brandsToCreate.length + preview.optionsToCreate.length > 0 ? (
              <Panel title="Will be created" note="These do not exist yet and are added during the import.">
                <CreatedList label="Categories" values={preview.categoriesToCreate} />
                <CreatedList label="Brands" values={preview.brandsToCreate} />
                <CreatedList label="Options" values={preview.optionsToCreate} />
              </Panel>
            ) : null}
            {preview.items.length > 0 ? (
              <Panel title="Items in the file">
                <Tabs tabs={VIEW_TABS} value={view} onChange={setView} />
                <ItemTable items={shownItems} />
              </Panel>
            ) : null}
          </section>
        </>
      ) : null}
    </>
  );
}

function CreatedList({ label, values }: { label: string; values: string[] }) {
  if (values.length === 0) {
    return null;
  }
  return (
    <>
      <p className="form-subhead">{label}</p>
      <div className="chip-row">
        {values.map((value) => (
          <span className="chip" key={value}>
            {value}
          </span>
        ))}
      </div>
    </>
  );
}

function ItemTable({ items }: { items: ProductImportItem[] }) {
  return (
    <div className="table-wrap">
      <table className="record-table">
        <thead>
          <tr>
            <th>Item code</th>
            <th>Item name</th>
            <th>Result</th>
            <th>SKUs</th>
            <th>Problems</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td className="empty-cell" colSpan={5}>
                No items in this view.
              </td>
            </tr>
          ) : (
            items.map((item, index) => (
              <tr key={`${item.itemCode}-${index}`}>
                <td>{item.itemCode || "—"}</td>
                <td>{item.name || "—"}</td>
                <td>
                  <span className={actionClass(item.action)}>{ACTION_LABEL[item.action]}</span>
                </td>
                <td>
                  {item.skus.map((sku) => (
                    <p className="calc-line" key={sku.rowNumber}>
                      Row {sku.rowNumber} · {sku.sku || "No SKU"}
                      {sku.options ? ` · ${sku.options}` : ""}
                      {sku.priceIncTax != null ? ` · ${moneyText(sku.priceIncTax)}` : ""}
                      {item.action !== "skip" ? ` · ${sku.action === "create" ? "new" : "update"}` : ""}
                    </p>
                  ))}
                </td>
                <td>
                  {item.errors.length === 0
                    ? "—"
                    : item.errors.map((error) => (
                        <p className="field-error" key={`${error.rowNumber}-${error.message}`}>
                          {error.rowNumber ? `Row ${error.rowNumber}: ` : ""}
                          {error.message}
                        </p>
                      ))}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

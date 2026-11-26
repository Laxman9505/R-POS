import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, CheckboxField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, MetricCard, PageHeading, Panel, Sheet, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import type { PurchasingFormData } from "../../services/formDataApi";
import { closePurchaseOrder, runPurchaseOrderAction, sendPurchaseOrder, type PurchaseOrder, type PurchaseOrderAction } from "../../services/purchasingApi";
import { HistoryPanel } from "../../components/catalogue/HistoryPanel";
import { PrintButton, PrintDocument } from "../../components/catalogue/PrintDocument";
import { totalRows, TotalsList } from "./bits";
import { CREDITS, dateText, moneyText, optionLabel, ORDER_STATUS, ORDERS, plural, quantityText, RECEIPT_STATUS, RECEIPTS } from "./model";

type Confirm = { action: PurchaseOrderAction; title: string; message: string; label: string };

const RECEIVABLE = ["approved", "sent", "part_received"];

export function PurchaseOrderCase({ order, data, onChange }: { order: PurchaseOrder; data: PurchasingFormData; onChange: (order: PurchaseOrder) => void }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [sending, setSending] = useState<{ sendEmail: boolean; to: string; message: string } | null>(null);
  const [closing, setClosing] = useState<string | null>(null);

  async function run(work: () => Promise<PurchaseOrder>, done: (result: PurchaseOrder) => string) {
    setBusy(true);
    try {
      const result = await work();
      onChange(result);
      toast.success(done(result));
      return true;
    } catch (error) {
      toast.error(readApiError(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function confirmAction() {
    if (!confirm) {
      return;
    }
    const action = confirm.action;
    if (
      await run(
        () => runPurchaseOrderAction(order.id, action),
        (result) => `${result.number} is ${result.statusLabel.toLowerCase()}.`,
      )
    ) {
      setConfirm(null);
    }
  }

  async function send() {
    if (!sending) {
      return;
    }
    const request = { sendEmail: sending.sendEmail, to: sending.to.trim() || null, message: sending.message.trim() || null };
    if (
      await run(
        () => sendPurchaseOrder(order.id, request),
        (result) => (request.sendEmail ? `${result.number} emailed to ${result.sentTo}.` : `${result.number} marked as sent.`),
      )
    ) {
      setSending(null);
    }
  }

  async function close() {
    if (closing === null) {
      return;
    }
    if (!closing.trim()) {
      toast.error("Enter why the order is being closed.");
      return;
    }
    if (
      await run(
        () => closePurchaseOrder(order.id, closing.trim()),
        (result) => `${result.number} closed.`,
      )
    ) {
      setClosing(null);
    }
  }

  const status = order.status;
  const postedReceipts = order.receipts.filter((receipt) => receipt.status === "posted");
  const draftReceipts = order.receipts.filter((receipt) => receipt.status === "draft");
  const ordered = order.lines.reduce((sum, line) => sum + line.quantity, 0);
  const outstanding = order.lines.reduce((sum, line) => sum + line.outstandingQuantity, 0);
  const canReturn = ["awaiting_approval", "approved", "sent"].includes(status) && order.receipts.length === 0;
  const canCancel = ["awaiting_approval", "approved", "sent"].includes(status) && order.receipts.length === 0;
  const canClose = ["approved", "sent", "part_received", "received"].includes(status);

  const primary =
    status === "awaiting_approval" && order.canApprove && !order.isRequester ? (
      <Button
        variant="primary"
        onClick={() => setConfirm({ action: "approve", title: "Approve this order", message: `Approve ${order.number} for ${moneyText(order.total)}?`, label: "Approve" })}
      >
        Approve
      </Button>
    ) : status === "approved" ? (
      <Button variant="primary" onClick={() => setSending({ sendEmail: Boolean(order.supplierEmail), to: order.supplierEmail || "", message: "" })}>
        Send to supplier
      </Button>
    ) : RECEIVABLE.includes(status) ? (
      <Button variant="primary" onClick={() => navigate(`${RECEIPTS}/new?orderId=${order.id}`)}>
        Receive delivery
      </Button>
    ) : null;

  return (
    <>
      <PageHeading
        backTo={ORDERS}
        backLabel="Purchase orders"
        title={`Purchase order ${order.number}`}
        context={`${order.supplierName} · deliver to ${order.locationName}`}
        action={
          <>
            <PrintButton />
            {status === "awaiting_approval" && order.canApprove ? (
              <Button
                variant="secondary"
                onClick={() =>
                  setConfirm({
                    action: "skip-approval",
                    title: "Skip approval",
                    message: "Approve this order without a second person? The history records that approval was skipped and who did it.",
                    label: "Skip approval",
                  })
                }
              >
                Skip approval
              </Button>
            ) : null}
            {status === "sent" || status === "part_received" ? (
              <Button variant="secondary" onClick={() => setSending({ sendEmail: true, to: order.sentTo || order.supplierEmail || "", message: "" })}>
                Resend
              </Button>
            ) : null}
            {primary}
          </>
        }
      />
      <PrintDocument
        business={data.business}
        title="Purchase order"
        number={order.number}
        status={order.statusLabel}
        parties={[
          { label: "Supplier", lines: [order.supplierName, order.supplierEmail] },
          { label: "Deliver to", lines: [order.locationName, order.deliveryAddress] },
        ]}
        details={[
          ["Order date", dateText(order.orderDate)],
          ["Deliver by", order.expectedDate ? dateText(order.expectedDate) : null],
          ["Delivery", optionLabel(data.deliveryMethods, order.deliveryMethod)],
          ["Payment terms", order.paymentTerms ? optionLabel(data.paymentTerms, order.paymentTerms) : null],
          ["Your reference", order.supplierReference],
          ["Prices", optionLabel(data.taxModes, order.taxMode)],
          ["Raised by", order.requestedByName],
          ["Approved by", order.approvedByName],
        ]}
        columns={[
          { label: "Code" },
          { label: "Barcode" },
          { label: "Item" },
          { label: "Quantity", end: true },
          { label: "Unit cost", end: true },
          { label: "Discount", end: true },
          { label: "Amount", end: true },
        ]}
        rows={order.lines.map((line) => [
          line.supplierSku || line.sku,
          line.barcode || "",
          `${line.productName} · ${line.sku}${line.instructions ? ` · ${line.instructions}` : ""}`,
          `${quantityText(line.quantity)} ${line.unitName}`,
          moneyText(line.unitCost),
          line.discountPercent ? `${quantityText(line.discountPercent)}%` : "",
          moneyText(line.lineTotal),
        ])}
        summary={totalRows(order.totals, data.business.currencyCode)}
        notes={order.instructions ? `Instructions: ${order.instructions}` : null}
        footer={`Please quote ${order.number} on your delivery docket and invoice.`}
      />
      <div className="doc-case">
        <p className="calc-line">
          <span className={ORDER_STATUS[status]}>{order.statusLabel}</span> {statusNote(order)}
        </p>
        <section className="metric-grid">
          <MetricCard label="Order total" value={moneyText(order.total)} detail={`${optionLabel(data.taxModes, order.taxMode)} · ${order.currencyCode}`} />
          <MetricCard label="Ordered" value={plural(order.lines.length, "line", "lines")} detail={`${quantityText(ordered)} units in order units`} />
          <MetricCard label="Still to come" value={quantityText(outstanding)} detail={RECEIVABLE.includes(status) ? "Outstanding on open lines" : "Order is not open"} />
          <MetricCard label="Deliveries" value={String(postedReceipts.length)} detail={draftReceipts.length ? `${draftReceipts.length} waiting for review` : "Posted to stock"} />
        </section>

        <Panel title="Items">
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Supplier SKU</th>
                  <th>Barcode</th>
                  <th>Ordered</th>
                  <th>Received</th>
                  <th>Unit cost</th>
                  <th>Discount</th>
                  <th>Line total</th>
                </tr>
              </thead>
              <tbody>
                {order.lines.map((line) => (
                  <tr key={line.id}>
                    <td>
                      <Link to={`/products/${line.productId}/skus/${line.variantId}`} className="cell-strong">
                        {line.sku}
                      </Link>
                      <span className="cell-sub">
                        {line.productName}
                        {line.instructions ? ` · ${line.instructions}` : ""}
                      </span>
                    </td>
                    <td>{line.supplierSku || "—"}</td>
                    <td>{line.barcode || "—"}</td>
                    <td>
                      {quantityText(line.quantity)} {line.unitName}
                      {line.unitQuantity !== 1 ? <span className="cell-sub">{quantityText(line.quantity * line.unitQuantity)} each</span> : null}
                    </td>
                    <td>
                      {quantityText(line.receivedQuantity)}
                      {line.outstandingQuantity > 0 ? <span className="cell-sub">{quantityText(line.outstandingQuantity)} to come</span> : null}
                    </td>
                    <td>{moneyText(line.unitCost)}</td>
                    <td>{line.discountPercent ? `${quantityText(line.discountPercent)}%` : "—"}</td>
                    <td>{moneyText(line.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TotalsList totals={order.totals} />
        </Panel>

        <Panel
          title="Deliveries and credits"
          action={
            postedReceipts.length > 0 ? (
              <Button variant="secondary" onClick={() => navigate(`${CREDITS}/new?orderId=${order.id}`)}>
                Raise credit note
              </Button>
            ) : null
          }
        >
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Delivery</th>
                  <th>Docket or invoice</th>
                  <th>Status</th>
                  <th>Received</th>
                </tr>
              </thead>
              <tbody>
                {order.receipts.length === 0 ? (
                  <tr>
                    <td className="empty-cell" colSpan={4}>
                      Nothing received yet.
                    </td>
                  </tr>
                ) : (
                  order.receipts.map((receipt) => (
                    <tr key={receipt.id} className="row-link" onClick={() => navigate(`${RECEIPTS}/${receipt.id}`)}>
                      <td className="cell-strong">{receipt.number}</td>
                      <td>{receipt.supplierReference || "—"}</td>
                      <td>
                        <span className={RECEIPT_STATUS[receipt.status as "draft" | "posted"]}>{receipt.status === "draft" ? "Needs review" : "Posted"}</span>
                      </td>
                      <td>{dateText(receipt.receivedAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Order details">
          <dl className="detail-list">
            <dt>Order type</dt>
            <dd>{optionLabel(data.orderTypes, order.orderType)}</dd>
            <dt>Order date</dt>
            <dd>{dateText(order.orderDate)}</dd>
            <dt>Expected delivery</dt>
            <dd>{dateText(order.expectedDate)}</dd>
            <dt>Delivery</dt>
            <dd>
              {optionLabel(data.deliveryMethods, order.deliveryMethod)}
              {order.deliveryAddress ? <span className="cell-sub">{order.deliveryAddress}</span> : null}
            </dd>
            <dt>Payment terms</dt>
            <dd>{order.paymentTerms ? optionLabel(data.paymentTerms, order.paymentTerms) : "—"}</dd>
            {order.purchasingCompanyName ? (
              <>
                <dt>Purchasing company</dt>
                <dd>{order.purchasingCompanyName}</dd>
              </>
            ) : null}
            {order.supplierReference ? (
              <>
                <dt>Supplier reference</dt>
                <dd>{order.supplierReference}</dd>
              </>
            ) : null}
            {order.costCentre ? (
              <>
                <dt>Cost centre</dt>
                <dd>{order.costCentre}</dd>
              </>
            ) : null}
            {order.instructions ? (
              <>
                <dt>Instructions</dt>
                <dd>{order.instructions}</dd>
              </>
            ) : null}
            <dt>Raised by</dt>
            <dd>{order.requestedByName || "—"}</dd>
            <dt>Approval</dt>
            <dd>
              {order.approvedAt
                ? `${order.approvalSkipped ? "Skipped" : "Approved"} ${new Date(order.approvedAt).toLocaleString()}${order.approvedByName ? ` by ${order.approvedByName}` : " automatically"}`
                : "Not yet approved"}
            </dd>
            <dt>Sent</dt>
            <dd>{order.sentAt ? `${new Date(order.sentAt).toLocaleString()}${order.sentTo ? ` to ${order.sentTo}` : " without email"}` : "Not yet sent"}</dd>
            {order.closedAt ? (
              <>
                <dt>{status === "cancelled" ? "Cancelled" : "Closed"}</dt>
                <dd>
                  {new Date(order.closedAt).toLocaleString()}
                  {order.closeReason ? `. ${order.closeReason}` : ""}
                </dd>
              </>
            ) : null}
          </dl>
          {canReturn || canCancel || canClose ? (
            <div className="chip-row">
              {canReturn ? (
                <Button
                  variant="secondary"
                  onClick={() =>
                    setConfirm({
                      action: "return-to-draft",
                      title: "Return to draft",
                      message: "Return this order to draft so it can be changed? It needs approval again afterwards.",
                      label: "Return to draft",
                    })
                  }
                >
                  Return to draft
                </Button>
              ) : null}
              {canClose && status !== "approved" ? (
                <Button variant="secondary" onClick={() => setClosing("")}>
                  Close order
                </Button>
              ) : null}
              {canCancel ? (
                <Button
                  variant="secondary"
                  onClick={() =>
                    setConfirm({
                      action: "cancel",
                      title: "Cancel this order",
                      message: "Cancel this purchase order? Tell the supplier if it was already sent.",
                      label: "Cancel order",
                    })
                  }
                >
                  Cancel order
                </Button>
              ) : null}
            </div>
          ) : null}
        </Panel>

        <HistoryPanel events={order.events} />
      </div>
      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title || ""}
        message={confirm?.message || ""}
        confirmLabel={confirm?.label || ""}
        busy={busy}
        onConfirm={confirmAction}
        onClose={() => setConfirm(null)}
      />
      <Sheet
        open={Boolean(sending)}
        title={`Send ${order.number} to ${order.supplierName}`}
        description="The supplier receives the order as an email with every line, the delivery details and the totals."
        onClose={() => setSending(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSending(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={busy} onClick={send}>
              {sending?.sendEmail ? "Send email" : "Mark as sent"}
            </Button>
          </>
        }
      >
        {sending ? (
          <div className="form">
            <CheckboxField label="Email the order to the supplier" checked={sending.sendEmail} onChange={(sendEmail) => setSending({ ...sending, sendEmail })} />
            {sending.sendEmail ? (
              <>
                <TextField
                  label="Send to"
                  type="email"
                  placeholder="orders@supplier.com"
                  hint="Comes from the supplier's purchase order email, or their contact email."
                  value={sending.to}
                  onChange={(to) => setSending({ ...sending, to })}
                />
                <TextAreaField
                  label="Message"
                  placeholder="Optional note at the top of the email"
                  value={sending.message}
                  maxLength={2000}
                  onChange={(message) => setSending({ ...sending, message })}
                />
              </>
            ) : (
              <p className="calc-line">Use this when the order went through the supplier's portal, by phone or another way.</p>
            )}
          </div>
        ) : null}
      </Sheet>
      <Sheet
        open={closing !== null}
        title={`Close ${order.number}`}
        description="Closing stops any more deliveries against this order. What was received stays in stock."
        onClose={() => setClosing(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setClosing(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={busy} onClick={close}>
              Close order
            </Button>
          </>
        }
      >
        {closing !== null ? (
          <div className="form">
            <TextAreaField label="Reason" placeholder="Supplier cannot supply the rest" value={closing} maxLength={300} onChange={setClosing} />
            {outstanding > 0 ? (
              <p className="calc-line">
                {quantityText(outstanding)} units were not delivered. To claim them, <Link to={`${CREDITS}/new?orderId=${order.id}`}>raise a credit note</Link> if you were invoiced
                for them.
              </p>
            ) : null}
          </div>
        ) : null}
      </Sheet>
    </>
  );
}

function statusNote(order: PurchaseOrder) {
  switch (order.status) {
    case "awaiting_approval":
      return order.canApprove
        ? order.isRequester
          ? "You raised this order, so someone else must approve it. You can skip approval if no one else can."
          : "Check the order and approve it."
        : "Waiting for someone with approval rights.";
    case "approved":
      return "Approved. Send it to the supplier.";
    case "sent":
      return "With the supplier. Receive the delivery when it arrives.";
    case "part_received":
      return "Some items have arrived. Receive the rest, or close the order.";
    case "received":
      return "Everything ordered has been received.";
    case "closed":
      return "No more deliveries are expected.";
    case "cancelled":
      return "This order was cancelled.";
    default:
      return "";
  }
}

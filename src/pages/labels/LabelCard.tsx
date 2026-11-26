import { createPortal } from "react-dom";
import { Barcode } from "../../components/catalogue/Barcode";
import type { BarcodeFormat } from "../../helpers/barcode";
import type { LabelSizeOption } from "../../services/formDataApi";
import type { LabelItem } from "../../services/labelApi";
import { moneyText } from "../inventory/model";
import { dateText } from "./model";

type LabelCardProps = {
  item: LabelItem;
  size: LabelSizeOption;
  format: BarcodeFormat;
  fields: string[];
  weighted: boolean;
};

export function LabelCard({ item, size, format, fields, weighted }: LabelCardProps) {
  const show = (field: string) => fields.includes(field);
  const tiny = size.heightMm <= 12;
  const barcodeFormat: BarcodeFormat = weighted ? "ean13" : format;
  const onSale = show("sale_price") && item.salePriceIncTax != null;
  return (
    <div className={tiny ? "label label-tiny" : "label"} style={{ width: `${size.widthMm}mm`, height: `${size.heightMm}mm` }}>
      <div className="label-text">
        {show("name") ? <b className="label-name">{item.name}</b> : null}
        <span className="label-meta">
          {show("sku") ? item.sku : null}
          {show("plu") && item.plu ? ` · PLU ${item.plu}` : null}
          {weighted && item.grams ? ` · ${(item.grams / 1000).toFixed(3)} kg` : null}
        </span>
        {show("price") || onSale ? (
          onSale ? (
            <span className="label-price">
              <s>{moneyText(item.priceIncTax)}</s> <strong>{moneyText(item.salePriceIncTax!)}</strong>
            </span>
          ) : (
            <strong className="label-price">{moneyText(item.priceIncTax)}</strong>
          )
        ) : null}
        {show("member_price") && item.memberPriceIncTax != null ? <span className="label-meta">Member {moneyText(item.memberPriceIncTax)}</span> : null}
        {show("unit_price") && item.unitPrice ? <span className="label-meta">{item.unitPrice}</span> : null}
        {show("batch") && item.lotCode ? <span className="label-meta">Lot {item.lotCode}</span> : null}
        {show("expiry") && item.expiryDate ? <span className="label-meta">{`${item.dateTypeLabel || "Expiry"} ${dateText(item.expiryDate)}`}</span> : null}
        {show("origin") && item.origin ? <span className="label-meta">Origin {item.origin}</span> : null}
      </div>
      {item.barcode && (show("barcode") || weighted) ? (
        <div className={barcodeFormat === "qr" ? "label-code label-code-qr" : "label-code"}>
          <Barcode format={barcodeFormat} value={item.barcode} text={tiny ? null : item.barcodeText} height={tiny ? 24 : 40} />
        </div>
      ) : null}
    </div>
  );
}

export function LabelSheet({ items, size, format, fields, weighted, copies }: Omit<LabelCardProps, "item"> & { items: LabelItem[]; copies: number }) {
  const sheet = size.columns > 1 || size.rows > 1;
  const labels = items.flatMap((item) => Array.from({ length: item.quantity * copies }, (_, index) => ({ item, key: `${item.variantId}-${item.batchId}-${index}` })));
  const page = sheet ? "@page { size: A4; margin: 10mm 8mm; }" : `@page { size: ${size.widthMm}mm ${size.heightMm}mm; margin: 0; }`;
  return createPortal(
    <section className={sheet ? "print-doc label-print label-print-sheet" : "print-doc label-print"} aria-hidden="true">
      <style>{`@media print { ${page} }`}</style>
      <div className="label-grid" style={sheet ? { gridTemplateColumns: `repeat(${size.columns}, ${size.widthMm}mm)` } : undefined}>
        {labels.map((label) => (
          <LabelCard key={label.key} item={label.item} size={size} format={format} fields={fields} weighted={weighted} />
        ))}
      </div>
    </section>,
    document.body,
  );
}

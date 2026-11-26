import { useMemo } from "react";
import { linearModules, qrModules, type BarcodeFormat } from "../../helpers/barcode";

type BarcodeProps = {
  format: BarcodeFormat;
  value: string;
  text?: string | null;
  height?: number;
};

export function Barcode({ format, value, text, height = 40 }: BarcodeProps) {
  const drawing = useMemo(() => {
    if (format === "qr") {
      return { kind: "qr" as const, rows: qrModules(value) };
    }
    return { kind: "bars" as const, bits: linearModules(format, value) };
  }, [format, value]);

  if (drawing.kind === "qr") {
    const size = drawing.rows.length;
    return (
      <svg className="barcode barcode-qr" viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label={text || value} shapeRendering="crispEdges">
        <rect x={-2} y={-2} width={size + 4} height={size + 4} fill="#fff" />
        {drawing.rows.flatMap((row, y) => row.map((dark, x) => (dark ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#000" /> : null)))}
      </svg>
    );
  }

  if (!drawing.bits) {
    return null;
  }
  const bits = drawing.bits;
  const quiet = 10;
  const width = bits.length + quiet * 2;
  const bars: { x: number; w: number }[] = [];
  for (let index = 0; index < bits.length; index += 1) {
    if (bits[index] === "1") {
      const last = bars[bars.length - 1];
      if (last && last.x + last.w === index + quiet) {
        last.w += 1;
      } else {
        bars.push({ x: index + quiet, w: 1 });
      }
    }
  }
  return (
    <svg className="barcode" viewBox={`0 0 ${width} ${height + (text ? 12 : 0)}`} preserveAspectRatio="none" role="img" aria-label={text || value} shapeRendering="crispEdges">
      <rect x={0} y={0} width={width} height={height + (text ? 12 : 0)} fill="#fff" />
      {bars.map((bar) => (
        <rect key={bar.x} x={bar.x} y={0} width={bar.w} height={height} fill="#000" />
      ))}
      {text ? (
        <text x={width / 2} y={height + 10} textAnchor="middle" fontSize={10} fontFamily="monospace">
          {text}
        </text>
      ) : null}
    </svg>
  );
}

import QRCode from "qrcode";

export type BarcodeFormat = "ean13" | "upca" | "code128" | "qr";

const EAN_L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const EAN_G = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"];
const EAN_R = ["1110010", "1100110", "1101100", "1000010", "1011100", "1001110", "1010000", "1000100", "1001000", "1110100"];
const EAN_PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

const CODE128 =
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232".split(
    " ",
  );
const CODE128_STOP = "2331112";
const START_B = 104;
const START_C = 105;

function ean13Modules(digits: string) {
  const parity = EAN_PARITY[Number(digits[0])];
  let bits = "101";
  for (let index = 1; index <= 6; index += 1) {
    bits += (parity[index - 1] === "L" ? EAN_L : EAN_G)[Number(digits[index])];
  }
  bits += "01010";
  for (let index = 7; index <= 12; index += 1) {
    bits += EAN_R[Number(digits[index])];
  }
  return `${bits}101`;
}

function code128Modules(text: string) {
  const digitsOnly = /^\d+$/.test(text) && text.length % 2 === 0 && text.length >= 4;
  const values: number[] = [];
  if (digitsOnly) {
    values.push(START_C);
    for (let index = 0; index < text.length; index += 2) {
      values.push(Number(text.slice(index, index + 2)));
    }
  } else {
    values.push(START_B);
    for (const character of text) {
      const code = character.charCodeAt(0);
      values.push(code >= 32 && code <= 127 ? code - 32 : 0);
    }
  }
  const check = values.reduce((sum, value, index) => sum + value * (index === 0 ? 1 : index), 0) % 103;
  const widths = [...values, check].map((value) => CODE128[value]).join("") + CODE128_STOP;
  let bits = "";
  [...widths].forEach((width, index) => {
    bits += (index % 2 === 0 ? "1" : "0").repeat(Number(width));
  });
  return bits;
}

export function linearModules(format: Exclude<BarcodeFormat, "qr">, value: string) {
  if (format === "ean13") {
    return /^\d{13}$/.test(value) ? ean13Modules(value) : null;
  }
  if (format === "upca") {
    return /^\d{12}$/.test(value) ? ean13Modules(`0${value}`) : null;
  }
  return value ? code128Modules(value) : null;
}

export function qrModules(value: string) {
  const code = QRCode.create(value, { errorCorrectionLevel: "M" });
  const size = code.modules.size;
  const rows: boolean[][] = [];
  for (let row = 0; row < size; row += 1) {
    rows.push(Array.from({ length: size }, (_, column) => Boolean(code.modules.get(row, column))));
  }
  return rows;
}

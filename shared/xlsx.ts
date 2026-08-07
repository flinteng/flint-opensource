import { CellObject, CellStyle } from 'xlsx-js-style';

export enum CellColor {
  BLACK = '000000',
  BLUE = '00A4F4',
  GREEN = '00CC00',
  ORANGE = 'FF8800',
  RED = 'FF1717',
}

export interface BuildCellOptions {
  text?: any;
  fontColor?: CellColor;
  fontSize?: number;
  wrap?: true;
  centered?: boolean;
  bottomBorder?: boolean;
  italic?: boolean;
}

// Additional style options described here: https://www.npmjs.com/package/xlsx-js-style
const buildCell = (options: BuildCellOptions) => {
  const { text, fontColor, fontSize, wrap, centered, bottomBorder, italic } =
    options;
  const style: CellStyle = {};
  const cell: CellObject = {
    v: text ?? '',
    t: 's',
    s: style,
  };
  if (fontColor || fontSize || italic) {
    cell.s.font = {
      ...(fontColor && { color: { rgb: fontColor } }),
      ...(fontSize && { sz: fontSize }),
      ...(italic && { italic: true }),
    };
  }
  cell.s.alignment = { vertical: 'top' };
  if (wrap) {
    cell.s.alignment.wrapText = true;
  }
  if (centered) {
    cell.s.alignment.horizontal = 'center';
  }
  if (bottomBorder) {
    cell.s.border = { bottom: { color: { rgb: '000000' } } };
  }
  return cell;
};

export const titleCell = (text?) => {
  return buildCell({ text, fontSize: 14 });
};

export const dateCell = (text?) => {
  return buildCell({ text });
};

export const leftHeading = (text?) => {
  return buildCell({ text, wrap: true, bottomBorder: true, fontSize: 12 });
};

export const centerHeading = (text?) => {
  return buildCell({
    text,
    wrap: true,
    centered: true,
    bottomBorder: true,
    fontSize: 12,
  });
};

export const leftCell = (text?) => {
  return buildCell({ text, wrap: true });
};

export const centerCell = (text?) => {
  return buildCell({ text, wrap: true, centered: true });
};

export const rateCell = (rate?: number) => {
  rate = rate ?? 0;
  const fontColor =
    rate >= 75
      ? CellColor.GREEN
      : rate >= 50
      ? CellColor.ORANGE
      : CellColor.RED;
  const text = rate + '%';
  return buildCell({ text, fontColor, centered: true });
};

export const percentCell = (percent?: number) => {
  percent = percent ?? 0;
  const text = percent + '%';
  return buildCell({ text, centered: true });
};

export const italicCell = (text?) => {
  return buildCell({ text, wrap: true, italic: true });
};

export const italicBlueCell = (text?) => {
  return buildCell({ text, wrap: true, italic: true, fontColor: CellColor.BLUE });
};

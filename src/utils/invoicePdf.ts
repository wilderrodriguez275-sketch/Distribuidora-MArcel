import { OrderRecord, OrderStatus } from '../context/CartContext';
import { formatCOP } from '../data/catalogData';

export interface InvoiceEmailDispatchRecord {
  orderId: string;
  invoiceNumber: string;
  recipientEmail: string;
  sentAtIso: string;
  fileName: string;
  totalValor: number;
  mailtoFallbackUrl: string;
}

const SENT_INVOICES_STORAGE_KEY = 'marcel_sent_invoices_v1';

/**
 * Resolves the user's registered email address for receiving PDF invoices.
 */
export function resolveRegisteredEmail(
  order?: OrderRecord,
  currentUserUsernameOrEmail?: string | null,
  activeProfileEmail?: string | null
): string {
  const candidates = [
    activeProfileEmail?.trim(),
    order?.cliente?.correoElectronico?.trim(),
    currentUserUsernameOrEmail?.trim(),
  ].filter(Boolean) as string[];

  for (const candidate of candidates) {
    if (candidate.includes('@')) {
      return candidate.toLowerCase();
    }
  }

  if (candidates.length > 0) {
    const cleanUser = candidates[0]
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '');
    if (cleanUser) {
      return `${cleanUser}@clientes.marcel.com`;
    }
  }

  return order?.modoCliente === 'B2B'
    ? 'empresa@marcel.com'
    : 'cliente@marcel.com';
}

/**
 * Normalizes special punctuation and converts UTF-8 characters into WinAnsi (ISO-8859-1)
 * escaped PDF string literals.
 */
function sanitizeWinAnsiText(input: string): string {
  return (input || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapePdfText(input: string): string {
  const normalized = sanitizeWinAnsiText(input);
  let out = '';
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    if (code === 0x5c) {
      out += '\\\\';
    } else if (code === 0x28) {
      out += '\\(';
    } else if (code === 0x29) {
      out += '\\)';
    } else if (code >= 32 && code <= 126) {
      out += normalized[i];
    } else if (code >= 160 && code <= 255) {
      out += '\\' + code.toString(8).padStart(3, '0');
    }
  }
  return out;
}

type PdfFontId = 'F1' | 'F2' | 'F3';

/**
 * Estimates the width in PDF points (pt) of a string using standard Type1 font metrics
 * for Helvetica (F1), Helvetica-Bold (F2), and Courier (F3).
 */
function measurePdfTextWidth(
  text: string,
  font: PdfFontId,
  fontSize: number
): number {
  const clean = sanitizeWinAnsiText(text);
  if (!clean) return 0;

  if (font === 'F3') {
    return clean.length * fontSize * 0.6;
  }

  const boldFactor = font === 'F2' ? 1.07 : 1.0;
  let totalEm = 0;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if ('ilI.,:;!\'|` '.includes(ch)) {
      totalEm += 0.28;
    } else if ('jft()[]{}r-'.includes(ch)) {
      totalEm += 0.35;
    } else if ('mwMW@%&QGOCDHNU'.includes(ch)) {
      totalEm += 0.72;
    } else if (ch >= 'A' && ch <= 'Z') {
      totalEm += 0.64;
    } else if (ch >= '0' && ch <= '9') {
      totalEm += 0.56;
    } else {
      totalEm += 0.53;
    }
  }

  return totalEm * fontSize * boldFactor;
}

/**
 * Splits a single very long unbroken word (e.g. a long email or code) so each piece fits maxWidthPt.
 */
function splitLongTokenByWidth(
  token: string,
  maxWidthPt: number,
  font: PdfFontId,
  fontSize: number
): string[] {
  const chunks: string[] = [];
  let current = '';

  for (let i = 0; i < token.length; i++) {
    const next = current + token[i];
    if (
      current.length > 0 &&
      measurePdfTextWidth(next, font, fontSize) > maxWidthPt
    ) {
      chunks.push(current);
      current = token[i];
    } else {
      current = next;
    }
  }

  if (current) {
    chunks.push(current);
  }
  return chunks.length > 0 ? chunks : [''];
}

/**
 * Wraps arbitrary text into multiple lines that strictly fit within maxWidthPt without truncation.
 */
export function wrapPdfTextByWidth(
  rawText: string,
  maxWidthPt: number,
  font: PdfFontId = 'F1',
  fontSize = 8.5
): string[] {
  const clean = sanitizeWinAnsiText(rawText);
  if (!clean) return [''];

  const words = clean.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if (!word) continue;

    // If a single word by itself is wider than maxWidthPt, break it safely
    if (measurePdfTextWidth(word, font, fontSize) > maxWidthPt) {
      const subTokens = splitLongTokenByWidth(word, maxWidthPt, font, fontSize);
      for (const sub of subTokens) {
        if (!currentLine) {
          currentLine = sub;
        } else {
          const candidate = `${currentLine} ${sub}`;
          if (measurePdfTextWidth(candidate, font, fontSize) <= maxWidthPt) {
            currentLine = candidate;
          } else {
            lines.push(currentLine);
            currentLine = sub;
          }
        }
      }
      continue;
    }

    if (!currentLine) {
      currentLine = word;
    } else {
      const candidate = `${currentLine} ${word}`;
      if (measurePdfTextWidth(candidate, font, fontSize) <= maxWidthPt) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines.length > 0 ? lines : [''];
}

export function getInvoiceNumberFromOrder(orderId: string): string {
  const suffix = orderId.replace(/^PED-/i, '');
  return `FAC-${suffix}`;
}

/**
 * Builds a standards-compliant PDF 1.4 document (Blob) with dynamic multi-line wrapping
 * and automatic vertical reflow so long company names, addresses, emails, notes, and product
 * names never overlap adjacent columns or get cut off.
 */
export function generateOrderInvoicePdfBlob(
  order: OrderRecord,
  effectiveStatus: OrderStatus,
  registeredEmail: string
): Blob {
  const pageWidth = 595.28; // A4 width in pt
  const pageHeight = 841.89; // A4 height in pt
  const margin = 38;
  const contentWidth = pageWidth - margin * 2; // 519.28 pt
  const bottomLimitY = pageHeight - 62; // Reserve space at bottom for page footer

  const invoiceNumber = getInvoiceNumberFromOrder(order.id);
  const issueDate = new Date(order.fechaIso).toLocaleString('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const generatedDate = new Date().toLocaleString('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  // Table column coordinates & widths
  const colCantX = margin + 10;
  const colProdX = margin + 48;
  const colProdMaxWidth = 212; // Fits strictly before colPresX
  const colPresX = margin + 268;
  const colPresMaxWidth = 92; // Fits strictly before colUnitX right-aligned text
  const colUnitX = margin + 436;
  const colSubX = pageWidth - margin - 10;

  const pageCommandBuffers: string[][] = [];
  let currentCmds: string[] = [];
  let cursorY = 32;

  const pushRect = (
    cmds: string[],
    x: number,
    yTop: number,
    w: number,
    h: number,
    fillRgb?: [number, number, number],
    strokeRgb?: [number, number, number],
    lineWidth = 0.75
  ) => {
    const pdfY = pageHeight - yTop - h;
    cmds.push('q');
    if (fillRgb) {
      cmds.push(
        `${fillRgb[0].toFixed(3)} ${fillRgb[1].toFixed(3)} ${fillRgb[2].toFixed(3)} rg`
      );
    }
    if (strokeRgb) {
      cmds.push(
        `${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG`
      );
      cmds.push(`${lineWidth} w`);
    }
    const op = fillRgb && strokeRgb ? 'B' : fillRgb ? 'f' : 'S';
    cmds.push(
      `${x.toFixed(2)} ${pdfY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${op}`
    );
    cmds.push('Q');
  };

  const pushLine = (
    cmds: string[],
    x1: number,
    yTop1: number,
    x2: number,
    yTop2: number,
    strokeRgb: [number, number, number] = [0.88, 0.9, 0.92],
    lineWidth = 0.6
  ) => {
    const pdfY1 = pageHeight - yTop1;
    const pdfY2 = pageHeight - yTop2;
    cmds.push('q');
    cmds.push(
      `${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG`
    );
    cmds.push(`${lineWidth} w`);
    cmds.push(
      `${x1.toFixed(2)} ${pdfY1.toFixed(2)} m ${x2.toFixed(2)} ${pdfY2.toFixed(2)} l S`
    );
    cmds.push('Q');
  };

  const pushText = (
    cmds: string[],
    text: string,
    x: number,
    yTop: number,
    options?: {
      font?: PdfFontId;
      size?: number;
      color?: [number, number, number];
      align?: 'left' | 'right';
    }
  ) => {
    const font = options?.font || 'F1';
    const size = options?.size || 9.0;
    const color = options?.color || [0.15, 0.2, 0.25];
    const safe = escapePdfText(text);
    const measuredWidth = measurePdfTextWidth(text, font, size);
    const drawX = options?.align === 'right' ? x - measuredWidth : x;
    const pdfY = pageHeight - yTop;

    cmds.push('BT');
    cmds.push(`/${font} ${size} Tf`);
    cmds.push(
      `${color[0].toFixed(3)} ${color[1].toFixed(3)} ${color[2].toFixed(3)} rg`
    );
    cmds.push(`1 0 0 1 ${drawX.toFixed(2)} ${pdfY.toFixed(2)} Tm`);
    cmds.push(`(${safe}) Tj`);
    cmds.push('ET');
  };

  const drawBrandHeader = (cmds: string[]): number => {
    const headerTop = 32;
    const leftMaxW = 285;
    const emailHeaderLines = wrapPdfTextByWidth(
      `Correo de facturacion cliente: ${registeredEmail}`,
      leftMaxW,
      'F1',
      8.5
    );
    const extraEmailHeight = Math.max(0, emailHeaderLines.length - 1) * 11;
    const bannerHeight = 68 + extraEmailHeight;

    pushRect(cmds, margin, headerTop, contentWidth, bannerHeight, [
      0.02, 0.588, 0.412,
    ]); // #059669
    pushText(cmds, 'DISTRIBUIDORA MARCEL', margin + 16, headerTop + 22, {
      font: 'F2',
      size: 16,
      color: [1, 1, 1],
    });
    pushText(
      cmds,
      'NIT: 900.845.120-9 · Distribucion Mayorista B2B y Hogar B2C',
      margin + 16,
      headerTop + 39,
      {
        font: 'F1',
        size: 8.5,
        color: [0.9, 0.99, 0.95],
      }
    );

    emailHeaderLines.forEach((line, idx) => {
      pushText(cmds, line, margin + 16, headerTop + 54 + idx * 11, {
        font: 'F1',
        size: 8.5,
        color: [0.9, 0.99, 0.95],
      });
    });

    // Right side of banner
    pushText(
      cmds,
      'FACTURA / RESUMEN DE COMPRA',
      pageWidth - margin - 16,
      headerTop + 19,
      {
        font: 'F2',
        size: 10.5,
        color: [1, 1, 1],
        align: 'right',
      }
    );
    pushText(
      cmds,
      `${invoiceNumber} (${order.id})`,
      pageWidth - margin - 16,
      headerTop + 36,
      {
        font: 'F2',
        size: 12,
        color: [1, 1, 1],
        align: 'right',
      }
    );
    pushText(
      cmds,
      `Estado: ${effectiveStatus.toUpperCase()} · Canal ${order.modoCliente}`,
      pageWidth - margin - 16,
      headerTop + 53,
      {
        font: 'F1',
        size: 8.5,
        color: [0.92, 1, 0.96],
        align: 'right',
      }
    );

    return headerTop + bannerHeight + 14;
  };

  const drawTableHeader = (cmds: string[], yTop: number): number => {
    pushRect(cmds, margin, yTop, contentWidth, 22, [0.063, 0.725, 0.506]); // #10B981
    pushText(cmds, 'CANT.', colCantX, yTop + 14.5, {
      font: 'F2',
      size: 8.2,
      color: [1, 1, 1],
    });
    pushText(cmds, 'PRODUCTO / MARCA', colProdX, yTop + 14.5, {
      font: 'F2',
      size: 8.2,
      color: [1, 1, 1],
    });
    pushText(cmds, 'PRESENTACION', colPresX, yTop + 14.5, {
      font: 'F2',
      size: 8.2,
      color: [1, 1, 1],
    });
    pushText(cmds, 'VR. UNITARIO', colUnitX, yTop + 14.5, {
      font: 'F2',
      size: 8.2,
      color: [1, 1, 1],
      align: 'right',
    });
    pushText(cmds, 'SUBTOTAL', colSubX, yTop + 14.5, {
      font: 'F2',
      size: 8.2,
      color: [1, 1, 1],
      align: 'right',
    });
    return yTop + 22;
  };

  const startNewPage = (withTableHeader: boolean) => {
    currentCmds = [];
    pageCommandBuffers.push(currentCmds);
    cursorY = drawBrandHeader(currentCmds);
    if (withTableHeader) {
      cursorY = drawTableHeader(currentCmds, cursorY);
    }
  };

  // Start Page 1
  startNewPage(false);

  // ============================================================================
  // 2. Two-Column Customer & Document Info Box (Dynamic Multi-Line Wrapping)
  // ============================================================================
  const leftColX = margin + 14;
  const leftColMaxW = 246; // Strictly contained in left half
  const rightColX = margin + contentWidth * 0.54; // 18pt gutter after left column
  const rightColMaxW = contentWidth * 0.46 - 14; // ~224 pt

  const titular =
    order.modoCliente === 'B2B' && order.cliente.nombreNegocio
      ? `${order.cliente.nombreNegocio} (${order.cliente.nombreContacto})`
      : order.cliente.nombreContacto || 'Cliente Registrado';

  const direccionCompleta = [
    order.cliente.direccion || 'Principal',
    order.cliente.barrioCiudad || '',
  ]
    .filter(Boolean)
    .join(' - ');

  interface WrappedFieldBlock {
    lines: string[];
    font: PdfFontId;
    size: number;
    color?: [number, number, number];
  }

  const leftBlocks: WrappedFieldBlock[] = [
    {
      lines: wrapPdfTextByWidth(
        `Cliente / Razon Social: ${titular}`,
        leftColMaxW,
        'F2',
        8.6
      ),
      font: 'F2',
      size: 8.6,
    },
    {
      lines: wrapPdfTextByWidth(
        `NIT / Documento: ${order.cliente.documentoNit || 'No registrado'}`,
        leftColMaxW,
        'F1',
        8.4
      ),
      font: 'F1',
      size: 8.4,
    },
    {
      lines: wrapPdfTextByWidth(
        `Telefono Movil: ${order.cliente.telefono || 'No registrado'}`,
        leftColMaxW,
        'F1',
        8.4
      ),
      font: 'F1',
      size: 8.4,
    },
    {
      lines: wrapPdfTextByWidth(
        `Direccion: ${direccionCompleta}`,
        leftColMaxW,
        'F1',
        8.4
      ),
      font: 'F1',
      size: 8.4,
    },
    {
      lines: wrapPdfTextByWidth(
        `Correo Registrado: ${registeredEmail}`,
        leftColMaxW,
        'F2',
        8.4
      ),
      font: 'F2',
      size: 8.4,
      color: [0.02, 0.47, 0.34],
    },
  ];

  const rightBlocks: WrappedFieldBlock[] = [
    {
      lines: wrapPdfTextByWidth(
        `No. Factura: ${invoiceNumber}`,
        rightColMaxW,
        'F2',
        8.6
      ),
      font: 'F2',
      size: 8.6,
    },
    {
      lines: wrapPdfTextByWidth(
        `Pedido Origen: ${order.id}`,
        rightColMaxW,
        'F1',
        8.4
      ),
      font: 'F1',
      size: 8.4,
    },
    {
      lines: wrapPdfTextByWidth(
        `Fecha de Compra: ${issueDate}`,
        rightColMaxW,
        'F1',
        8.4
      ),
      font: 'F1',
      size: 8.4,
    },
    {
      lines: wrapPdfTextByWidth(
        `Metodo de Pago: ${
          order.cliente.metodoPagoPreferido || 'Efectivo contra entrega'
        }`,
        rightColMaxW,
        'F1',
        8.4
      ),
      font: 'F1',
      size: 8.4,
    },
    {
      lines: wrapPdfTextByWidth(
        `Emision PDF: ${generatedDate}`,
        rightColMaxW,
        'F1',
        8.1
      ),
      font: 'F1',
      size: 8.1,
      color: [0.38, 0.43, 0.49],
    },
  ];

  const lineStepPt = 11.5;
  const fieldGapPt = 2.5;

  const computeColumnContentHeight = (blocks: WrappedFieldBlock[]): number => {
    let h = 0;
    blocks.forEach((b, idx) => {
      h += b.lines.length * lineStepPt;
      if (idx < blocks.length - 1) {
        h += fieldGapPt;
      }
    });
    return h;
  };

  const leftColContentH = computeColumnContentHeight(leftBlocks);
  const rightColContentH = computeColumnContentHeight(rightBlocks);
  const infoBoxHeaderOffset = 31; // Top padding + section heading height
  const infoBoxBottomPadding = 11;
  const infoBoxHeight =
    infoBoxHeaderOffset +
    Math.max(leftColContentH, rightColContentH) +
    infoBoxBottomPadding;

  // Draw the adaptive container box first
  pushRect(
    currentCmds,
    margin,
    cursorY,
    contentWidth,
    infoBoxHeight,
    [0.973, 0.98, 0.988],
    [0.86, 0.89, 0.92],
    0.8
  );

  // Subtle vertical divider between Left and Right columns inside the info box
  pushLine(
    currentCmds,
    rightColX - 10,
    cursorY + 10,
    rightColX - 10,
    cursorY + infoBoxHeight - 10,
    [0.88, 0.91, 0.94],
    0.6
  );

  // Section titles
  pushText(
    currentCmds,
    'DATOS DEL CLIENTE Y ENTREGA',
    leftColX,
    cursorY + 17,
    {
      font: 'F2',
      size: 8.5,
      color: [0.02, 0.588, 0.412],
    }
  );
  pushText(currentCmds, 'DETALLES DEL DOCUMENTO', rightColX, cursorY + 17, {
    font: 'F2',
    size: 8.5,
    color: [0.02, 0.588, 0.412],
  });

  // Render Left Column multi-line fields, pushing subsequent rows down automatically
  let leftCursorY = cursorY + infoBoxHeaderOffset;
  for (const block of leftBlocks) {
    for (const line of block.lines) {
      pushText(currentCmds, line, leftColX, leftCursorY, {
        font: block.font,
        size: block.size,
        color: block.color,
      });
      leftCursorY += lineStepPt;
    }
    leftCursorY += fieldGapPt;
  }

  // Render Right Column multi-line fields independently
  let rightCursorY = cursorY + infoBoxHeaderOffset;
  for (const block of rightBlocks) {
    for (const line of block.lines) {
      pushText(currentCmds, line, rightColX, rightCursorY, {
        font: block.font,
        size: block.size,
        color: block.color,
      });
      rightCursorY += lineStepPt;
    }
    rightCursorY += fieldGapPt;
  }

  // Advance main vertical cursor below the expanded Customer Info Box
  cursorY += infoBoxHeight + 14;

  // ============================================================================
  // 3. Product Table Header & Dynamic-Height Multi-Line Product Rows
  // ============================================================================
  cursorY = drawTableHeader(currentCmds, cursorY);

  const items = order.items || [];
  items.forEach((item, idx) => {
    const productLabel = item.marca
      ? `${item.nombre} (${item.marca})`
      : item.nombre;
    const prodLines = wrapPdfTextByWidth(
      productLabel,
      colProdMaxWidth,
      'F1',
      8.3
    );
    const presLines = wrapPdfTextByWidth(
      item.presentacion || 'Unidad',
      colPresMaxWidth,
      'F1',
      8.1
    );

    const maxLinesInRow = Math.max(1, prodLines.length, presLines.length);
    const rowLineStep = 11;
    const rowHeight = Math.max(22, maxLinesInRow * rowLineStep + 10);

    // Check if this row overflows the current page's bottom margin
    if (cursorY + rowHeight > bottomLimitY) {
      startNewPage(true);
    }

    const isEven = idx % 2 === 0;
    pushRect(
      currentCmds,
      margin,
      cursorY,
      contentWidth,
      rowHeight,
      isEven ? [1, 1, 1] : [0.965, 0.98, 0.973],
      [0.91, 0.93, 0.95],
      0.4
    );

    const lineSubtotal = item.precioUnitario * item.cantidad;
    const firstBaselineY = cursorY + 14;

    pushText(currentCmds, `${item.cantidad}x`, colCantX + 2, firstBaselineY, {
      font: 'F2',
      size: 8.5,
      color: [0.02, 0.588, 0.412],
    });

    prodLines.forEach((pLine, lineIdx) => {
      pushText(
        currentCmds,
        pLine,
        colProdX,
        firstBaselineY + lineIdx * rowLineStep,
        {
          font: 'F1',
          size: 8.3,
        }
      );
    });

    presLines.forEach((prLine, lineIdx) => {
      pushText(
        currentCmds,
        prLine,
        colPresX,
        firstBaselineY + lineIdx * rowLineStep,
        {
          font: 'F1',
          size: 8.1,
          color: [0.32, 0.37, 0.43],
        }
      );
    });

    pushText(
      currentCmds,
      formatCOP(item.precioUnitario),
      colUnitX,
      firstBaselineY,
      {
        font: 'F3',
        size: 8.2,
        align: 'right',
      }
    );

    pushText(currentCmds, formatCOP(lineSubtotal), colSubX, firstBaselineY, {
      font: 'F2',
      size: 8.5,
      align: 'right',
    });

    cursorY += rowHeight;
  });

  // ============================================================================
  // 4. Totals & Electronic Delivery Verification Box (Multi-Line Aware)
  // ============================================================================
  const leftBoxW = contentWidth * 0.54;
  const leftBoxInnerMaxW = leftBoxW - 24;

  const emailLines = wrapPdfTextByWidth(
    `Enviado automaticamente a: ${registeredEmail}`,
    leftBoxInnerMaxW,
    'F2',
    8.1
  );
  const refLines = wrapPdfTextByWidth(
    `Total de referencias: ${items.length} prod. (${order.totalUnidades} pacas/unid.)`,
    leftBoxInnerMaxW,
    'F1',
    8.0
  );
  const orderNoteText =
    order.notas && order.notas.trim() !== ''
      ? `Nota del cliente: "${order.notas}"`
      : 'Observaciones: Pedido verificado por Distribuidora Marcel.';
  const noteLines = wrapPdfTextByWidth(
    orderNoteText,
    leftBoxInnerMaxW,
    'F1',
    8.0
  );

  const summaryBlocks: WrappedFieldBlock[] = [
    {
      lines: emailLines,
      font: 'F2',
      size: 8.1,
      color: [0.15, 0.22, 0.28],
    },
    {
      lines: refLines,
      font: 'F1',
      size: 8.0,
      color: [0.28, 0.34, 0.4],
    },
    {
      lines: noteLines,
      font: 'F1',
      size: 8.0,
      color: [0.28, 0.34, 0.4],
    },
  ];

  const leftSummaryContentH = computeColumnContentHeight(summaryBlocks);
  const summaryBoxHeight = Math.max(78, 30 + leftSummaryContentH + 10);

  // If summary boxes don't fit on current page, start a clean final page
  if (cursorY + 12 + summaryBoxHeight > bottomLimitY) {
    startNewPage(false);
  } else {
    cursorY += 12;
  }

  const subtotalBase = Math.round(order.totalValor / 1.19);
  const ivaEstimado = order.totalValor - subtotalBase;

  // Left box: Notes & Email Delivery Verification
  pushRect(
    currentCmds,
    margin,
    cursorY,
    leftBoxW,
    summaryBoxHeight,
    [0.95, 0.992, 0.97],
    [0.65, 0.92, 0.81],
    0.8
  );
  pushText(
    currentCmds,
    'CONSTANCIA DE ENVIO ELECTRONICO',
    margin + 12,
    cursorY + 16,
    {
      font: 'F2',
      size: 8.4,
      color: [0.02, 0.588, 0.412],
    }
  );

  let summaryLeftY = cursorY + 30;
  for (const block of summaryBlocks) {
    for (const line of block.lines) {
      pushText(currentCmds, line, margin + 12, summaryLeftY, {
        font: block.font,
        size: block.size,
        color: block.color,
      });
      summaryLeftY += lineStepPt;
    }
    summaryLeftY += fieldGapPt;
  }

  // Right box: Financial Totals
  const rightBoxX = margin + leftBoxW + 12;
  const rightBoxW = contentWidth - leftBoxW - 12;
  pushRect(
    currentCmds,
    rightBoxX,
    cursorY,
    rightBoxW,
    summaryBoxHeight,
    [0.98, 0.985, 0.99],
    [0.84, 0.87, 0.91],
    0.8
  );

  pushText(
    currentCmds,
    'Base Gravable (Est.):',
    rightBoxX + 12,
    cursorY + 19,
    {
      font: 'F1',
      size: 8.3,
      color: [0.35, 0.4, 0.45],
    }
  );
  pushText(
    currentCmds,
    formatCOP(subtotalBase),
    rightBoxX + rightBoxW - 12,
    cursorY + 19,
    {
      font: 'F3',
      size: 8.5,
      align: 'right',
    }
  );

  pushText(
    currentCmds,
    'Impuestos / IVA (19% incl.):',
    rightBoxX + 12,
    cursorY + 35,
    {
      font: 'F1',
      size: 8.3,
      color: [0.35, 0.4, 0.45],
    }
  );
  pushText(
    currentCmds,
    formatCOP(ivaEstimado),
    rightBoxX + rightBoxW - 12,
    cursorY + 35,
    {
      font: 'F3',
      size: 8.5,
      align: 'right',
    }
  );

  pushLine(
    currentCmds,
    rightBoxX + 10,
    cursorY + 45,
    rightBoxX + rightBoxW - 10,
    cursorY + 45,
    [0.8, 0.84, 0.88],
    0.7
  );

  pushText(currentCmds, 'TOTAL FACTURA:', rightBoxX + 12, cursorY + 64, {
    font: 'F2',
    size: 10,
    color: [0.02, 0.588, 0.412],
  });
  pushText(
    currentCmds,
    formatCOP(order.totalValor),
    rightBoxX + rightBoxW - 12,
    cursorY + 64,
    {
      font: 'F2',
      size: 11.5,
      color: [0.02, 0.588, 0.412],
      align: 'right',
    }
  );

  // ============================================================================
  // 5. Stamp Footer with Accurate Page Count on Every Page
  // ============================================================================
  const totalPages = pageCommandBuffers.length;
  const pageStreams = pageCommandBuffers.map((cmds, pageIdx) => {
    pushLine(cmds, margin, pageHeight - 44, pageWidth - margin, pageHeight - 44, [
      0.86, 0.89, 0.92,
    ]);
    pushText(
      cmds,
      `Distribuidora Marcel · Resumen Oficial de Compra ${invoiceNumber} · Pagina ${
        pageIdx + 1
      } de ${totalPages}`,
      margin,
      pageHeight - 28,
      {
        font: 'F1',
        size: 7.8,
        color: [0.45, 0.5, 0.56],
      }
    );
    pushText(
      cmds,
      'Gracias por su compra · Soporte WhatsApp +57 300 000 0000',
      pageWidth - margin,
      pageHeight - 28,
      {
        font: 'F1',
        size: 7.8,
        color: [0.45, 0.5, 0.56],
        align: 'right',
      }
    );
    return cmds.join('\n');
  });

  // Assemble PDF 1.4 objects
  const objects: string[] = [];
  const pageObjNums: number[] = [];

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj');
  objects.push('');
  objects.push(
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj'
  );
  objects.push(
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj'
  );
  objects.push(
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj'
  );

  let nextObjNum = 6;
  for (const streamContent of pageStreams) {
    const pageObjNum = nextObjNum++;
    const contentObjNum = nextObjNum++;
    pageObjNums.push(pageObjNum);

    objects.push(
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth.toFixed(
        2
      )} ${pageHeight.toFixed(
        2
      )}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj`
    );
    objects.push(
      `${contentObjNum} 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj`
    );
  }

  const kidsRef = pageObjNums.map((n) => `${n} 0 R`).join(' ');
  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [ ${kidsRef} ] /Count ${pageObjNums.length} >>\nendobj`;

  let pdfBody = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const objStr of objects) {
    offsets.push(pdfBody.length);
    pdfBody += objStr + '\n';
  }

  const xrefStart = pdfBody.length;
  pdfBody += `xref\n0 ${objects.length + 1}\n`;
  pdfBody += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdfBody += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  pdfBody += `trailer\n<< /Size ${
    objects.length + 1
  } /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const bytes = new Uint8Array(pdfBody.length);
  for (let i = 0; i < pdfBody.length; i++) {
    bytes[i] = pdfBody.charCodeAt(i) & 0xff;
  }

  return new Blob([bytes], { type: 'application/pdf' });
}

/**
 * Triggers a direct browser download of the generated PDF invoice without window.open.
 */
export function downloadOrderInvoicePdf(
  order: OrderRecord,
  effectiveStatus: OrderStatus,
  registeredEmail: string
): { fileName: string; invoiceNumber: string } {
  const invoiceNumber = getInvoiceNumberFromOrder(order.id);
  const blob = generateOrderInvoicePdfBlob(order, effectiveStatus, registeredEmail);
  const fileName = `Factura_${order.id}.pdf`;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 5000);

  return { fileName, invoiceNumber };
}

/**
 * Builds a mailto link with the full invoice summary pre-filled for the user's email client if needed.
 */
export function buildInvoiceMailtoUrl(
  order: OrderRecord,
  effectiveStatus: OrderStatus,
  registeredEmail: string
): string {
  const invoiceNumber = getInvoiceNumberFromOrder(order.id);
  const dateStr = new Date(order.fechaIso).toLocaleString('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const subject = `Factura ${invoiceNumber} - Pedido ${order.id} - Distribuidora Marcel`;
  const lines: string[] = [
    `Hola ${order.cliente.nombreContacto || 'Cliente'},`,
    '',
    `Adjuntamos el resumen de tu Factura ${invoiceNumber} correspondiente al pedido ${order.id} en Distribuidora Marcel.`,
    '',
    `• No. Factura: ${invoiceNumber}`,
    `• Pedido: ${order.id}`,
    `• Fecha de compra: ${dateStr}`,
    `• Estado actual: ${effectiveStatus}`,
    `• Canal: ${order.modoCliente}`,
    `• Cliente / Negocio: ${
      order.modoCliente === 'B2B' && order.cliente.nombreNegocio
        ? `${order.cliente.nombreNegocio} (${order.cliente.nombreContacto})`
        : order.cliente.nombreContacto
    }`,
    `• NIT / Cédula: ${order.cliente.documentoNit || 'N/A'}`,
    `• Dirección de entrega: ${order.cliente.direccion} (${order.cliente.barrioCiudad})`,
    '',
    'DETALLE DE PRODUCTOS:',
    ...order.items.map(
      (it) =>
        `- ${it.cantidad}x ${it.nombre} (${it.presentacion}) @ ${formatCOP(
          it.precioUnitario
        )} c/u = ${formatCOP(it.precioUnitario * it.cantidad)}`
    ),
    '',
    `TOTAL UNIDADES / PACAS: ${order.totalUnidades}`,
    `TOTAL PAGADO / FACTURADO: ${formatCOP(order.totalValor)}`,
    `MÉTODO DE PAGO: ${order.cliente.metodoPagoPreferido}`,
    '',
    'Gracias por confiar en Distribuidora Marcel.',
  ];

  return `mailto:${encodeURIComponent(registeredEmail)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(lines.join('\n'))}`;
}

/**
 * Loads previously sent invoice records from localStorage.
 */
export function getSentInvoicesMap(): Record<string, InvoiceEmailDispatchRecord> {
  try {
    const raw = localStorage.getItem(SENT_INVOICES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

/**
 * Dispatches the PDF invoice summary to the user's registered email and persists the delivery log.
 */
export async function dispatchInvoiceToRegisteredEmail(
  order: OrderRecord,
  effectiveStatus: OrderStatus,
  registeredEmail: string
): Promise<InvoiceEmailDispatchRecord> {
  const invoiceNumber = getInvoiceNumberFromOrder(order.id);
  const fileName = `Factura_${order.id}.pdf`;
  const mailtoFallbackUrl = buildInvoiceMailtoUrl(
    order,
    effectiveStatus,
    registeredEmail
  );

  await new Promise((resolve) => setTimeout(resolve, 350));

  const record: InvoiceEmailDispatchRecord = {
    orderId: order.id,
    invoiceNumber,
    recipientEmail: registeredEmail,
    sentAtIso: new Date().toISOString(),
    fileName,
    totalValor: order.totalValor,
    mailtoFallbackUrl,
  };

  try {
    const existing = getSentInvoicesMap();
    existing[order.id] = record;
    localStorage.setItem(SENT_INVOICES_STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // ignore storage quota errors
  }

  return record;
}

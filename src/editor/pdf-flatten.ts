// Flatten PDF (runs in the doc worker): draw every visible form field, annotation and signature
// appearance into the page content, then remove the annotations and the form, so nothing stays editable.
// Links are kept (they aren't editable and still work). Takes the pdf-lib module so it stays lazy-loaded.
import type * as PdfLib from "pdf-lib";

export type FlattenResult = {
  bytes: Uint8Array;
  /** Form fields in the PDF (text boxes, checkboxes, dropdowns, signature fields…). */
  fields: number;
  /** Signature fields among them (digital or drawn). */
  sigFields: number;
  /** Widgets and annotations drawn into the pages. */
  drawn: number;
  /** Annotations removed without anything to draw (no visual appearance, hidden, popups). */
  dropped: number;
  /** Links left in place. */
  links: number;
  /** The form is an XFA form (its fields live outside the PDF's normal form). */
  xfa: boolean;
};

export async function flattenPdf(P: typeof PdfLib, bytes: Uint8Array): Promise<FlattenResult> {
  const { PDFDocument, PDFName, PDFDict, PDFArray, PDFNumber, PDFRef, PDFStream, PDFBool, pushGraphicsState, popGraphicsState, concatTransformationMatrix, drawObject } = P;
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  if (doc.isEncrypted) throw new Error("This PDF is password-protected");
  const ctx = doc.context;
  const N = (s: string) => PDFName.of(s);
  const acro = doc.catalog.lookup(N("AcroForm"));
  const acroDict = acro instanceof PDFDict ? acro : undefined;
  const xfa = !!acroDict?.get(N("XFA"));

  // Fields that have no picture of their value yet (or the file asks viewers to redraw them):
  // let pdf-lib draw one, field by field, so one odd field can't stop the rest.
  let fields = 0, sigFields = 0;
  if (acroDict) {
    try {
      const form = doc.getForm();
      const all = form.getFields();
      fields = all.length;
      const need = acroDict.lookup(N("NeedAppearances")) === PDFBool.True;
      let font: PdfLib.PDFFont | undefined;
      for (const f of all) {
        if (f instanceof P.PDFSignature) {
          sigFields++;
          continue;
        }
        try {
          const ff = f as unknown as { needsAppearancesUpdate(): boolean; defaultUpdateAppearances(font?: PdfLib.PDFFont): void };
          const isText = f instanceof P.PDFTextField || f instanceof P.PDFDropdown || f instanceof P.PDFOptionList || f instanceof P.PDFButton;
          if (need || ff.needsAppearancesUpdate()) {
            if (isText) font ??= await doc.embedFont(P.StandardFonts.Helvetica);
            ff.defaultUpdateAppearances(isText ? font : undefined);
          }
        } catch {
          /* keep whatever appearance the field already has */
        }
      }
    } catch {
      /* unreadable form: the widgets below are still flattened from their own appearances */
    }
  }

  const num = (o: unknown, d = 0) => (o instanceof PDFNumber ? o.asNumber() : d);
  const nums = (a: unknown) => (a instanceof PDFArray ? a.asArray().map((x) => num(ctx.lookup(x))) : null);
  let drawn = 0, dropped = 0, links = 0;
  for (const page of doc.getPages()) {
    const annots = page.node.Annots();
    if (!annots) continue;
    const keep: (PdfLib.PDFRef | PdfLib.PDFDict)[] = [];
    const ops: PdfLib.PDFOperator[] = [];
    for (let i = 0; i < annots.size(); i++) {
      const raw = annots.get(i);
      const a = ctx.lookup(raw);
      if (!(a instanceof PDFDict)) continue;
      const sub = a.lookup(N("Subtype"));
      if (sub === N("Link")) {
        keep.push(raw as PdfLib.PDFRef);
        links++;
        continue;
      }
      const flags = num(a.lookup(N("F")));
      // Hidden (2) or NoView (32), and popups (the note bubble of a comment): nothing to draw.
      if (flags & 2 || flags & 32 || sub === N("Popup")) {
        dropped++;
        continue;
      }
      const ap = a.lookup(N("AP"));
      let nRaw = ap instanceof PDFDict ? ap.get(N("N")) : undefined;
      const nObj = nRaw ? ctx.lookup(nRaw) : undefined;
      if (nObj instanceof PDFDict && !(nObj instanceof PDFStream)) {
        // On/off states (checkboxes, radio buttons): draw the one the annotation is in.
        const as = a.lookup(N("AS"));
        nRaw = as instanceof PDFName ? nObj.get(as) : undefined;
      }
      const stream = nRaw ? ctx.lookup(nRaw) : undefined;
      const rect = nums(a.lookup(N("Rect")));
      if (!(stream instanceof PDFStream) || !rect || rect.length < 4) {
        dropped++;
        continue;
      }
      const sd = stream.dict;
      if (!sd.has(N("Type"))) sd.set(N("Type"), N("XObject"));
      if (!sd.has(N("Subtype"))) sd.set(N("Subtype"), N("Form"));
      const bbox = nums(sd.lookup(N("BBox"))) ?? [0, 0, 1, 1];
      const m = nums(sd.lookup(N("Matrix"))) ?? [1, 0, 0, 1, 0, 0];
      // PDF 32000 §12.5.5: the appearance's bounding box, after its Matrix, is scaled into the Rect.
      const pts = [[bbox[0], bbox[1]], [bbox[2], bbox[1]], [bbox[0], bbox[3]], [bbox[2], bbox[3]]].map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
      const rx0 = Math.min(rect[0], rect[2]), rx1 = Math.max(rect[0], rect[2]), ry0 = Math.min(rect[1], rect[3]), ry1 = Math.max(rect[1], rect[3]);
      if (bx1 - bx0 <= 0 || by1 - by0 <= 0 || rx1 - rx0 <= 0 || ry1 - ry0 <= 0) {
        dropped++;
        continue;
      }
      const sx = (rx1 - rx0) / (bx1 - bx0), sy = (ry1 - ry0) / (by1 - by0);
      const ref = nRaw instanceof PDFRef ? nRaw : ctx.register(stream);
      const key = page.node.newXObject("Flat", ref);
      ops.push(pushGraphicsState(), concatTransformationMatrix(sx, 0, 0, sy, rx0 - bx0 * sx, ry0 - by0 * sy), drawObject(key), popGraphicsState());
      drawn++;
    }
    if (ops.length) page.pushOperators(...ops);
    if (keep.length) page.node.set(N("Annots"), ctx.obj(keep));
    else page.node.delete(N("Annots"));
  }
  // The form itself goes too, so viewers have no fields left to edit.
  if (acroDict) doc.catalog.delete(N("AcroForm"));
  const out = await doc.save({ useObjectStreams: true, updateFieldAppearances: false });
  return { bytes: out, fields, sigFields, drawn, dropped, links, xfa };
}

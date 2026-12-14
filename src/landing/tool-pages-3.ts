// Tool pages for new tools from the 2026-12-08 research (step 2): Flatten PDF, and making images bigger
// (in KB, in pixels, or with the AI upscaler). Each page has its own angle and copy.
import type { ToolPageConfig } from "./tool-pages";

const EYEBROW = "Free · No sign-up · Files never leave your device";

export const FLATTEN_PDF_ONLINE: ToolPageConfig = {
  path: "/flatten-pdf-online",
  category: "organize",
  blurb: "Lock filled forms, comments and signatures into the page so nothing stays editable.",
  name: "Flatten PDF online",
  title: "Flatten PDF Online — Lock Forms, Comments and Signatures, Free",
  description:
    "Flatten PDF online: turn filled form fields, comments, highlights and drawn signatures into part of the page, so they can't be changed. Free, no sign up, and the PDF never leaves your device.",
  eyebrow: EYEBROW,
  h1: "Flatten PDF Online",
  intro:
    "Flatten PDF online when a filled form, a signed agreement or a marked-up draft has to go out as a final copy. Dotboard draws every form field, comment, highlight, stamp and drawn signature into the page itself and removes the editable layer, so the next person sees exactly what you saw and can't retype your answers. It runs in your browser, so the PDF is never uploaded.",
  panel: { kind: "handoff", tool: "flatten", accept: "pdf", chip: "Flatten PDF", button: "Flatten in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to flatten a PDF",
      steps: [
        "Choose or drop your PDF in the box above.",
        "Select Flatten in Dotboard. The editor opens with your PDF and the Flatten panel next to it.",
        "Select Flatten PDF. A new card named …-flattened.pdf appears beside the original, and its wire label counts the fields and marks that were locked in.",
        "Open the new card to check it, then download it. The original PDF stays on the board, untouched, in case you need to edit it again.",
      ],
    },
    {
      id: "what",
      title: "What gets flattened",
      bullets: [
        "Form fields: text boxes, checkboxes, radio buttons and dropdowns keep the value they show and stop being fields. Empty fields simply disappear as fields.",
        "Comments and markup that have a visible look, such as highlights, underlines, shapes, text boxes and stamps, are drawn into the page. A comment's pop-up note isn't printed on the page; it goes away with the comment.",
        "Signatures: a signature drawn with a pen tool or pasted as a stamp becomes part of the page.",
        "Links keep working, and normal page text stays selectable and searchable.",
      ],
    },
    {
      id: "when",
      title: "When flattening helps",
      paragraphs: [
        "Send a flattened copy whenever the other side should read your answers but not change them: a filled application, a tax or bank form, an invoice with notes, or a contract you signed by drawing your signature. Some upload portals and older printers also show form fields as blank boxes; a flattened PDF has no fields left, so what you see is what they get.",
        "Flatten each form before you merge several filled forms into one file. Fields with the same name in different files can clash when the files are combined, while flattened pages merge like any other pages.",
      ],
    },
    {
      id: "limits",
      title: "Good to know before you flatten",
      bullets: [
        "A digital (certificate) signature keeps its visible stamp, but the signature itself is no longer valid in the new file, because the file has changed. Flatten first, then sign digitally. Dotboard warns you when the PDF has a signature field.",
        "Flattening removes the form layer; it doesn't password-protect the PDF. Someone with a full PDF editor can still edit the page, just as with any other PDF.",
        "Fields or comments marked hidden are removed rather than shown.",
        "If a field was filled by an app that didn't save how the field looks, Dotboard redraws it in a standard Latin font. Text in other scripts, such as Hindi or Bengali, in such a field may not appear, so check the result before you send it.",
        "XFA forms, a kind of form some government agencies build in Adobe LiveCycle, can't be flattened here. Fill them in Adobe Reader and print them to PDF instead.",
      ],
    },
  ],
  faqs: [
    {
      q: "What does it mean to flatten a PDF?",
      a: "Flattening turns interactive parts of a PDF, such as form fields, comments and stamps, into ordinary page content. The values and marks still show, but they can no longer be edited, moved or deleted as fields or annotations.",
    },
    {
      q: "Is it free to flatten a PDF online here?",
      a: "Yes. Flattening in Dotboard is free, with no sign up and no watermark.",
    },
    {
      q: "Is my PDF uploaded to a server?",
      a: "No. The PDF is read and flattened inside your browser, so it never leaves your device.",
    },
    {
      q: "Will my digital signature still be valid after flattening?",
      a: "No. Any change to a digitally signed file breaks the signature, and flattening is a change. The visible signature stays on the page, but validation will fail. Flatten the form first and sign it digitally afterwards.",
    },
    {
      q: "Can someone still edit a flattened PDF?",
      a: "Not the fields: there are none left to type into. A full PDF editor can still change any PDF's page content, so flattening is about locking in answers, not about security.",
    },
    {
      q: "What if my PDF has nothing to flatten?",
      a: "Dotboard tells you the PDF has no form fields, comments or signatures, instead of making an identical copy. A scanned PDF is already flat.",
    },
  ],
  related: ["/merge-pdf", "/combine-pdf-files-free", "/rotate-pdf", "/split-pdf", "/pdf-file-resizer", "/add-watermark-to-pdf"],
};

export const INCREASE_IMAGE_SIZE: ToolPageConfig = {
  path: "/increase-image-size",
  category: "image",
  blurb: "Make an image bigger in KB, in pixels, or with the AI upscaler.",
  name: "Increase image size",
  title: "Increase Image Size — in KB, in Pixels or with AI Upscaling, Free",
  description:
    "Increase image size three ways: a bigger file in KB for forms with a minimum, more pixels with a simple resize, or a sharper 2× or 4× AI upscale. Free, no sign up, and the image stays on your device.",
  eyebrow: EYEBROW,
  h1: "Increase Image Size",
  intro:
    "Increase image size in the way you actually need: a bigger file in KB for a form that rejects small uploads, more pixels from a quick resize, or a 2× or 4× enlargement with the Real-ESRGAN AI upscaler. Pick the kind of bigger below, choose your image, and Dotboard does the rest in your browser. Nothing is uploaded.",
  panel: { kind: "image-increase", minKB: 20, maxKB: 50, options: [10, 20, 50, 100, 200], pixels: true },
  sections: [
    {
      id: "which",
      title: "Three kinds of bigger",
      bullets: [
        "Increase KB: the file gets heavier while the picture stays the same. Dotboard raises JPEG quality first and enlarges the pixels only if that isn't enough, stopping once the file is at least your minimum and under your maximum. Use it when a form says the file is too small.",
        "Resize pixels: 1.5×, 2×, 3× or 4× the width and height with smooth resampling. It's instant and works on large images (up to 10,000 px a side), but edges get softer, because no detail is added.",
        "AI upscale: Real-ESRGAN, an open AI model, enlarges 2× or 4× and redraws edges and textures so they look sharper. It's slower, works on sources up to about 1 megapixel on a computer, and saves a PNG.",
      ],
    },
    {
      id: "how",
      title: "How to increase image size",
      steps: [
        "Choose or drop a JPG, PNG or WebP image in the box above.",
        "Pick Increase KB, Resize pixels or AI upscale, then the size: a KB range, a resize factor, or 2× / 4×.",
        "Select the button. The editor opens with your image and a bigger copy wired to it, showing the new KB and pixel size.",
        "Download the copy. Need both more pixels and more KB? Select the resized copy, open its converter and choose Min size.",
      ],
    },
    {
      id: "honest",
      title: "What a bigger image can and can't do",
      paragraphs: [
        "No method brings back detail the camera never captured. A KB increase and a plain resize keep the same picture, only with more data or more pixels, so they are the safe choice for ID, exam and passport photos. The AI upscaler goes further and invents plausible detail: it often looks much sharper, but small text, faces and patterns can come out subtly different from the original, so check the result before using it anywhere a true likeness matters.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I increase the size of an image in KB?",
      a: "Choose Increase KB, set the smallest size your form accepts and its upper limit, and open the image in Dotboard. It raises the JPEG quality, and the pixel size if needed, until the file lands in that range.",
    },
    {
      q: "Does increasing the size make the image better?",
      a: "Not on its own. A bigger file or more pixels don't add detail. Only the AI upscaler tries to add detail, and what it adds is a well-made guess.",
    },
    {
      q: "Which format do I get?",
      a: "Increase KB saves a JPG, which forms almost always accept. Resize pixels keeps JPG, PNG or WebP as it was. The AI upscaler saves a PNG.",
    },
    {
      q: "How big can the image get?",
      a: "A resize can go up to 10,000 pixels on a side. The KB increase enlarges up to 8,000 pixels on a side. The AI upscaler handles sources of about 1 megapixel on a computer and about 0.4 megapixels on a phone.",
    },
    {
      q: "Is my image uploaded?",
      a: "No. All three methods run in your browser. The AI model is downloaded once, but your image never leaves your device.",
    },
  ],
  related: ["/photo-size-increase-in-kb", "/ai-image-upscaler", "/change-image-size-kb", "/resize-image-in-cm", "/image-resizer-in-kb"],
};

export const PHOTO_SIZE_INCREASE_IN_KB: ToolPageConfig = {
  path: "/photo-size-increase-in-kb",
  category: "image-kb",
  blurb: "Raise a photo to a form's minimum KB, without going over its maximum.",
  name: "Photo size increase in KB",
  title: "Photo Size Increase in KB — Meet a Form's Minimum, Free",
  description:
    "Photo size increase in KB for forms that reject photos that are too small: set the minimum and maximum, and get a JPG that lands in the range. Free, no sign up, done on your device.",
  eyebrow: EYEBROW,
  h1: "Photo Size Increase in KB",
  intro:
    "Photo size increase in KB for application forms that say \"minimum 20 KB\" or \"between 20 KB and 50 KB\" and turn away a photo that's too small. Set the smallest size the form accepts, plus its upper limit if it has one, and Dotboard raises the photo's JPEG quality, then its pixel size if needed, until the file lands inside that range. It all happens on your device.",
  panel: { kind: "image-increase", minKB: 20, maxKB: 50, options: [10, 20, 30, 50, 100], button: "Increase in Dotboard" },
  sections: [
    {
      id: "why",
      title: "Why a form says your photo is too small",
      bullets: [
        "Many exam, job and admission portals set a range rather than just a maximum, for example 20 to 50 KB for a photo and 10 to 20 KB for a signature.",
        "A small crop, a scanned signature, or a photo you already compressed for an earlier form can easily fall under the minimum.",
        "The portal only checks the file's size, and sometimes its pixel size. It can't see quality, so a heavier file of the same photo passes.",
      ],
    },
    {
      id: "how",
      title: "How to increase a photo's size in KB",
      steps: [
        "Choose or drop your photo in the box above.",
        "Under At least, pick the form's minimum (or type it), and under At most, type its maximum if there is one.",
        "Select Increase in Dotboard. The copy's panel shows a tick and the new size when it lands in your range.",
        "Download the JPG. If the range can't be reached, Dotboard says so and shows the closest size instead of pretending.",
      ],
    },
    {
      id: "what-changes",
      title: "What Dotboard changes, in this order",
      steps: [
        "JPEG quality goes up, from 90 towards 100. The photo looks the same or slightly cleaner, and the file gets heavier.",
        "Only if quality 100 is still under the minimum are the width and height enlarged, step by step and in proportion, up to 8,000 px on a side.",
        "It stops at the smallest change that reaches the minimum, so the file stays as close to it, and as far under your maximum, as possible.",
      ],
      bullets: [
        "To pass however a portal counts a kilobyte, the minimum is measured as 1,024 bytes per KB and the maximum as 1,000 bytes per KB.",
        "PNG and WebP photos are saved as JPG, the format almost every form expects.",
        "If the form also fixes the pixel size, set Exact size on the copy's panel in the editor. Then only quality can change, and a very small photo may not reach a high minimum; Dotboard will tell you.",
      ],
    },
  ],
  faqs: [
    {
      q: "How can I increase a photo's size in KB without changing its pixels?",
      a: "Dotboard tries that first by raising JPEG quality, which is often enough for a small minimum. If quality 100 isn't enough, the pixels have to grow, unless you fix the pixel size, in which case Dotboard tells you the closest size it reached.",
    },
    {
      q: "Will the photo look worse after the increase?",
      a: "No. Higher quality removes compression blur rather than adding it, and enlarging keeps the same picture. It won't look sharper than the original either, because no detail is added.",
    },
    {
      q: "My photo is 8 KB and the form wants at least 50 KB. Will that work?",
      a: "Usually, yes. Quality alone rarely adds that much, so Dotboard also enlarges the photo until it passes 50 KB. Check that the new pixel size is allowed if the form also states one.",
    },
    {
      q: "Does 20 KB mean 20,000 or 20,480 bytes?",
      a: "Forms differ, so Dotboard aims for at least 20,480 bytes for a 20 KB minimum and at most 50,000 bytes for a 50 KB maximum. The file passes either way.",
    },
    {
      q: "Is the photo uploaded anywhere?",
      a: "No. The increase runs in your browser, so the photo never leaves your device.",
    },
  ],
  related: ["/increase-image-size", "/photo-resize-for-ssc", "/signature-resize", "/change-image-size-kb", "/image-resizer-in-kb"],
};

export const JOIN_PDF_FILES: ToolPageConfig = {
  path: "/join-pdf-files",
  category: "organize",
  blurb: "Turn separate scans and chapters into one document, page after page, in your order.",
  name: "Join PDF files",
  title: "Join PDF Files — Scans and Chapters into One Document, No Upload",
  description:
    "Join PDF files into a single document in the order you set: scanned pages, chapters or certificates. Runs on your device, free, no sign up, nothing uploaded.",
  eyebrow: EYEBROW,
  h1: "Join PDF Files",
  intro:
    "Join PDF files when one document has ended up in many pieces: a scanner that saves every sheet on its own, a thesis written chapter by chapter, or certificates that a form wants as a single upload. Pick the pieces, and Dotboard stitches them together page after page in the sequence you chose. The joining happens on your phone or computer, so no page is ever sent to a server.",
  panel: { kind: "handoff", tool: "merge", accept: "pdf", multiple: true, minFiles: 2, chip: "Join PDFs", button: "Join in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to join PDF files in order",
      steps: [
        "Lay the pieces out first: put the cover or first scan at the top of your selection and the last chapter at the bottom.",
        "Pick or drop all the PDFs into the box above. The list below it shows the sequence the joined document will follow.",
        "Select Join in Dotboard. The editor opens with each piece as a card and the joined document already built beside them.",
        "Flip through the joined card to confirm page 1 is where it should be, then download it.",
      ],
    },
    {
      id: "scans",
      title: "Joining scanned pages",
      paragraphs: [
        "Many scanners and phone scan apps save one PDF per sheet, often named scan0001, scan0002 and so on. Those numbers already sort correctly, so selecting the whole folder keeps the sheets in their real order. If a sheet came out sideways, rotate it on the board before joining so the finished document reads straight through.",
        "Scans are images, so a joined scan file can get heavy. When a portal has a size cap, open Compress on the joined card and set a target in KB or MB.",
      ],
    },
    {
      id: "chapters",
      title: "Joining chapters into one book or report",
      bullets: [
        "Keep a title page, contents, chapters and appendix as separate PDFs while you edit, then join them only at the end.",
        "Changed one chapter? Swap that card for the new version and join again. The other pieces don't need touching.",
        "Each page is carried over exactly, so headings, links and selectable text inside the chapters keep working.",
      ],
    },
    {
      id: "device",
      title: "Why on-device matters for these files",
      paragraphs: [
        "The documents people join tend to be the personal ones: mark sheets, ID proofs, signed agreements, unpublished manuscripts. Dotboard reads them with your browser and writes the joined file back to your downloads, with no upload step and no copy left on anyone else's machine.",
      ],
    },
  ],
  faqs: [
    { q: "How do I join PDF files in a particular order?", a: "Select them in the order you want, or name them 01, 02, 03 so they sort correctly. The list under the box shows the final sequence before you join." },
    { q: "Can I join scanned pages saved as separate PDFs?", a: "Yes. Pick all the scan files at once and they are joined into one document, one page after another." },
    { q: "Are my files uploaded to join them?", a: "No. Joining runs in your browser, on your own device, so the PDFs never leave it." },
    { q: "Will joining change the text or image quality?", a: "No. Pages are copied across unchanged, so text stays selectable and scans keep their original resolution." },
    { q: "Does it work on a phone?", a: "Yes. Open the page in a mobile browser, choose the PDFs from your files and download the joined document. No app is needed." },
  ],
  related: ["/merge-pdf", "/combine-pdf-files-free", "/rotate-pdf", "/split-pdf", "/reduce-pdf-file-size"],
};

export const ADD_WATERMARK_TO_PDF: ToolPageConfig = {
  path: "/add-watermark-to-pdf",
  category: "organize",
  blurb: "Stamp DRAFT, CONFIDENTIAL or your logo on every page, or only the pages you pick.",
  name: "Add watermark to PDF",
  title: "Add Watermark to PDF — Text or Logo, Free, No Upload",
  description:
    "Add watermark to PDF pages in your browser: type DRAFT or CONFIDENTIAL, or use your logo, then set position, opacity, size, angle and pages. Free, no sign up, and the PDF never leaves your device.",
  eyebrow: EYEBROW,
  h1: "Add Watermark to PDF",
  intro:
    "Add watermark to PDF files before you share a draft, a confidential report or a copy of an ID. Type a word such as DRAFT or SAMPLE, or pick your logo, choose where it sits and how faint it looks, and Dotboard stamps it on every page or only the ones you list. You get a new watermarked PDF, made in your browser without uploading anything.",
  panel: { kind: "handoff", tool: "watermark", accept: "pdf", chip: "Watermark PDF", button: "Add watermark in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to add a watermark to a PDF",
      steps: [
        "Choose or drop your PDF in the box above.",
        "Select Add watermark in Dotboard. The editor opens with your PDF and the Watermark PDF panel beside it.",
        "Pick Text and type your words, or pick Logo / PNG and upload an image. Set the position, size, opacity and rotation.",
        "Select Add watermark. A new card named …-watermarked.pdf appears; open it to check the pages, then download it.",
      ],
    },
    {
      id: "uses",
      title: "Why people watermark a PDF",
      bullets: [
        "Drafts: a large DRAFT across each page stops a work-in-progress contract, thesis chapter or quote from being mistaken for the final version.",
        "Confidential copies: CONFIDENTIAL or INTERNAL ONLY reminds every reader how the file should be handled.",
        "ID and certificate copies: a line such as \"For bank KYC only, 10 Dec 2026\" makes a copy of an Aadhaar, PAN or marksheet harder to reuse for something else.",
        "Branding: a small logo in a corner of a price list, portfolio or e-book shows where it came from when it gets forwarded.",
      ],
    },
    {
      id: "options",
      title: "Text or logo, and where it goes",
      paragraphs: [
        "A text watermark can be any line up to 80 characters, in any colour. A logo can be a PNG, JPG, WebP or SVG; a PNG with a transparent background looks cleanest. If you have already placed the logo on the board, choose it from the list instead of uploading it again.",
        "Place one mark using the 3 × 3 position grid (corners, edges or the centre) with a margin from the edge, or select Tile across page to repeat it in staggered rows over the whole page. Size is a share of the page width, opacity runs from 5% to 100%, and rotation goes from −90° to 90°. The default is a faint diagonal CONFIDENTIAL in the centre: 25% opacity at −45°.",
      ],
    },
    {
      id: "pages",
      title: "Watermark only some pages",
      paragraphs: [
        "Leave the Pages box empty to mark every page. To mark only part of the file, type page numbers and ranges separated by commas, for example 1, 3-5 or 2-end, where end means the last page. Pages you leave out are copied across unmarked, so a cover sheet or an annexure can stay clean.",
      ],
    },
    {
      id: "quality",
      title: "Sharp marks, made on your device",
      bullets: [
        "Latin text is added as real vector text, so it stays crisp at any zoom and when printed, and the page underneath isn't redrawn or re-compressed.",
        "Text in Hindi, Bengali, Tamil, Thai or another script is drawn as a high-resolution transparent image so the letters appear correctly in every PDF viewer.",
        "Positions follow the page as you see it, so bottom right stays bottom right even on pages stored sideways.",
        "The PDF is read and stamped inside your browser tab and the result is saved back to your device. Your original stays on the board untouched.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I add a watermark to a PDF for free?",
      a: "Drop the PDF above and select Add watermark in Dotboard. Type your text or upload a logo, set the position and opacity, then select Add watermark and download the new PDF. It's free, with no sign up.",
    },
    {
      q: "Is my PDF uploaded to a server?",
      a: "No. Dotboard adds the watermark inside your browser, so confidential files and ID copies never leave your device.",
    },
    {
      q: "Can I put my logo on a PDF as a watermark?",
      a: "Yes. Choose Logo / PNG in the Watermark PDF panel and upload a PNG, JPG, WebP or SVG. A transparent PNG blends best, and you can lower the opacity so the text underneath stays readable.",
    },
    {
      q: "Can I watermark only certain pages?",
      a: "Yes. Type the pages in the Pages box, such as 2-4, 7 or 3-end. Leave it empty to watermark every page.",
    },
    {
      q: "Can someone remove the watermark?",
      a: "The mark becomes part of each page, so it can't be switched off in a normal PDF reader. Someone with a full PDF editor could still delete it, so for stronger protection tile the mark across the page and flatten forms first.",
    },
  ],
  related: ["/flatten-pdf-online", "/add-page-numbers-to-pdf", "/merge-pdf", "/rotate-pdf", "/split-pdf", "/compress-pdf-100kb"],
};

export const ADD_PAGE_NUMBERS_TO_PDF: ToolPageConfig = {
  path: "/add-page-numbers-to-pdf",
  category: "organize",
  blurb: "Number every page, or write \"Page 3 of 12\", a title or a date at the top or bottom.",
  name: "Add page numbers to PDF",
  title: "Add Page Numbers to PDF — Page X of Y, Headers and Footers, Free",
  description:
    "Add page numbers to PDF pages in your browser: plain numbers or \"Page X of Y\", left, centre or right, plus an optional header with a title or date. Skip the cover or start later. Free, no sign up, nothing uploaded.",
  eyebrow: EYEBROW,
  h1: "Add Page Numbers to PDF",
  intro:
    "Add page numbers to PDF documents that came out without them: a scanned file, a report joined from several pieces, or a thesis that a college wants numbered before submission. Dotboard writes the number into the footer of each page, as \"Page 4 of 20\" by default, and you can change the wording, move it to a corner, leave the cover blank or put a title and date in the header too. The numbering happens in your browser, so the document stays with you.",
  panel: { kind: "handoff", tool: "headfoot", accept: "pdf", chip: "Page numbers", button: "Add page numbers in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to add page numbers to a PDF",
      steps: [
        "Choose or drop your PDF in the box above.",
        "Select Add page numbers in Dotboard. The editor opens with your PDF and the Header & footer panel already beside it.",
        "The footer's centre box already reads Page {page} of {total}. Keep it, edit the words, or move it to the left or right box. A line under the settings shows exactly what the first numbered page will say.",
        "Select Add header & footer. A new card named …-header-footer.pdf appears with a label such as \"Footer · all 20 pages\"; open it to check, then download it.",
      ],
    },
    {
      id: "format",
      title: "Writing \"Page X of Y\" and other formats",
      paragraphs: [
        "Each row has three boxes, for the left, centre and right of the page, and each box takes up to 120 characters. Two placeholders do the counting: {page} becomes the number of the page it sits on, and {total} becomes how many pages the PDF has. Click a chip under the boxes to insert one where your cursor is, or type it yourself.",
        "So {page} on its own gives a bare 1, 2, 3; Page {page} of {total} gives \"Page 7 of 32\"; and {page} / {total} gives \"7 / 32\". Font size runs from 6 to 24 points, the margin from the page edge from 8 to 72 points, and the colour is a soft grey until you pick another.",
      ],
    },
    {
      id: "start",
      title: "Skip a cover or start numbering on a later page",
      bullets: [
        "Turn on Skip first page (cover) to leave page 1 blank. Numbering then shows from page 2, which reads 2, so the count still matches what a PDF reader shows in its page box.",
        "Set Start page to leave more pages unnumbered, for example 4 when a title page, a declaration and a contents page come first. Pages before it are copied across unchanged.",
        "{total} always counts every page in the file, including the ones you left blank.",
        "Numbering that restarts at 1 after the front matter isn't built in yet. To get it, split the PDF after the front matter, number the main part on its own, then merge the two again.",
      ],
    },
    {
      id: "header",
      title: "Add a title or date in the header",
      paragraphs: [
        "The Header row works just like the footer but sits at the top of each page. Put a short document title in the left box and {date} in the right one, and every page carries something like \"Annual report\" and \"10 Dec 2026\". The date is the day you make the file, written as day, short month and year. You can fill only the header, only the footer, or both in one go.",
        "Hindi, Bengali, Tamil and Thai text works in either row, so a title in your own language prints correctly next to the page number.",
      ],
    },
    {
      id: "scans",
      title: "Numbering scanned documents",
      paragraphs: [
        "A scanned PDF is a stack of page photos with no text layer, yet numbering it works just the same: the numbers are laid on top of each picture, and the scan itself isn't touched. If the scanner left wide white borders, a smaller margin puts the number closer to the edge; if the scan has a dark edge or a stamp in the corner, raise the margin or move the number to the centre so it stays readable.",
        "Pages that were scanned sideways and turned the right way round in the PDF still get their number at the bottom as you read them, not along the side.",
      ],
    },
    {
      id: "sharp",
      title: "Sharp numbers, and nothing leaves your device",
      bullets: [
        "Numbers and Latin text are written as real PDF text, so they look crisp at any zoom and on paper, and the page's own text and images aren't redrawn or compressed again.",
        "Text in other scripts is drawn at roughly 430 dpi, well above print quality, and placed as a transparent layer.",
        "Your PDF is opened, numbered and saved inside the browser tab. No server sees it, and the original stays on the board in case you want a different layout.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I add page numbers to a PDF for free?",
      a: "Drop the PDF above and select Add page numbers in Dotboard. The footer is already set to Page {page} of {total}, so you can select Add header & footer straight away and download the numbered copy. It's free, with no sign up and no watermark.",
    },
    {
      q: "How do I show \"Page 1 of 10\" instead of just the number?",
      a: "Type Page {page} of {total} in any footer or header box. {page} turns into the page's number and {total} into the number of pages in the file.",
    },
    {
      q: "Can I leave the cover page without a number?",
      a: "Yes. Turn on Skip first page (cover). Page 1 stays clean and numbering appears from page 2. To leave more pages blank, set Start page to the first page that should carry a number.",
    },
    {
      q: "Can I add page numbers to a scanned PDF?",
      a: "Yes. The number is placed on top of each scanned page, so it works even when the PDF has no selectable text, and the scan's quality doesn't change.",
    },
    {
      q: "Is my PDF uploaded to add the numbers?",
      a: "No. Dotboard numbers the pages inside your browser, so the document never leaves your phone or computer.",
    },
  ],
  related: ["/add-watermark-to-pdf", "/rotate-pdf", "/merge-pdf", "/split-pdf", "/flatten-pdf-online"],
};

export const REMOVE_PERSON_FROM_PHOTO: ToolPageConfig = {
  path: "/remove-person-from-photo",
  category: "image",
  blurb: "Paint over a passer-by, a photobomber or a stray object and AI fills in the background.",
  name: "Remove person from photo",
  title: "Remove Person From Photo — Free AI Object Remover, No Upload",
  description:
    "Remove person from photo free: paint over a stranger, photobomber or unwanted object and AI fills the gap with the background. Runs on your device, no sign up and no upload.",
  eyebrow: EYEBROW,
  h1: "Remove Person From Photo",
  intro:
    "Remove person from photo shots where someone walked into the frame: a tourist in front of the monument, a cousin pulling faces behind the group, a stranger on an otherwise empty beach. Brush over them in Dotboard and an AI model rebuilds what was behind them from the surrounding scene. The model runs inside your browser, so the picture is never sent anywhere.",
  panel: { kind: "handoff", tool: "erase", accept: "image", chip: "Object Remover", button: "Remove in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to remove a person from a photo",
      steps: [
        "Choose or drop a JPG, PNG or WebP photo in the box above.",
        "Select Remove in Dotboard. The editor opens with your photo and the Object Remover already set up beside it, with the Brush selected.",
        "Paint over the person on the original image. Cover them completely, including their shadow, and go slightly past the outline. Each stroke you finish is filled straight away in the result card.",
        "Missed a bit? Paint over it again. Painted too much? Switch to Eraser or select Undo. When it looks right, download the result card.",
      ],
    },
    {
      id: "uses",
      title: "Photos people clean up",
      bullets: [
        "Holiday and street photos: a passer-by crossing a square, a crowd at the edge of a viewpoint, or someone sitting on the steps you wanted empty.",
        "Photobombers: the person grinning over a shoulder in a group shot, or a stranger who stepped in just as the shutter went.",
        "Product shots: a price sticker, a stray cable, a fingerprint smudge or a hand that crept into the edge of the frame before the picture goes on a shop or marketplace listing.",
        "Property and rental photos: a bin by the gate, a parked bike, a wall socket or the photographer's own reflection in a window.",
      ],
    },
    {
      id: "tips",
      title: "Getting a clean result",
      paragraphs: [
        "The AI guesses the hidden area from what surrounds it, so it does best when the background is simple and repeats: sand, sea, sky, grass, a plain wall, a pavement or a road. A person in front of a patterned fence or a row of windows is harder, because the pattern has to be continued exactly.",
        "Work in smaller pieces for a big subject. Remove a person in two or three strokes rather than one huge one, and each fill can borrow detail from the area the previous one already cleaned. Set the brush Size a little wider than the edge you are covering so no outline is left behind.",
      ],
    },
    {
      id: "limits",
      title: "What it can't do well",
      bullets: [
        "Large holes come out softer. The bigger the painted area, the less real detail there is nearby to copy, so a person filling a third of the frame leaves a smoother, slightly blurred patch.",
        "Only what you paint is removed. An arm, a shadow on the ground or a reflection you didn't cover stays in the picture, so look closely and add a stroke for anything left.",
        "It can't bring back what the camera never saw. Text on a sign or a face hidden behind the person is invented to blend in, not recovered.",
        "Processing uses your device's processor, not the graphics chip, so each stroke takes a few seconds on a laptop and longer on an older phone.",
      ],
    },
    {
      id: "device",
      title: "Runs on your device, after a one-time download",
      paragraphs: [
        "The Object Remover uses MI-GAN, an open inpainting model. The first time you use it, your browser downloads the model file, about 28 MB, and a progress bar shows how far it has got; after that it's kept by the browser, so later visits start much sooner. Your photo isn't part of that download: it is read and edited inside the tab, and only the area around your strokes is passed to the model, then blended back into the full-size image, so the rest of the photo keeps its original resolution.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I remove a person from a photo for free?",
      a: "Drop the photo above and select Remove in Dotboard. Paint over the person with the brush, wait a moment for the fill, then download the result. It's free, with no sign up and no watermark.",
    },
    {
      q: "Is my photo uploaded to remove the person?",
      a: "No. The AI model is downloaded to your browser and runs there, so the photo stays on your phone or computer the whole time.",
    },
    {
      q: "Why is the first removal slow?",
      a: "The first time, your browser downloads the AI model, about 28 MB. Once it's saved, later removals only need a few seconds each, depending on your device.",
    },
    {
      q: "Why does the filled area look blurry?",
      a: "Big areas have less nearby detail to copy, so they come out softer. Remove a large subject in a few smaller strokes, and paint a little past its edges rather than far beyond them.",
    },
    {
      q: "Can I remove objects as well as people?",
      a: "Yes. The same brush removes anything you paint over: a bin, a sign, a wire, a sticker or a small blemish. It works best when the background behind it is fairly plain.",
    },
  ],
  related: ["/remove-image-metadata", "/compress-image", "/resize-image-in-cm", "/ai-image-upscaler", "/jpg-to-png"],
};

// ---------- YouTube thumbnail downloader (2026-12-10). Runs in the browser: i.ytimg.com allows CORS. ----------
export const YOUTUBE_THUMBNAIL_DOWNLOADER: ToolPageConfig = {
  path: "/youtube-thumbnail-downloader",
  category: "image",
  blurb: "Paste a YouTube link and save its thumbnail in HD, SD or smaller sizes.",
  name: "YouTube thumbnail downloader",
  title: "YouTube Thumbnail Downloader — Save HD Thumbnails, Free",
  description:
    "Download any YouTube thumbnail in Max HD 1280×720, SD, HQ or medium size. Paste the link, preview each size, save the JPG. Free, no sign-up, in your browser.",
  eyebrow: "Free · No sign-up · Runs in your browser",
  h1: "YouTube Thumbnail Downloader",
  intro:
    "Paste a YouTube video link to see its thumbnail in every size YouTube publishes, from Max HD 1280×720 down to 320×180, and save the one you need as a JPG. Your browser fetches the images straight from YouTube's image server; nothing passes through us.",
  panel: { kind: "youtube-thumb" },
  sections: [
    {
      id: "how",
      title: "How to download a YouTube thumbnail",
      steps: [
        "Copy the video's link: from the address bar, or Share → Copy link in the YouTube app.",
        "Paste it in the box above. Watch, youtu.be, Shorts, embed and live links all work, and so does the 11-character video ID.",
        "Pick a resolution and select Download. The thumbnail saves as a JPG named after the video ID and its size.",
      ],
    },
    {
      id: "sizes",
      title: "Which size to pick",
      bullets: [
        "Max HD (1280×720): the full-quality 16:9 thumbnail. Best for blog posts, slides and reviews of your own videos.",
        "SD (640×480) and HQ (480×360): 4:3 versions with black bars above and below a 16:9 thumbnail. HQ exists for every video.",
        "Medium (320×180): a small 16:9 version for lists and previews.",
        "Older videos and some uploads have no Max HD version. The tile then says so, and HQ or SD is the largest available.",
      ],
    },
    {
      id: "use",
      title: "Using thumbnails fairly",
      paragraphs: [
        "Thumbnails belong to the video's creator. Downloading your own thumbnails, or using one to reference or review a video, is common; reusing someone else's thumbnail as your own artwork may need their permission.",
      ],
    },
  ],
  faqs: [
    { q: "Is the YouTube thumbnail downloader free?", a: "Yes. It's free, with no limit on how many thumbnails you save." },
    { q: "Do I need an account?", a: "No. There is no sign-up and no YouTube login. Paste a link and download." },
    {
      q: "Why is Max HD missing for some videos?",
      a: "YouTube only creates the 1280×720 version for some videos, mostly newer uploads in HD. When it's missing YouTube returns a small grey placeholder instead, so the tool marks Max HD as not available and you can save SD or HQ.",
    },
    {
      q: "Does it work for YouTube Shorts?",
      a: "Yes. Paste a Shorts link and you get the thumbnails YouTube publishes for it. These are the standard landscape sizes; a separate portrait version isn't offered yet.",
    },
    {
      q: "Where do the images come from?",
      a: "From YouTube's public thumbnail server, the same images YouTube shows in search and on its pages. Dotboard doesn't change or re-compress them.",
    },
    {
      q: "Is it private?",
      a: "Your browser fetches the thumbnail directly from YouTube and saves it on your device. The link you paste and the image never go through Dotboard's servers.",
    },
  ],
  related: ["/compress-image", "/ai-image-upscaler", "/png-to-webp", "/jpg-to-png", "/remove-image-metadata"],
};

// Tool pages from the 2026-12-08 keyword research (specs/research-2026-12-08.md, step 1).
// Each one hands off to an existing tool but has its own angle, so it doesn't repeat
// /merge-pdf, the compress-pdf-XXkb pages or /images-to-pdf.
import type { ToolPageConfig } from "./tool-pages";

const EYEBROW = "Free · No sign-up · Files never leave your device";

export const COMBINE_PDF_FILES_FREE: ToolPageConfig = {
  path: "/combine-pdf-files-free",
  category: "organize",
  blurb: "Join a pile of scans, receipts or chapters into one PDF. No limits, no watermark.",
  name: "Combine PDF files free",
  title: "Combine PDF Files Free — No Limits, No Watermark, No Sign Up",
  description:
    "Combine PDF files free: put scans, receipts, bills or book chapters into one PDF in your browser. No file limit, no watermark, no sign up, and nothing is uploaded.",
  eyebrow: EYEBROW,
  h1: "Combine PDF Files Free",
  intro:
    "Combine PDF files free, as many as you have, without a daily cap, a watermark or an account. Pick ten scanned pages, a month of receipts or every chapter of a report, and Dotboard turns them into one PDF on your own device. Nothing is uploaded, so it's safe for bank statements and ID documents too.",
  panel: { kind: "handoff", tool: "merge", accept: "pdf", multiple: true, minFiles: 2, chip: "Combine PDFs", button: "Combine in Dotboard" },
  sections: [
    {
      id: "free",
      title: "Free means free here",
      bullets: [
        "No limit on the number of files. Your device's memory is the only ceiling, so dozens of PDFs in one go is normal.",
        "No watermark stamped on the pages and no \"upgrade to download\" screen at the end.",
        "No account, no email address and no waiting in a queue: the combining happens in your browser tab.",
        "No upload. Because the files are never sent to a server, there is nothing to delete afterwards.",
      ],
    },
    {
      id: "how",
      title: "How to combine many PDF files into one",
      steps: [
        "Name your files so they sort in the right order (01-cover.pdf, 02-chapter.pdf, …), then select them all at once in the box above. Most file pickers let you shift-click or press Ctrl+A.",
        "Check the list under the box. That's the order the pages will follow. Remove a file and add it again to move it to the end.",
        "Select Combine in Dotboard. Every PDF appears as a card, with the combined PDF next to them.",
        "Download the combined PDF from its card. Its card shows the page count, so you can check nothing is missing.",
      ],
    },
    {
      id: "uses",
      title: "What people usually combine",
      bullets: [
        "Scanned pages that the scanner saved as one PDF per page, so a form gets a single document.",
        "Receipts and invoices for an expense claim or a tax filing, kept together in date order.",
        "Chapters, appendices and a cover page written separately, joined into one report or thesis.",
        "Application documents, such as a mark sheet, certificate and ID proof, when a portal asks for one file.",
      ],
    },
    {
      id: "order",
      title: "Getting a long list in the right order",
      paragraphs: [
        "With many files, sorting by name before you pick them is the quickest way to get the order right. If something still ends up in the wrong place, arrange the cards on the board, select them all and combine again: cards are read left to right, then row by row. For the full walkthrough of reordering and picking single pages, see Merge PDF.",
        "If the combined file is too big for an email or an upload form, choose Compress on its card and pick a size limit.",
      ],
    },
  ],
  faqs: [
    { q: "Can I combine PDF files free without a watermark?", a: "Yes. Dotboard never adds a watermark, a logo or a footer to your pages, and downloading is free." },
    { q: "How many PDFs can I combine at once?", a: "There's no set limit. Everything runs on your device, so very large batches depend on your browser's memory. Dozens of normal PDFs are fine." },
    { q: "Do I need to sign up or install anything?", a: "No. It works in any modern desktop or mobile browser, with no account and no app to install." },
    { q: "Are my files uploaded?", a: "No. The PDFs are read and joined inside your browser, so they never leave your device." },
    { q: "The combined PDF is too large to send. What now?", a: "Choose Compress on the combined PDF's card and pick a target such as 1 MB or 500 KB. Scanned pages shrink the most." },
  ],
  related: ["/merge-pdf", "/join-pdf-files", "/split-pdf", "/rotate-pdf", "/reduce-pdf-file-size", "/convert-photo-to-pdf-free", "/flatten-pdf-online"],
};

export const PDF_FILE_RESIZER: ToolPageConfig = {
  path: "/pdf-file-resizer",
  category: "compress",
  blurb: "Resize a PDF's file size to any limit from 100 KB to 5 MB.",
  name: "PDF file resizer",
  title: "PDF File Resizer — Resize PDF to 100 KB, 500 KB, 1 MB to 5 MB",
  description:
    "PDF file resizer: pick the limit a portal or email allows, from 100 KB to 5 MB, and get a PDF that fits. Free, no sign up, and the file is resized in your browser.",
  eyebrow: EYEBROW,
  h1: "PDF File Resizer",
  intro:
    "This PDF file resizer changes how many KB or MB your PDF takes up, not the size of its pages. Pick the limit you were given, anywhere from 100 KB to 5 MB, and Dotboard brings the file under it while keeping it as clear as that limit allows. The PDF is resized on your device and never uploaded.",
  panel: { kind: "pdf-compress-target", targetKB: 500, options: [100, 200, 300, 500, 1000, 2000, 5000] },
  sections: [
    {
      id: "how",
      title: "How to resize a PDF to a size limit",
      steps: [
        "Find the limit: it's usually next to the upload button (\"max 2 MB\", \"PDF up to 300 KB\").",
        "Pick the same size in the box above, or the next one down, and choose your PDF.",
        "Select Compress in Dotboard. The result card shows the new size, so you can confirm it's under the limit.",
        "Download it. If it says it couldn't reach the size, the tips below explain why.",
      ],
    },
    {
      id: "limits",
      title: "Which size to pick",
      bullets: [
        "100–300 KB: government, exam and job portals in India often cap each document here. Each of these sizes has its own page with tips for that limit.",
        "500 KB: common for scholarship, bank and KYC uploads with several pages.",
        "1–2 MB: university applications, visa portals and HR systems.",
        "5 MB: a safe size for email. Most mail services accept 20–25 MB in total, but smaller attachments arrive faster and pass company filters.",
      ],
    },
    {
      id: "file-vs-page",
      title: "File size vs page size",
      paragraphs: [
        "\"Resize PDF\" can mean two things. This page changes the file size, the number a portal checks. The page dimensions (A4, Letter) stay the same, so the document prints and displays as before. Only photos and scans inside it are re-saved more compactly; text stays sharp.",
        "The resizer aims for the largest size under your limit rather than the smallest it can reach, so a PDF that needs only a small trim keeps nearly all its quality.",
      ],
    },
    {
      id: "wont-fit",
      title: "When a PDF won't get small enough",
      bullets: [
        "Long scans: a 20-page scan rarely fits in 100 KB. Send only the pages the form asks for (Split PDF), or check whether it accepts a larger file.",
        "Text-heavy PDFs with embedded fonts: there are few images to shrink. The PDF Size Analyzer shows where the space goes.",
        "Password-protected PDFs can't be resized. Remove the password first.",
      ],
    },
  ],
  variants: {
    title: "Pages for common limits",
    intro: "Each one opens with its size already set and tips for that limit.",
    items: [
      { label: "Compress PDF to 100 KB", targetKB: 100, note: "Strict exam and job portal limits.", path: "/compress-pdf-100kb" },
      { label: "Compress PDF to 200 KB", targetKB: 200, note: "Certificates and ID proofs.", path: "/compress-pdf-200kb" },
      { label: "Compress PDF to 300 KB", targetKB: 300, note: "Multi-page scans.", path: "/compress-pdf-300kb" },
      { label: "Compress PDF to 1 MB", targetKB: 1000, note: "Email and roomy upload limits.", path: "/compress-pdf-1mb" },
    ],
  },
  faqs: [
    { q: "Does a PDF file resizer change the page size?", a: "Not this one. It changes the file size in KB or MB. Pages keep their A4 or Letter dimensions and layout." },
    { q: "Can I resize a PDF to exactly 500 KB?", a: "It gets under 500 KB, as close to it as it can. Hitting an exact byte count isn't possible, but forms only check that the file is under the limit." },
    { q: "Can I make a PDF smaller than 100 KB?", a: "The smallest preset here is 100 KB. For a short scan that's usually enough room; for less, split the PDF so only the needed pages remain." },
    { q: "Is it free, and is my PDF uploaded?", a: "It's free with no sign up, and the PDF is resized inside your browser, so it never leaves your device." },
    { q: "Why does my PDF look blurrier after resizing?", a: "Photos and scans are where the saving comes from. Pick a larger limit if the form allows it, since more room means sharper images." },
  ],
  related: ["/compress-pdf-100kb", "/compress-pdf-200kb", "/compress-pdf-300kb", "/compress-pdf-1mb", "/reduce-pdf-file-size", "/pdf-size-analyzer", "/split-pdf", "/flatten-pdf-online"],
};

export const REDUCE_PDF_FILE_SIZE: ToolPageConfig = {
  path: "/reduce-pdf-file-size",
  category: "compress",
  blurb: "Learn why a PDF is big and shrink it, with or without a size target.",
  name: "Reduce PDF file size",
  title: "Reduce PDF File Size — Why PDFs Are Big and How to Shrink Them",
  description:
    "Reduce PDF file size for free: see what makes PDFs heavy (scans, photos, fonts) and shrink yours in your browser. Use best-quality compression or a size target, with nothing uploaded.",
  eyebrow: EYEBROW,
  h1: "Reduce PDF File Size",
  intro:
    "To reduce PDF file size, it helps to know what's taking the space. In most large PDFs it's scanned pages and photos, sometimes embedded fonts. Choose Best quality to shrink the images while keeping them clean, or pick a size target if a form sets a limit. It runs in your browser, so the PDF stays on your device.",
  panel: { kind: "pdf-compress-target", targetKB: 0, options: [200, 500, 1000, 2000], qualityMode: true },
  sections: [
    {
      id: "why",
      title: "Why PDFs get so big",
      bullets: [
        "Scans and phone photos. A page scanned at 300–600 DPI in colour can take 1–3 MB on its own, while the same page as text takes a few KB.",
        "Embedded fonts. To look the same everywhere, a PDF can carry whole font files. Several fonts, or Indic and CJK fonts with thousands of characters, add hundreds of KB.",
        "Detailed drawings. Maps, CAD plans and charts with many points are stored as vector paths, which add up.",
        "Leftovers. Some apps save edit history, thumbnails, colour profiles or attached files inside the PDF.",
      ],
    },
    {
      id: "check",
      title: "Check before you shrink",
      paragraphs: [
        "The PDF Size Analyzer opens your file and shows how much of it is images, fonts, page content and metadata, plus the largest images and their pages. If images are most of it, compression will work well. If fonts or vector content dominate, compression saves little, and the tips below help more.",
      ],
    },
    {
      id: "how",
      title: "How to reduce a PDF's file size",
      steps: [
        "Choose or drop your PDF in the box above.",
        "Keep Best quality to shrink the images gently with no fixed target, or pick 200 KB to 2 MB if you need to fit a limit.",
        "Select Compress in Dotboard. The smaller copy appears next to your original, with the old and new sizes on the wire between them.",
        "Zoom in on the result to check it reads well, then download it. Your original stays untouched.",
      ],
    },
    {
      id: "tips",
      title: "More ways to make a PDF smaller",
      bullets: [
        "Send fewer pages: split off only what the reader needs.",
        "Scan in greyscale at 150–200 DPI instead of colour at 600 DPI. That's plenty for documents.",
        "If you made the PDF from Word or another app, export again with a \"smallest size\" or \"web\" option and fewer fonts.",
        "Photos of documents: turn them into a PDF here and compress straight away, rather than inserting full-size camera images.",
      ],
    },
  ],
  faqs: [
    { q: "What's the difference between Best quality and a size target?", a: "Best quality re-saves the images once at a gentle setting and keeps whatever saving that gives. A size target keeps lowering the image quality until the PDF fits the number you picked." },
    { q: "Will reducing the file size make text blurry?", a: "No. Text and vector graphics are left as they are. Only photos and scanned pages are re-saved, which is where the saving comes from." },
    { q: "Why did my PDF hardly get smaller?", a: "It probably has few images. Text, fonts and drawings aren't compressed. Run the PDF Size Analyzer to see what's taking the space." },
    { q: "Is it free and private?", a: "Yes. There's no sign up, and the PDF is processed inside your browser, so it's never uploaded." },
    { q: "Can I reduce a PDF to a specific size, like 100 KB?", a: "Yes. Pick a target here, or use the PDF file resizer and the compress-to-100 KB page for the strictest limits." },
  ],
  related: ["/pdf-size-analyzer", "/pdf-file-resizer", "/compress-pdf-100kb", "/compress-pdf-1mb", "/split-pdf", "/convert-photo-to-pdf-free"],
};

export const CONVERT_PHOTO_TO_PDF_FREE: ToolPageConfig = {
  path: "/convert-photo-to-pdf-free",
  category: "convert",
  blurb: "Turn phone photos of documents into one clean PDF.",
  name: "Convert photo to PDF free",
  title: "Convert Photo to PDF Free — Phone Photos of Documents to One PDF",
  description:
    "Convert photo to PDF free: turn phone photos of certificates, forms and notes into one PDF, page by page, then shrink it for uploads. No sign up, nothing uploaded.",
  eyebrow: EYEBROW,
  h1: "Convert Photo to PDF Free",
  intro:
    "Convert photo to PDF free when all you have is your phone camera. Photograph each page of a certificate, form or set of notes, pick the photos in page order and Dotboard makes one PDF from them. You can fix a sideways page and shrink the file for an upload form. The photos stay on your phone or computer the whole time.",
  panel: { kind: "handoff", tool: "images-pdf", accept: "image", multiple: true, chip: "Photos → PDF", button: "Make PDF in Dotboard" },
  sections: [
    {
      id: "shoot",
      title: "Taking photos that make a clean PDF",
      bullets: [
        "Lay the page flat on a dark, plain surface and shoot from straight above so the edges stay square.",
        "Use daylight or a bright room and turn the flash off. Flash leaves a glare spot on glossy paper.",
        "Fill the frame with the page. Less background means a sharper page and a smaller file.",
        "Take one photo per page, in order. Your gallery then lists them the right way round.",
      ],
    },
    {
      id: "how",
      title: "How to convert phone photos to one PDF",
      steps: [
        "Open this page on your phone or computer and select the photos in page order. JPG, PNG and WebP all work, and iPhone photos can be shared as JPG.",
        "Check the list: page 1 is at the top. Remove a photo and add it again to move it to the end.",
        "Select Make PDF in Dotboard. Each photo becomes one page, sized to the photo.",
        "Download the PDF from its card, or keep going with the fixes below.",
      ],
    },
    {
      id: "fix",
      title: "Fix and finish the PDF",
      bullets: [
        "Sideways or upside-down page: open the PDF's Pages view, rotate that page and rebuild the PDF, or use Rotate to turn every page at once.",
        "Wrong order: drag the photo cards, select them all and choose PDF from the convert menu again. Pages follow the cards left to right.",
        "Too big for a form: choose Compress on the PDF card and pick 100 KB, 200 KB or another limit. Phone photos usually shrink a lot.",
        "Need the text too: run OCR on the PDF to make it searchable.",
      ],
    },
  ],
  faqs: [
    { q: "Can I convert a photo to PDF free on my phone?", a: "Yes. The page works in mobile browsers on Android and iPhone with no app and no sign up." },
    { q: "Are my document photos uploaded?", a: "No. The PDF is made inside your browser, so your photos never leave your device. That matters for ID cards and certificates." },
    { q: "What page size will the PDF have?", a: "Each page takes the shape of its photo, so nothing is cropped or stretched. Crop the photo tightly to the paper for an A4-like page." },
    { q: "Can I put several photos in one PDF?", a: "Yes. Select all of them at once; each becomes a page, in the order shown in the list." },
    { q: "My PDF from photos is several MB. How do I make it smaller?", a: "Choose Compress on the PDF card and pick a target such as 200 KB or 1 MB. Camera photos are large, so they compress well." },
  ],
  related: ["/images-to-pdf", "/compress-pdf-200kb", "/rotate-pdf", "/ocr-pdf", "/combine-pdf-files-free", "/reduce-pdf-file-size"],
};

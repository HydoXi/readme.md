const EYEBROW$3 = "Free · No sign-up · Files never leave your device";
const COMBINE_PDF_FILES_FREE = {
  path: "/combine-pdf-files-free",
  category: "organize",
  blurb: "Join a pile of scans, receipts or chapters into one PDF. No limits, no watermark.",
  name: "Combine PDF files free",
  title: "Combine PDF Files Free — No Limits, No Watermark, No Sign Up",
  description: "Combine PDF files free: put scans, receipts, bills or book chapters into one PDF in your browser. No file limit, no watermark, no sign up, and nothing is uploaded.",
  eyebrow: EYEBROW$3,
  h1: "Combine PDF Files Free",
  intro: "Combine PDF files free, as many as you have, without a daily cap, a watermark or an account. Pick ten scanned pages, a month of receipts or every chapter of a report, and Dotboard turns them into one PDF on your own device. Nothing is uploaded, so it's safe for bank statements and ID documents too.",
  panel: { kind: "handoff", tool: "merge", accept: "pdf", multiple: true, minFiles: 2, chip: "Combine PDFs", button: "Combine in Dotboard" },
  sections: [
    {
      id: "free",
      title: "Free means free here",
      bullets: [
        "No limit on the number of files. Your device's memory is the only ceiling, so dozens of PDFs in one go is normal.",
        'No watermark stamped on the pages and no "upgrade to download" screen at the end.',
        "No account, no email address and no waiting in a queue: the combining happens in your browser tab.",
        "No upload. Because the files are never sent to a server, there is nothing to delete afterwards."
      ]
    },
    {
      id: "how",
      title: "How to combine many PDF files into one",
      steps: [
        "Name your files so they sort in the right order (01-cover.pdf, 02-chapter.pdf, …), then select them all at once in the box above. Most file pickers let you shift-click or press Ctrl+A.",
        "Check the list under the box. That's the order the pages will follow. Remove a file and add it again to move it to the end.",
        "Select Combine in Dotboard. Every PDF appears as a card, with the combined PDF next to them.",
        "Download the combined PDF from its card. Its card shows the page count, so you can check nothing is missing."
      ]
    },
    {
      id: "uses",
      title: "What people usually combine",
      bullets: [
        "Scanned pages that the scanner saved as one PDF per page, so a form gets a single document.",
        "Receipts and invoices for an expense claim or a tax filing, kept together in date order.",
        "Chapters, appendices and a cover page written separately, joined into one report or thesis.",
        "Application documents, such as a mark sheet, certificate and ID proof, when a portal asks for one file."
      ]
    },
    {
      id: "order",
      title: "Getting a long list in the right order",
      paragraphs: [
        "With many files, sorting by name before you pick them is the quickest way to get the order right. If something still ends up in the wrong place, arrange the cards on the board, select them all and combine again: cards are read left to right, then row by row. For the full walkthrough of reordering and picking single pages, see Merge PDF.",
        "If the combined file is too big for an email or an upload form, choose Compress on its card and pick a size limit."
      ]
    }
  ],
  faqs: [
    { q: "Can I combine PDF files free without a watermark?", a: "Yes. Dotboard never adds a watermark, a logo or a footer to your pages, and downloading is free." },
    { q: "How many PDFs can I combine at once?", a: "There's no set limit. Everything runs on your device, so very large batches depend on your browser's memory. Dozens of normal PDFs are fine." },
    { q: "Do I need to sign up or install anything?", a: "No. It works in any modern desktop or mobile browser, with no account and no app to install." },
    { q: "Are my files uploaded?", a: "No. The PDFs are read and joined inside your browser, so they never leave your device." },
    { q: "The combined PDF is too large to send. What now?", a: "Choose Compress on the combined PDF's card and pick a target such as 1 MB or 500 KB. Scanned pages shrink the most." }
  ],
  related: ["/merge-pdf", "/join-pdf-files", "/split-pdf", "/rotate-pdf", "/reduce-pdf-file-size", "/convert-photo-to-pdf-free", "/flatten-pdf-online"]
};
const PDF_FILE_RESIZER = {
  path: "/pdf-file-resizer",
  category: "compress",
  blurb: "Resize a PDF's file size to any limit from 100 KB to 5 MB.",
  name: "PDF file resizer",
  title: "PDF File Resizer — Resize PDF to 100 KB, 500 KB, 1 MB to 5 MB",
  description: "PDF file resizer: pick the limit a portal or email allows, from 100 KB to 5 MB, and get a PDF that fits. Free, no sign up, and the file is resized in your browser.",
  eyebrow: EYEBROW$3,
  h1: "PDF File Resizer",
  intro: "This PDF file resizer changes how many KB or MB your PDF takes up, not the size of its pages. Pick the limit you were given, anywhere from 100 KB to 5 MB, and Dotboard brings the file under it while keeping it as clear as that limit allows. The PDF is resized on your device and never uploaded.",
  panel: { kind: "pdf-compress-target", targetKB: 500, options: [100, 200, 300, 500, 1e3, 2e3, 5e3] },
  sections: [
    {
      id: "how",
      title: "How to resize a PDF to a size limit",
      steps: [
        `Find the limit: it's usually next to the upload button ("max 2 MB", "PDF up to 300 KB").`,
        "Pick the same size in the box above, or the next one down, and choose your PDF.",
        "Select Compress in Dotboard. The result card shows the new size, so you can confirm it's under the limit.",
        "Download it. If it says it couldn't reach the size, the tips below explain why."
      ]
    },
    {
      id: "limits",
      title: "Which size to pick",
      bullets: [
        "100–300 KB: government, exam and job portals in India often cap each document here. Each of these sizes has its own page with tips for that limit.",
        "500 KB: common for scholarship, bank and KYC uploads with several pages.",
        "1–2 MB: university applications, visa portals and HR systems.",
        "5 MB: a safe size for email. Most mail services accept 20–25 MB in total, but smaller attachments arrive faster and pass company filters."
      ]
    },
    {
      id: "file-vs-page",
      title: "File size vs page size",
      paragraphs: [
        '"Resize PDF" can mean two things. This page changes the file size, the number a portal checks. The page dimensions (A4, Letter) stay the same, so the document prints and displays as before. Only photos and scans inside it are re-saved more compactly; text stays sharp.',
        "The resizer aims for the largest size under your limit rather than the smallest it can reach, so a PDF that needs only a small trim keeps nearly all its quality."
      ]
    },
    {
      id: "wont-fit",
      title: "When a PDF won't get small enough",
      bullets: [
        "Long scans: a 20-page scan rarely fits in 100 KB. Send only the pages the form asks for (Split PDF), or check whether it accepts a larger file.",
        "Text-heavy PDFs with embedded fonts: there are few images to shrink. The PDF Size Analyzer shows where the space goes.",
        "Password-protected PDFs can't be resized. Remove the password first."
      ]
    }
  ],
  variants: {
    title: "Pages for common limits",
    intro: "Each one opens with its size already set and tips for that limit.",
    items: [
      { label: "Compress PDF to 100 KB", targetKB: 100, note: "Strict exam and job portal limits.", path: "/compress-pdf-100kb" },
      { label: "Compress PDF to 200 KB", targetKB: 200, note: "Certificates and ID proofs.", path: "/compress-pdf-200kb" },
      { label: "Compress PDF to 300 KB", targetKB: 300, note: "Multi-page scans.", path: "/compress-pdf-300kb" },
      { label: "Compress PDF to 1 MB", targetKB: 1e3, note: "Email and roomy upload limits.", path: "/compress-pdf-1mb" }
    ]
  },
  faqs: [
    { q: "Does a PDF file resizer change the page size?", a: "Not this one. It changes the file size in KB or MB. Pages keep their A4 or Letter dimensions and layout." },
    { q: "Can I resize a PDF to exactly 500 KB?", a: "It gets under 500 KB, as close to it as it can. Hitting an exact byte count isn't possible, but forms only check that the file is under the limit." },
    { q: "Can I make a PDF smaller than 100 KB?", a: "The smallest preset here is 100 KB. For a short scan that's usually enough room; for less, split the PDF so only the needed pages remain." },
    { q: "Is it free, and is my PDF uploaded?", a: "It's free with no sign up, and the PDF is resized inside your browser, so it never leaves your device." },
    { q: "Why does my PDF look blurrier after resizing?", a: "Photos and scans are where the saving comes from. Pick a larger limit if the form allows it, since more room means sharper images." }
  ],
  related: ["/compress-pdf-100kb", "/compress-pdf-200kb", "/compress-pdf-300kb", "/compress-pdf-1mb", "/reduce-pdf-file-size", "/pdf-size-analyzer", "/split-pdf", "/flatten-pdf-online"]
};
const REDUCE_PDF_FILE_SIZE = {
  path: "/reduce-pdf-file-size",
  category: "compress",
  blurb: "Learn why a PDF is big and shrink it, with or without a size target.",
  name: "Reduce PDF file size",
  title: "Reduce PDF File Size — Why PDFs Are Big and How to Shrink Them",
  description: "Reduce PDF file size for free: see what makes PDFs heavy (scans, photos, fonts) and shrink yours in your browser. Use best-quality compression or a size target, with nothing uploaded.",
  eyebrow: EYEBROW$3,
  h1: "Reduce PDF File Size",
  intro: "To reduce PDF file size, it helps to know what's taking the space. In most large PDFs it's scanned pages and photos, sometimes embedded fonts. Choose Best quality to shrink the images while keeping them clean, or pick a size target if a form sets a limit. It runs in your browser, so the PDF stays on your device.",
  panel: { kind: "pdf-compress-target", targetKB: 0, options: [200, 500, 1e3, 2e3], qualityMode: true },
  sections: [
    {
      id: "why",
      title: "Why PDFs get so big",
      bullets: [
        "Scans and phone photos. A page scanned at 300–600 DPI in colour can take 1–3 MB on its own, while the same page as text takes a few KB.",
        "Embedded fonts. To look the same everywhere, a PDF can carry whole font files. Several fonts, or Indic and CJK fonts with thousands of characters, add hundreds of KB.",
        "Detailed drawings. Maps, CAD plans and charts with many points are stored as vector paths, which add up.",
        "Leftovers. Some apps save edit history, thumbnails, colour profiles or attached files inside the PDF."
      ]
    },
    {
      id: "check",
      title: "Check before you shrink",
      paragraphs: [
        "The PDF Size Analyzer opens your file and shows how much of it is images, fonts, page content and metadata, plus the largest images and their pages. If images are most of it, compression will work well. If fonts or vector content dominate, compression saves little, and the tips below help more."
      ]
    },
    {
      id: "how",
      title: "How to reduce a PDF's file size",
      steps: [
        "Choose or drop your PDF in the box above.",
        "Keep Best quality to shrink the images gently with no fixed target, or pick 200 KB to 2 MB if you need to fit a limit.",
        "Select Compress in Dotboard. The smaller copy appears next to your original, with the old and new sizes on the wire between them.",
        "Zoom in on the result to check it reads well, then download it. Your original stays untouched."
      ]
    },
    {
      id: "tips",
      title: "More ways to make a PDF smaller",
      bullets: [
        "Send fewer pages: split off only what the reader needs.",
        "Scan in greyscale at 150–200 DPI instead of colour at 600 DPI. That's plenty for documents.",
        'If you made the PDF from Word or another app, export again with a "smallest size" or "web" option and fewer fonts.',
        "Photos of documents: turn them into a PDF here and compress straight away, rather than inserting full-size camera images."
      ]
    }
  ],
  faqs: [
    { q: "What's the difference between Best quality and a size target?", a: "Best quality re-saves the images once at a gentle setting and keeps whatever saving that gives. A size target keeps lowering the image quality until the PDF fits the number you picked." },
    { q: "Will reducing the file size make text blurry?", a: "No. Text and vector graphics are left as they are. Only photos and scanned pages are re-saved, which is where the saving comes from." },
    { q: "Why did my PDF hardly get smaller?", a: "It probably has few images. Text, fonts and drawings aren't compressed. Run the PDF Size Analyzer to see what's taking the space." },
    { q: "Is it free and private?", a: "Yes. There's no sign up, and the PDF is processed inside your browser, so it's never uploaded." },
    { q: "Can I reduce a PDF to a specific size, like 100 KB?", a: "Yes. Pick a target here, or use the PDF file resizer and the compress-to-100 KB page for the strictest limits." }
  ],
  related: ["/pdf-size-analyzer", "/pdf-file-resizer", "/compress-pdf-100kb", "/compress-pdf-1mb", "/split-pdf", "/convert-photo-to-pdf-free"]
};
const CONVERT_PHOTO_TO_PDF_FREE = {
  path: "/convert-photo-to-pdf-free",
  category: "convert",
  blurb: "Turn phone photos of documents into one clean PDF.",
  name: "Convert photo to PDF free",
  title: "Convert Photo to PDF Free — Phone Photos of Documents to One PDF",
  description: "Convert photo to PDF free: turn phone photos of certificates, forms and notes into one PDF, page by page, then shrink it for uploads. No sign up, nothing uploaded.",
  eyebrow: EYEBROW$3,
  h1: "Convert Photo to PDF Free",
  intro: "Convert photo to PDF free when all you have is your phone camera. Photograph each page of a certificate, form or set of notes, pick the photos in page order and Dotboard makes one PDF from them. You can fix a sideways page and shrink the file for an upload form. The photos stay on your phone or computer the whole time.",
  panel: { kind: "handoff", tool: "images-pdf", accept: "image", multiple: true, chip: "Photos → PDF", button: "Make PDF in Dotboard" },
  sections: [
    {
      id: "shoot",
      title: "Taking photos that make a clean PDF",
      bullets: [
        "Lay the page flat on a dark, plain surface and shoot from straight above so the edges stay square.",
        "Use daylight or a bright room and turn the flash off. Flash leaves a glare spot on glossy paper.",
        "Fill the frame with the page. Less background means a sharper page and a smaller file.",
        "Take one photo per page, in order. Your gallery then lists them the right way round."
      ]
    },
    {
      id: "how",
      title: "How to convert phone photos to one PDF",
      steps: [
        "Open this page on your phone or computer and select the photos in page order. JPG, PNG and WebP all work, and iPhone photos can be shared as JPG.",
        "Check the list: page 1 is at the top. Remove a photo and add it again to move it to the end.",
        "Select Make PDF in Dotboard. Each photo becomes one page, sized to the photo.",
        "Download the PDF from its card, or keep going with the fixes below."
      ]
    },
    {
      id: "fix",
      title: "Fix and finish the PDF",
      bullets: [
        "Sideways or upside-down page: open the PDF's Pages view, rotate that page and rebuild the PDF, or use Rotate to turn every page at once.",
        "Wrong order: drag the photo cards, select them all and choose PDF from the convert menu again. Pages follow the cards left to right.",
        "Too big for a form: choose Compress on the PDF card and pick 100 KB, 200 KB or another limit. Phone photos usually shrink a lot.",
        "Need the text too: run OCR on the PDF to make it searchable."
      ]
    }
  ],
  faqs: [
    { q: "Can I convert a photo to PDF free on my phone?", a: "Yes. The page works in mobile browsers on Android and iPhone with no app and no sign up." },
    { q: "Are my document photos uploaded?", a: "No. The PDF is made inside your browser, so your photos never leave your device. That matters for ID cards and certificates." },
    { q: "What page size will the PDF have?", a: "Each page takes the shape of its photo, so nothing is cropped or stretched. Crop the photo tightly to the paper for an A4-like page." },
    { q: "Can I put several photos in one PDF?", a: "Yes. Select all of them at once; each becomes a page, in the order shown in the list." },
    { q: "My PDF from photos is several MB. How do I make it smaller?", a: "Choose Compress on the PDF card and pick a target such as 200 KB or 1 MB. Camera photos are large, so they compress well." }
  ],
  related: ["/images-to-pdf", "/compress-pdf-200kb", "/rotate-pdf", "/ocr-pdf", "/combine-pdf-files-free", "/reduce-pdf-file-size"]
};
const EYEBROW$2 = "Free · No sign-up · Files never leave your device";
const FLATTEN_PDF_ONLINE = {
  path: "/flatten-pdf-online",
  category: "organize",
  blurb: "Lock filled forms, comments and signatures into the page so nothing stays editable.",
  name: "Flatten PDF online",
  title: "Flatten PDF Online — Lock Forms, Comments and Signatures, Free",
  description: "Flatten PDF online: turn filled form fields, comments, highlights and drawn signatures into part of the page, so they can't be changed. Free, no sign up, and the PDF never leaves your device.",
  eyebrow: EYEBROW$2,
  h1: "Flatten PDF Online",
  intro: "Flatten PDF online when a filled form, a signed agreement or a marked-up draft has to go out as a final copy. Dotboard draws every form field, comment, highlight, stamp and drawn signature into the page itself and removes the editable layer, so the next person sees exactly what you saw and can't retype your answers. It runs in your browser, so the PDF is never uploaded.",
  panel: { kind: "handoff", tool: "flatten", accept: "pdf", chip: "Flatten PDF", button: "Flatten in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to flatten a PDF",
      steps: [
        "Choose or drop your PDF in the box above.",
        "Select Flatten in Dotboard. The editor opens with your PDF and the Flatten panel next to it.",
        "Select Flatten PDF. A new card named …-flattened.pdf appears beside the original, and its wire label counts the fields and marks that were locked in.",
        "Open the new card to check it, then download it. The original PDF stays on the board, untouched, in case you need to edit it again."
      ]
    },
    {
      id: "what",
      title: "What gets flattened",
      bullets: [
        "Form fields: text boxes, checkboxes, radio buttons and dropdowns keep the value they show and stop being fields. Empty fields simply disappear as fields.",
        "Comments and markup that have a visible look, such as highlights, underlines, shapes, text boxes and stamps, are drawn into the page. A comment's pop-up note isn't printed on the page; it goes away with the comment.",
        "Signatures: a signature drawn with a pen tool or pasted as a stamp becomes part of the page.",
        "Links keep working, and normal page text stays selectable and searchable."
      ]
    },
    {
      id: "when",
      title: "When flattening helps",
      paragraphs: [
        "Send a flattened copy whenever the other side should read your answers but not change them: a filled application, a tax or bank form, an invoice with notes, or a contract you signed by drawing your signature. Some upload portals and older printers also show form fields as blank boxes; a flattened PDF has no fields left, so what you see is what they get.",
        "Flatten each form before you merge several filled forms into one file. Fields with the same name in different files can clash when the files are combined, while flattened pages merge like any other pages."
      ]
    },
    {
      id: "limits",
      title: "Good to know before you flatten",
      bullets: [
        "A digital (certificate) signature keeps its visible stamp, but the signature itself is no longer valid in the new file, because the file has changed. Flatten first, then sign digitally. Dotboard warns you when the PDF has a signature field.",
        "Flattening removes the form layer; it doesn't password-protect the PDF. Someone with a full PDF editor can still edit the page, just as with any other PDF.",
        "Fields or comments marked hidden are removed rather than shown.",
        "If a field was filled by an app that didn't save how the field looks, Dotboard redraws it in a standard Latin font. Text in other scripts, such as Hindi or Bengali, in such a field may not appear, so check the result before you send it.",
        "XFA forms, a kind of form some government agencies build in Adobe LiveCycle, can't be flattened here. Fill them in Adobe Reader and print them to PDF instead."
      ]
    }
  ],
  faqs: [
    {
      q: "What does it mean to flatten a PDF?",
      a: "Flattening turns interactive parts of a PDF, such as form fields, comments and stamps, into ordinary page content. The values and marks still show, but they can no longer be edited, moved or deleted as fields or annotations."
    },
    {
      q: "Is it free to flatten a PDF online here?",
      a: "Yes. Flattening in Dotboard is free, with no sign up and no watermark."
    },
    {
      q: "Is my PDF uploaded to a server?",
      a: "No. The PDF is read and flattened inside your browser, so it never leaves your device."
    },
    {
      q: "Will my digital signature still be valid after flattening?",
      a: "No. Any change to a digitally signed file breaks the signature, and flattening is a change. The visible signature stays on the page, but validation will fail. Flatten the form first and sign it digitally afterwards."
    },
    {
      q: "Can someone still edit a flattened PDF?",
      a: "Not the fields: there are none left to type into. A full PDF editor can still change any PDF's page content, so flattening is about locking in answers, not about security."
    },
    {
      q: "What if my PDF has nothing to flatten?",
      a: "Dotboard tells you the PDF has no form fields, comments or signatures, instead of making an identical copy. A scanned PDF is already flat."
    }
  ],
  related: ["/merge-pdf", "/combine-pdf-files-free", "/rotate-pdf", "/split-pdf", "/pdf-file-resizer", "/add-watermark-to-pdf"]
};
const INCREASE_IMAGE_SIZE = {
  path: "/increase-image-size",
  category: "image",
  blurb: "Make an image bigger in KB, in pixels, or with the AI upscaler.",
  name: "Increase image size",
  title: "Increase Image Size — in KB, in Pixels or with AI Upscaling, Free",
  description: "Increase image size three ways: a bigger file in KB for forms with a minimum, more pixels with a simple resize, or a sharper 2× or 4× AI upscale. Free, no sign up, and the image stays on your device.",
  eyebrow: EYEBROW$2,
  h1: "Increase Image Size",
  intro: "Increase image size in the way you actually need: a bigger file in KB for a form that rejects small uploads, more pixels from a quick resize, or a 2× or 4× enlargement with the Real-ESRGAN AI upscaler. Pick the kind of bigger below, choose your image, and Dotboard does the rest in your browser. Nothing is uploaded.",
  panel: { kind: "image-increase", minKB: 20, maxKB: 50, options: [10, 20, 50, 100, 200], pixels: true },
  sections: [
    {
      id: "which",
      title: "Three kinds of bigger",
      bullets: [
        "Increase KB: the file gets heavier while the picture stays the same. Dotboard raises JPEG quality first and enlarges the pixels only if that isn't enough, stopping once the file is at least your minimum and under your maximum. Use it when a form says the file is too small.",
        "Resize pixels: 1.5×, 2×, 3× or 4× the width and height with smooth resampling. It's instant and works on large images (up to 10,000 px a side), but edges get softer, because no detail is added.",
        "AI upscale: Real-ESRGAN, an open AI model, enlarges 2× or 4× and redraws edges and textures so they look sharper. It's slower, works on sources up to about 1 megapixel on a computer, and saves a PNG."
      ]
    },
    {
      id: "how",
      title: "How to increase image size",
      steps: [
        "Choose or drop a JPG, PNG or WebP image in the box above.",
        "Pick Increase KB, Resize pixels or AI upscale, then the size: a KB range, a resize factor, or 2× / 4×.",
        "Select the button. The editor opens with your image and a bigger copy wired to it, showing the new KB and pixel size.",
        "Download the copy. Need both more pixels and more KB? Select the resized copy, open its converter and choose Min size."
      ]
    },
    {
      id: "honest",
      title: "What a bigger image can and can't do",
      paragraphs: [
        "No method brings back detail the camera never captured. A KB increase and a plain resize keep the same picture, only with more data or more pixels, so they are the safe choice for ID, exam and passport photos. The AI upscaler goes further and invents plausible detail: it often looks much sharper, but small text, faces and patterns can come out subtly different from the original, so check the result before using it anywhere a true likeness matters."
      ]
    }
  ],
  faqs: [
    {
      q: "How do I increase the size of an image in KB?",
      a: "Choose Increase KB, set the smallest size your form accepts and its upper limit, and open the image in Dotboard. It raises the JPEG quality, and the pixel size if needed, until the file lands in that range."
    },
    {
      q: "Does increasing the size make the image better?",
      a: "Not on its own. A bigger file or more pixels don't add detail. Only the AI upscaler tries to add detail, and what it adds is a well-made guess."
    },
    {
      q: "Which format do I get?",
      a: "Increase KB saves a JPG, which forms almost always accept. Resize pixels keeps JPG, PNG or WebP as it was. The AI upscaler saves a PNG."
    },
    {
      q: "How big can the image get?",
      a: "A resize can go up to 10,000 pixels on a side. The KB increase enlarges up to 8,000 pixels on a side. The AI upscaler handles sources of about 1 megapixel on a computer and about 0.4 megapixels on a phone."
    },
    {
      q: "Is my image uploaded?",
      a: "No. All three methods run in your browser. The AI model is downloaded once, but your image never leaves your device."
    }
  ],
  related: ["/photo-size-increase-in-kb", "/ai-image-upscaler", "/change-image-size-kb", "/resize-image-in-cm", "/image-resizer-in-kb"]
};
const PHOTO_SIZE_INCREASE_IN_KB = {
  path: "/photo-size-increase-in-kb",
  category: "image-kb",
  blurb: "Raise a photo to a form's minimum KB, without going over its maximum.",
  name: "Photo size increase in KB",
  title: "Photo Size Increase in KB — Meet a Form's Minimum, Free",
  description: "Photo size increase in KB for forms that reject photos that are too small: set the minimum and maximum, and get a JPG that lands in the range. Free, no sign up, done on your device.",
  eyebrow: EYEBROW$2,
  h1: "Photo Size Increase in KB",
  intro: `Photo size increase in KB for application forms that say "minimum 20 KB" or "between 20 KB and 50 KB" and turn away a photo that's too small. Set the smallest size the form accepts, plus its upper limit if it has one, and Dotboard raises the photo's JPEG quality, then its pixel size if needed, until the file lands inside that range. It all happens on your device.`,
  panel: { kind: "image-increase", minKB: 20, maxKB: 50, options: [10, 20, 30, 50, 100], button: "Increase in Dotboard" },
  sections: [
    {
      id: "why",
      title: "Why a form says your photo is too small",
      bullets: [
        "Many exam, job and admission portals set a range rather than just a maximum, for example 20 to 50 KB for a photo and 10 to 20 KB for a signature.",
        "A small crop, a scanned signature, or a photo you already compressed for an earlier form can easily fall under the minimum.",
        "The portal only checks the file's size, and sometimes its pixel size. It can't see quality, so a heavier file of the same photo passes."
      ]
    },
    {
      id: "how",
      title: "How to increase a photo's size in KB",
      steps: [
        "Choose or drop your photo in the box above.",
        "Under At least, pick the form's minimum (or type it), and under At most, type its maximum if there is one.",
        "Select Increase in Dotboard. The copy's panel shows a tick and the new size when it lands in your range.",
        "Download the JPG. If the range can't be reached, Dotboard says so and shows the closest size instead of pretending."
      ]
    },
    {
      id: "what-changes",
      title: "What Dotboard changes, in this order",
      steps: [
        "JPEG quality goes up, from 90 towards 100. The photo looks the same or slightly cleaner, and the file gets heavier.",
        "Only if quality 100 is still under the minimum are the width and height enlarged, step by step and in proportion, up to 8,000 px on a side.",
        "It stops at the smallest change that reaches the minimum, so the file stays as close to it, and as far under your maximum, as possible."
      ],
      bullets: [
        "To pass however a portal counts a kilobyte, the minimum is measured as 1,024 bytes per KB and the maximum as 1,000 bytes per KB.",
        "PNG and WebP photos are saved as JPG, the format almost every form expects.",
        "If the form also fixes the pixel size, set Exact size on the copy's panel in the editor. Then only quality can change, and a very small photo may not reach a high minimum; Dotboard will tell you."
      ]
    }
  ],
  faqs: [
    {
      q: "How can I increase a photo's size in KB without changing its pixels?",
      a: "Dotboard tries that first by raising JPEG quality, which is often enough for a small minimum. If quality 100 isn't enough, the pixels have to grow, unless you fix the pixel size, in which case Dotboard tells you the closest size it reached."
    },
    {
      q: "Will the photo look worse after the increase?",
      a: "No. Higher quality removes compression blur rather than adding it, and enlarging keeps the same picture. It won't look sharper than the original either, because no detail is added."
    },
    {
      q: "My photo is 8 KB and the form wants at least 50 KB. Will that work?",
      a: "Usually, yes. Quality alone rarely adds that much, so Dotboard also enlarges the photo until it passes 50 KB. Check that the new pixel size is allowed if the form also states one."
    },
    {
      q: "Does 20 KB mean 20,000 or 20,480 bytes?",
      a: "Forms differ, so Dotboard aims for at least 20,480 bytes for a 20 KB minimum and at most 50,000 bytes for a 50 KB maximum. The file passes either way."
    },
    {
      q: "Is the photo uploaded anywhere?",
      a: "No. The increase runs in your browser, so the photo never leaves your device."
    }
  ],
  related: ["/increase-image-size", "/photo-resize-for-ssc", "/signature-resize", "/change-image-size-kb", "/image-resizer-in-kb"]
};
const JOIN_PDF_FILES = {
  path: "/join-pdf-files",
  category: "organize",
  blurb: "Turn separate scans and chapters into one document, page after page, in your order.",
  name: "Join PDF files",
  title: "Join PDF Files — Scans and Chapters into One Document, No Upload",
  description: "Join PDF files into a single document in the order you set: scanned pages, chapters or certificates. Runs on your device, free, no sign up, nothing uploaded.",
  eyebrow: EYEBROW$2,
  h1: "Join PDF Files",
  intro: "Join PDF files when one document has ended up in many pieces: a scanner that saves every sheet on its own, a thesis written chapter by chapter, or certificates that a form wants as a single upload. Pick the pieces, and Dotboard stitches them together page after page in the sequence you chose. The joining happens on your phone or computer, so no page is ever sent to a server.",
  panel: { kind: "handoff", tool: "merge", accept: "pdf", multiple: true, minFiles: 2, chip: "Join PDFs", button: "Join in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to join PDF files in order",
      steps: [
        "Lay the pieces out first: put the cover or first scan at the top of your selection and the last chapter at the bottom.",
        "Pick or drop all the PDFs into the box above. The list below it shows the sequence the joined document will follow.",
        "Select Join in Dotboard. The editor opens with each piece as a card and the joined document already built beside them.",
        "Flip through the joined card to confirm page 1 is where it should be, then download it."
      ]
    },
    {
      id: "scans",
      title: "Joining scanned pages",
      paragraphs: [
        "Many scanners and phone scan apps save one PDF per sheet, often named scan0001, scan0002 and so on. Those numbers already sort correctly, so selecting the whole folder keeps the sheets in their real order. If a sheet came out sideways, rotate it on the board before joining so the finished document reads straight through.",
        "Scans are images, so a joined scan file can get heavy. When a portal has a size cap, open Compress on the joined card and set a target in KB or MB."
      ]
    },
    {
      id: "chapters",
      title: "Joining chapters into one book or report",
      bullets: [
        "Keep a title page, contents, chapters and appendix as separate PDFs while you edit, then join them only at the end.",
        "Changed one chapter? Swap that card for the new version and join again. The other pieces don't need touching.",
        "Each page is carried over exactly, so headings, links and selectable text inside the chapters keep working."
      ]
    },
    {
      id: "device",
      title: "Why on-device matters for these files",
      paragraphs: [
        "The documents people join tend to be the personal ones: mark sheets, ID proofs, signed agreements, unpublished manuscripts. Dotboard reads them with your browser and writes the joined file back to your downloads, with no upload step and no copy left on anyone else's machine."
      ]
    }
  ],
  faqs: [
    { q: "How do I join PDF files in a particular order?", a: "Select them in the order you want, or name them 01, 02, 03 so they sort correctly. The list under the box shows the final sequence before you join." },
    { q: "Can I join scanned pages saved as separate PDFs?", a: "Yes. Pick all the scan files at once and they are joined into one document, one page after another." },
    { q: "Are my files uploaded to join them?", a: "No. Joining runs in your browser, on your own device, so the PDFs never leave it." },
    { q: "Will joining change the text or image quality?", a: "No. Pages are copied across unchanged, so text stays selectable and scans keep their original resolution." },
    { q: "Does it work on a phone?", a: "Yes. Open the page in a mobile browser, choose the PDFs from your files and download the joined document. No app is needed." }
  ],
  related: ["/merge-pdf", "/combine-pdf-files-free", "/rotate-pdf", "/split-pdf", "/reduce-pdf-file-size"]
};
const ADD_WATERMARK_TO_PDF = {
  path: "/add-watermark-to-pdf",
  category: "organize",
  blurb: "Stamp DRAFT, CONFIDENTIAL or your logo on every page, or only the pages you pick.",
  name: "Add watermark to PDF",
  title: "Add Watermark to PDF — Text or Logo, Free, No Upload",
  description: "Add watermark to PDF pages in your browser: type DRAFT or CONFIDENTIAL, or use your logo, then set position, opacity, size, angle and pages. Free, no sign up, and the PDF never leaves your device.",
  eyebrow: EYEBROW$2,
  h1: "Add Watermark to PDF",
  intro: "Add watermark to PDF files before you share a draft, a confidential report or a copy of an ID. Type a word such as DRAFT or SAMPLE, or pick your logo, choose where it sits and how faint it looks, and Dotboard stamps it on every page or only the ones you list. You get a new watermarked PDF, made in your browser without uploading anything.",
  panel: { kind: "handoff", tool: "watermark", accept: "pdf", chip: "Watermark PDF", button: "Add watermark in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to add a watermark to a PDF",
      steps: [
        "Choose or drop your PDF in the box above.",
        "Select Add watermark in Dotboard. The editor opens with your PDF and the Watermark PDF panel beside it.",
        "Pick Text and type your words, or pick Logo / PNG and upload an image. Set the position, size, opacity and rotation.",
        "Select Add watermark. A new card named …-watermarked.pdf appears; open it to check the pages, then download it."
      ]
    },
    {
      id: "uses",
      title: "Why people watermark a PDF",
      bullets: [
        "Drafts: a large DRAFT across each page stops a work-in-progress contract, thesis chapter or quote from being mistaken for the final version.",
        "Confidential copies: CONFIDENTIAL or INTERNAL ONLY reminds every reader how the file should be handled.",
        'ID and certificate copies: a line such as "For bank KYC only, 10 Dec 2026" makes a copy of an Aadhaar, PAN or marksheet harder to reuse for something else.',
        "Branding: a small logo in a corner of a price list, portfolio or e-book shows where it came from when it gets forwarded."
      ]
    },
    {
      id: "options",
      title: "Text or logo, and where it goes",
      paragraphs: [
        "A text watermark can be any line up to 80 characters, in any colour. A logo can be a PNG, JPG, WebP or SVG; a PNG with a transparent background looks cleanest. If you have already placed the logo on the board, choose it from the list instead of uploading it again.",
        "Place one mark using the 3 × 3 position grid (corners, edges or the centre) with a margin from the edge, or select Tile across page to repeat it in staggered rows over the whole page. Size is a share of the page width, opacity runs from 5% to 100%, and rotation goes from −90° to 90°. The default is a faint diagonal CONFIDENTIAL in the centre: 25% opacity at −45°."
      ]
    },
    {
      id: "pages",
      title: "Watermark only some pages",
      paragraphs: [
        "Leave the Pages box empty to mark every page. To mark only part of the file, type page numbers and ranges separated by commas, for example 1, 3-5 or 2-end, where end means the last page. Pages you leave out are copied across unmarked, so a cover sheet or an annexure can stay clean."
      ]
    },
    {
      id: "quality",
      title: "Sharp marks, made on your device",
      bullets: [
        "Latin text is added as real vector text, so it stays crisp at any zoom and when printed, and the page underneath isn't redrawn or re-compressed.",
        "Text in Hindi, Bengali, Tamil, Thai or another script is drawn as a high-resolution transparent image so the letters appear correctly in every PDF viewer.",
        "Positions follow the page as you see it, so bottom right stays bottom right even on pages stored sideways.",
        "The PDF is read and stamped inside your browser tab and the result is saved back to your device. Your original stays on the board untouched."
      ]
    }
  ],
  faqs: [
    {
      q: "How do I add a watermark to a PDF for free?",
      a: "Drop the PDF above and select Add watermark in Dotboard. Type your text or upload a logo, set the position and opacity, then select Add watermark and download the new PDF. It's free, with no sign up."
    },
    {
      q: "Is my PDF uploaded to a server?",
      a: "No. Dotboard adds the watermark inside your browser, so confidential files and ID copies never leave your device."
    },
    {
      q: "Can I put my logo on a PDF as a watermark?",
      a: "Yes. Choose Logo / PNG in the Watermark PDF panel and upload a PNG, JPG, WebP or SVG. A transparent PNG blends best, and you can lower the opacity so the text underneath stays readable."
    },
    {
      q: "Can I watermark only certain pages?",
      a: "Yes. Type the pages in the Pages box, such as 2-4, 7 or 3-end. Leave it empty to watermark every page."
    },
    {
      q: "Can someone remove the watermark?",
      a: "The mark becomes part of each page, so it can't be switched off in a normal PDF reader. Someone with a full PDF editor could still delete it, so for stronger protection tile the mark across the page and flatten forms first."
    }
  ],
  related: ["/flatten-pdf-online", "/add-page-numbers-to-pdf", "/merge-pdf", "/rotate-pdf", "/split-pdf", "/compress-pdf-100kb"]
};
const ADD_PAGE_NUMBERS_TO_PDF = {
  path: "/add-page-numbers-to-pdf",
  category: "organize",
  blurb: 'Number every page, or write "Page 3 of 12", a title or a date at the top or bottom.',
  name: "Add page numbers to PDF",
  title: "Add Page Numbers to PDF — Page X of Y, Headers and Footers, Free",
  description: 'Add page numbers to PDF pages in your browser: plain numbers or "Page X of Y", left, centre or right, plus an optional header with a title or date. Skip the cover or start later. Free, no sign up, nothing uploaded.',
  eyebrow: EYEBROW$2,
  h1: "Add Page Numbers to PDF",
  intro: 'Add page numbers to PDF documents that came out without them: a scanned file, a report joined from several pieces, or a thesis that a college wants numbered before submission. Dotboard writes the number into the footer of each page, as "Page 4 of 20" by default, and you can change the wording, move it to a corner, leave the cover blank or put a title and date in the header too. The numbering happens in your browser, so the document stays with you.',
  panel: { kind: "handoff", tool: "headfoot", accept: "pdf", chip: "Page numbers", button: "Add page numbers in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to add page numbers to a PDF",
      steps: [
        "Choose or drop your PDF in the box above.",
        "Select Add page numbers in Dotboard. The editor opens with your PDF and the Header & footer panel already beside it.",
        "The footer's centre box already reads Page {page} of {total}. Keep it, edit the words, or move it to the left or right box. A line under the settings shows exactly what the first numbered page will say.",
        'Select Add header & footer. A new card named …-header-footer.pdf appears with a label such as "Footer · all 20 pages"; open it to check, then download it.'
      ]
    },
    {
      id: "format",
      title: 'Writing "Page X of Y" and other formats',
      paragraphs: [
        "Each row has three boxes, for the left, centre and right of the page, and each box takes up to 120 characters. Two placeholders do the counting: {page} becomes the number of the page it sits on, and {total} becomes how many pages the PDF has. Click a chip under the boxes to insert one where your cursor is, or type it yourself.",
        'So {page} on its own gives a bare 1, 2, 3; Page {page} of {total} gives "Page 7 of 32"; and {page} / {total} gives "7 / 32". Font size runs from 6 to 24 points, the margin from the page edge from 8 to 72 points, and the colour is a soft grey until you pick another.'
      ]
    },
    {
      id: "start",
      title: "Skip a cover or start numbering on a later page",
      bullets: [
        "Turn on Skip first page (cover) to leave page 1 blank. Numbering then shows from page 2, which reads 2, so the count still matches what a PDF reader shows in its page box.",
        "Set Start page to leave more pages unnumbered, for example 4 when a title page, a declaration and a contents page come first. Pages before it are copied across unchanged.",
        "{total} always counts every page in the file, including the ones you left blank.",
        "Numbering that restarts at 1 after the front matter isn't built in yet. To get it, split the PDF after the front matter, number the main part on its own, then merge the two again."
      ]
    },
    {
      id: "header",
      title: "Add a title or date in the header",
      paragraphs: [
        'The Header row works just like the footer but sits at the top of each page. Put a short document title in the left box and {date} in the right one, and every page carries something like "Annual report" and "10 Dec 2026". The date is the day you make the file, written as day, short month and year. You can fill only the header, only the footer, or both in one go.',
        "Hindi, Bengali, Tamil and Thai text works in either row, so a title in your own language prints correctly next to the page number."
      ]
    },
    {
      id: "scans",
      title: "Numbering scanned documents",
      paragraphs: [
        "A scanned PDF is a stack of page photos with no text layer, yet numbering it works just the same: the numbers are laid on top of each picture, and the scan itself isn't touched. If the scanner left wide white borders, a smaller margin puts the number closer to the edge; if the scan has a dark edge or a stamp in the corner, raise the margin or move the number to the centre so it stays readable.",
        "Pages that were scanned sideways and turned the right way round in the PDF still get their number at the bottom as you read them, not along the side."
      ]
    },
    {
      id: "sharp",
      title: "Sharp numbers, and nothing leaves your device",
      bullets: [
        "Numbers and Latin text are written as real PDF text, so they look crisp at any zoom and on paper, and the page's own text and images aren't redrawn or compressed again.",
        "Text in other scripts is drawn at roughly 430 dpi, well above print quality, and placed as a transparent layer.",
        "Your PDF is opened, numbered and saved inside the browser tab. No server sees it, and the original stays on the board in case you want a different layout."
      ]
    }
  ],
  faqs: [
    {
      q: "How do I add page numbers to a PDF for free?",
      a: "Drop the PDF above and select Add page numbers in Dotboard. The footer is already set to Page {page} of {total}, so you can select Add header & footer straight away and download the numbered copy. It's free, with no sign up and no watermark."
    },
    {
      q: 'How do I show "Page 1 of 10" instead of just the number?',
      a: "Type Page {page} of {total} in any footer or header box. {page} turns into the page's number and {total} into the number of pages in the file."
    },
    {
      q: "Can I leave the cover page without a number?",
      a: "Yes. Turn on Skip first page (cover). Page 1 stays clean and numbering appears from page 2. To leave more pages blank, set Start page to the first page that should carry a number."
    },
    {
      q: "Can I add page numbers to a scanned PDF?",
      a: "Yes. The number is placed on top of each scanned page, so it works even when the PDF has no selectable text, and the scan's quality doesn't change."
    },
    {
      q: "Is my PDF uploaded to add the numbers?",
      a: "No. Dotboard numbers the pages inside your browser, so the document never leaves your phone or computer."
    }
  ],
  related: ["/add-watermark-to-pdf", "/rotate-pdf", "/merge-pdf", "/split-pdf", "/flatten-pdf-online"]
};
const REMOVE_PERSON_FROM_PHOTO = {
  path: "/remove-person-from-photo",
  category: "image",
  blurb: "Paint over a passer-by, a photobomber or a stray object and AI fills in the background.",
  name: "Remove person from photo",
  title: "Remove Person From Photo — Free AI Object Remover, No Upload",
  description: "Remove person from photo free: paint over a stranger, photobomber or unwanted object and AI fills the gap with the background. Runs on your device, no sign up and no upload.",
  eyebrow: EYEBROW$2,
  h1: "Remove Person From Photo",
  intro: "Remove person from photo shots where someone walked into the frame: a tourist in front of the monument, a cousin pulling faces behind the group, a stranger on an otherwise empty beach. Brush over them in Dotboard and an AI model rebuilds what was behind them from the surrounding scene. The model runs inside your browser, so the picture is never sent anywhere.",
  panel: { kind: "handoff", tool: "erase", accept: "image", chip: "Object Remover", button: "Remove in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to remove a person from a photo",
      steps: [
        "Choose or drop a JPG, PNG or WebP photo in the box above.",
        "Select Remove in Dotboard. The editor opens with your photo and the Object Remover already set up beside it, with the Brush selected.",
        "Paint over the person on the original image. Cover them completely, including their shadow, and go slightly past the outline. Each stroke you finish is filled straight away in the result card.",
        "Missed a bit? Paint over it again. Painted too much? Switch to Eraser or select Undo. When it looks right, download the result card."
      ]
    },
    {
      id: "uses",
      title: "Photos people clean up",
      bullets: [
        "Holiday and street photos: a passer-by crossing a square, a crowd at the edge of a viewpoint, or someone sitting on the steps you wanted empty.",
        "Photobombers: the person grinning over a shoulder in a group shot, or a stranger who stepped in just as the shutter went.",
        "Product shots: a price sticker, a stray cable, a fingerprint smudge or a hand that crept into the edge of the frame before the picture goes on a shop or marketplace listing.",
        "Property and rental photos: a bin by the gate, a parked bike, a wall socket or the photographer's own reflection in a window."
      ]
    },
    {
      id: "tips",
      title: "Getting a clean result",
      paragraphs: [
        "The AI guesses the hidden area from what surrounds it, so it does best when the background is simple and repeats: sand, sea, sky, grass, a plain wall, a pavement or a road. A person in front of a patterned fence or a row of windows is harder, because the pattern has to be continued exactly.",
        "Work in smaller pieces for a big subject. Remove a person in two or three strokes rather than one huge one, and each fill can borrow detail from the area the previous one already cleaned. Set the brush Size a little wider than the edge you are covering so no outline is left behind."
      ]
    },
    {
      id: "limits",
      title: "What it can't do well",
      bullets: [
        "Large holes come out softer. The bigger the painted area, the less real detail there is nearby to copy, so a person filling a third of the frame leaves a smoother, slightly blurred patch.",
        "Only what you paint is removed. An arm, a shadow on the ground or a reflection you didn't cover stays in the picture, so look closely and add a stroke for anything left.",
        "It can't bring back what the camera never saw. Text on a sign or a face hidden behind the person is invented to blend in, not recovered.",
        "Processing uses your device's processor, not the graphics chip, so each stroke takes a few seconds on a laptop and longer on an older phone."
      ]
    },
    {
      id: "device",
      title: "Runs on your device, after a one-time download",
      paragraphs: [
        "The Object Remover uses MI-GAN, an open inpainting model. The first time you use it, your browser downloads the model file, about 28 MB, and a progress bar shows how far it has got; after that it's kept by the browser, so later visits start much sooner. Your photo isn't part of that download: it is read and edited inside the tab, and only the area around your strokes is passed to the model, then blended back into the full-size image, so the rest of the photo keeps its original resolution."
      ]
    }
  ],
  faqs: [
    {
      q: "How do I remove a person from a photo for free?",
      a: "Drop the photo above and select Remove in Dotboard. Paint over the person with the brush, wait a moment for the fill, then download the result. It's free, with no sign up and no watermark."
    },
    {
      q: "Is my photo uploaded to remove the person?",
      a: "No. The AI model is downloaded to your browser and runs there, so the photo stays on your phone or computer the whole time."
    },
    {
      q: "Why is the first removal slow?",
      a: "The first time, your browser downloads the AI model, about 28 MB. Once it's saved, later removals only need a few seconds each, depending on your device."
    },
    {
      q: "Why does the filled area look blurry?",
      a: "Big areas have less nearby detail to copy, so they come out softer. Remove a large subject in a few smaller strokes, and paint a little past its edges rather than far beyond them."
    },
    {
      q: "Can I remove objects as well as people?",
      a: "Yes. The same brush removes anything you paint over: a bin, a sign, a wire, a sticker or a small blemish. It works best when the background behind it is fairly plain."
    }
  ],
  related: ["/remove-image-metadata", "/compress-image", "/resize-image-in-cm", "/ai-image-upscaler", "/jpg-to-png"]
};
const YOUTUBE_THUMBNAIL_DOWNLOADER = {
  path: "/youtube-thumbnail-downloader",
  category: "image",
  blurb: "Paste a YouTube link and save its thumbnail in HD, SD or smaller sizes.",
  name: "YouTube thumbnail downloader",
  title: "YouTube Thumbnail Downloader — Save HD Thumbnails, Free",
  description: "Download any YouTube thumbnail in Max HD 1280×720, SD, HQ or medium size. Paste the link, preview each size, save the JPG. Free, no sign-up, in your browser.",
  eyebrow: "Free · No sign-up · Runs in your browser",
  h1: "YouTube Thumbnail Downloader",
  intro: "Paste a YouTube video link to see its thumbnail in every size YouTube publishes, from Max HD 1280×720 down to 320×180, and save the one you need as a JPG. Your browser fetches the images straight from YouTube's image server; nothing passes through us.",
  panel: { kind: "youtube-thumb" },
  sections: [
    {
      id: "how",
      title: "How to download a YouTube thumbnail",
      steps: [
        "Copy the video's link: from the address bar, or Share → Copy link in the YouTube app.",
        "Paste it in the box above. Watch, youtu.be, Shorts, embed and live links all work, and so does the 11-character video ID.",
        "Pick a resolution and select Download. The thumbnail saves as a JPG named after the video ID and its size."
      ]
    },
    {
      id: "sizes",
      title: "Which size to pick",
      bullets: [
        "Max HD (1280×720): the full-quality 16:9 thumbnail. Best for blog posts, slides and reviews of your own videos.",
        "SD (640×480) and HQ (480×360): 4:3 versions with black bars above and below a 16:9 thumbnail. HQ exists for every video.",
        "Medium (320×180): a small 16:9 version for lists and previews.",
        "Older videos and some uploads have no Max HD version. The tile then says so, and HQ or SD is the largest available."
      ]
    },
    {
      id: "use",
      title: "Using thumbnails fairly",
      paragraphs: [
        "Thumbnails belong to the video's creator. Downloading your own thumbnails, or using one to reference or review a video, is common; reusing someone else's thumbnail as your own artwork may need their permission."
      ]
    }
  ],
  faqs: [
    { q: "Is the YouTube thumbnail downloader free?", a: "Yes. It's free, with no limit on how many thumbnails you save." },
    { q: "Do I need an account?", a: "No. There is no sign-up and no YouTube login. Paste a link and download." },
    {
      q: "Why is Max HD missing for some videos?",
      a: "YouTube only creates the 1280×720 version for some videos, mostly newer uploads in HD. When it's missing YouTube returns a small grey placeholder instead, so the tool marks Max HD as not available and you can save SD or HQ."
    },
    {
      q: "Does it work for YouTube Shorts?",
      a: "Yes. Paste a Shorts link and you get the thumbnails YouTube publishes for it. These are the standard landscape sizes; a separate portrait version isn't offered yet."
    },
    {
      q: "Where do the images come from?",
      a: "From YouTube's public thumbnail server, the same images YouTube shows in search and on its pages. Dotboard doesn't change or re-compress them."
    },
    {
      q: "Is it private?",
      a: "Your browser fetches the thumbnail directly from YouTube and saves it on your device. The link you paste and the image never go through Dotboard's servers."
    }
  ],
  related: ["/compress-image", "/ai-image-upscaler", "/png-to-webp", "/jpg-to-png", "/remove-image-metadata"]
};
const EYEBROW$1 = "Free · No sign-up · Files never leave your device";
const PHOTO_RESIZE_20KB = {
  path: "/20kb-photo-resize",
  category: "image-kb",
  blurb: "A face photo, not a signature, under 20 KB with the face still clear.",
  name: "20KB photo resize",
  title: "20KB Photo Resize — Keep the Face Clear, Free, No Sign Up",
  description: "20KB photo resize for application forms: fit your face photo under 20 KB at 200×230 px or 3.5×4.5 cm, and keep it recognisable. Free, no sign up, your photo stays on your device.",
  eyebrow: EYEBROW$1,
  h1: "20KB photo resize",
  intro: "20KB photo resize for forms that want your face photo, not just your signature, under 20 KB. That's a tight limit for a photo, so the trick is to give the bytes to your face: crop to head and shoulders, use a small photo size the form accepts, and let Dotboard find the highest JPG quality that still fits. Pick a ready size below or keep your photo's own shape. It all runs in your browser, so your photo never leaves your device.",
  panel: {
    kind: "image-target",
    targetKB: 20,
    options: [15, 20, 30, 50],
    custom: true,
    sizes: true,
    defaultSize: "photo-200",
    presets: [
      { id: "", label: "Keep shape" },
      { id: "photo-200", label: "Photo 200×230 px", exact: { w: 200, h: 230, unit: "px", dpi: 300 } },
      { id: "passport", label: "Passport 3.5×4.5 cm", exact: { w: 3.5, h: 4.5, unit: "cm", dpi: 300 } }
    ]
  },
  sections: [
    {
      id: "how",
      title: "How to resize a photo to 20KB",
      steps: [
        "Choose or drop your photo in the box above. A recent, front-facing photo works best.",
        "Keep 20 KB, and keep Photo 200×230 px or pick Passport 3.5×4.5 cm. Or pick Keep shape to keep your photo's own shape.",
        "Select Resize in Dotboard. Your photo and a 20 KB copy open side by side, and the copy's panel shows its final size and the quality used.",
        "Use Compare to check your eyes and face are still sharp, then download the copy."
      ]
    },
    {
      id: "pixels",
      title: "Why a smaller pixel size looks better at 20 KB",
      paragraphs: [
        "A 20 KB file only holds so much detail. Spread over a full phone photo, that detail turns into blocky blur. Packed into a small photo of about 200×230 pixels, the same 20 KB keeps a clear face. That's why forms with a 20 KB photo limit usually ask for a small pixel size too, and why this page starts with one selected.",
        "If your form lists different numbers, type them under Exact size → Custom on the copy's panel in the editor, in pixels or in centimetres with a DPI. The form's own instructions always win."
      ]
    },
    {
      id: "tips",
      title: "Taking a photo that survives 20 KB",
      bullets: [
        "Stand against a plain, light wall. A flat background costs almost nothing, leaving the bytes for your face.",
        "Use daylight from the front. Shadows and low-light grain eat into a small file.",
        "Fill the frame with head and shoulders. The ready sizes crop from the centre, so keep your face in the middle.",
        "Skip beauty filters and text overlays. They add detail the file has to pay for."
      ]
    }
  ],
  variants: {
    title: "If your form allows a bit more",
    intro: "A higher limit means a sharper photo.",
    items: [
      { label: "Photo under 30 KB", targetKB: 30, note: "Noticeably cleaner skin and hair." },
      { label: "Resize pic to 50kb", targetKB: 50, note: "Room for a larger, clearer photo.", path: "/resize-pic-to-50kb" },
      { label: "Photo size 100 KB", targetKB: 100, note: "For forms with a generous photo limit.", path: "/photo-size-100-kb" }
    ]
  },
  faqs: [
    {
      q: "Can a face photo really fit in 20 KB?",
      a: "Yes, at a small pixel size such as 200×230. A full-size phone photo can't, so Dotboard either uses the size you pick or scales the photo down until it fits."
    },
    {
      q: "The form says 20 to 50 KB. What should I pick?",
      a: "Pick the top of the range, 50 KB, for the clearest photo. Dotboard keeps the file at or under the number you choose."
    },
    {
      q: "What if 20 KB can't be reached at my size?",
      a: "The copy's panel says so and shows the smallest size it got, so you don't upload a file that's still too big. Choose a smaller size or a higher limit and it tries again."
    },
    {
      q: "Is 20 KB counted as 20,000 or 20,480 bytes?",
      a: "Dotboard aims for 20,000 bytes or less, so the photo passes either way."
    },
    { q: "Is it free and private?", a: "Yes. There's no sign up, and the photo is resized in your browser, never uploaded." }
  ],
  related: ["/resize-image-to-20kb", "/signature-resize", "/photo-resizer-in-kb", "/resize-pic-to-50kb", "/image-resizer-in-kb", "/resize-image-in-cm"]
};
const PHOTO_RESIZER_IN_KB = {
  path: "/photo-resizer-in-kb",
  category: "image-kb",
  blurb: "Turn a form's photo rules into settings: KB limit and photo size in one go.",
  name: "Photo resizer in KB",
  title: "Photo Resizer in KB — Match Your Form's Photo Rules, Free",
  description: "Photo resizer in KB: set the KB limit and the photo size your form asks for in one step, with passport 3.5×4.5 cm, 2×2 inch and 200×230 px sizes. Free, no sign up, photos stay on your device.",
  eyebrow: EYEBROW$1,
  h1: "Photo resizer in KB",
  intro: "Photo resizer in KB for when a form gives you a list of photo rules: a KB limit, a size, sometimes a shape and a format. Read them off once, set them here, and Dotboard makes a JPG that meets them together, keeping the best quality the limit allows. Common photo sizes are one tap away, and any other limit can be typed in. Your photo is resized in your browser and never uploaded.",
  panel: {
    kind: "image-target",
    targetKB: 50,
    options: [20, 50, 100, 200],
    custom: true,
    sizes: true,
    presets: [
      { id: "", label: "Keep shape" },
      { id: "passport", label: "Passport 3.5×4.5 cm", exact: { w: 3.5, h: 4.5, unit: "cm", dpi: 300 } },
      { id: "2x2in", label: "2×2 inch", exact: { w: 2, h: 2, unit: "in", dpi: 300 } },
      { id: "photo-200", label: "200×230 px", exact: { w: 200, h: 230, unit: "px", dpi: 300 } }
    ]
  },
  sections: [
    {
      id: "how",
      title: "How to use the photo resizer in KB",
      steps: [
        "Choose or drop your photo in the box above, from your phone's gallery or your computer.",
        "Pick the KB limit from your form, or type it in Custom.",
        "If the form gives a photo size, tap it. Otherwise leave Keep shape selected.",
        "Select Resize in Dotboard, check the size and dimensions on the copy's panel, then download it."
      ]
    },
    {
      id: "rules",
      title: "Reading a form's photo rules",
      bullets: [
        `"Max 50 KB" or "20–50 KB": that's the KB limit. Choose the highest number allowed for the sharpest photo.`,
        '"3.5 cm × 4.5 cm" or "2 × 2 inches": a printed size. Dotboard turns it into pixels at 300 DPI and writes the DPI into the JPG.',
        '"200 × 230 pixels": an exact pixel size. Use the 200×230 px chip, or type other numbers under Exact size → Custom in the editor.',
        '"JPG/JPEG only": the copy is always a JPG, so that one is covered.',
        "Background, glasses or how recent the photo is: Dotboard can't check these, so read them on the form and take the photo to match."
      ]
    },
    {
      id: "order",
      title: "Size first, KB second",
      paragraphs: [
        "When a form sets both a size and a KB limit, the size is fixed, so only quality can change. Dotboard crops your photo from the centre to the size you picked, then searches for the highest quality under the limit. If the two can't both be met, the panel says so and shows the smallest file it reached, rather than handing you a photo that's over the limit."
      ]
    }
  ],
  variants: {
    title: "Pages for one number",
    intro: "Each opens with its limit already set.",
    items: [
      { label: "20KB photo resize", targetKB: 20, note: "A face photo in a tight 20 KB.", path: "/20kb-photo-resize" },
      { label: "Resize pic to 50kb", targetKB: 50, note: "Phone pics, one or many.", path: "/resize-pic-to-50kb" },
      { label: "Photo size 100 KB", targetKB: 100, note: "Fit a 100 KB limit or range.", path: "/photo-size-100-kb" }
    ]
  },
  faqs: [
    {
      q: "Can I set the KB and the photo size at the same time?",
      a: "Yes. Pick a KB limit and a size chip, or set a custom width and height in the editor. The size is kept exactly and the KB limit is met by adjusting quality."
    },
    {
      q: "What is 2×2 inch in pixels?",
      a: "At 300 DPI it's 600×600 pixels. That's what the 2×2 inch chip makes, and the JPG is marked as 300 DPI."
    },
    {
      q: "My form gives a pixel size I don't see here.",
      a: "Open the photo in Dotboard and choose Exact size → Custom on the copy's panel. Type any width and height in pixels, or in centimetres with a DPI."
    },
    {
      q: "Does the photo resizer work on a phone?",
      a: "Yes. It runs in your phone's browser; choose the photo from your gallery and download the resized copy."
    },
    { q: "Is my photo uploaded?", a: "No. Resizing happens on your device, so the photo never leaves it." }
  ],
  related: ["/image-resizer-in-kb", "/pic-resize-in-kb", "/resize-image-in-cm", "/20kb-photo-resize", "/photo-size-100-kb", "/pan-card-photo-resizer"]
};
const RESIZE_IMAGE_100KB = {
  path: "/resize-image-to-100kb",
  category: "image-kb",
  blurb: "Screenshots, PNGs and graphics under 100 KB, not just photos.",
  name: "Resize image to 100kb",
  title: "Resize Image to 100KB — Screenshots, PNGs and Graphics, Free",
  description: "Resize image to 100KB: screenshots, PNG graphics, scans and photos under 100 KB for upload boxes, sites and email. Free, no sign up, and your image never leaves your device.",
  eyebrow: EYEBROW$1,
  h1: "Resize image to 100kb",
  intro: "Resize image to 100kb for any picture an upload box turns away: a screenshot, a PNG graphic, a poster, a scanned page or a photo. Dotboard saves it as a JPG and searches for the highest quality that lands at 100 KB or less, scaling the pixels down only if it must. Check lines and small text with Compare before you download, since that's where a squeezed image shows first. Everything runs in your browser, so the image stays on your device.",
  panel: { kind: "image-target", targetKB: 100, options: [50, 100, 200, 500], custom: true },
  sections: [
    {
      id: "how",
      title: "How to resize an image to 100KB",
      steps: [
        "Choose or drop your image in the box above: JPG, PNG or WebP.",
        "Keep 100 KB, or pick the limit the upload box gives.",
        "Select Resize in Dotboard. The original and the 100 KB copy appear side by side on the board.",
        "Zoom in with Compare to check lines and text, then download the copy."
      ]
    },
    {
      id: "types",
      title: "Different images, different results",
      bullets: [
        "Screenshots: often large PNGs. As a JPG at 100 KB they usually keep their full width, and text stays readable.",
        "Graphics and posters with flat colours: these compress well, so 100 KB often leaves the pixel size alone.",
        "PNGs with a transparent background: the transparent parts become white, because JPG has no transparency.",
        "Busy photos with leaves, crowds or grain: these need the most bytes, so a large phone photo is scaled down to fit."
      ]
    },
    {
      id: "uses",
      title: "Where a 100 KB limit turns up",
      paragraphs: [
        "Profile and avatar uploads, website and blog editors, support tickets, marketplace listings and some school and job portals cap each image at around 100 KB. A smaller file also opens faster for whoever receives it. If you're preparing images for your own site and don't need a JPG, PNG to WebP and Compress image can go smaller still with a modern format."
      ]
    }
  ],
  variants: {
    title: "Other limits",
    intro: "Same tool, a different number.",
    items: [
      { label: "Resize image to 50KB", targetKB: 50, note: "For tighter upload boxes.", path: "/resize-image-to-50kb" },
      { label: "Resize image to 200 KB", targetKB: 200, note: "For large screenshots and scans." },
      { label: "Compress JPEG to 500KB", targetKB: 500, note: "For big photos meant for email or blogs.", path: "/compress-jpeg-to-500kb" }
    ]
  },
  faqs: [
    {
      q: "Can I resize a PNG to 100KB?",
      a: "Yes. Dotboard saves the copy as a JPG, which is how most PNGs get under 100 KB. Transparent areas become white."
    },
    {
      q: "Will the text in my screenshot stay readable?",
      a: "Usually, yes: 100 KB is a lot of room for a screenshot. Use Compare on the copy to check small text before you download."
    },
    {
      q: "Will my image keep its width and height?",
      a: "If lowering quality is enough, yes. If not, Dotboard scales it down in proportion and shows the new width and height on the copy's panel."
    },
    {
      q: "Is 100 KB counted as 100,000 or 102,400 bytes?",
      a: "Dotboard aims for 100,000 bytes or less, so the image passes either way."
    },
    { q: "Is it free and private?", a: "Yes. No sign up, and the image is resized in your browser, never uploaded." }
  ],
  related: ["/photo-size-100-kb", "/photo-compressor-to-100kb", "/compress-image", "/png-to-webp", "/image-resizer-in-kb", "/jpg-to-png"]
};
const PHOTO_SIZE_100KB = {
  path: "/photo-size-100-kb",
  category: "image-kb",
  blurb: "Fit a photo into a 100 KB limit or a range such as 50 to 100 KB.",
  name: "Photo size 100 KB",
  title: "Photo Size 100 KB — Fit a Limit or a KB Range, Free",
  description: "Photo size 100 KB: make your photo 100 KB or less, or land it inside a range such as 50–100 KB, with passport and 2×2 inch sizes. Free, no sign up, your photo stays on your device.",
  eyebrow: EYEBROW$1,
  h1: "Photo size 100 KB",
  intro: "Photo size 100 KB is a rule on many forms, but it can mean two things: no more than 100 KB, or somewhere in a range that ends at 100 KB. Set 100 KB here and Dotboard finds the highest quality that stays under it, which usually lands well inside the range too. The copy's panel shows the exact KB, so you can check before you upload. If your photo is too small instead, there's a page for raising it. Your photo is resized in your browser and never uploaded.",
  panel: {
    kind: "image-target",
    targetKB: 100,
    options: [50, 80, 100, 150],
    custom: true,
    sizes: true,
    presets: [
      { id: "", label: "Keep shape" },
      { id: "passport", label: "Passport 3.5×4.5 cm", exact: { w: 3.5, h: 4.5, unit: "cm", dpi: 300 } },
      { id: "2x2in", label: "2×2 inch", exact: { w: 2, h: 2, unit: "in", dpi: 300 } }
    ]
  },
  sections: [
    {
      id: "how",
      title: "How to make a photo size 100 KB",
      steps: [
        "Choose or drop your photo in the box above.",
        "Keep 100 KB. If the form also gives a photo size, tap it.",
        "Select Resize in Dotboard. The copy's panel shows its exact size in KB, so you can check it against the form's range.",
        "Download the copy and upload it."
      ]
    },
    {
      id: "ranges",
      title: "When the form gives a range",
      bullets: [
        '"Up to 100 KB": choose 100 KB. Dotboard keeps the photo at or under it.',
        `"50 KB to 100 KB": still choose 100 KB. Aiming for the top keeps the most detail, and the copy's panel shows whether it's above 50 KB.`,
        '"Exactly 100 KB": forms rarely mean this literally. A file just under 100 KB is what they accept.',
        "Already under the minimum? Lowering the size won't help; use Photo size increase in KB to raise it into the range."
      ]
    },
    {
      id: "check",
      title: "Checking a photo's size before you start",
      paragraphs: [
        "On Windows, right-click the file and open Properties. On a Mac, select it and press Command-I. On Android, open the photo in your gallery and look at its details; on iPhone, swipe up on the photo in Photos. If it's already under 100 KB and the size fits, you may not need to change anything. When you drop a photo in the box above, Dotboard shows its current size too."
      ]
    }
  ],
  variants: {
    title: "Other limits",
    intro: "Same tool, a different number.",
    items: [
      { label: "Resize pic to 50kb", targetKB: 50, note: "When the top of the range is 50 KB.", path: "/resize-pic-to-50kb" },
      { label: "Photo size 150 KB", targetKB: 150, note: "For forms that allow a bit more." },
      { label: "Photo size 200 KB", targetKB: 200, note: "For large photo boxes." }
    ]
  },
  faqs: [
    {
      q: "How do I make my photo size 100 KB?",
      a: "Choose it above, keep 100 KB selected and open it in Dotboard. The copy is a JPG at 100 KB or less, with the size shown on its panel."
    },
    {
      q: "My photo is 30 KB but the form wants at least 50 KB.",
      a: "Use Photo size increase in KB. It raises the quality and, if needed, the pixel size until the photo is above the minimum and still under the maximum."
    },
    {
      q: "Can I get a passport-size photo at 100 KB?",
      a: "Yes. Tap Passport 3.5×4.5 cm with 100 KB. At that size 100 KB leaves plenty of room, so quality stays high."
    },
    {
      q: "Is 100 KB counted as 100,000 or 102,400 bytes?",
      a: "Dotboard aims for 100,000 bytes or less, which passes whichever way the form counts."
    },
    { q: "Is my photo uploaded?", a: "No. It's resized in your browser and never leaves your device." }
  ],
  related: ["/photo-size-increase-in-kb", "/resize-image-to-100kb", "/photo-compressor-to-100kb", "/photo-resizer-in-kb", "/change-image-size-kb", "/image-resizer-in-kb"]
};
const RESIZE_PIC_50KB = {
  path: "/resize-pic-to-50kb",
  category: "image-kb",
  blurb: "Phone pics under 50 KB, one at a time or a whole set into one ZIP.",
  name: "Resize pic to 50kb",
  title: "Resize Pic to 50KB — One Pic or a Whole Set, Free",
  description: "Resize pic to 50kb straight from your phone gallery, or put a whole set of pics under 50 KB and download one ZIP. Free, no sign up, and your pics never leave your device.",
  eyebrow: EYEBROW$1,
  h1: "Resize pic to 50kb",
  intro: "Resize pic to 50kb when you've got pics on your phone and an upload that won't take them. Pick one from your gallery and Dotboard brings it to 50 KB or less at the best quality that fits. Got several, like a photo, an ID card and a certificate for the same form, or a batch of product pics? Make one 50 KB copy, save it as a pipeline, and drop the rest on it to get them all back in one ZIP. Your pics are resized in your browser and never uploaded.",
  panel: { kind: "image-target", targetKB: 50, options: [20, 30, 50, 100], custom: true },
  sections: [
    {
      id: "how",
      title: "How to resize a pic to 50KB",
      steps: [
        "Tap the box above and pick a pic from your gallery, or drop one in on a computer.",
        "Keep 50 KB selected.",
        "Select Resize in Dotboard. The pic and its 50 KB copy appear side by side, with the new size on the copy's panel.",
        "Download the copy, ready to attach."
      ]
    },
    {
      id: "many",
      title: "Resizing many pics to 50KB at once",
      steps: [
        "Resize your first pic as above.",
        "On the board, save the pic and its 50 KB copy as a pipeline.",
        "Drop the other pics on the pipeline. Each one is brought under 50 KB the same way.",
        "Download them all together as one ZIP."
      ]
    },
    {
      id: "phone",
      title: "Phone pics are bigger than they look",
      paragraphs: [
        "A photo from a modern phone camera is often 2 to 5 MB, which is 40 to 100 times a 50 KB limit. Lowering quality alone often can't close that gap, so Dotboard also scales the pic down in proportion, keeping its shape, until it fits. The panel shows the width and height it picked. Screenshots and pics that came through a chat app are usually smaller to begin with and keep more of their size."
      ]
    }
  ],
  variants: {
    title: "Other limits",
    intro: "Same tool, a different number.",
    items: [
      { label: "20KB photo resize", targetKB: 20, note: "For tight photo limits.", path: "/20kb-photo-resize" },
      { label: "Resize pic to 30 KB", targetKB: 30, note: "Between the two common limits." },
      { label: "Resize image to 100kb", targetKB: 100, note: "For screenshots and larger uploads.", path: "/resize-image-to-100kb" }
    ]
  },
  faqs: [
    {
      q: "Can I resize a pic to 50KB on my phone?",
      a: "Yes. Dotboard runs in your phone's browser; pick the pic from your gallery and download the 50 KB copy. There's no app to install."
    },
    {
      q: "Can I resize several pics to 50KB together?",
      a: "Yes. Save the first pic and its copy as a pipeline on the board, drop the rest on it and download one ZIP."
    },
    {
      q: "Will my pic be blurry at 50 KB?",
      a: "Not usually for a face, a document or a screenshot at a typical form size. Use Compare in the editor to check before you download."
    },
    {
      q: "Is 50 KB counted as 50,000 or 51,200 bytes?",
      a: "Dotboard aims for 50,000 bytes or less, so the pic passes either way."
    },
    { q: "Are my pics uploaded?", a: "No. Everything runs on your device, so your pics never leave it." }
  ],
  related: ["/resize-image-to-50kb", "/compress-jpeg-to-50kb", "/pic-resize-in-kb", "/20kb-photo-resize", "/photo-resizer-in-kb", "/image-resizer-in-kb"]
};
const SITE_URL = "https://2c5b6c06d4e80c3e3e532d264ac7af8f.conew.app";
const sizeLabel = (kb) => kb >= 1e3 && kb % 1e3 === 0 ? `${kb / 1e3} MB` : `${kb} KB`;
const COMPRESS_PDF_100KB = {
  path: "/compress-pdf-100kb",
  category: "compress",
  blurb: "Shrink a PDF under 100 KB for exam and job forms.",
  name: "Compress PDF 100 KB",
  title: "Compress PDF 100 KB — Free Online, No Sign Up",
  description: "Compress PDF 100 KB free online: shrink a PDF to 100 KB for forms and applications. No sign up, and your file stays on your device.",
  eyebrow: "Free · No sign-up · Files never leave your device",
  h1: "Compress PDF 100 KB",
  intro: "Use Dotboard to compress PDF 100 KB files when a form, job portal or exam application only accepts documents under 100 KB. Choose your PDF, keep the 100 KB target and download the smaller file. There's no sign up, and the PDF is compressed on your device, so it never leaves your browser.",
  panel: { kind: "pdf-compress-target", targetKB: 100, options: [100, 200, 300, 500, 1e3] },
  sections: [
    {
      id: "how",
      title: "How to compress a PDF to 100 KB",
      steps: [
        "Choose or drop your PDF in the box above.",
        "Keep the 100 KB target (or pick 200 KB, 500 KB or 1 MB) and select Compress in Dotboard.",
        "Dotboard lowers image quality and size step by step until the PDF is 100 KB or less, then shows the new size on the result card. Download it from there.",
        "If it can't get down to 100 KB, it tells you the smallest size it reached. Remove extra pages or split the PDF, then try again."
      ]
    },
    {
      id: "why",
      title: "Why 100 KB?",
      bullets: [
        "Many online application forms, job portals and exam sites limit each document to 100 KB or 200 KB.",
        "A scanned document saved as PDF is often 1–5 MB, so getting it under 100 KB means cutting 90% or more of the file.",
        "Hitting a size limit is different from just making a file smaller: the tool has to aim for the number. Dotboard keeps trying lower settings until the PDF fits, and keeps the gentlest setting that does."
      ]
    },
    {
      id: "what-changes",
      title: "What changes in your PDF",
      paragraphs: [
        "Text and vector graphics are left as they are. Photos and scanned pages are re-saved as smaller JPEG images, which is where the saving comes from. That's why scanned PDFs shrink a lot, while PDFs that are mostly text shrink only a little."
      ]
    }
  ],
  variants: {
    title: "Other sizes you may need",
    intro: "Same tool, different target. Pick a size and choose your PDF.",
    items: [
      { label: "Compress PDF to 200 KB", targetKB: 200, note: "For forms that allow a little more room.", path: "/compress-pdf-200kb" },
      { label: "Compress PDF to 300 KB", targetKB: 300, note: "For multi-page documents on a 300 KB limit.", path: "/compress-pdf-300kb" },
      { label: "Compress PDF to 1 MB", targetKB: 1e3, note: "For email attachments and larger upload limits.", path: "/compress-pdf-1mb" }
    ]
  },
  faqs: [
    {
      q: "Is there a free way to compress a PDF to 100 KB?",
      a: "Yes. Dotboard's PDF compressor is free to use, with no sign up. Check the new size on the result card before you submit the file to a form."
    },
    {
      q: "Will the PDF still look clear at 100 KB?",
      a: "Text and vector graphics stay sharp because they aren't changed. Photos and scanned pages lose the most quality, since that's where the size saving comes from. Preview the result before you download it."
    },
    {
      q: "What if my PDF can't get down to 100 KB?",
      a: "Dotboard shows the smallest size it could reach instead of pretending it worked. Remove blank or extra pages, or split the PDF and compress only the part you need. Both tools are on the same board."
    },
    {
      q: "Is my file uploaded anywhere?",
      a: "No. Compression runs in your browser, so your PDF never leaves your device."
    },
    {
      q: "Does 100 KB mean 100,000 or 102,400 bytes?",
      a: "Dotboard aims for 100,000 bytes or less, so the file passes a 100 KB limit whichever way the form counts it."
    }
  ],
  related: ["/compress-pdf-200kb", "/compress-pdf-300kb", "/compress-pdf-1mb", "/pdf-size-analyzer", "/split-pdf", "/images-to-pdf", "/pdf-file-resizer", "/reduce-pdf-file-size"]
};
const EYEBROW = "Free · No sign-up · Files never leave your device";
const MERGE_PDF = {
  path: "/merge-pdf",
  category: "organize",
  blurb: "Combine several PDFs into one file in the order you choose.",
  name: "Merge PDF",
  title: "Merge PDF — Combine PDF Files Free, No Sign Up",
  description: "Merge PDF files into one document in your browser. Choose two or more PDFs, set the order and download a single PDF. Free, no sign up, nothing leaves your device.",
  eyebrow: EYEBROW,
  h1: "Merge PDF",
  intro: "Merge PDF files into one document without sending them anywhere. Choose two or more PDFs and Dotboard joins them in the order you picked, right in your browser. You can drag the cards into a new order and merge again, or drop single pages before you do.",
  panel: { kind: "handoff", tool: "merge", accept: "pdf", multiple: true, minFiles: 2, chip: "Merge PDF", button: "Merge in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to merge PDF files",
      steps: [
        "Choose or drop two or more PDFs in the box above. They are merged in the order they are listed.",
        "Select Merge in Dotboard. The editor opens with your PDFs side by side and the merged PDF next to them, wired to its inputs.",
        "Download the merged PDF from its card.",
        "Want a different order? Drag the cards, shift-click them all and choose Merge again. Cards are joined left to right, row by row."
      ]
    },
    {
      id: "order",
      title: "Choosing the order and the pages",
      paragraphs: [
        "Every PDF is a card on the board, and the merge follows the cards' positions: left to right, then top to bottom. To leave pages out, open a PDF's Pages view, delete the pages you don't want, then select the page cards you keep together with the other PDFs and merge them."
      ]
    },
    {
      id: "what-changes",
      title: "What happens to your files",
      bullets: [
        "Pages are copied into the new PDF as they are, so text stays selectable and nothing is re-compressed.",
        "Your original PDFs stay on the board unchanged, so you can merge them again in another order.",
        "Everything runs in your browser tab. The PDFs are read from your device and the merged file is saved back to it."
      ]
    }
  ],
  faqs: [
    { q: "Is this PDF merger free?", a: "Yes. Merging PDFs in Dotboard is free and needs no account or sign up." },
    { q: "Are my PDFs sent to a server?", a: "No. The PDFs are read and merged inside your browser, so they never leave your device." },
    {
      q: "How do I change the order of the PDFs?",
      a: "Drag the PDF cards on the board into the order you want, select them all with shift-click and choose Merge. Cards are joined left to right, then row by row."
    },
    {
      q: "Can I merge only some pages of a PDF?",
      a: "Yes. Open the PDF's Pages view to turn each page into its own card, delete the ones you don't need, then select the remaining page cards and merge them."
    },
    { q: "Does merging lower the quality?", a: "No. Pages are copied over as they are, without re-compressing images or turning text into pictures." }
  ],
  related: ["/split-pdf", "/rotate-pdf", "/compress-pdf-100kb", "/images-to-pdf", "/combine-pdf-files-free", "/join-pdf-files", "/flatten-pdf-online", "/add-watermark-to-pdf", "/add-page-numbers-to-pdf"]
};
const SPLIT_PDF = {
  path: "/split-pdf",
  category: "organize",
  blurb: "Pull out pages or break a PDF into separate files.",
  name: "Split PDF",
  title: "Split PDF — Separate PDF Pages Free, No Sign Up",
  description: "Split a PDF into single pages, page ranges or one extracted PDF, right in your browser. Free, no sign up, and your file never leaves your device.",
  eyebrow: EYEBROW,
  h1: "Split PDF",
  intro: "Split a PDF into separate files without sending it anywhere. Choose a PDF and Dotboard splits it into one PDF per page in your browser. For other cuts, split it by ranges such as 1-3, 4-10, or pull out just the pages you need into a single new PDF.",
  panel: { kind: "handoff", tool: "split", accept: "pdf", chip: "Split PDF", button: "Split in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to split a PDF",
      steps: [
        "Choose or drop a PDF in the box above.",
        "Select Split in Dotboard. The editor opens and splits the PDF into one file per page, each on its own card.",
        "Download the parts you need from their cards.",
        "Need ranges instead? Select the original PDF, choose Split, pick Ranges or Extract and type the pages, for example 1-3, 4-10, 12, 15-end."
      ]
    },
    {
      id: "modes",
      title: "Three ways to split",
      bullets: [
        "Every page: one PDF per page, for the first 60 pages.",
        'Ranges: one PDF per range you type, such as 1-3, 4-10. "end" stands for the last page.',
        "Extract: the pages you list, joined into one new PDF. Handy for sending only the pages a form asks for."
      ]
    },
    {
      id: "what-changes",
      title: "What happens to your file",
      paragraphs: [
        "Pages are copied into the new PDFs as they are, so text and images keep their quality. The original PDF stays on the board, so you can split it again another way. The work happens in your browser, and the PDF never leaves your device."
      ]
    }
  ],
  faqs: [
    { q: "Is splitting a PDF free?", a: "Yes. The PDF splitter in Dotboard is free to use, with no account or sign up." },
    { q: "Is my PDF sent anywhere?", a: "No. Dotboard splits the PDF inside your browser, so the file stays on your device." },
    {
      q: "How do I split a PDF by page ranges?",
      a: "Select the PDF card, choose Split, pick Ranges and type the ranges separated by commas, for example 1-3, 4-10, 12. Each range becomes its own PDF."
    },
    {
      q: "How do I extract a few pages into one PDF?",
      a: "Choose Split, pick Extract and list the pages you want, such as 2, 5-7. Dotboard makes one PDF with just those pages."
    },
    {
      q: "Is there a page limit?",
      a: "Splitting into single pages covers the first 60 pages of a PDF. Ranges and Extract work with any page in the document."
    }
  ],
  related: ["/merge-pdf", "/rotate-pdf", "/pdf-to-zip", "/compress-pdf-100kb"]
};
const ROTATE_PDF = {
  path: "/rotate-pdf",
  category: "organize",
  blurb: "Turn sideways or upside-down pages the right way round.",
  name: "Rotate PDF",
  title: "Rotate PDF — Turn All PDF Pages 90° or 180°, Free",
  description: "Rotate a whole PDF in your browser: turn every page 90°, 180° or 270° and download one rotated PDF, or turn single pages. Free, no sign up, and your file never leaves your device.",
  eyebrow: EYEBROW,
  h1: "Rotate PDF",
  intro: "Rotate PDF files that came out sideways or upside down. Choose a PDF, pick 90°, 180° or 270°, and Dotboard turns every page and gives you one rotated PDF to download. If only some pages are wrong, open the PDF's pages as cards and turn just those. It all happens in your browser.",
  panel: { kind: "handoff", tool: "rotate", accept: "pdf", chip: "Rotate PDF", button: "Rotate in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to rotate a whole PDF",
      steps: [
        "Choose or drop a PDF in the box above.",
        "Select Rotate in Dotboard. The editor opens with your PDF and the Rotate all pages panel.",
        "Pick 90° (a quarter turn clockwise), 180° (upside down) or 270° (a quarter turn counter-clockwise).",
        "Select Rotate all pages. A new rotated PDF appears next to the original. Select it and choose Download."
      ]
    },
    {
      id: "single",
      title: "Rotate only some pages",
      steps: [
        "Select the PDF card and choose Pages. Each page becomes its own card.",
        "Select a page card and choose Rotate. Each click turns it 90° clockwise.",
        "Open the convert menu on the original PDF and choose Rebuild from pages to get one PDF with your changes."
      ],
      bullets: [
        "Delete blank or extra pages with the Delete button on a page card before you rebuild.",
        "Page cards are made for the first 60 pages of a PDF. Rotate all pages works on every page, however many there are."
      ]
    },
    {
      id: "what-changes",
      title: "What happens to your file",
      paragraphs: [
        "Rotating changes the page's orientation only. Text stays selectable and images aren't re-compressed. Your original PDF stays on the board, and everything runs in your browser, so the file never leaves your device."
      ]
    }
  ],
  faqs: [
    { q: "Is rotating a PDF free?", a: "Yes. Rotating PDF pages in Dotboard is free and needs no sign up." },
    { q: "Can I rotate every page at once?", a: "Yes. Choose 90°, 180° or 270° and select Rotate all pages. You get one new PDF with every page turned." },
    { q: "Can I rotate just one page?", a: "Yes. Choose Pages on the PDF card, rotate only the page cards that need it, then choose Rebuild from pages in the PDF's convert menu." },
    {
      q: "How do I rotate a PDF 180 degrees?",
      a: "Pick 180° in the Rotate all pages panel. For a single page, click Rotate on its page card twice."
    },
    { q: "Is my PDF sent to a server?", a: "No. The pages are rotated inside your browser, so the PDF stays on your device." }
  ],
  related: ["/merge-pdf", "/split-pdf", "/compress-pdf-100kb", "/flatten-pdf-online", "/add-watermark-to-pdf", "/add-page-numbers-to-pdf"]
};
const PDF_TO_EPUB = {
  path: "/pdf-to-epub",
  category: "convert",
  blurb: "Make a PDF readable on e-readers as an EPUB.",
  name: "PDF to EPUB",
  title: "PDF to EPUB Converter — Free, No Sign Up",
  description: "Convert PDF to EPUB in your browser for e-readers and reading apps. Works with Bengali, Hindi, Tamil, Thai and Latin text. Free, no sign up, files stay on your device.",
  eyebrow: EYEBROW,
  h1: "PDF to EPUB",
  intro: "Convert PDF to EPUB so a document reflows on an e-reader or phone instead of being stuck at page size. Choose a PDF and Dotboard reads its text and images and builds an EPUB in your browser, with the first page as the cover. It handles Bengali, Hindi, Tamil, Thai and Latin text.",
  panel: { kind: "handoff", tool: "to-epub", accept: "pdf", chip: "PDF → EPUB", button: "Convert in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to convert PDF to EPUB",
      steps: [
        "Choose or drop a PDF in the box above.",
        "Select Convert in Dotboard. The editor opens with your PDF and converts it to EPUB.",
        "Use Preview on the EPUB card to check the text, then download it.",
        "Open the EPUB in your reading app or send it to your e-reader."
      ]
    },
    {
      id: "works-best",
      title: "What converts well",
      bullets: [
        "PDFs with a real text layer, such as documents exported from Word or Google Docs, and most e-books.",
        "Text in Bengali, Hindi, Tamil, Thai and Latin scripts. Some PDFs store Indic text in a way that can't be read back cleanly, so check the preview before you download.",
        "Scanned PDFs are pictures of pages with no text to reflow. Dotboard tells you when that's the case, and you can turn the pages into images instead."
      ]
    },
    {
      id: "what-changes",
      title: "What changes in the EPUB",
      paragraphs: [
        "An EPUB is reflowable: the reader app sets the font size and line breaks, so the PDF's exact page layout isn't kept. Text, headings and images are carried over, and the first page becomes the cover. The conversion runs in your browser, so the PDF never leaves your device."
      ]
    }
  ],
  faqs: [
    { q: "Is this PDF to EPUB converter free?", a: "Yes. Converting PDF to EPUB in Dotboard is free and needs no sign up." },
    { q: "Is my PDF sent to a server?", a: "No. The conversion runs inside your browser, so your PDF never leaves your device." },
    {
      q: "Does it work with Hindi, Bengali or Tamil PDFs?",
      a: "Yes, when the PDF has a real text layer. Bengali, Hindi, Tamil, Thai and Latin text are supported. Some PDFs store Indic text with fonts that don't map back to proper characters; preview the EPUB to make sure the text reads correctly."
    },
    {
      q: "Why didn't my scanned PDF convert?",
      a: "A scanned PDF holds pictures of pages, not text, so there's nothing to reflow into an EPUB. Dotboard says so instead of making an empty book, and offers PDF to images instead."
    },
    {
      q: "Will the EPUB look exactly like the PDF?",
      a: "No. EPUB text reflows to fit the screen, so page layout, columns and exact fonts change. The text, headings and images are kept."
    }
  ],
  related: ["/pdf-to-handwriting", "/word-to-pdf", "/ocr-pdf", "/split-pdf", "/pdf-to-zip", "/compress-pdf-100kb"]
};
const WORD_TO_PDF = {
  path: "/word-to-pdf",
  category: "convert",
  blurb: "Turn a DOCX file into a PDF, Indian scripts included.",
  name: "Word to PDF",
  title: "Word to PDF — Convert DOCX to PDF Free, No Sign Up",
  description: "Convert Word to PDF in your browser: turn a .docx file into a PDF, with Bengali, Hindi, Tamil and Thai text supported. Free, no sign up, files stay on your device.",
  eyebrow: EYEBROW,
  h1: "Word to PDF",
  intro: "Convert Word to PDF without installing anything or sending your document away. Choose a .docx file and Dotboard turns its text, headings, lists and images into a PDF in your browser. Bengali, Hindi, Tamil and Thai text gets a matching font, so it shows up correctly in the PDF.",
  panel: { kind: "handoff", tool: "to-pdf", accept: "docx", chip: "Word → PDF", button: "Convert in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to convert Word to PDF",
      steps: [
        "Choose or drop a Word document (.docx) in the box above.",
        "Select Convert in Dotboard. The editor opens with your document and converts it to PDF.",
        "Check the result on the PDF card and download it.",
        "Need it smaller for a form? Choose Compress on the PDF card and pick a target size."
      ]
    },
    {
      id: "scripts",
      title: "Indian scripts and other languages",
      paragraphs: [
        "Dotboard picks a Noto font for Bengali, Hindi (Devanagari), Tamil and Thai text and places each glyph itself, so letters and vowel signs stay together in the PDF. Latin text uses Noto Sans."
      ]
    },
    {
      id: "what-changes",
      title: "What to expect",
      bullets: [
        "Text, headings, lists and images are carried over. Word's exact page layout, fonts and page breaks are not copied, so the PDF can look different from the original.",
        "Only .docx files are supported. Save older .doc files as .docx in Word first.",
        "The conversion runs in your browser, so the document never leaves your device."
      ]
    }
  ],
  faqs: [
    { q: "Is converting Word to PDF free?", a: "Yes. Dotboard converts .docx files to PDF for free, with no sign up." },
    { q: "Is my document sent to a server?", a: "No. The conversion runs inside your browser, so the document stays on your device." },
    {
      q: "Does it work with Hindi, Bengali or Tamil documents?",
      a: "Yes. Bengali, Hindi, Tamil and Thai text gets a matching Noto font in the PDF, so it shows correctly instead of as empty boxes."
    },
    {
      q: "Will the PDF look exactly like my Word file?",
      a: "Not always. Dotboard keeps the text, headings, lists and images but sets its own clean layout, so fonts, margins and page breaks can differ from Word."
    },
    { q: "Can I convert .doc files?", a: "Not yet. Open the file in Word or a free office app, save it as .docx, then convert it here." }
  ],
  related: ["/image-to-word-converter", "/text-to-pdf", "/pdf-to-handwriting", "/pdf-to-epub", "/compress-pdf-100kb", "/merge-pdf"]
};
const TEXT_TO_PDF = {
  path: "/text-to-pdf",
  category: "convert",
  blurb: "Turn a .txt file or pasted text into a clean PDF, Indian scripts included.",
  name: "Text to PDF",
  title: "Text to PDF — Convert TXT or Pasted Text Free, No Sign Up",
  description: "Convert text to PDF in your browser: choose a .txt file or paste your text and download a PDF. Hindi, Bengali, Tamil and Thai supported. Free, no sign up, nothing leaves your device.",
  eyebrow: EYEBROW,
  h1: "Text to PDF",
  intro: "Convert text to PDF when a form, a teacher or a client wants a PDF and all you have is plain text. Choose a .txt file, or paste or type your text in the box, and Dotboard turns the text into a PDF right in your browser. Hindi, Bengali, Tamil and Thai text gets a matching font, so it reads correctly instead of turning into empty boxes.",
  panel: { kind: "handoff", tool: "to-pdf", accept: "txt", typeText: true, chip: "TXT → PDF", button: "Make PDF in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to convert text to PDF",
      steps: [
        "Choose or drop a .txt file in the box above, or paste your text into the text box.",
        "Select Make PDF in Dotboard. The editor opens with your text file and converts it to PDF.",
        "Check the result on the PDF card and download it.",
        "Need it under a size limit? Choose Compress on the PDF card and pick a target such as 100 KB."
      ]
    },
    {
      id: "text-into-pdf",
      title: "Turn text into PDF without a word processor",
      paragraphs: [
        "You don't need Word, Google Docs or a print-to-PDF trick to put text into PDF form. Notes, logs, code snippets, letters and copied web text all work: Dotboard keeps your line breaks and blank lines, wraps long lines to fit the page and adds new pages as the text grows."
      ]
    },
    {
      id: "scripts",
      title: "Hindi, Bengali, Tamil and Thai text",
      paragraphs: [
        "Plain-text PDF tools often show Indian scripts as boxes or broken letters. Dotboard picks a Noto font for Devanagari (Hindi, Marathi), Bengali, Tamil and Thai and places each glyph itself, so vowel signs and joined letters stay together. Latin text uses Noto Sans. Mixed-language text in one file works too."
      ]
    },
    {
      id: "what-changes",
      title: "What to expect",
      bullets: [
        "A .txt file has no bold, colours or images, so the PDF is clean, readable text on plain pages.",
        "UTF-8 text files work best. That's the default for Notepad, TextEdit and most editors today.",
        "The conversion runs in your browser, so your text never leaves your device."
      ]
    }
  ],
  faqs: [
    { q: "Is converting text to PDF free?", a: "Yes. Making a PDF from a .txt file or pasted text in Dotboard is free and needs no sign up." },
    { q: "Can I paste text instead of choosing a file?", a: "Yes. Paste or type into the text box above and select Make PDF in Dotboard. The text is handed to the editor as a .txt file and converted to PDF." },
    {
      q: "Does it work with Hindi or Bengali text?",
      a: "Yes. Hindi, Bengali, Tamil and Thai text gets a matching Noto font in the PDF, so the letters show correctly instead of as empty boxes."
    },
    { q: "Is my text sent to a server?", a: "No. The PDF is made inside your browser, so your text stays on your device." },
    {
      q: "Can I convert a Word document too?",
      a: "Yes. For .docx files, use Word to PDF, which also keeps headings, lists and images."
    }
  ],
  related: ["/word-to-pdf", "/pdf-to-handwriting", "/pdf-to-audio", "/compress-pdf-100kb", "/merge-pdf"]
};
const IMAGES_TO_PDF = {
  path: "/images-to-pdf",
  category: "convert",
  blurb: "Combine JPG and PNG images into one PDF.",
  name: "Images to PDF",
  title: "Images to PDF — Combine JPG & PNG Into One PDF, Free",
  description: "Turn images into one PDF in your browser: JPG, PNG or WebP, one image per page, in the order you pick them. Free, no sign up, and nothing leaves your device.",
  eyebrow: EYEBROW,
  h1: "Images to PDF",
  intro: "Turn images into a PDF, whether it's photos of a document, scanned pages or screenshots. Choose one or more images and Dotboard puts each one on its own page of a single PDF, in the order you picked them. You can rearrange them on the board and make the PDF again whenever you like. It all happens in your browser, so your photos stay on your device.",
  panel: { kind: "handoff", tool: "images-pdf", accept: "image", multiple: true, chip: "Images → PDF", button: "Make PDF in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to convert images to PDF",
      steps: [
        "Choose or drop your images (JPG, PNG or WebP) in the box above. Pages follow the order of the list, so add them in the order you want.",
        "Select Make PDF in Dotboard. The editor opens with your images and a PDF made from them.",
        "Download the PDF from its card.",
        "Want another order? Drag the images, shift-click them all, open the convert menu on one of them and choose PDF. Pages follow the images left to right, row by row."
      ]
    },
    {
      id: "tips",
      title: "Good to know",
      bullets: [
        "Each image becomes one page of the PDF.",
        "Your images stay on the board next to the PDF, so you can change the order and make it again.",
        "If a form limits the file size, choose Compress on the PDF card and pick a target such as 100 KB or 200 KB."
      ]
    }
  ],
  faqs: [
    { q: "Is converting images to PDF free?", a: "Yes. Making a PDF from images in Dotboard is free and needs no sign up." },
    { q: "Are my photos sent to a server?", a: "No. The PDF is made inside your browser, so your images never leave your device." },
    { q: "Which image formats can I use?", a: "Common formats such as JPG, PNG and WebP. Each image becomes its own page." },
    {
      q: "How do I set the page order?",
      a: "The first PDF follows the order you picked the images in, as shown in the list above the button. To change it, remove an image from the list and add it again. In the editor you can also drag the images, select them all and choose PDF from the convert menu; that PDF follows the images left to right, row by row."
    },
    {
      q: "Can I make the PDF smaller?",
      a: "Yes. Choose Compress on the PDF card and pick a target size such as 100 KB, 200 KB, 500 KB or 1 MB."
    }
  ],
  related: ["/merge-pdf", "/pdf-to-zip", "/compress-pdf-100kb", "/word-to-pdf", "/image-to-word-converter", "/convert-photo-to-pdf-free"]
};
const PDF_TO_ZIP = {
  path: "/pdf-to-zip",
  category: "convert",
  blurb: "Save every PDF page as an image in one ZIP.",
  name: "PDF to ZIP",
  title: "PDF to ZIP — Save Every PDF Page as an Image, Free",
  description: "Convert PDF to ZIP in your browser: every page becomes a PNG or JPG image, all in one ZIP file. Pick the resolution. Free, no sign up, nothing leaves your device.",
  eyebrow: EYEBROW,
  h1: "PDF to ZIP",
  intro: "Convert PDF to ZIP when you need every page as a separate image: for slides, social posts, a website or an upload form that only takes pictures. Choose a PDF and Dotboard turns each page into a PNG image and packs them all into one ZIP, right in your browser. Prefer JPG or a sharper print resolution? Change it on the board and make the ZIP again.",
  panel: { kind: "handoff", tool: "to-zip", accept: "pdf", chip: "PDF → ZIP", button: "Make ZIP in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to convert a PDF to a ZIP of images",
      steps: [
        "Choose or drop a PDF in the box above.",
        "Select Make ZIP in Dotboard. The editor opens with your PDF and a ZIP card wired to it, holding one PNG per page at 150 DPI.",
        "Select the ZIP card and choose Download.",
        "Want JPG or another resolution? Select the PDF, choose To ZIP, pick PNG or JPG, 72, 150 or 300 DPI and the JPG quality, then select Make ZIP."
      ]
    },
    {
      id: "settings",
      title: "Choosing format and resolution",
      bullets: [
        "PNG keeps text and lines crisp. Files are larger, especially for photos and scans.",
        "JPG makes much smaller files and suits photos and scanned pages. Lower the quality slider for smaller files still.",
        "72 DPI is enough for quick previews, 150 DPI suits screens and the web, and 300 DPI is for printing.",
        "Images are named after your PDF and numbered by page (report-p01.png, report-p02.png, …), so they stay in order."
      ]
    },
    {
      id: "batch",
      title: "Many PDFs at once",
      paragraphs: [
        "Select the PDF and its ZIP card and save them as a pipeline. Drop many PDFs on the pipeline and Dotboard renders every page of every PDF with the same settings, then gives you one ZIP."
      ]
    },
    {
      id: "what-changes",
      title: "What happens to your file",
      paragraphs: [
        "Each page is drawn as it appears on screen, with a white background, and saved as an image. Images can't be searched or copied as text. Your PDF stays on the board unchanged, and everything runs in your browser, so the file never leaves your device."
      ]
    }
  ],
  faqs: [
    { q: "Is converting PDF to ZIP free?", a: "Yes. Turning a PDF into a ZIP of page images in Dotboard is free and needs no sign up." },
    { q: "Is my PDF uploaded anywhere?", a: "No. The pages are rendered and zipped inside your browser, so the PDF never leaves your device." },
    {
      q: "Can I get JPG instead of PNG?",
      a: "Yes. Select the PDF on the board, choose To ZIP and pick JPG. You can set the JPG quality and the resolution (72, 150 or 300 DPI) before you make the ZIP."
    },
    {
      q: "Which resolution should I pick?",
      a: "150 DPI is a good default for screens, slides and websites. Choose 300 DPI if you plan to print the pages, and 72 DPI for small previews."
    },
    {
      q: "Is there a page limit?",
      a: "Dotboard makes images of the first 100 pages of a PDF. For longer documents, split the PDF first and make a ZIP of each part."
    }
  ],
  related: ["/split-pdf", "/images-to-pdf", "/ocr-pdf", "/compress-pdf-100kb"]
};
const OCR_PDF = {
  path: "/ocr-pdf",
  category: "extract",
  blurb: "Make scanned PDFs searchable in English, Hindi, Bengali, Tamil and Thai.",
  name: "OCR PDF",
  title: "OCR PDF — Make Scanned PDFs Searchable Free, No Sign Up",
  description: "OCR PDF free in your browser: turn a scanned PDF or photo into a searchable PDF or a .txt file. English, Hindi, Bengali, Tamil and Thai. Nothing leaves your device.",
  eyebrow: EYEBROW,
  h1: "OCR PDF",
  intro: "A scanned PDF is just pictures of pages, so you can't search it, select a line or copy a paragraph out of it. Dotboard's OCR PDF tool reads the text on each page and gives you back a searchable PDF that looks exactly like the original, plus the text as a .txt file. It reads English, Hindi, Bengali, Tamil and Thai, and the text recognition runs in your browser, so your document never leaves your device.",
  panel: { kind: "handoff", tool: "ocr", accept: "pdf-image", langs: true, chip: "OCR PDF", button: "Run OCR in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to OCR a scanned PDF",
      steps: [
        "Choose or drop a scanned PDF, or a photo or screenshot of a page, in the box above.",
        "Pick the languages written in it. For a Hindi form with some English, select both Hindi and English.",
        "Select Run OCR in Dotboard. The editor opens and reads the pages one at a time, showing which page it is on.",
        "When it finishes, two cards appear next to your file: the searchable PDF and the .txt file. Select either one and choose Download."
      ]
    },
    {
      id: "what-you-get",
      title: "What you get",
      bullets: [
        "A searchable PDF: your original pages, unchanged, with an invisible text layer on top. You can search it with Ctrl+F, select text and copy it.",
        "A .txt file with the text of every page, marked page by page, ready to paste into a document or an email.",
        "Images work too: OCR a photo of a page, a screenshot or a scanned JPG or PNG, and get a searchable one-page PDF and its text.",
        "Once a PDF has a text layer, you can convert it on the board to EPUB, Markdown or plain text like any other PDF."
      ]
    },
    {
      id: "languages",
      title: "Languages: English, Hindi, Bengali, Tamil and Thai",
      paragraphs: [
        "Choose up to three languages per run. Pick only the ones in the document: extra languages make OCR slower and can lower accuracy.",
        "The first time you run OCR, your browser downloads the OCR engine (about 4 MB) and the data for each language you picked (about 1 to 3 MB each). That happens once; after that it is kept in your browser. Only the engine and language data are downloaded. Your PDF is never sent anywhere."
      ]
    },
    {
      id: "tips",
      title: "Tips for better results",
      bullets: [
        "Clear, straight scans read best. Blurry photos, tilted pages, handwriting and very small print give more mistakes.",
        "Only need part of a page? In the editor, open OCR on the card, choose Select areas and drag a box around each part you want, such as the article column. Sidebars and menus outside the boxes are skipped, and the boxes are read in the order you draw them. It works with touch too.",
        "Check important details such as names, numbers and dates against the original. OCR is never perfect.",
        "Long documents take a while, because every page is read on your device. Split a long PDF and OCR the pages you need."
      ]
    }
  ],
  faqs: [
    { q: "Is OCR PDF free?", a: "Yes. Making a scanned PDF searchable in Dotboard is free and needs no sign up." },
    {
      q: "Is my PDF uploaded to a server?",
      a: "No. Text recognition runs in your browser. The only downloads are the OCR engine and the language data, which come to your browser the first time; your document stays on your device."
    },
    {
      q: "Does it work for Hindi, Bengali, Tamil and Thai?",
      a: "Yes. Select the language before you start; you can combine up to three, such as Hindi and English. Accuracy depends on how clear the scan is, so check the result against the original."
    },
    {
      q: "Will the searchable PDF look different?",
      a: "No. The original pages stay as they are and the recognised text is added as an invisible layer, so the PDF looks the same but can be searched and copied from. If a PDF is damaged or locked against editing, Dotboard rebuilds it from page images instead."
    },
    {
      q: "Is there a page limit?",
      a: "Dotboard reads the first 50 pages of a PDF. For longer documents, split the PDF first and OCR each part."
    },
    {
      q: "Can it read handwriting?",
      a: "Not reliably. The OCR is made for printed text. Neat block letters sometimes work, but joined-up handwriting usually doesn't."
    },
    {
      q: "Why is the first run slower?",
      a: "The OCR engine and language data are downloaded the first time. Later runs reuse them. Each page also takes a few seconds to read, depending on your device."
    }
  ],
  related: ["/image-to-word-converter", "/pdf-to-audio", "/pdf-to-handwriting", "/pdf-to-epub", "/split-pdf", "/compress-pdf-100kb"]
};
const IMAGE_TO_WORD = {
  path: "/image-to-word-converter",
  category: "convert",
  blurb: "Turn a photo or screenshot of text into an editable Word document.",
  name: "Image to Word",
  title: "Image to Word Converter — Free, Editable DOCX, No Sign Up",
  description: "Free image to Word converter in your browser: turn a JPG, PNG or screenshot of text into an editable .docx file. English, Hindi, Bengali, Tamil and Thai. Nothing leaves your device.",
  eyebrow: EYEBROW,
  h1: "Image to Word Converter",
  intro: "Have a photo of a printed page, a screenshot or a scanned form that you need to edit? Dotboard's image to Word converter reads the text in the picture and gives you an editable Word document (.docx) you can open in Microsoft Word, Google Docs or LibreOffice. It reads English, Hindi, Bengali, Tamil and Thai, and the text recognition runs in your browser, so your image never leaves your device.",
  panel: { kind: "handoff", tool: "ocr-docx", accept: "pdf-image", langs: true, chip: "Image to Word", button: "Convert to Word in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to convert an image to Word",
      steps: [
        "Choose or drop a JPG, PNG or WebP image of text in the box above. A scanned PDF works too.",
        "Pick the languages written in it. For a Bengali notice with some English, select both Bengali and English.",
        "Select Convert to Word in Dotboard. The editor opens and reads the text, showing its progress.",
        "When it finishes, a Word card appears next to your image. Select it and choose Download to save the .docx file."
      ]
    },
    {
      id: "what-you-get",
      title: "What you get",
      bullets: [
        "An editable .docx file with the text from your image. Each block of text becomes its own paragraph, and line breaks are kept, so it reads in the same order as the original.",
        "Plain, editable text: you can change words, copy lines and restyle it in Word like any other document.",
        "Pictures, tables and the exact layout of the original are not copied, only the text. Fonts and spacing use your word processor's defaults.",
        "Need the text in another form? On the board you can also make a .txt file or a searchable PDF from the same image."
      ]
    },
    {
      id: "languages",
      title: "Languages: English, Hindi, Bengali, Tamil and Thai",
      paragraphs: [
        "Choose up to three languages per image. Pick only the ones in the picture: extra languages make reading slower and can lower accuracy.",
        "The first time you convert, your browser downloads the text recognition engine (about 4 MB) and the data for each language you picked. That happens once; after that it is kept in your browser. Your image is never sent anywhere.",
        "Hindi, Bengali, Tamil and Thai text is saved as real Unicode text, so it stays editable and searchable in Word. To display it, your computer needs a font for that script; Windows, macOS, Android and iOS include one."
      ]
    },
    {
      id: "tips",
      title: "Tips for better results",
      bullets: [
        "Use a sharp, well-lit photo taken straight on. Blurry, tilted or very small text gives more mistakes.",
        "Crop away anything that isn't text, such as the edge of the desk or a hand holding the page. Or, in the editor, open OCR on the image, choose Select areas and drag a box around just the part you want, such as the article in a screenshot. Menus and sidebars outside the boxes are skipped.",
        "Printed text reads best. Handwriting usually doesn't convert reliably.",
        "Always check names, numbers and dates against the original. Text recognition is never perfect."
      ]
    }
  ],
  faqs: [
    { q: "Is this image to Word converter free?", a: "Yes. Converting an image to an editable Word document in Dotboard is free and needs no sign up." },
    {
      q: "Is my image uploaded to a server?",
      a: "No. The text is read in your browser. The only downloads are the recognition engine and the language data, which come to your browser the first time; your image stays on your device."
    },
    {
      q: "Which image formats work?",
      a: "JPG, PNG, WebP and other images your browser can open, including screenshots and phone photos. You can also convert a scanned PDF of up to 50 pages."
    },
    {
      q: "Will the Word file look exactly like my image?",
      a: "No. You get the text, in reading order, as editable paragraphs. Pictures, tables, columns and the original fonts are not recreated."
    },
    {
      q: "Does it work for Bengali, Hindi, Tamil and Thai?",
      a: "Yes. Select the language before you start; you can combine up to three, such as Bengali and English. Accuracy depends on how clear the image is, so check the result against the original."
    },
    {
      q: "Can it read handwriting?",
      a: "Not reliably. It is made for printed text. Neat block letters sometimes work, but joined-up handwriting usually doesn't."
    }
  ],
  related: ["/ocr-pdf", "/word-to-pdf", "/images-to-pdf", "/compress-image", "/pdf-to-epub"]
};
const PDF_TO_HANDWRITING = {
  path: "/pdf-to-handwriting",
  category: "convert",
  blurb: "Write the text of a PDF, Word file or typed note in a handwriting font, as a PDF.",
  name: "PDF to Handwriting",
  title: "PDF to Handwriting — Text to Handwritten PDF Pages, Free",
  description: "Turn the text of a PDF, Word or text file, or anything you type, into handwriting-style PDF pages on lined, plain or grid paper. Blue or black ink, Hindi too. Free, in your browser.",
  eyebrow: EYEBROW,
  h1: "PDF to Handwriting",
  intro: "Turn typed text into pages that look handwritten. Choose a PDF, a Word document or a .txt file, or just type or paste your text, and Dotboard writes it out in a handwriting font on lined, plain or grid paper, then saves the pages as a PDF. Pick the font, blue or black ink, the margins and how much natural wobble the writing has. Kalam also writes Hindi and other Devanagari text. It all runs in your browser, so your text never leaves your device.",
  panel: { kind: "handoff", tool: "hand", accept: "pdf-docx-txt", typeText: true, chip: "PDF → Handwriting", button: "Write it in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to convert a PDF to handwriting",
      steps: [
        "Choose or drop a PDF, Word (.docx) or .txt file in the box above, or type or paste your text instead.",
        "Select Write it in Dotboard. The editor opens and writes the text in blue ink on lined A4 paper, wired to your file as a new PDF card.",
        "To change the look, select your file, choose Handwriting, and pick the font, ink, paper, page size, wobble and margins. You can edit the text there too.",
        "Select Write it out, then select the new PDF card and choose Download."
      ]
    },
    {
      id: "options",
      title: "Fonts, ink and paper",
      bullets: [
        "Three handwriting fonts: Caveat (a quick pen style), Indie Flower (round and friendly) and Kalam, which writes both English and Hindi (Devanagari).",
        "Blue or black ink, like a ballpoint pen.",
        "Lined notebook paper with a red margin line, plain white paper, or grid paper, in A4 or US Letter size.",
        "Natural wobble: Neat keeps every line straight; Slight and More let lines drift a little and letters shift and tilt slightly, so the page looks less printed.",
        "Narrow, normal or wide margins."
      ]
    },
    {
      id: "hindi",
      title: "Hindi and other languages",
      paragraphs: [
        "Pick Kalam to write Hindi, Marathi, Nepali or Sanskrit text in a handwriting style. When your text is in Devanagari, Dotboard chooses Kalam for you. Bengali, Tamil and Thai text is written in a clear standard font, because we haven't found a free handwriting font for them that we're happy with."
      ]
    },
    {
      id: "what-changes",
      title: "What you get",
      paragraphs: [
        "A new PDF with one handwritten-style page after another. Each page is drawn as an image, so the text in it can't be searched or copied. Headings, lists and paragraphs come across as lines of text; pictures, tables and the original layout don't. Your original file stays on the board unchanged, and nothing is uploaded."
      ]
    }
  ],
  faqs: [
    { q: "Is PDF to Handwriting free?", a: "Yes. Turning text into handwriting-style PDF pages in Dotboard is free and needs no sign up." },
    { q: "Is my file uploaded anywhere?", a: "No. The text is read and the pages are drawn inside your browser. The fonts come from Dotboard's own site; your file and text stay on your device." },
    {
      q: "Can I type text instead of using a PDF?",
      a: "Yes. Type or paste it in the box above, or edit the text in the Handwriting options in the editor before you write it out."
    },
    {
      q: "Does it work with scanned PDFs?",
      a: "A scanned PDF is only pictures of pages, so there is no text to write. Run OCR on it first in Dotboard, then use the text it reads."
    },
    { q: "Can it write in Hindi?", a: "Yes. Choose the Kalam font, which writes Devanagari as well as English." },
    {
      q: "Will it look like my own handwriting?",
      a: "No. It uses ready-made handwriting fonts, so it looks hand-written but not like any one person's writing."
    },
    { q: "Is there a page limit?", a: "Dotboard writes up to 60 pages at a time. For longer texts, split the text and write each part." }
  ],
  related: ["/pdf-to-audio", "/word-to-pdf", "/ocr-pdf", "/pdf-to-epub", "/merge-pdf"]
};
const PDF_TO_AUDIO = {
  path: "/pdf-to-audio",
  category: "convert",
  blurb: "Listen to a PDF, Word file or text page by page, or save it as a WAV audio file.",
  name: "PDF to Audio",
  title: "PDF to Audio — Read PDF Aloud or Save as Audio, Free",
  description: "Listen to a PDF, Word or text file read aloud page by page, with speed and voice controls, or save English text as a WAV audio file. Free, in your browser, no upload.",
  eyebrow: EYEBROW,
  h1: "PDF to Audio",
  intro: "Have a PDF read aloud to you. Choose a PDF, a Word document or a .txt file, or type or paste your text, and Dotboard reads it page by page while it highlights each sentence as it's spoken. Pause, skip pages, change the speed and pick a voice. To keep it, make an English WAV audio file with a voice that runs inside your browser. Your file is never uploaded.",
  panel: { kind: "handoff", tool: "audio", accept: "pdf-docx-txt", typeText: true, chip: "PDF → Audio", button: "Open in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to convert a PDF to audio",
      steps: [
        "Choose or drop a PDF, Word (.docx) or .txt file in the box above, or type or paste your text instead.",
        "Select Open in Dotboard. The editor opens with your file and the PDF to Audio panel showing page 1.",
        "To listen, select Play. Use the arrows to move between pages, and pick a speed and a voice.",
        "To save an audio file, choose Download audio, pick an English voice and select Make WAV file. The file downloads when it's ready."
      ]
    },
    {
      id: "listen",
      title: "Listen: read aloud page by page",
      bullets: [
        "Reads one page at a time and moves on by itself; the sentence being read is highlighted.",
        "Play and pause, previous and next page.",
        "Speeds from 0.75× to 2×.",
        "Any voice your browser offers. The list depends on your device: Windows, macOS, Android and iOS each come with their own voices, and some include Hindi.",
        "Starts straight away, with nothing to download."
      ]
    },
    {
      id: "download",
      title: "Download: save it as an audio file",
      paragraphs: [
        "Dotboard can also make a WAV file from the text, using open Piper voices that run inside your browser: an English female or male voice (US accent). Hindi audio files are not available yet, because the open Hindi voices we found do not allow use in a public tool. Nothing is sent to a server to make the audio.",
        "The first time you use a voice, your browser downloads it once: each voice is about 63 MB, plus about 19 MB for the speech engine they share, so the first run downloads about 82 MB. After that they load from your browser's storage. Making the audio takes time on your own device: in our test on a desktop computer, a minute of speech took about 25 seconds to make, so a long PDF can take many minutes, and phones are slower. WAV files are large, about 2.6 MB per minute of speech, and one file holds up to 60,000 characters, which is roughly an hour."
      ]
    },
    {
      id: "scanned",
      title: "Scanned PDFs",
      paragraphs: [
        "A scanned PDF is only pictures of pages, so there's no text to read. Run OCR on it first in Dotboard, which reads English, Hindi, Bengali, Tamil and Thai, then open PDF to Audio on the text it reads."
      ]
    }
  ],
  faqs: [
    { q: "Is PDF to Audio free?", a: "Yes. Listening and making audio files in Dotboard are free and need no sign up." },
    {
      q: "Is my file uploaded anywhere?",
      a: "No. The text is read from your file inside your browser. Audio files are made on your device too. When you listen, your browser's own voices read the text; some online voices, such as the Google voices in Chrome, send the text being read to that company's speech service, so pick a voice without the word online if you'd rather they didn't."
    },
    { q: "Can it read Hindi?", a: "Yes. For listening, choose a Hindi voice if your device has one. Hindi audio files (WAV) are not available yet; listening in Hindi works." },
    { q: "Can I save the audio as MP3?", a: "Not yet. Dotboard saves WAV files, which play in every music app and browser and can be converted to MP3 with any audio converter." },
    { q: "Why does the first download take a while?", a: "The voice and speech engine, about 82 MB together, are downloaded once the first time. Later files start straight away." },
    { q: "Does it work with scanned PDFs?", a: "A scanned PDF has no text to read. Run OCR on it first in Dotboard, then use the text it reads." },
    { q: "Does it read tables and images?", a: "It reads the text in reading order. Pictures are skipped, and tables are read row by row as plain text." }
  ],
  related: ["/ocr-pdf", "/pdf-to-handwriting", "/pdf-to-epub", "/word-to-pdf", "/split-pdf"]
};
const PDF_SIZE_ANALYZER = {
  path: "/pdf-size-analyzer",
  category: "compress",
  blurb: "See what makes a PDF heavy and wire the fix in one click.",
  name: "PDF Size Analyzer",
  title: "PDF Size Analyzer — See What Makes Your PDF So Large, Free",
  description: "Find out why a PDF is so big: see how much space images, fonts, page content and metadata take, and the largest images by page. Free, in your browser, nothing uploaded.",
  eyebrow: EYEBROW,
  h1: "PDF Size Analyzer",
  intro: "Wondering why a PDF is so large? Dotboard's PDF Size Analyzer opens the file in your browser and shows what takes up the space: images, fonts, page content, metadata and the rest, as a simple bar with sizes and percentages. It lists the largest images with the page they're on and suggests what to do next, such as compressing the PDF to a target size in one click. Your file never leaves your device.",
  panel: { kind: "handoff", tool: "size", accept: "pdf", chip: "PDF size analyzer", button: "Analyze in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to check what makes a PDF large",
      steps: [
        "Choose or drop a PDF in the box above.",
        "Select Analyze in Dotboard. The editor opens with your PDF and its size breakdown.",
        "Read the bar and the list: how much is images, fonts, page content, metadata and other, plus the largest images and their pages.",
        "Follow a tip, or select Compress to make a smaller copy wired to your PDF. Other sizes lets you pick 100 KB, 200 KB, 500 KB, 1 MB or your own target."
      ]
    },
    {
      id: "parts",
      title: "What each part means",
      bullets: [
        "Images: photos, scans and pictures inside the PDF. In scanned documents they are usually most of the file, and they're the part compression shrinks best.",
        "Fonts: font files embedded so the text looks the same everywhere. Full fonts, or many of them, can add hundreds of KB.",
        "Page content: the text and vector drawings of each page. Detailed charts, maps and CAD drawings can be heavy.",
        "Metadata: the title, author and other details, sometimes with edit history saved by the app that made the PDF.",
        "Other: the PDF's structure, bookmarks, colour profiles, form fields and any files attached inside the PDF."
      ]
    },
    {
      id: "next",
      title: "Making the PDF smaller",
      paragraphs: [
        "When images take most of the space, Compress PDF with a target size usually helps the most: it lowers image quality and size step by step until the file fits, and leaves text sharp. When fonts or page content are the largest part, compressing images won't change much. Try splitting the PDF, or export it again from the app that made it with smaller settings."
      ]
    },
    {
      id: "what-changes",
      title: "What happens to your file",
      paragraphs: [
        "The analyzer only reads your PDF. It doesn't change it. Sizes are what each part takes up in the file as stored; small parts are estimated, so the numbers always add up to the file size. Everything runs in your browser, so the PDF never leaves your device."
      ]
    }
  ],
  faqs: [
    { q: "Is the PDF Size Analyzer free?", a: "Yes. Checking what makes a PDF large in Dotboard is free and needs no sign up." },
    { q: "Is my PDF uploaded anywhere?", a: "No. The PDF is read inside your browser, so it never leaves your device." },
    {
      q: "Why is my PDF so big?",
      a: "Most often it's images: scans and photos saved at high resolution. Embedded fonts and detailed vector drawings are the next usual causes. The analyzer shows which one it is for your file."
    },
    {
      q: "Can it make my PDF smaller too?",
      a: "Yes. Under the breakdown, select Compress to make a smaller copy at a suggested size, or Other sizes to pick 100 KB, 200 KB, 500 KB, 1 MB or your own target."
    },
    {
      q: "Does it work on password-protected PDFs?",
      a: "It can often show the breakdown, but compressing a password-protected PDF isn't supported. Remove the password first."
    }
  ],
  related: ["/compress-pdf-100kb", "/compress-pdf-200kb", "/compress-pdf-1mb", "/split-pdf", "/reduce-pdf-file-size"]
};
const COMPRESS_PDF_200KB = {
  path: "/compress-pdf-200kb",
  category: "compress",
  blurb: "Fit a PDF under 200 KB for forms with a little more room.",
  name: "Compress PDF 200 KB",
  title: "Compress PDF 200 KB — Free, Private, No Upload",
  description: "Compress PDF 200 KB free: fit certificates, ID proofs and mark sheets under a 200 KB upload limit. No sign up, and the PDF is compressed in your browser.",
  eyebrow: EYEBROW,
  h1: "Compress PDF 200 KB",
  intro: "Need to compress PDF 200 KB files for an admission portal, a scholarship form or a KYC upload? Drop your certificate, ID proof or mark sheet below and Dotboard brings it under 200 KB while keeping it as readable as the limit allows. It runs in your browser, so the document stays on your device.",
  panel: { kind: "pdf-compress-target", targetKB: 200, options: [100, 200, 300, 500, 1e3] },
  sections: [
    {
      id: "how",
      title: "Getting a PDF under 200 KB, step by step",
      steps: [
        "Check the limit on the form. If it says 200 KB, the 200 KB target is already set. If it says something else, pick the matching size.",
        "Drop the PDF into the box above and select Compress in Dotboard. The editor opens with your PDF on the board and the compress node already set to 200 KB.",
        "Open the compressed PDF from its card and zoom in on names, roll numbers and stamps to make sure they are still readable.",
        "Download it and upload that file to the form. If the result is still too big, see the tips below."
      ]
    },
    {
      id: "fits",
      title: "Documents that usually fit in 200 KB",
      bullets: [
        "One or two scanned pages, such as a caste or income certificate, a domicile certificate or a passport-style ID proof.",
        "A mark sheet or degree certificate photographed with a phone and saved as a PDF.",
        "A short typed letter or declaration with a signature image on it.",
        "Longer scans of five pages or more are harder. Split off only the pages the form asks for, or check whether it accepts 300 KB or more."
      ]
    },
    {
      id: "readable",
      title: "Keeping small print readable",
      paragraphs: [
        "200 KB is twice the room of a 100 KB limit, and for a one-page scan that extra room goes into sharper images. Dotboard stops at the gentlest setting that fits under 200 KB, so a PDF that is already close to the limit only loses a little quality.",
        "If your scan is crooked or upside down, rotate the page first. A cleaner page compresses better and is easier for whoever checks it."
      ]
    }
  ],
  variants: {
    title: "Different limit on your form?",
    intro: "Each size has its own page with the target already set.",
    items: [
      { label: "Compress PDF to 100 KB", targetKB: 100, note: "For the strictest upload limits.", path: "/compress-pdf-100kb" },
      { label: "Compress PDF to 300 KB", targetKB: 300, note: "For longer scans with a bit more room.", path: "/compress-pdf-300kb" },
      { label: "Compress PDF to 1 MB", targetKB: 1e3, note: "For email and roomy upload limits.", path: "/compress-pdf-1mb" }
    ]
  },
  faqs: [
    {
      q: "My certificate is a photo, not a PDF. Can I still get a 200 KB PDF?",
      a: "Yes. Turn the photo into a PDF with Images to PDF first, then compress that PDF to 200 KB. Both tools work on the same board."
    },
    {
      q: "The form allows 50–200 KB. Will my file be too small?",
      a: "Dotboard aims for the largest size that fits under your target, not the smallest it can reach, so the result normally lands close to 200 KB. Check the size on the result card before you upload."
    },
    {
      q: "Can I compress my ID proof here without it being stored online?",
      a: "Yes. The PDF is read and compressed inside your browser tab, so it is never uploaded to us or anyone else."
    },
    {
      q: "Do I need to install an app or make an account?",
      a: "No. It works in a desktop or mobile browser with no install and no sign up."
    },
    {
      q: "Why did my text-only PDF barely shrink?",
      a: "Text takes up very little space and is left untouched. Most of a PDF's size comes from images and scans, which is what gets compressed. A text PDF over 200 KB often has embedded fonts or many pages; splitting it can help."
    }
  ],
  related: ["/compress-pdf-100kb", "/compress-pdf-300kb", "/images-to-pdf", "/rotate-pdf", "/pdf-size-analyzer", "/pdf-file-resizer", "/reduce-pdf-file-size"]
};
const COMPRESS_PDF_300KB = {
  path: "/compress-pdf-300kb",
  category: "compress",
  blurb: "Get multi-page documents under a 300 KB upload limit.",
  name: "Compress PDF 300 KB",
  title: "Compress PDF 300 KB — Multi-Page Scans, Free Online",
  description: "Compress PDF 300 KB free: shrink multi-page scans, application bundles and portfolios under a 300 KB limit. No sign up, nothing uploaded.",
  eyebrow: EYEBROW,
  h1: "Compress PDF 300 KB",
  intro: "Compress PDF 300 KB files when a portal wants several pages in one upload: a full application bundle, a set of semester mark sheets or a short scanned agreement. Dotboard brings the whole document under 300 KB in your browser, and you can drop or reorder pages first so the space goes to the pages that matter.",
  panel: { kind: "pdf-compress-target", targetKB: 300, options: [100, 200, 300, 500, 1e3] },
  sections: [
    {
      id: "how",
      title: "How to fit a multi-page PDF into 300 KB",
      steps: [
        "If your pages are separate files, combine them into one PDF with Merge PDF, in the order the form expects.",
        "Drop the single PDF into the box above. The 300 KB target is already set; select Compress in Dotboard.",
        "On the board, open the PDF's pages if you need to remove a blank back side or a page the form didn't ask for, then compress again.",
        "Check the size on the result card, flip through every page, and download the file."
      ]
    },
    {
      id: "budget",
      title: "Think of 300 KB as a budget per page",
      paragraphs: [
        "Every page shares the same 300 KB. A one-page scan gets the whole budget and stays crisp; a ten-page scan gets about 30 KB a page and will look softer. Removing pages you don't need is the most effective way to keep the rest sharp."
      ],
      bullets: [
        "Blank back sides from duplex scanning take space for nothing. Delete them.",
        "Colour scans cost more than grayscale. If the form accepts it, scan in grayscale.",
        "Typed pages are cheap; photos and scanned pages are where the size goes."
      ]
    },
    {
      id: "uses",
      title: "Common 300 KB uploads",
      bullets: [
        "Application bundles: a form, an ID proof and a certificate joined into one PDF.",
        "Several years of mark sheets or a set of payslips in a single file.",
        "A short signed agreement or a few pages of a scanned report."
      ]
    }
  ],
  variants: {
    title: "Need a different size?",
    intro: "Jump to the page for your limit. The target comes preset.",
    items: [
      { label: "Compress PDF to 100 KB", targetKB: 100, note: "Single documents on a strict limit.", path: "/compress-pdf-100kb" },
      { label: "Compress PDF to 200 KB", targetKB: 200, note: "Certificates and ID proofs.", path: "/compress-pdf-200kb" },
      { label: "Compress PDF to 1 MB", targetKB: 1e3, note: "Long documents and email.", path: "/compress-pdf-1mb" }
    ]
  },
  faqs: [
    {
      q: "Can I compress several PDFs into one 300 KB file?",
      a: "Yes. Merge them into one PDF first, then compress the merged file to 300 KB. Merging and compressing both happen on the same board."
    },
    {
      q: "How many pages can fit in 300 KB?",
      a: "It depends on what is on the pages. Typed text takes very little space, so many pages can fit. Scanned pages take far more, and the more there are, the softer each one looks. Try it with your file: the result card shows the final size."
    },
    {
      q: "Will the page order change?",
      a: "No. Compression keeps your pages in the same order they were in before. If they need a different order, fix that first, for example when you merge the files."
    },
    {
      q: "Is it safe for documents with personal details?",
      a: "The PDF is processed inside your browser and is never uploaded, so it stays on your device the whole time."
    },
    {
      q: "What if a single page is what makes the file too big?",
      a: "The PDF Size Analyzer lists the largest images and the page each one is on. Re-scan or replace that page, or remove it if the form doesn't need it."
    }
  ],
  related: ["/compress-pdf-200kb", "/compress-pdf-1mb", "/merge-pdf", "/split-pdf", "/pdf-size-analyzer", "/pdf-file-resizer", "/reduce-pdf-file-size"]
};
const COMPRESS_PDF_1MB = {
  path: "/compress-pdf-1mb",
  category: "compress",
  blurb: "Bring a PDF under 1 MB for email and larger upload limits.",
  name: "Compress PDF 1 MB",
  title: "Compress PDF 1 MB — Shrink Large PDFs Free, No Upload",
  description: "Compress PDF 1 MB free: shrink large reports, theses and scanned books under 1 MB for email, LMS and portal uploads. Runs in your browser, no sign up.",
  eyebrow: EYEBROW,
  h1: "Compress PDF 1 MB",
  intro: "Compress PDF 1 MB files when a large report, thesis, résumé with photos or scanned notes needs to go through email, a course portal or a job site with a 1 MB cap. With 1 MB to work with, Dotboard can usually keep images clear while cutting a heavy PDF down. It all happens in your browser, so nothing is uploaded.",
  panel: { kind: "pdf-compress-target", targetKB: 1e3, options: [200, 300, 500, 1e3] },
  sections: [
    {
      id: "how",
      title: "How to compress a PDF to 1 MB",
      steps: [
        "Drop your large PDF into the box above. The 1 MB target is already selected.",
        "Select Compress in Dotboard. The editor opens and starts compressing to 1 MB right away; a big file can take a little longer, because everything runs on your own device.",
        "Compare the original and the compressed card side by side: the yellow wire between them shows how much space you saved.",
        "Download the smaller PDF and attach or upload it."
      ]
    },
    {
      id: "uses",
      title: "When a 1 MB limit comes up",
      bullets: [
        "Coursework and assignment portals that cap each submission at 1 MB.",
        "Résumés and portfolios with photos or design samples, sent through a job site.",
        "Reports, presentations exported to PDF and scanned notes that are too big to email comfortably.",
        "Phone-scanned documents, which are often several megabytes per page straight from the camera."
      ]
    },
    {
      id: "quality",
      title: "Quality at 1 MB",
      paragraphs: [
        "Compared with a 100 KB or 200 KB target, 1 MB is generous. Dotboard tries the gentlest settings first and stops as soon as the file fits, so charts, screenshots and photos keep as much detail as the limit allows. Text and vector drawings are not re-compressed at all.",
        "If a PDF is far over 1 MB because it has hundreds of scanned pages, splitting it into parts is often better than squeezing every page."
      ]
    }
  ],
  variants: {
    title: "Smaller limit?",
    intro: "Forms and applications often ask for less. Pick the page for your limit.",
    items: [
      { label: "Compress PDF to 100 KB", targetKB: 100, note: "Exam and job application forms.", path: "/compress-pdf-100kb" },
      { label: "Compress PDF to 200 KB", targetKB: 200, note: "Certificates and ID proofs.", path: "/compress-pdf-200kb" },
      { label: "Compress PDF to 300 KB", targetKB: 300, note: "Multi-page application bundles.", path: "/compress-pdf-300kb" }
    ]
  },
  faqs: [
    {
      q: "Can I compress a 20 MB PDF to 1 MB?",
      a: "Often, yes, especially if the size comes from photos or scans. How far a PDF can shrink depends on what's in it; the result card shows the size Dotboard reached, and if it can't get under 1 MB it tells you instead of claiming it worked."
    },
    {
      q: "Is 1 MB the same as 1000 KB or 1024 KB?",
      a: "Dotboard aims for 1,000,000 bytes or less, so the file passes a 1 MB limit however the site counts it."
    },
    {
      q: "Will my thesis or report still look good?",
      a: "Text, tables and vector charts stay sharp because they aren't touched. Photos and scanned pages are re-saved at a lower quality, and with a 1 MB budget that's usually hard to notice. Check the pages before you send it."
    },
    {
      q: "Is there a file size limit for the PDF I start with?",
      a: "There's no upload limit because nothing is uploaded. Very large files depend on your device's memory, so a phone may be slower than a laptop with the same PDF."
    },
    {
      q: "Does it cost anything?",
      a: "No. Compressing a PDF to 1 MB is free and needs no account."
    }
  ],
  related: ["/compress-pdf-300kb", "/compress-pdf-200kb", "/split-pdf", "/pdf-size-analyzer", "/word-to-pdf", "/pdf-file-resizer", "/reduce-pdf-file-size"]
};
const COMPRESS_IMAGE = {
  path: "/compress-image",
  category: "image",
  blurb: "Make JPG, PNG and WebP images smaller with a quality slider.",
  name: "Compress image",
  title: "Compress Image — Reduce JPG, PNG & WebP Size Free, No Upload",
  description: "Compress images in your browser: make JPG, PNG and WebP files smaller with a quality slider and see the size saved. Free, no sign up, and your photos never leave your device.",
  eyebrow: EYEBROW,
  h1: "Compress image",
  intro: "Compress an image when a photo is too heavy for a website, an email or an upload form. Choose a JPG, PNG or WebP and Dotboard re-saves it at a lower quality in your browser, then shows the original and the smaller copy side by side, with the size saved on the wire between them. Move the quality slider to find the right balance. Your image is never uploaded.",
  panel: { kind: "handoff", tool: "compress", accept: "image", fmt: "keep-jpeg", quality: 0.75, chip: "Compress image · quality 75", button: "Compress in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to compress an image",
      steps: [
        "Choose or drop a JPG, PNG or WebP image in the box above.",
        "Select Compress in Dotboard. The editor opens with your image and a compressed copy wired to it, at quality 75.",
        "The yellow wire between the two cards shows how much smaller the copy is. Move the quality slider on the copy to trade size against detail.",
        "Download the smaller image from its card."
      ]
    },
    {
      id: "formats",
      title: "Which format you get",
      bullets: [
        "JPG photos stay JPG, saved at the lower quality.",
        "PNG and other images are saved as WebP. PNG has no quality setting, so it can't be made much smaller as a PNG, while WebP usually is. Every modern browser shows WebP.",
        "Want a different format? Use the convert button on your original image to add a JPG, WebP or AVIF copy. The compressed card also has a maximum width setting, which often saves more than lowering quality."
      ]
    },
    {
      id: "what-changes",
      title: "What changes in your image",
      paragraphs: [
        "Lower quality throws away fine detail that is hard to see, which is where the saving comes from. Around 70 to 80 usually looks the same as the original on screen; below 50, edges and skies start to show blocks. Photos shrink the most; screenshots and flat graphics shrink less. Your original stays on the board unchanged, and everything runs in your browser."
      ]
    }
  ],
  faqs: [
    { q: "Is compressing images free?", a: "Yes. Compressing images in Dotboard is free and needs no sign up." },
    { q: "Are my photos uploaded?", a: "No. The image is compressed inside your browser, so it never leaves your device." },
    {
      q: "Why did my PNG turn into a WebP?",
      a: "PNG is lossless and has no quality setting, so a PNG can't get much smaller by lowering quality. WebP can, and it keeps transparency. If you need another format, use the convert button on your original image to add a JPG, WebP or AVIF copy instead."
    },
    {
      q: "How small will my image get?",
      a: "It depends on the picture. A large phone photo often shrinks a lot; a small screenshot may barely change. The size on the compressed card and the saving on the wire are the real numbers for your file."
    },
    {
      q: "Can I compress many images at once?",
      a: "Yes, on the board. Save the image and its compressed copy as a pipeline, drop many images on it and download one ZIP."
    }
  ],
  related: ["/pic-resize-in-kb", "/resize-image-to-20kb", "/resize-image-to-50kb", "/png-to-webp", "/jpg-to-png", "/remove-image-metadata", "/remove-person-from-photo"]
};
const PNG_TO_WEBP = {
  path: "/png-to-webp",
  category: "image",
  blurb: "Turn PNG images into smaller WebP files, transparency kept.",
  name: "PNG to WebP",
  title: "PNG to WebP Converter Free — No Upload, Keeps Transparency",
  description: "A PNG to WebP converter, free and in your browser. WebP files are usually much smaller than PNG and keep transparent backgrounds. No sign up, nothing leaves your device.",
  eyebrow: EYEBROW,
  h1: "PNG to WebP converter, free",
  intro: "Use this PNG to WebP converter, free and with no sign up, to make images lighter for a website or a blog without losing transparent backgrounds. Choose a PNG and Dotboard converts it to WebP in your browser, then shows both files side by side with the size difference on the wire between them. Nothing is uploaded.",
  panel: { kind: "handoff", tool: "convert", accept: "png", fmt: "webp", chip: "PNG → WebP", button: "Convert in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to convert PNG to WebP",
      steps: [
        "Choose or drop a PNG image in the box above.",
        "Select Convert in Dotboard. The editor opens with your PNG and a WebP copy wired to it.",
        "Check the size saved on the yellow wire. Move the quality slider on the WebP card if you want it smaller still.",
        "Download the WebP from its card."
      ]
    },
    {
      id: "why",
      title: "Why WebP?",
      bullets: [
        "WebP files are usually smaller than the same image saved as PNG, so pages load faster.",
        "Transparent backgrounds are kept, so logos and cut-outs still work.",
        "All current versions of Chrome, Edge, Firefox and Safari show WebP. Some older apps and upload forms only take JPG or PNG, so keep the PNG if you need it there."
      ]
    },
    {
      id: "batch",
      title: "Converting a whole folder",
      paragraphs: [
        "Select the PNG and its WebP card and save them as a pipeline. Drop many PNGs on the pipeline and Dotboard converts each one with the same settings, then gives you one ZIP. It all runs in your browser."
      ]
    }
  ],
  faqs: [
    { q: "Is converting PNG to WebP free?", a: "Yes. Converting PNG to WebP in Dotboard is free and needs no sign up." },
    { q: "Is my image uploaded?", a: "No. The conversion runs inside your browser, so the PNG never leaves your device." },
    { q: "Does WebP keep transparency?", a: "Yes. Transparent and semi-transparent areas of your PNG stay transparent in the WebP." },
    {
      q: "Will the WebP look worse?",
      a: "At the default quality the difference is hard to see on screen. Lower the quality slider for smaller files; compare the cards side by side before you download."
    },
    {
      q: "Can I convert to other formats?",
      a: "Yes. On the board, use the convert button on your image to add a JPG, PNG, WebP or AVIF copy. Each copy also has a maximum width setting, so you can resize in the same step."
    }
  ],
  related: ["/compress-image", "/jpg-to-png", "/remove-image-metadata", "/ai-image-upscaler"]
};
const JPG_TO_PNG = {
  path: "/jpg-to-png",
  category: "image",
  blurb: "Save a JPG photo as a PNG for apps and forms that want PNG.",
  name: "JPG to PNG",
  title: "Convert JPG to PNG Format — Free, No Upload, No Sign Up",
  description: "Convert JPG to PNG format in your browser for apps, editors and upload forms that ask for PNG. Free, no sign up, and the image never leaves your device.",
  eyebrow: EYEBROW,
  h1: "Convert JPG to PNG format",
  intro: "Convert JPG to PNG format when an app, a design tool or an upload form asks for a PNG file. Choose a JPG and Dotboard saves it as a PNG in your browser, with both files side by side on the board. The JPG to PNG conversion happens on your device, so nothing is uploaded.",
  panel: { kind: "handoff", tool: "convert", accept: "jpg", fmt: "png", chip: "JPG → PNG", button: "Convert in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to convert JPG to PNG",
      steps: [
        "Choose or drop a JPG (or JPEG) image in the box above.",
        "Select Convert in Dotboard. The editor opens with your JPG and a PNG copy wired to it.",
        "Download the PNG from its card."
      ]
    },
    {
      id: "what-to-expect",
      title: "What to expect",
      bullets: [
        "PNG is lossless, so the PNG keeps the photo exactly as it looks in the JPG. It doesn't bring back detail the JPG already lost.",
        "The PNG is usually larger than the JPG, often several times larger for photos. That's normal for PNG.",
        "Converting doesn't make the background transparent: the JPG has no transparency to keep.",
        "If you need a smaller file rather than a PNG, compress the image or convert it to WebP instead."
      ]
    }
  ],
  faqs: [
    { q: "Is converting JPG to PNG free?", a: "Yes. Converting JPG to PNG in Dotboard is free and needs no sign up." },
    { q: "Is my photo uploaded?", a: "No. The conversion runs inside your browser, so your JPG never leaves your device." },
    {
      q: "Why is the PNG bigger than my JPG?",
      a: "JPG saves space by throwing away detail; PNG stores every pixel exactly. So the same photo takes more room as a PNG. Nothing is wrong with the file."
    },
    {
      q: "Does converting to PNG improve quality?",
      a: "No. It keeps the quality the JPG has but can't restore what JPG compression removed. For a sharper, larger picture, try the AI Image Upscaler."
    },
    { q: "Will the background become transparent?", a: "No. A JPG has no transparency, so the PNG keeps the same background." }
  ],
  related: ["/png-to-webp", "/compress-image", "/ai-image-upscaler", "/remove-image-metadata", "/images-to-pdf"]
};
const AI_IMAGE_UPSCALER = {
  path: "/ai-image-upscaler",
  category: "image",
  blurb: "Enlarge images 2× or 4× with Real-ESRGAN, on your device.",
  name: "AI Image Upscaler",
  title: "AI Image Upscaler 2× & 4× — Real-ESRGAN in Your Browser, Free",
  description: "Upscale images 2× or 4× with the Real-ESRGAN AI model, running in your browser. Free, no sign up, no upload. The model downloads once (about 5 MB) and upscaling takes a while on your device.",
  eyebrow: EYEBROW,
  h1: "AI Image Upscaler",
  intro: "Make a small or soft image larger and sharper with Real-ESRGAN, an open AI upscaling model. Choose an image, pick 2× or 4×, and Dotboard runs the model in your browser, so the picture never leaves your device. Because the work happens on your own computer or phone, it isn't instant: the model is downloaded once, and each image can take from several seconds to a few minutes.",
  panel: { kind: "handoff", tool: "upscale", accept: "image", scales: true, chip: "AI Upscale", button: "Upscale in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to upscale an image with AI",
      steps: [
        "Choose or drop a JPG, PNG or WebP image in the box above, and pick 2× or 4×.",
        "Select Upscale in Dotboard. The editor opens with your image and an upscaled card wired to it.",
        "The first time, your browser downloads the AI model (about 5 MB). The card shows the download and then the upscaling progress.",
        "When the card fills in, compare it with the original and download the PNG."
      ]
    },
    {
      id: "speed",
      title: "How long it takes",
      paragraphs: [
        "Nothing is sent to a server, so the speed depends on your device. Dotboard uses your graphics chip through WebGPU when the browser supports it, and falls back to the processor when it doesn't, which is slower."
      ],
      bullets: [
        "First run only: the model download, about 5 MB. After that it is kept in your browser and reused.",
        "With a graphics chip (WebGPU) it is usually much faster than on the processor alone. In our test on a processor only, a 640 × 480 photo took about a minute at 2×. 4×, larger images and phones take longer.",
        "Keep the tab open while it works. You can keep using the board in the meantime."
      ]
    },
    {
      id: "limits",
      title: "Size limits and what to expect",
      bullets: [
        "To fit in your device's memory, the source image can be up to about 1 megapixel on a computer (for example 1024 × 1024) and about 0.4 megapixels on a phone. Larger images need resizing first, which you can do on the board.",
        "Real-ESRGAN sharpens edges and cleans up blur and compression blocks. It guesses fine detail; it can't recover text or faces that aren't in the picture, and it can make some textures look smooth.",
        "The result is saved as a PNG, which can be large. Compress it or convert it to WebP on the board if you need a smaller file."
      ]
    }
  ],
  faqs: [
    { q: "Is the AI image upscaler free?", a: "Yes. Upscaling images in Dotboard is free and needs no sign up." },
    {
      q: "Is my image uploaded to a server?",
      a: "No. The AI model runs in your browser. The only download is the model itself (about 5 MB), the first time; your image stays on your device."
    },
    {
      q: "Why is it slower than some online upscalers?",
      a: "Online upscalers run on their own servers, which means uploading your picture. Dotboard runs on your device instead, so the time depends on your computer or phone. In exchange, your image never leaves it."
    },
    {
      q: "2× or 4×?",
      a: "2× is faster and enough for most screens and posts. 4× makes a much larger image and takes longer; use it for small sources such as old photos, icons or thumbnails."
    },
    {
      q: "What's the largest image I can upscale?",
      a: "About 1 megapixel on a computer and about 0.4 megapixels on a phone. If your image is bigger, Dotboard tells you the maximum width and you can resize it on the board first."
    },
    { q: "Which AI model is it?", a: "Real-ESRGAN (realesr-general-x4v3), an open-source upscaling model, run with ONNX Runtime in your browser." }
  ],
  related: ["/compress-image", "/png-to-webp", "/jpg-to-png", "/remove-image-metadata", "/increase-image-size"]
};
const REMOVE_IMAGE_METADATA = {
  path: "/remove-image-metadata",
  category: "image",
  blurb: "Strip GPS location, camera and date data before you share a photo.",
  name: "Remove image metadata",
  title: "Remove Image Metadata — Strip EXIF & GPS From Photos, Free",
  description: "Remove metadata from photos in your browser: see and strip EXIF data such as GPS location, camera model and date from JPG, PNG and WebP. Free, no upload, no sign up.",
  eyebrow: EYEBROW,
  h1: "Remove image metadata",
  intro: "Photos often carry hidden metadata: the GPS location where they were taken, the camera or phone model, the date and time, and the software used. Choose an image and Dotboard lists what it found and gives you a clean copy without it, in your browser. Because the image is never uploaded, its location data isn't shared with us either.",
  panel: { kind: "handoff", tool: "meta", accept: "image", chip: "Metadata Cleaner", button: "Clean in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to remove metadata from a photo",
      steps: [
        "Choose or drop a JPG, PNG or WebP image in the box above.",
        "Select Clean in Dotboard. The editor opens with your image and a cleaned copy wired to it.",
        "The cleaned card lists what was removed, such as location, camera or date. Open its options to see the values that were found.",
        "Download the clean image from its card and share that one."
      ]
    },
    {
      id: "what",
      title: "What gets removed",
      bullets: [
        "EXIF data: GPS location, camera model, date and time, and editing software.",
        "XMP and IPTC data such as author, captions and edit history, plus embedded thumbnails and comments.",
        "For JPG, PNG and WebP the pixels are not touched: Dotboard removes the metadata blocks and keeps the picture exactly as it was, with no quality loss.",
        "Other formats are re-drawn into a fresh PNG, which carries no metadata at all."
      ]
    },
    {
      id: "why",
      title: "Why it matters",
      paragraphs: [
        "A photo taken on a phone can reveal where you live or work through its GPS tags. Some sites strip this when you upload, many don't, and files sent by email or chat usually keep it. Cleaning the photo yourself means you know it's gone before it leaves your device."
      ]
    }
  ],
  faqs: [
    { q: "Is removing image metadata free?", a: "Yes. The Metadata Cleaner in Dotboard is free and needs no sign up." },
    { q: "Is my photo uploaded?", a: "No. Metadata is read and removed inside your browser, so the photo never leaves your device." },
    { q: "Does it lower the image quality?", a: "Not for JPG, PNG or WebP. Only the metadata blocks are removed; the image data is kept byte for byte." },
    {
      q: "Can I see the metadata before removing it?",
      a: "Yes. The cleaned card lists the fields that were found, such as GPS position, camera model and date, so you know what the original contained."
    },
    {
      q: "Will the photo still be the right way up?",
      a: "Phones often store a photo's rotation in its metadata. For JPG photos, Dotboard keeps that one rotation tag when it removes the rest, so the photo shows the same way round."
    },
    {
      q: "Can I clean many photos at once?",
      a: "Yes, on the board. Save the image and its cleaned copy as a pipeline, drop many photos on it and download one ZIP."
    }
  ],
  related: ["/remove-person-from-photo", "/compress-image", "/png-to-webp", "/jpg-to-png", "/ai-image-upscaler", "/youtube-thumbnail-downloader"]
};
const RESIZE_IMAGE_20KB = {
  path: "/resize-image-to-20kb",
  category: "image-kb",
  blurb: "Get a signature or small photo under 20 KB for an online form.",
  name: "Resize image to 20KB",
  title: "Resize Image to 20KB — Free Online, No Sign Up",
  description: "Resize image to 20KB free: get a signature or photo under 20 KB for online forms, with a 140×60 px signature preset. No sign up, and your image never leaves your device.",
  eyebrow: EYEBROW,
  h1: "Resize image to 20KB",
  intro: "Resize image to 20KB when a form's signature or photo box won't take anything bigger. Choose your picture and Dotboard tries quality and pixel size step by step until the JPG is 20 KB or less, then shows the exact size it reached. Need a signature at 140×60 pixels? Pick that size too. It all happens in your browser, so the image never leaves your device.",
  panel: { kind: "image-target", targetKB: 20, options: [10, 20, 50, 100], sizes: true },
  sections: [
    {
      id: "how",
      title: "How to resize an image to 20KB",
      steps: [
        "Choose or drop your photo or scanned signature in the box above.",
        "Keep 20 KB selected. For a signature box, also pick Signature 140×60 px.",
        "Select Resize in Dotboard. The editor opens with your original and a 20 KB copy wired to it, and the copy's panel shows its size and the quality used.",
        "Download the copy from its card. If 20 KB wasn't reachable, the panel says so and shows the smallest size it got, so you never send a file that's still too big."
      ]
    },
    {
      id: "signature",
      title: "Making a signature fit 20 KB",
      paragraphs: [
        "Signature boxes on application forms are usually small, and so is their file limit. Sign with a dark pen on plain white paper, photograph or scan it in good light, and let Dotboard crop and scale it. The Signature preset makes a 140×60 pixel JPG, centre-cropped from your picture, so leave some even space around the signature.",
        "Your form may ask for a different size. Choose Exact size → Custom on the copy's panel in the editor and type the width and height in pixels, or in centimetres at a DPI."
      ]
    },
    {
      id: "why-small",
      title: "What 20 KB does to a photo",
      bullets: [
        "20 KB is a small file. A phone photo is usually many times larger, so it can't stay full size and still fit.",
        "Dotboard first lowers JPG quality. If that alone isn't enough, it shrinks the pixel size in proportion and searches again, keeping the gentlest setting that fits.",
        "Signatures and simple pictures stay clear at 20 KB. Detailed photos come out smaller in pixels; if your form allows 50 KB, use that for a sharper result."
      ]
    }
  ],
  variants: {
    title: "Other sizes",
    intro: "Same tool, different limit. Pick one and choose your image.",
    items: [
      { label: "Resize image to 10 KB", targetKB: 10, note: "For the tightest signature limits." },
      { label: "Resize image to 50KB", targetKB: 50, note: "Room for a clearer face photo.", path: "/resize-image-to-50kb" },
      { label: "Resize image to 100kb", targetKB: 100, note: "For forms that accept larger photos or scans.", path: "/resize-image-to-100kb" }
    ]
  },
  faqs: [
    {
      q: "Is it free to resize an image to 20KB?",
      a: "Yes. Dotboard is free to use and needs no sign up. Check the size on the copy's panel before you add the file to your form."
    },
    {
      q: "What if my image can't get down to 20 KB?",
      a: "Dotboard tells you instead of pretending: the panel shows the smallest size it reached. This can happen when you fix a large exact size, because then only quality can change. Pick a smaller pixel size or a bigger target and it searches again."
    },
    {
      q: "Will the image be a JPG?",
      a: "Yes. Forms almost always accept JPG, and it gets small files at good quality. Transparent areas in PNGs become white."
    },
    {
      q: "Does 20 KB mean 20,000 or 20,480 bytes?",
      a: "Dotboard aims for 20,000 bytes or less, so the file passes a 20 KB limit whichever way the form counts it."
    },
    { q: "Is my photo uploaded anywhere?", a: "No. Resizing runs in your browser, so the image never leaves your device." }
  ],
  related: ["/image-resizer-in-kb", "/20kb-photo-resize", "/signature-resize", "/pic-resize-in-kb", "/resize-image-in-cm", "/pan-card-photo-resizer", "/compress-image"]
};
const PIC_RESIZE_IN_KB = {
  path: "/pic-resize-in-kb",
  category: "image-kb",
  blurb: "Type any KB number and get a pic that fits it.",
  name: "Pic resize in KB",
  title: "Pic Resize in KB — Any Size You Type, Free, No Sign Up",
  description: "Pic resize in KB: type the exact KB size your form asks for and get a JPG at or under it. Optional pixel or cm size. Free, no sign up, and your pic stays on your device.",
  eyebrow: EYEBROW,
  h1: "Pic resize in KB",
  intro: "Pic resize in KB for any limit you're given: 15 KB, 30 KB, 75 KB or whatever number the form says. Type it in, choose your pic, and Dotboard finds the best quality that still fits, on your phone or computer. If the form also wants a set width and height, add it in pixels or centimetres. Nothing is sent anywhere; the resizing happens in your browser.",
  panel: { kind: "image-target", targetKB: 50, options: [20, 50, 100, 200], custom: true, sizes: true },
  sections: [
    {
      id: "how",
      title: "How to resize a pic in KB",
      steps: [
        "Choose or drop your pic in the box above. On a phone, you can pick it from your gallery or take a new photo.",
        "Tap a size, or type your own number of KB in the Custom box.",
        "Select Resize in Dotboard. Your pic and a resized copy appear side by side, with the new size and the quality used on the copy's panel.",
        "Download the copy. You can change the KB number on the copy's panel at any time and it searches again."
      ]
    },
    {
      id: "kb-vs-pixels",
      title: "KB, pixels and centimetres are different things",
      bullets: [
        "KB is the file size: how much storage the pic takes. This is the number most forms limit.",
        "Pixels are the picture's width and height on screen, such as 140×60. A smaller pixel size usually means fewer KB, but not always the number you need.",
        "Centimetres only mean something together with a DPI (dots per inch): 3.5 cm at 300 DPI is 413 pixels. Dotboard converts it for you and writes the DPI into the JPG.",
        "Some forms set all three. Set the exact size first, then the KB target; Dotboard fits the KB by adjusting quality."
      ]
    },
    {
      id: "presets",
      title: "Ready-made sizes for forms",
      paragraphs: [
        "Two sizes come up again and again, so they're one tap away: a signature at 140×60 pixels and a passport-style photo at 3.5×4.5 cm. Both are centre-cropped from your pic, so frame it with the face or signature in the middle. Your form's own instructions win: if it lists different numbers, type them in under Exact size → Custom in the editor."
      ]
    }
  ],
  variants: {
    title: "Common limits",
    intro: "Each opens with that size already set.",
    items: [
      { label: "Resize image to 20KB", targetKB: 20, note: "Signatures and small photos.", path: "/resize-image-to-20kb" },
      { label: "Resize image to 50KB", targetKB: 50, note: "Clear face photos.", path: "/resize-image-to-50kb" },
      { label: "Pic resize to 200 KB", targetKB: 200, note: "Larger photos and scanned documents." }
    ]
  },
  faqs: [
    {
      q: "Can I resize a pic to any KB I want?",
      a: "Yes. Type any number of KB in the Custom box. Dotboard keeps the highest quality that fits, and if the number is too small to reach, it shows the smallest size it got instead."
    },
    {
      q: "Does it work on a phone?",
      a: "Yes. It runs in your phone's browser; choose the pic from your gallery, then download the resized copy."
    },
    {
      q: "Why did my pic get fewer pixels?",
      a: "When lowering quality isn't enough to reach your KB number, Dotboard shrinks the pixel size in proportion and tries again. To keep a fixed width and height, set an exact size; then only quality changes."
    },
    {
      q: "Is my pic uploaded?",
      a: "No. The resizing happens on your device, so the pic never leaves it."
    },
    {
      q: "Can I resize many pics at once?",
      a: "Yes, on the board. Save the pic and its resized copy as a pipeline, drop many pics on it and download one ZIP."
    }
  ],
  related: ["/image-resizer-in-kb", "/photo-resizer-in-kb", "/change-image-size-kb", "/resize-image-in-cm", "/resize-image-to-20kb", "/resize-image-to-50kb", "/signature-resize"]
};
const RESIZE_IMAGE_50KB = {
  path: "/resize-image-to-50kb",
  category: "image-kb",
  blurb: "Fit a face photo under 50 KB, with a 3.5×4.5 cm passport preset.",
  name: "Resize image to 50KB",
  title: "Resize Image to 50KB — Free Photo Resizer, No Sign Up",
  description: "Resize image to 50KB free: fit a face photo or ID picture under 50 KB, with a 3.5×4.5 cm passport-size preset. No sign up, and your photo never leaves your device.",
  eyebrow: EYEBROW,
  h1: "Resize image to 50KB",
  intro: "Resize image to 50KB when an application wants your photo under 50 KB. Choose the photo, and Dotboard keeps as much detail as 50 KB allows: it lowers JPG quality first and only shrinks the pixel size if it has to. Add the passport-size preset for a 3.5×4.5 cm photo. It also works as an image compressor to 50KB for any JPG or PNG, not just face photos. Everything runs in your browser, so your photo stays on your device.",
  panel: { kind: "image-target", targetKB: 50, options: [20, 50, 100, 200], sizes: true },
  sections: [
    {
      id: "how",
      title: "How to resize an image to 50KB",
      steps: [
        "Choose or drop your photo in the box above.",
        "Keep 50 KB selected. For a passport-style photo, also pick Passport 3.5×4.5 cm.",
        "Select Resize in Dotboard. The resized copy appears next to your photo, with its exact size and the quality used.",
        "Use Compare to check the face is still sharp, then download the copy."
      ]
    },
    {
      id: "compressor",
      title: "Image compressor to 50KB, without guesswork",
      paragraphs: [
        "Most compressors give you a quality slider and leave you to try again until the file fits. Dotboard aims for the number instead: it tries lower JPG quality step by step, keeps the highest quality that lands at 50 KB or less, and only reduces the pixel size if quality alone isn't enough. The copy's panel shows the final size and the quality it used, so you know the file will pass before you upload it."
      ]
    },
    {
      id: "photo-tips",
      title: "Getting a good photo at 50 KB",
      bullets: [
        "Start from a well-lit photo against a plain, light background. Plain areas take very few KB, which leaves more for the face.",
        "Crop close to head and shoulders. The passport preset centre-crops to 3.5×4.5 cm, so keep the face in the middle of the frame.",
        "Avoid heavy filters and noisy low-light shots: grain costs KB and leaves less room for detail.",
        "Check your form's own rules for photo size, background and file type; if they list pixel sizes, type them under Exact size → Custom in the editor."
      ]
    },
    {
      id: "passport",
      title: "About the passport-size preset",
      paragraphs: [
        "The preset makes a photo 3.5 cm wide and 4.5 cm tall at 300 DPI, which is 413×531 pixels, and writes 300 DPI into the JPG so it prints at that size. You can change the centimetres or the DPI on the copy's panel. If a large size and a small KB limit can't both be met, Dotboard tells you the smallest size it reached rather than giving you a file that's over the limit."
      ]
    }
  ],
  variants: {
    title: "Other sizes",
    intro: "Same tool, different limit.",
    items: [
      { label: "Resize image to 20KB", targetKB: 20, note: "For signatures and small photo boxes.", path: "/resize-image-to-20kb" },
      { label: "Resize image to 100kb", targetKB: 100, note: "For forms that allow larger photos.", path: "/resize-image-to-100kb" },
      { label: "Resize image to 200 KB", targetKB: 200, note: "For scans and detailed pictures." }
    ]
  },
  faqs: [
    {
      q: "How do I resize an image to 50KB for free?",
      a: "Choose your photo above, keep 50 KB selected and open it in Dotboard. It's free, with no sign up, and the copy's panel shows the final size."
    },
    {
      q: "Will my photo still look clear at 50 KB?",
      a: "For a head-and-shoulders photo, usually yes: 50 KB leaves room for a clear face at a typical form size. Use Compare in the editor to check before you download."
    },
    {
      q: "Can I get a passport-size photo under 50 KB?",
      a: "Pick Passport 3.5×4.5 cm with 50 KB. Dotboard crops and scales the photo, then finds the highest quality under 50 KB. If it can't fit, it says so and shows the smallest size it reached."
    },
    {
      q: "Does 50 KB mean 50,000 or 51,200 bytes?",
      a: "Dotboard aims for 50,000 bytes or less, so the file passes a 50 KB limit whichever way the form counts it."
    },
    {
      q: "Is this an image compressor to 50KB or a resizer?",
      a: "Both. Dotboard compresses first, lowering JPG quality until the image is under 50 KB, and only resizes the pixels if compression alone can't get there. Pick an exact size, such as the passport preset, if your form also asks for set dimensions."
    },
    { q: "Is my photo uploaded?", a: "No. Everything runs in your browser, so the photo never leaves your device." }
  ],
  related: ["/image-resizer-in-kb", "/resize-pic-to-50kb", "/compress-jpeg-to-50kb", "/compress-jpg-to-50kb", "/pan-card-photo-resizer", "/resize-image-to-20kb", "/pic-resize-in-kb"]
};
const COMPRESS_JPG_50KB = {
  path: "/compress-jpg-to-50kb",
  category: "image-kb",
  blurb: "Squeeze a JPG under 50 KB by lowering quality before pixels.",
  name: "Compress JPG to 50KB",
  title: "Compress JPG to 50KB — Quality First, Free, No Sign Up",
  description: "Compress JPG to 50KB free: Dotboard lowers JPEG quality step by step and keeps your width and height whenever it can. No sign up, and the JPG never leaves your device.",
  eyebrow: EYEBROW,
  h1: "Compress JPG to 50KB",
  intro: "Compress JPG to 50KB without guessing at quality sliders. Drop the JPG and Dotboard re-saves it at lower and lower JPEG quality until the file is 50 KB or less, keeping the same width and height whenever quality alone is enough. Only if it isn't does it scale the picture down. The work happens in your browser, so the JPG stays on your device.",
  panel: { kind: "image-target", targetKB: 50, options: [30, 50, 80, 100], custom: true, button: "Compress in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to compress a JPG to 50KB",
      steps: [
        "Drop your JPG in the box above. PNG and WebP work too; they come out as JPG.",
        "Leave 50 KB selected, or type a different limit in the Custom box.",
        "Select Compress in Dotboard. The editor shows your JPG and the compressed copy side by side, joined by a wire that shows how much smaller it got.",
        "Read the copy's panel for the final size and quality, then download it."
      ]
    },
    {
      id: "quality",
      title: "What JPEG quality actually changes",
      paragraphs: [
        "A JPG is stored as small 8×8 blocks of pixels, and the quality setting decides how much fine detail in each block is thrown away. Between roughly 90% and 70%, most photos look almost the same to the eye while the file shrinks a lot. Below that, edges start to look blocky and smooth skies get bands.",
        "That's why Dotboard searches quality first: for a typical photo it's the cheapest way to lose KB. The copy's panel tells you the quality it settled on, so you know how hard the file was pushed."
      ]
    },
    {
      id: "already-jpg",
      title: "Why some JPGs won't shrink much",
      bullets: [
        "A JPG that was already saved at low quality has little left to remove. Compressing it again mostly adds blur, so Dotboard falls back to fewer pixels.",
        "Large camera photos (4000 px wide and more) rarely reach 50 KB at full size. Expect the copy to come out smaller in pixels; the panel shows the new width and height.",
        "Busy pictures (leaves, crowds, text on patterned paper) need more KB than plain ones at the same quality.",
        "If your form also asks for a set width and height, set it under Exact size on the copy's panel in the editor. Then only quality changes."
      ]
    }
  ],
  variants: {
    title: "Other JPG limits",
    intro: "Same compressor, a different number.",
    items: [
      { label: "Compress JPG to 30 KB", targetKB: 30, note: "For tighter photo boxes." },
      { label: "Compress JPG to 100 KB", targetKB: 100, note: "When the form allows a bigger file." },
      { label: "Compress JPG to 200 KB", targetKB: 200, note: "For scans of documents and certificates." }
    ]
  },
  faqs: [
    {
      q: "Does compressing a JPG to 50KB change its width and height?",
      a: "Only if it has to. Dotboard tries lower JPEG quality at the original size first. If that still isn't under 50 KB, it scales the picture down in proportion and searches again."
    },
    {
      q: "Is this different from resizing?",
      a: "Yes. Compressing keeps the picture's dimensions and stores it more efficiently; resizing makes it fewer pixels. Dotboard compresses first and resizes only as a last step."
    },
    {
      q: "Can I compress many JPGs to 50KB at once?",
      a: "Yes, on the board. Save the JPG and its compressed copy as a pipeline, drop a batch of JPGs on it and download one ZIP."
    },
    {
      q: "Will the file stay under 50 KB on the form's counter?",
      a: "Dotboard aims for 50,000 bytes or less, which is under 50 KB whether the site counts 1 KB as 1,000 or 1,024 bytes."
    },
    { q: "Is my JPG uploaded?", a: "No. Compression runs in your browser, so the file never leaves your device." }
  ],
  related: ["/compress-jpeg-to-50kb", "/resize-image-to-50kb", "/image-resizer-in-kb", "/change-image-size-kb", "/compress-image", "/remove-image-metadata"]
};
const CHANGE_IMAGE_SIZE_KB = {
  path: "/change-image-size-kb",
  category: "image-kb",
  blurb: "See your image's KB size, then change it to what the form allows.",
  name: "Change image size in KB",
  title: "Change Image Size in KB — Check It, Then Change It, Free",
  description: "Change image size in KB: see how many KB your image is now, set the limit your form gives, and get a JPG that fits. Free, no sign up, and the image stays on your device.",
  eyebrow: EYEBROW,
  h1: "Change image size in KB",
  intro: "Change image size in KB in two moves: see what you have, then set what you need. Drop the image and Dotboard shows its current size straight away and tells you if it already fits. Pick or type the limit the form gives you, and you get a JPG at or under that number. Everything runs in your browser, so the image never leaves your device.",
  panel: { kind: "image-target", targetKB: 100, options: [50, 100, 200, 500], custom: true, button: "Change size in Dotboard" },
  sections: [
    {
      id: "how",
      title: "How to change image size in KB",
      steps: [
        "Drop your image in the box above. Its current size appears under the file name.",
        "If it says it's already under the limit, you may not need to change anything.",
        "Otherwise pick a size or type the form's number in Custom, then select Change size in Dotboard.",
        "In the editor, the copy's panel shows the new size. Change the KB number there to try another limit, then download."
      ]
    },
    {
      id: "check-size",
      title: "How to check an image's size in KB on your own device",
      bullets: [
        "Windows: right-click the file and choose Properties.",
        "Mac: select the file and press Command+I to open Get Info.",
        "Android: open the photo in your gallery or files app and tap Details or the (i) icon.",
        "iPhone: in the Files app, long-press the file and choose Get Info.",
        "Most of these screens count 1 MB as about 1,000 KB, so a 2.4 MB photo is roughly 2,400 KB."
      ]
    },
    {
      id: "range",
      title: "When a form gives a range, such as 20 to 50 KB",
      paragraphs: [
        "Many forms set both a minimum and a maximum. Dotboard always aims at or below the number you choose and keeps the highest quality that fits, so choose the top of the range: for 20 to 50 KB, type 50.",
        "Check the size on the copy's panel before you upload. If it came out below the minimum, start from a larger, clearer original, or set a bigger exact pixel size under Exact size in the editor, because more pixels need more KB."
      ]
    }
  ],
  variants: {
    title: "Popular limits",
    intro: "Jump straight to a page built for that number.",
    items: [
      { label: "Resize image to 20KB", targetKB: 20, note: "Signatures and small photo boxes.", path: "/resize-image-to-20kb" },
      { label: "Compress JPG to 50KB", targetKB: 50, note: "JPG photos, quality first.", path: "/compress-jpg-to-50kb" },
      { label: "Change image size to 500 KB", targetKB: 500, note: "Large scans and certificates." }
    ]
  },
  faqs: [
    {
      q: "How do I know how many KB my image is?",
      a: "Drop it in the box above and the size appears under the file name. You can also check it in your phone's or computer's file details, as shown above."
    },
    {
      q: "Can I change an image from MB to KB?",
      a: "Yes. Type the KB number and Dotboard lowers quality, then pixel size if needed, until a photo of a few MB fits. If the number can't be reached, the panel says so and shows the smallest size it got."
    },
    {
      q: "Can I make an image bigger in KB?",
      a: "Dotboard is built to bring files down to a limit, not to pad them. If a form needs a minimum size, start from a larger original or set a bigger exact pixel size in the editor."
    },
    {
      q: "What format will the changed image be?",
      a: "JPG, which nearly every form accepts. Transparent parts of a PNG turn white."
    },
    { q: "Is my image uploaded?", a: "No. Dotboard changes the size on your device; the image never leaves it." }
  ],
  related: ["/image-resizer-in-kb", "/pic-resize-in-kb", "/compress-jpg-to-50kb", "/signature-resize", "/resize-image-to-50kb", "/compress-image", "/photo-size-increase-in-kb", "/increase-image-size"]
};
const SIGNATURE_RESIZE = {
  path: "/signature-resize",
  category: "image-kb",
  blurb: "Turn a photo of your signature into a 140×60 px JPG of 10 to 20 KB.",
  name: "Signature resize",
  title: "Signature Resize — 140×60 px, 10 to 20 KB, Free Online",
  description: "Signature resize for online forms: turn a photo of your signature into a 140×60 pixel JPG for 10 to 20 KB limits. Free, no sign up, and your signature never leaves your device.",
  eyebrow: EYEBROW,
  h1: "Signature resize",
  intro: "Signature resize for application forms, starting from a phone photo. Sign on white paper, take a picture and drop it here: the 140×60 pixel signature size and a 20 KB limit are already selected, so one tap gives you a JPG to upload. If your form names a different size, change it in the editor. Your signature is processed in your browser and never leaves your device.",
  panel: { kind: "image-target", targetKB: 20, options: [10, 15, 20, 50], custom: true, sizes: true, defaultSize: "sign" },
  sections: [
    {
      id: "how",
      title: "How to resize a signature",
      steps: [
        "Sign with a black or dark blue pen on plain white paper. Leave a little space on every side.",
        "Photograph or scan it in daylight, holding the phone flat above the page so there's no shadow.",
        "Drop the picture above. Signature 140×60 px and 20 KB are already selected; change either if your form asks.",
        "Select Resize in Dotboard, check the signature on the copy's card, then download the JPG."
      ]
    },
    {
      id: "10-to-20-kb",
      title: "Signature resize 10 to 20 KB",
      paragraphs: [
        "Many exam and job forms ask for a signature between 10 KB and 20 KB. Keep 20 KB selected: Dotboard keeps the best quality that fits under 20 KB. The copy's panel shows the exact size before you download, so you can check it against both ends of the range.",
        "A 140×60 signature on clean white paper is a very small picture, so it can come out under 10 KB even at high quality, and some forms reject that as too small. If that happens, set a larger size under Exact size → Custom in the editor (if the form allows it) and the file grows with the pixel count."
      ]
    },
    {
      id: "clean",
      title: "Getting a clean, readable signature",
      bullets: [
        "The 140×60 crop is taken from the centre of your photo, so sign in the middle of the page and keep the desk out of the shot.",
        "Thin pens can fade when the picture is scaled down. A felt-tip or gel pen stays readable at 140 pixels wide.",
        "Grey, shadowed paper looks dirty on the form. Bright, even light makes the paper come out white.",
        "Don't sign on lined or squared paper; the lines shrink into noise behind the signature."
      ]
    }
  ],
  variants: {
    title: "Other signature limits",
    intro: "Opens with the signature size and that KB limit selected.",
    items: [
      { label: "Signature under 10 KB", targetKB: 10, note: "For the strictest forms." },
      { label: "Signature under 15 KB", targetKB: 15, note: "A middle option for 10 to 20 KB ranges." },
      { label: "Signature under 50 KB", targetKB: 50, note: "When the form allows more detail." }
    ]
  },
  faqs: [
    {
      q: "What size should a signature be for online forms?",
      a: "140×60 pixels with a 10 to 20 KB limit is common, but forms differ. Always follow the numbers in your form's instructions; you can type any width, height and KB limit in the editor."
    },
    {
      q: "Can I resize a signature on my phone?",
      a: "Yes. Open this page in your phone's browser, take or choose the signature photo, and download the resized JPG to your phone."
    },
    {
      q: "Can I set the signature size in centimetres?",
      a: "Yes. In the editor, choose Exact size → Custom on the copy's panel and enter centimetres with a DPI. Dotboard converts it to pixels and writes the DPI into the JPG."
    },
    {
      q: "Does the background become white?",
      a: "Dotboard doesn't repaint the background, so the paper keeps the colour it had in the photo. Good light gives the whitest result. Transparent PNGs get a white background."
    },
    { q: "Is my signature uploaded anywhere?", a: "No. Resizing runs in your browser, so your signature never leaves your device." }
  ],
  related: ["/pan-card-photo-resizer", "/photo-resize-for-ssc", "/resize-image-to-20kb", "/image-resizer-in-kb", "/change-image-size-kb", "/pic-resize-in-kb", "/photo-size-increase-in-kb"]
};
const COMPRESS_JPEG_50KB = {
  path: "/compress-jpeg-to-50kb",
  category: "image-kb",
  blurb: "Turn a multi-MB phone or camera JPEG into a 50 KB copy you've checked.",
  name: "Compress JPEG to 50KB",
  title: "Compress JPEG to 50KB — Phone & Camera Photos, Free",
  description: "Compress JPEG to 50KB from a phone or camera photo of several MB, compare it with the original, then send it. Free, no sign up, and the JPEG never leaves your device.",
  eyebrow: EYEBROW,
  h1: "Compress JPEG to 50KB",
  intro: "Compress JPEG to 50KB straight from your phone or camera, where a single photo is often 2 to 6 MB. Dotboard brings it under 50 KB, puts the copy next to the original so you can compare them before you send it, and shows the exact size and pixel dimensions it ended up with. It all runs in your browser, so the photo stays on your device.",
  panel: { kind: "image-target", targetKB: 50, options: [25, 50, 75, 100], custom: true, button: "Compress JPEG" },
  sections: [
    {
      id: "how",
      title: "How to compress a JPEG to 50KB",
      steps: [
        "Choose the photo from your gallery or files, or drop it in the box above. The current size shows under the file name.",
        "Keep 50 KB, or pick the number your form or chat app gives you.",
        "Select Compress JPEG. The editor opens with the original and the 50 KB copy side by side.",
        "Open Compare on the copy to check faces and any text, then download the copy."
      ]
    },
    {
      id: "from-mb",
      title: "Going from megabytes to 50 KB",
      paragraphs: [
        "A 4 MB phone photo has to lose more than 98% of its bytes to fit in 50 KB. Lowering JPEG quality alone rarely gets that far, so for big photos Dotboard also scales the picture down in proportion until it fits. The copy's panel tells you the width and height it chose and the quality it used.",
        "That smaller pixel size is usually fine for a form, an email or a profile picture, which are shown far smaller than a phone camera shoots. If you need a set width and height, enter it under Exact size on the copy's panel, and only the quality changes."
      ]
    },
    {
      id: "check",
      title: "Check the copy before you send it",
      bullets: [
        "Faces: zoom in on the eyes. If they look smeared, crop closer to the subject first so the 50 KB is spent on what matters.",
        "Text: receipts, ID cards and screenshots lose small print first. If you can't read it, use a bigger limit such as 75 or 100 KB, if the place you're sending it allows that.",
        "Plain areas: skies and walls can show bands. A little banding is normal at 50 KB.",
        "Location: the copy is built from the pixels alone, so camera metadata such as GPS position isn't copied into it."
      ]
    }
  ],
  variants: {
    title: "Other JPEG limits",
    intro: "Same JPEG compressor, a different number.",
    items: [
      { label: "Compress JPEG to 25 KB", targetKB: 25, note: "For small photo boxes on forms." },
      { label: "Compress JPEG to 75 KB", targetKB: 75, note: "A little more room for detail." },
      { label: "Compress JPEG to 100 KB", targetKB: 100, note: "For photos with text you need to read." }
    ]
  },
  faqs: [
    {
      q: "How do I compress a JPEG to 50KB on my phone?",
      a: "Open this page in your phone's browser, choose the photo from your gallery and select Compress JPEG. Download the copy when the panel shows it's under 50 KB. No app or sign up needed."
    },
    {
      q: "Is a JPEG the same as a JPG?",
      a: "Yes. .jpeg and .jpg are two names for the same format, and forms that accept one accept the other."
    },
    {
      q: "Why is my compressed JPEG smaller in pixels?",
      a: "A photo of several MB can't keep its full camera size and still fit in 50 KB, so Dotboard scales it down after lowering quality. Set an exact size in the editor if you need to keep a particular width and height."
    },
    {
      q: "Does the compressed JPEG keep my photo's location data?",
      a: "No. The copy is re-encoded from the pixels, so GPS position and other camera metadata from the original aren't carried over. The original file on your device isn't changed."
    },
    {
      q: "Will it be under 50 KB on the site I upload to?",
      a: "Dotboard aims for 50,000 bytes or less, which is under 50 KB whether the site counts 1 KB as 1,000 or 1,024 bytes."
    },
    { q: "Is my JPEG uploaded?", a: "No. Compression runs in your browser, so the photo never leaves your device." }
  ],
  related: ["/compress-jpg-to-50kb", "/image-resizer-in-kb", "/remove-image-metadata", "/resize-image-to-50kb", "/change-image-size-kb", "/compress-image"]
};
const PHOTO_COMPRESSOR_100KB = {
  path: "/photo-compressor-to-100kb",
  category: "image-kb",
  blurb: "Photos and photographed documents under 100 KB, with small text kept readable.",
  name: "Photo compressor to 100KB",
  title: "Photo Compressor to 100KB — Keep Faces and Text Clear, Free",
  description: "Photo compressor to 100KB: bring a photo, certificate or ID picture under 100 KB while keeping faces and small text clear. A free image compressor, no sign up, files stay on your device.",
  eyebrow: EYEBROW,
  h1: "Photo compressor to 100KB",
  intro: "Photo compressor to 100KB for forms, portals and emails that cap each picture at 100 KB. That's twice the room of a 50 KB limit, often enough to keep a face sharp or a photographed certificate readable, and Dotboard puts it to use: it keeps the highest JPEG quality that fits and keeps the width and height unless the photo is too big to fit otherwise. It works as an image compressor for 100KB with any JPG, PNG or WebP, and it all runs in your browser, so the file never leaves your device.",
  panel: { kind: "image-target", targetKB: 100, options: [50, 100, 150, 200], custom: true, button: "Compress photo" },
  sections: [
    {
      id: "how",
      title: "How to compress a photo to 100KB",
      steps: [
        "Choose the photo or drop it in the box above. Its current size shows under the name.",
        "Keep 100 KB, or pick the limit your form gives.",
        "Select Compress photo. The editor opens with your original and the 100 KB copy wired together.",
        "Check the size and pixel dimensions on the copy's panel, then download it."
      ]
    },
    {
      id: "documents",
      title: "Photographed documents at 100 KB",
      paragraphs: [
        "Marksheets, certificates, ID cards and receipts are often photographed with a phone and then have to go into a form as an image. Small print is the first thing to blur when a picture is squeezed, and 100 KB usually leaves enough room to read it.",
        "Before you compress, crop away the table or floor around the page, so the bytes go to the document. Photograph it flat, in daylight and without flash glare, and open Compare on the copy to check that names and numbers can still be read."
      ]
    },
    {
      id: "image-compressor-100kb",
      title: "An image compressor for 100KB that tells you what it did",
      bullets: [
        "Quality first: Dotboard searches for the highest JPEG quality whose file is 100 KB or less, up to quality 92.",
        "Pixels only if needed: if even a low quality won't fit, the picture is scaled down in proportion, and the panel tells you the width and height it chose.",
        "Exact size: if your form gives a width and height, set it under Exact size on the copy's panel and only the quality changes.",
        "Honest result: if a limit can't be met, the panel shows the smallest size it reached instead of claiming it's done."
      ]
    }
  ],
  variants: {
    title: "Other photo limits",
    intro: "Same compressor, a different number.",
    items: [
      { label: "Compress photo to 50 KB", targetKB: 50, note: "When the form's limit is tighter." },
      { label: "Compress photo to 150 KB", targetKB: 150, note: "More room for detailed scans." },
      { label: "Compress photo to 200 KB", targetKB: 200, note: "For larger photo boxes and email." }
    ]
  },
  faqs: [
    {
      q: "Is this the same as an image compressor for 100KB?",
      a: "Yes. It compresses any JPG, PNG or WebP image to 100 KB or less and saves the copy as a JPG, the format most forms accept."
    },
    {
      q: "Will my photo lose its width and height?",
      a: "Not if quality alone can bring it under 100 KB. A large phone photo of several MB usually needs scaling down as well, and the copy's panel shows the size it ended up with."
    },
    {
      q: "Can I compress a scanned document to 100KB?",
      a: "Yes, if it's an image such as a JPG or PNG. For a PDF, use Compress PDF to 100KB instead."
    },
    {
      q: "Will it be under 100 KB on the site I send it to?",
      a: "Dotboard aims for 100,000 bytes or less, which is under 100 KB whether the site counts 1 KB as 1,000 or 1,024 bytes."
    },
    { q: "Is it free?", a: "Yes. The photo compressor is free and needs no sign up." },
    { q: "Is my photo sent to a server?", a: "No. Compression runs in your browser, so the photo never leaves your device." }
  ],
  related: ["/image-resizer-in-kb", "/photo-size-100-kb", "/resize-image-to-100kb", "/compress-jpeg-to-500kb", "/resize-image-to-50kb", "/compress-pdf-100kb", "/jpeg-optimizer"]
};
const COMPRESS_JPEG_500KB = {
  path: "/compress-jpeg-to-500kb",
  category: "image-kb",
  blurb: "Large JPEGs under 500 KB for email, blogs and portals, with most of the detail kept.",
  name: "Compress JPEG to 500KB",
  title: "Compress JPEG to 500KB — For Email, Blogs & Portals, Free",
  description: "Compress JPEG to 500KB: take a multi-MB camera or phone JPEG under 500 KB for email, a blog post or an application portal. Free, no sign up, and the JPEG stays on your device.",
  eyebrow: EYEBROW,
  h1: "Compress JPEG to 500KB",
  intro: "Compress JPEG to 500KB when a photo is a few MB and the place it's going wants half a megabyte at most: an email, a blog post, a listing or an application portal. 500 KB is a generous limit, so Dotboard can often keep the photo's full width and height. It shows the size and pixel dimensions it reached, and everything runs in your browser, so the JPEG never leaves your device.",
  panel: { kind: "image-target", targetKB: 500, options: [200, 300, 500, 1e3], custom: true, button: "Compress JPEG" },
  sections: [
    {
      id: "how",
      title: "How to compress a JPEG to 500KB",
      steps: [
        "Choose the JPEG or drop it in the box above. If it says it's already under 500 KB, you may not need to change it.",
        "Keep 500 KB, or switch to the limit you were given.",
        "Select Compress JPEG. The original and the 500 KB copy open side by side in the editor, with the saving on the wire between them.",
        "Zoom into the copy to check it, then download it."
      ]
    },
    {
      id: "uses",
      title: "Where a 500 KB JPEG fits",
      bullets: [
        "Blogs and websites: a photo of a few hundred KB loads much faster than a camera original and still looks sharp at the width most pages show.",
        "Email: several 500 KB photos fit in one message where a handful of camera originals might not.",
        "Portals and listings: some application, marketplace and property sites cap each photo at 500 KB.",
        "Photographed documents: a set of page photos stays readable without going over a total limit."
      ]
    },
    {
      id: "pixels",
      title: "Does it keep the full resolution?",
      paragraphs: [
        "Often, but not always. Dotboard first lowers JPEG quality, starting from 92 and keeping the highest value that fits under 500 KB. Only if a quality of 40 is still too big does it scale the picture down, in proportion, until it fits.",
        "Very large camera files may be scaled down a little. The copy's panel shows the width, height and quality it used. If you need a set width and height, enter it under Exact size on the copy's panel."
      ]
    }
  ],
  variants: {
    title: "Other JPEG limits",
    intro: "Same JPEG compressor, a different number.",
    items: [
      { label: "Compress JPEG to 200 KB", targetKB: 200, note: "For stricter portals." },
      { label: "Compress JPEG to 300 KB", targetKB: 300, note: "A middle ground for web pages." },
      { label: "Compress JPEG to 1 MB", targetKB: 1e3, note: "When only a light trim is needed." }
    ]
  },
  faqs: [
    {
      q: "How do I reduce a JPEG to 500KB without losing quality?",
      a: "Some detail is always lost when a JPEG gets smaller, but at 500 KB it's often hard to see on screen. Dotboard keeps the highest quality that fits and lets you compare the copy with the original before you download it."
    },
    {
      q: "Can I compress several JPEGs to 500KB at once?",
      a: "Yes, on the board. Save the photo and its 500 KB copy as a pipeline, drop many JPEGs on it and download one ZIP."
    },
    {
      q: "My file is a PNG. Will this work?",
      a: "Yes. PNG and WebP images work too, and the copy is saved as a JPEG."
    },
    {
      q: "Is a JPEG the same as a JPG?",
      a: "Yes. .jpeg and .jpg are two names for the same format."
    },
    {
      q: "Does the copy keep my camera's metadata?",
      a: "No. The copy is re-encoded from the pixels, so GPS position and other camera data aren't carried over. Your original isn't changed."
    },
    { q: "Is my JPEG sent anywhere?", a: "No. It's compressed in your browser and never leaves your device." }
  ],
  related: ["/jpeg-optimizer", "/photo-compressor-to-100kb", "/compress-image", "/image-resizer-in-kb", "/compress-jpeg-to-50kb", "/remove-image-metadata"]
};
const JPEG_OPTIMIZER = {
  path: "/jpeg-optimizer",
  category: "image",
  blurb: "Smaller JPEGs with no visible change, metadata removed, pixel size kept.",
  name: "JPEG optimizer",
  title: "JPEG Optimizer — Smaller Files, No Visible Loss, Metadata Removed",
  description: "JPEG optimizer that runs in your browser: re-saves your JPEG at the highest quality that fits a size budget, keeps its width and height, and removes camera metadata. Free, no sign up.",
  eyebrow: EYEBROW,
  h1: "JPEG optimizer",
  intro: "JPEG optimizer for photos that are heavier than they need to be. Set a size budget, and Dotboard re-saves the JPEG at the highest quality that fits it, up to quality 92, without changing its width and height unless the budget is too tight. Camera metadata such as GPS location is left out of the copy. You compare the result with the original before you download it, and the file never leaves your device.",
  panel: { kind: "image-target", targetKB: 2e3, options: [500, 1e3, 2e3, 3e3], custom: true, button: "Optimize JPEG" },
  sections: [
    {
      id: "how",
      title: "How to optimize a JPEG",
      steps: [
        "Choose the JPEG or drop it in the box above.",
        "Pick a size budget. 2000 KB is a gentle start for phone photos; choose less for the web.",
        "Select Optimize JPEG. The original and the optimized copy open side by side, with the saving on the wire between them.",
        "Open Compare and zoom in. If you can't spot a difference, download the copy."
      ]
    },
    {
      id: "no-visible-loss",
      title: "Optimizing without visible loss",
      paragraphs: [
        "Phone and camera JPEGs are often saved at a very high quality, and much of that data can't be seen at normal viewing sizes. Re-saving at around 80 to 92 removes much of it. That's lossy, so some fine detail does change, but on screen the copy usually looks the same.",
        "Dotboard tries quality 92 first. If that already fits your budget, you get it. If not, it searches downward for the highest quality that fits, and the copy's panel shows the number it used. As a rough guide, quality 75 and above looks the same as the original on most screens. If the panel shows less, or the copy looks worse than you'd like, raise the budget and run it again."
      ]
    },
    {
      id: "metadata",
      title: "Metadata is removed",
      bullets: [
        "The copy is built from the pixels alone, so EXIF data such as GPS position, camera model and the time the photo was taken isn't carried over.",
        "That trims a few KB, more when the camera embeds a preview thumbnail, and keeps your location private when you share the photo.",
        "Your original file isn't changed. To see what metadata a photo carries before you remove it, use Remove image metadata."
      ]
    },
    {
      id: "pixels",
      title: "Width and height stay the same",
      paragraphs: [
        "An optimizer shouldn't shrink your picture without telling you. Dotboard only reduces the pixel size when a budget can't be met with quality alone, and the copy's panel always shows the width and height. If you want the picture smaller too, a lower budget or an exact size on the copy's panel will do it."
      ]
    }
  ],
  faqs: [
    {
      q: "What does a JPEG optimizer do?",
      a: "It makes a JPEG file smaller while keeping it looking the same, mainly by re-saving it at a well-chosen quality and dropping data you can't see, such as metadata."
    },
    {
      q: "Is optimizing a JPEG lossless?",
      a: "No. Re-saving a JPEG is lossy, but at quality 80 to 92 the change is usually hard to see on screen. Compare the copy with the original before you download it."
    },
    {
      q: "Why didn't my JPEG get much smaller?",
      a: "If it was already saved at a modest quality, there's little left to remove. If the panel says the file is already under your budget, you can keep the original."
    },
    {
      q: "Can I optimize many JPEGs at once?",
      a: "Yes, on the board. Save the photo and its optimized copy as a pipeline, drop many JPEGs on it and download one ZIP."
    },
    {
      q: "Does it work for PNG files?",
      a: "It accepts PNG and WebP, but the copy is saved as a JPEG. To keep a PNG's transparency, use Compress image, which saves PNGs as WebP."
    },
    { q: "Is my JPEG uploaded?", a: "No. Optimizing runs in your browser, so the photo never leaves your device." }
  ],
  related: ["/remove-image-metadata", "/compress-image", "/compress-jpeg-to-500kb", "/png-to-webp", "/photo-compressor-to-100kb", "/ai-image-upscaler"]
};
const PAN_CARD_PHOTO_RESIZER = {
  path: "/pan-card-photo-resizer",
  category: "image-kb",
  blurb: "Protean (NSDL) and UTIITSL photo and signature presets, at the right KB.",
  name: "PAN card photo resizer",
  title: "PAN Card Photo Resizer — Protean (NSDL) & UTIITSL Sizes",
  description: "PAN card photo resizer with presets for the Protean (NSDL) photo 3.5×2.5 cm and signature 2×4.5 cm at 200 DPI, and the UTIITSL 213×213 px photo. Free, no sign up, files stay on your device.",
  eyebrow: EYEBROW,
  h1: "PAN card photo resizer",
  intro: "PAN card photo resizer for online PAN applications. Pick a preset and Dotboard crops your photo or signature to the size Protean (formerly NSDL e-Gov) lists, at 200 DPI, and keeps the JPG under the KB limit. There's a UTIITSL photo preset too. Your photo, signature and PAN details stay in your browser and are never uploaded.",
  panel: {
    kind: "image-target",
    targetKB: 20,
    options: [10, 20, 30, 50],
    custom: true,
    sizes: true,
    defaultSize: "pan-photo",
    presets: [
      { id: "pan-photo", label: "Protean photo 3.5×2.5 cm", exact: { w: 2.5, h: 3.5, unit: "cm", dpi: 200 }, kb: 20 },
      { id: "pan-sign", label: "Protean signature 2×4.5 cm", exact: { w: 4.5, h: 2, unit: "cm", dpi: 200 }, kb: 10 },
      { id: "uti-photo", label: "UTIITSL photo 213×213 px", exact: { w: 213, h: 213, unit: "px", dpi: 300 }, kb: 30 },
      { id: "", label: "Keep shape" }
    ]
  },
  sections: [
    {
      id: "how",
      title: "How to resize a photo for a PAN card",
      steps: [
        "Choose your photo above. Protean photo 3.5×2.5 cm and 20 KB are already selected.",
        "Select Resize in Dotboard and download the photo from the copy's card.",
        "Come back, choose a photo of your signature and pick Protean signature 2×4.5 cm. The limit switches to 10 KB.",
        "Applying through UTIITSL? Pick UTIITSL photo 213×213 px instead; the limit switches to 30 KB."
      ]
    },
    {
      id: "specs",
      title: "PAN photo and signature sizes",
      paragraphs: [
        "Protean's guidelines for its DSC-based online PAN application list the photograph as a colour JPEG at 200 DPI, 3.5×2.5 cm, 20 KB at most, and the signature as a colour JPEG at 200 DPI, 2×4.5 cm, 10 KB at most. Protean's guide to the e-Sign application with scanned images gives the same centimetres with a 50 KB maximum for each.",
        "The presets use the stricter 20 KB and 10 KB, so the files fit either route. At 200 DPI, 3.5 cm high by 2.5 cm wide is 197×276 pixels, and 2 cm high by 4.5 cm wide is 354×157 pixels. Dotboard writes 200 DPI into the JPG.",
        "For UTIITSL, the figures widely quoted are a 213×213 pixel colour photo at 300 DPI under 30 KB, and a signature under 60 KB. Always check the numbers on the form you're filling in; if they differ, change the size and KB on the copy's panel in the editor."
      ]
    },
    {
      id: "tips",
      title: "Getting a photo that's accepted",
      bullets: [
        "Use a recent colour photo of your face against a plain, light background, with your face in the middle: the preset crops from the centre.",
        "Sign with a dark pen on plain white paper and photograph it in daylight, flat and without shadows.",
        "The signature should be the same one you use on your other documents.",
        "Check the preview on the form after you upload. If it looks cut off, start from a photo with more space around you."
      ]
    }
  ],
  faqs: [
    {
      q: "What is the PAN card photo size?",
      a: "Protean (NSDL) lists 3.5 cm high by 2.5 cm wide at 200 DPI: 20 KB at most for DSC applications and 50 KB for its e-Sign application with scanned images. UTIITSL is widely quoted as 213×213 pixels under 30 KB. Follow your form if it says otherwise."
    },
    {
      q: "What is the PAN card signature size?",
      a: "Protean lists 2 cm high by 4.5 cm wide at 200 DPI: 10 KB at most for DSC applications and 50 KB for e-Sign with scanned images. The Protean signature preset makes a 354×157 pixel JPG under 10 KB."
    },
    {
      q: "Is this an official PAN tool?",
      a: "No. Dotboard isn't connected to Protean, UTIITSL or the Income Tax Department. It only prepares your photo and signature files; you upload them on the official form yourself."
    },
    {
      q: "Is my photo or signature uploaded anywhere?",
      a: "No. Cropping and compressing run in your browser, so your photo and signature never leave your device."
    },
    {
      q: "Can I use it for a PAN correction form?",
      a: "Yes. The photo and signature are prepared the same way. Check the sizes stated on the correction form and change them in the editor if they differ."
    }
  ],
  related: ["/signature-resize", "/photo-resize-for-ssc", "/resize-image-in-cm", "/image-resizer-in-kb", "/resize-image-to-20kb", "/compress-pdf-100kb"]
};
const RESIZE_IMAGE_IN_CM = {
  path: "/resize-image-in-cm",
  category: "image-kb",
  blurb: "Set an exact width and height in cm or inches at the DPI you choose.",
  name: "Resize image in cm",
  title: "Resize Image in CM or Inches at Any DPI — Free",
  description: "Resize image in cm or inches: type the width and height, pick 100 to 600 DPI and see the pixel size before you start. Passport, stamp, 2×2 inch and A4 presets. Free, files stay on your device.",
  eyebrow: EYEBROW,
  h1: "Resize image in cm",
  intro: "Resize image in cm or inches when a form or a print shop gives you a physical size, such as 3.5×4.5 cm or 2×2 inches, instead of pixels. Type the width and height, choose the DPI and Dotboard shows the exact pixel size it will make. It crops from the centre to that shape, writes the DPI into the JPG and keeps the file under your KB limit, all in your browser.",
  panel: {
    kind: "image-target",
    targetKB: 100,
    options: [20, 50, 100, 200, 500],
    custom: true,
    sizes: true,
    defaultSize: "cm-passport",
    dims: { w: 3.5, h: 4.5, unit: "cm", dpi: 300, dpis: [100, 150, 200, 300, 600] },
    presets: [
      { id: "cm-passport", label: "Passport 3.5×4.5 cm", exact: { w: 3.5, h: 4.5, unit: "cm", dpi: 300 } },
      { id: "cm-stamp", label: "Stamp 2×2.5 cm", exact: { w: 2, h: 2.5, unit: "cm", dpi: 300 } },
      { id: "in-2x2", label: "2×2 inch", exact: { w: 2, h: 2, unit: "in", dpi: 300 } },
      { id: "cm-sign", label: "Signature 6×2 cm", exact: { w: 6, h: 2, unit: "cm", dpi: 300 } },
      { id: "in-4x6", label: "4×6 inch print", exact: { w: 4, h: 6, unit: "in", dpi: 300 } },
      { id: "cm-a4", label: "A4 21×29.7 cm", exact: { w: 21, h: 29.7, unit: "cm", dpi: 300 } }
    ]
  },
  sections: [
    {
      id: "how",
      title: "How to resize an image in cm",
      steps: [
        "Choose or drop your image in the box above.",
        "Type the width and height, or tap a preset. Switch to inch if your size is in inches.",
        "Pick a DPI. The pixel size it will make shows next to it, so you can check it against your form.",
        "Choose a KB limit, select Resize in Dotboard, then download the copy from its card."
      ]
    },
    {
      id: "dpi",
      title: "How cm, inches and DPI turn into pixels",
      paragraphs: [
        "An image file only stores pixels. A size in cm or inches only means something together with a DPI (dots per inch), which says how many of those pixels are printed in each inch. One inch is 2.54 cm, so pixels = cm ÷ 2.54 × DPI.",
        "At 300 DPI, 3.5×4.5 cm is 413×531 pixels; at 200 DPI it's 276×354 pixels. Both print at 3.5×4.5 cm, but the 300 DPI copy has more detail and takes more KB. A 2×2 inch photo is 600×600 pixels at 300 DPI.",
        "Dotboard writes the DPI you chose into the JPG, so a printer or a form that reads it sees the right physical size."
      ]
    },
    {
      id: "which-dpi",
      title: "Which DPI should I choose?",
      bullets: [
        "Your form or print shop names a DPI: use that one.",
        "Online forms with no DPI given: 200 or 300 DPI. Use 200 if the KB limit is small, so the photo isn't over-compressed.",
        "Photos you'll print: 300 DPI. 600 DPI only helps for line art and scanned text.",
        "Screen only: 100 or 150 DPI keeps the file small.",
        "If the shape differs from your photo, Dotboard crops from the centre, so keep your face or subject in the middle."
      ]
    }
  ],
  faqs: [
    {
      q: "How do I resize an image in cm?",
      a: "Choose the image, type the width and height in cm, pick a DPI and select Resize in Dotboard. The panel shows the pixel size first, and the editor shows the final size in KB before you download."
    },
    {
      q: "Can I resize an image in inches?",
      a: "Yes. Switch the unit to inch and type the size, such as 2×2 or 4×6. The same DPI choice applies."
    },
    {
      q: "How many pixels is 3.5×4.5 cm?",
      a: "413×531 pixels at 300 DPI, 276×354 at 200 DPI and 138×177 at 100 DPI."
    },
    {
      q: "Will my photo be stretched?",
      a: "No. If your photo has a different shape, Dotboard crops the edges evenly from the centre instead of stretching it."
    },
    {
      q: "Can I change the size after opening the editor?",
      a: "Yes. The copy's panel has Exact size with width, height and DPI, and you can change the KB limit there too."
    },
    { q: "Is my image uploaded?", a: "No. Resizing runs in your browser, so your image never leaves your device." }
  ],
  related: ["/image-resizer-in-kb", "/pic-resize-in-kb", "/photo-resize-for-ssc", "/pan-card-photo-resizer", "/signature-resize", "/images-to-pdf", "/increase-image-size", "/remove-person-from-photo"]
};
const PHOTO_RESIZE_FOR_SSC = {
  path: "/photo-resize-for-ssc",
  category: "image-kb",
  blurb: "SSC signature at 6.0×2.0 cm and 10 to 20 KB, as the 2026 notices ask.",
  name: "Photo resize for SSC",
  title: "Photo Resize for SSC — Signature 6×2 cm, 10–20 KB",
  description: "Photo resize for SSC forms: make the scanned signature the 2026 SSC notices ask for, a JPG of 10 to 20 KB at about 6.0×2.0 cm. Not an official SSC tool. Free, files stay on your device.",
  eyebrow: EYEBROW,
  h1: "Photo resize for SSC",
  intro: "Photo resize for SSC applications, checked against SSC's own 2026 notices. The SSC form takes your photograph live through your camera, so the file you prepare is your signature: a JPEG of 10 to 20 KB, about 6.0 cm wide and 2.0 cm high. Pick the preset, and Dotboard crops and compresses it in your browser. Dotboard is not an SSC tool and isn't connected to the Commission.",
  panel: {
    kind: "image-target",
    targetKB: 20,
    options: [20, 50],
    custom: true,
    sizes: true,
    defaultSize: "ssc-sign",
    presets: [
      { id: "ssc-sign", label: "SSC signature 6.0×2.0 cm", exact: { w: 6, h: 2, unit: "cm", dpi: 300 }, kb: 20 },
      { id: "ssc-sign-4", label: "Signature 4.0×2.0 cm", exact: { w: 4, h: 2, unit: "cm", dpi: 300 }, kb: 20 },
      { id: "photo-35", label: "Photo 3.5×4.5 cm (other forms)", exact: { w: 3.5, h: 4.5, unit: "cm", dpi: 300 }, kb: 50 },
      { id: "", label: "Keep shape" }
    ],
    button: "Resize for SSC"
  },
  sections: [
    {
      id: "how",
      title: "How to resize your signature for SSC",
      steps: [
        "Sign with a dark pen on plain white paper and photograph or scan it, flat and in good light.",
        "Choose the image above. SSC signature 6.0×2.0 cm and 20 KB are already selected.",
        "Select Resize for SSC. The editor makes a 709×236 pixel JPG at 300 DPI, at or under 20 KB.",
        "Check the copy's panel shows between 10 and 20 KB, then download it and upload it on ssc.gov.in."
      ]
    },
    {
      id: "specs",
      title: "What the SSC notices say",
      paragraphs: [
        "The Combined Higher Secondary (10+2) Level Examination, 2026 notice, dated 07.09.2026, asks candidates to upload the scanned signature in JPEG/JPG format of 10 to 20 KB, with an image dimension of about 6.0 cm wide by 2.0 cm high. The Combined Graduate Level Examination, 2026 notice, dated 21.05.2026, gives the same figures.",
        "Both notices say the application captures the candidate's photograph live with the camera, without cap or spectacles, and that capturing a photo of an existing photograph leads to rejection. So there's no photo file to resize for these SSC forms.",
        "An annexure in both notices gives the signature as about 4.0 cm by 2.0 cm instead, so there's a preset for that too. Neither notice sets a DPI or a pixel size; the presets use 300 DPI. We checked these notices on 3 December 2026. Always read the notice for your own exam, because SSC can change the figures."
      ],
      sources: [
        { label: "SSC CHSL 2026 notice, 07.09.2026 (para 9.6)", href: "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_chsl_2026.pdf" },
        { label: "SSC CGL 2026 notice, 21.05.2026", href: "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2025.pdf" }
      ]
    },
    {
      id: "tips",
      title: "Getting a signature that's accepted",
      bullets: [
        "Sign across the middle of the paper and leave a little space around it: the preset crops from the centre to a 3:1 shape.",
        "The notices reject illegible, blurred or very small signatures, so sign at your normal size.",
        "If the copy is under 10 KB, which can happen with a very clean scan, raise the DPI under Exact size in the editor, for example to 400. More pixels means more KB.",
        "The Photo 3.5×4.5 cm preset is for other forms that ask you to upload a photo file. It isn't needed for the SSC applications above."
      ]
    }
  ],
  faqs: [
    {
      q: "What is the SSC signature size?",
      a: "The 2026 CHSL and CGL notices ask for a JPEG/JPG of 10 to 20 KB, about 6.0 cm wide and 2.0 cm high. The SSC signature preset makes a 709×236 pixel JPG at 300 DPI under 20 KB."
    },
    {
      q: "Do I need to resize my photo for SSC?",
      a: "Not for the 2026 CHSL and CGL forms. Their notices say the photograph is captured live through your camera while you fill in the form. Check the notice for your exam in case it differs."
    },
    {
      q: "Is this an official SSC tool?",
      a: "No. Dotboard isn't connected to the Staff Selection Commission. It only prepares your signature file; you upload it on ssc.gov.in yourself."
    },
    {
      q: "Why is my signature under 10 KB?",
      a: "Dotboard keeps the best quality that fits under 20 KB, and a very clean signature can be smaller than 10 KB even then. Raise the DPI under Exact size in the editor to add pixels until it's 10 KB or more."
    },
    { q: "Is my signature uploaded anywhere?", a: "No. Resizing runs in your browser, so your signature never leaves your device." }
  ],
  related: ["/signature-resize", "/resize-image-in-cm", "/pan-card-photo-resizer", "/resize-image-to-20kb", "/image-resizer-in-kb", "/resize-image-to-50kb", "/photo-size-increase-in-kb"]
};
const IMAGE_RESIZER_IN_KB = {
  path: "/image-resizer-in-kb",
  category: "image-kb",
  blurb: "Start here: every KB page grouped by what your form asks for.",
  name: "Image resizer in KB",
  title: "Image Resizer in KB — Every Size and Form in One Place",
  description: "Image resizer in KB: resize any photo or signature to the KB limit you need, or jump to the page for 20 KB, 50 KB, signatures or PAN cards. Free, no sign up, images stay on your device.",
  eyebrow: EYEBROW,
  h1: "Image resizer in KB",
  intro: "Image resizer in KB for every limit, plus a guide to the page built for your exact job. Use the tool right here for any KB number, with signature and passport sizes one tap away. Or find your situation below, whether it's 20 KB, 50 KB, a signature or a PAN card, and open the page made for it. Every page runs in your browser, so your images stay on your device.",
  panel: { kind: "image-target", targetKB: 50, options: [10, 20, 50, 100, 200], custom: true, sizes: true },
  sections: [
    {
      id: "how",
      title: "How to use the image resizer in KB",
      steps: [
        "Choose or drop your image in the box above.",
        "Pick a KB limit or type your own, and a signature or passport size if your form asks for one.",
        "Select Resize in Dotboard, check the size on the copy's panel, then download it."
      ]
    },
    {
      id: "which",
      title: "Which page do I need?",
      bullets: [
        "Your form names one number, such as 20 KB or 50 KB: open that number's page below. The limit is already set.",
        "You have a photo and no idea of its size: Change image size in KB shows the current size first.",
        "The form wants a set width and height as well as a KB limit: use Signature resize, PAN card photo resizer or the passport preset here.",
        "You just want a JPEG smaller for sending: the 50 KB JPG and JPEG pages, Photo compressor to 100KB and Compress JPEG to 500KB keep as much quality as the limit allows."
      ]
    }
  ],
  hub: {
    title: "All image size (KB) tools",
    intro: "Each page opens the same private resizer with the right limit and size already chosen.",
    groups: [
      {
        title: "A set KB limit",
        items: [
          { path: "/resize-image-to-20kb", line: "Signatures and small photos under 20 KB." },
          { path: "/20kb-photo-resize", line: "A face photo under 20 KB at 200×230 px or passport size." },
          { path: "/resize-image-to-50kb", line: "Face photos under 50 KB, with a passport-size preset." },
          { path: "/compress-jpg-to-50kb", line: "Keeps width and height by lowering JPEG quality first." },
          { path: "/compress-jpeg-to-50kb", line: "Big phone and camera photos down to 50 KB, checked before you send." },
          { path: "/resize-pic-to-50kb", line: "Phone pics under 50 KB, one at a time or a set into one ZIP." },
          { path: "/resize-image-to-100kb", line: "Screenshots, PNGs and graphics under 100 KB." },
          { path: "/photo-size-100-kb", line: "A 100 KB limit or a range such as 50 to 100 KB." },
          { path: "/photo-compressor-to-100kb", line: "Photos and photographed documents under 100 KB, text kept readable." },
          { path: "/compress-jpeg-to-500kb", line: "Large JPEGs under 500 KB for email, blogs and portals." }
        ]
      },
      {
        title: "Any KB number",
        items: [
          { path: "/pic-resize-in-kb", line: "Type any KB limit, with optional pixel or cm size." },
          { path: "/photo-resizer-in-kb", line: "Set a form's KB limit and photo size together." },
          { path: "/change-image-size-kb", line: "See the current size first, then change it to fit." }
        ]
      },
      {
        title: "File too small",
        items: [
          { path: "/photo-size-increase-in-kb", line: "Raise a photo to the form's minimum KB, under its maximum." },
          { path: "/increase-image-size", line: "Bigger in KB, in pixels, or with the AI upscaler." }
        ]
      },
      {
        title: "A size in cm or inches",
        items: [{ path: "/resize-image-in-cm", line: "Exact width and height in cm or inches at the DPI you choose." }]
      },
      {
        title: "For a specific form",
        items: [
          { path: "/signature-resize", line: "140×60 px signatures for 10 to 20 KB limits." },
          { path: "/pan-card-photo-resizer", line: "Protean (NSDL) and UTIITSL photo and signature sizes." },
          { path: "/photo-resize-for-ssc", line: "SSC signature at about 6.0×2.0 cm and 10 to 20 KB." }
        ]
      }
    ]
  },
  faqs: [
    {
      q: "What is an image resizer in KB?",
      a: "A tool that changes an image's file size, measured in kilobytes, to fit a limit. Dotboard lowers JPEG quality first and only reduces the pixel size if it has to."
    },
    {
      q: "Which KB size should I choose?",
      a: "The one your form states. If it gives a range, such as 20 to 50 KB, choose the top number: Dotboard keeps the best quality at or under it."
    },
    {
      q: "Can I resize an image in KB and cm at the same time?",
      a: "Yes. Pick the passport preset here, or set any size in centimetres with a DPI under Exact size in the editor. The KB limit is then met by adjusting quality."
    },
    {
      q: "Is it free?",
      a: "Yes. All the image size tools are free and need no sign up."
    },
    { q: "Are my images uploaded?", a: "No. Every page on this list resizes in your browser, so your images never leave your device." }
  ],
  related: ["/compress-image", "/remove-image-metadata", "/images-to-pdf", "/ai-image-upscaler"]
};
const TOOL_PAGES = [REDUCE_PDF_FILE_SIZE, PDF_FILE_RESIZER, COMPRESS_PDF_100KB, COMPRESS_PDF_200KB, COMPRESS_PDF_300KB, COMPRESS_PDF_1MB, MERGE_PDF, COMBINE_PDF_FILES_FREE, JOIN_PDF_FILES, SPLIT_PDF, ROTATE_PDF, FLATTEN_PDF_ONLINE, ADD_WATERMARK_TO_PDF, ADD_PAGE_NUMBERS_TO_PDF, WORD_TO_PDF, TEXT_TO_PDF, IMAGES_TO_PDF, CONVERT_PHOTO_TO_PDF_FREE, PDF_TO_EPUB, PDF_TO_ZIP, PDF_TO_HANDWRITING, PDF_TO_AUDIO, OCR_PDF, IMAGE_TO_WORD, PDF_SIZE_ANALYZER, IMAGE_RESIZER_IN_KB, RESIZE_IMAGE_20KB, PIC_RESIZE_IN_KB, RESIZE_IMAGE_50KB, COMPRESS_JPG_50KB, COMPRESS_JPEG_50KB, PHOTO_COMPRESSOR_100KB, COMPRESS_JPEG_500KB, PHOTO_RESIZE_20KB, PHOTO_RESIZER_IN_KB, RESIZE_PIC_50KB, RESIZE_IMAGE_100KB, PHOTO_SIZE_100KB, CHANGE_IMAGE_SIZE_KB, PHOTO_SIZE_INCREASE_IN_KB, SIGNATURE_RESIZE, PAN_CARD_PHOTO_RESIZER, PHOTO_RESIZE_FOR_SSC, RESIZE_IMAGE_IN_CM, COMPRESS_IMAGE, JPEG_OPTIMIZER, PNG_TO_WEBP, JPG_TO_PNG, AI_IMAGE_UPSCALER, INCREASE_IMAGE_SIZE, REMOVE_IMAGE_METADATA, REMOVE_PERSON_FROM_PHOTO, YOUTUBE_THUMBNAIL_DOWNLOADER];
const toolPages = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  ADD_PAGE_NUMBERS_TO_PDF,
  ADD_WATERMARK_TO_PDF,
  AI_IMAGE_UPSCALER,
  CHANGE_IMAGE_SIZE_KB,
  COMBINE_PDF_FILES_FREE,
  COMPRESS_IMAGE,
  COMPRESS_JPEG_500KB,
  COMPRESS_JPEG_50KB,
  COMPRESS_JPG_50KB,
  COMPRESS_PDF_100KB,
  COMPRESS_PDF_1MB,
  COMPRESS_PDF_200KB,
  COMPRESS_PDF_300KB,
  CONVERT_PHOTO_TO_PDF_FREE,
  FLATTEN_PDF_ONLINE,
  IMAGES_TO_PDF,
  IMAGE_RESIZER_IN_KB,
  IMAGE_TO_WORD,
  INCREASE_IMAGE_SIZE,
  JOIN_PDF_FILES,
  JPEG_OPTIMIZER,
  JPG_TO_PNG,
  MERGE_PDF,
  OCR_PDF,
  PAN_CARD_PHOTO_RESIZER,
  PDF_FILE_RESIZER,
  PDF_SIZE_ANALYZER,
  PDF_TO_AUDIO,
  PDF_TO_EPUB,
  PDF_TO_HANDWRITING,
  PDF_TO_ZIP,
  PHOTO_COMPRESSOR_100KB,
  PHOTO_RESIZER_IN_KB,
  PHOTO_RESIZE_20KB,
  PHOTO_RESIZE_FOR_SSC,
  PHOTO_SIZE_100KB,
  PHOTO_SIZE_INCREASE_IN_KB,
  PIC_RESIZE_IN_KB,
  PNG_TO_WEBP,
  REDUCE_PDF_FILE_SIZE,
  REMOVE_IMAGE_METADATA,
  RESIZE_IMAGE_100KB,
  RESIZE_IMAGE_20KB,
  RESIZE_IMAGE_50KB,
  RESIZE_IMAGE_IN_CM,
  RESIZE_PIC_50KB,
  ROTATE_PDF,
  SIGNATURE_RESIZE,
  SITE_URL,
  SPLIT_PDF,
  TEXT_TO_PDF,
  TOOL_PAGES,
  WORD_TO_PDF,
  sizeLabel
}, Symbol.toStringTag, { value: "Module" }));
export {
  ADD_WATERMARK_TO_PDF as $,
  JOIN_PDF_FILES as A,
  IMAGES_TO_PDF as B,
  IMAGE_TO_WORD as C,
  IMAGE_RESIZER_IN_KB as D,
  CONVERT_PHOTO_TO_PDF_FREE as E,
  FLATTEN_PDF_ONLINE as F,
  COMPRESS_PDF_300KB as G,
  COMPRESS_PDF_200KB as H,
  INCREASE_IMAGE_SIZE as I,
  JPG_TO_PNG as J,
  COMPRESS_PDF_1MB as K,
  COMPRESS_PDF_100KB as L,
  MERGE_PDF as M,
  COMPRESS_JPG_50KB as N,
  OCR_PDF as O,
  PNG_TO_WEBP as P,
  COMPRESS_JPEG_50KB as Q,
  ROTATE_PDF as R,
  SITE_URL as S,
  TOOL_PAGES as T,
  COMPRESS_JPEG_500KB as U,
  COMPRESS_IMAGE as V,
  WORD_TO_PDF as W,
  COMBINE_PDF_FILES_FREE as X,
  YOUTUBE_THUMBNAIL_DOWNLOADER as Y,
  CHANGE_IMAGE_SIZE_KB as Z,
  AI_IMAGE_UPSCALER as _,
  TEXT_TO_PDF as a,
  ADD_PAGE_NUMBERS_TO_PDF as a0,
  PHOTO_RESIZE_20KB as a1,
  toolPages as a2,
  SPLIT_PDF as b,
  SIGNATURE_RESIZE as c,
  RESIZE_PIC_50KB as d,
  RESIZE_IMAGE_50KB as e,
  RESIZE_IMAGE_20KB as f,
  RESIZE_IMAGE_100KB as g,
  RESIZE_IMAGE_IN_CM as h,
  REMOVE_PERSON_FROM_PHOTO as i,
  REMOVE_IMAGE_METADATA as j,
  REDUCE_PDF_FILE_SIZE as k,
  PIC_RESIZE_IN_KB as l,
  PHOTO_SIZE_INCREASE_IN_KB as m,
  PHOTO_SIZE_100KB as n,
  PHOTO_RESIZER_IN_KB as o,
  PHOTO_RESIZE_FOR_SSC as p,
  PHOTO_COMPRESSOR_100KB as q,
  PDF_TO_ZIP as r,
  sizeLabel as s,
  PDF_TO_HANDWRITING as t,
  PDF_TO_EPUB as u,
  PDF_TO_AUDIO as v,
  PDF_SIZE_ANALYZER as w,
  PDF_FILE_RESIZER as x,
  PAN_CARD_PHOTO_RESIZER as y,
  JPEG_OPTIMIZER as z
};

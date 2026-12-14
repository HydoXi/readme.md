import type { ToolPageConfig } from "./tool-pages";

/** Image size (KB) pages, batch 2 (keywords from the 2026-12-03 research). Kept here because tool-pages.ts is very large. */
const EYEBROW = "Free · No sign-up · Files never leave your device";

export const PHOTO_RESIZE_20KB: ToolPageConfig = {
  path: "/20kb-photo-resize",
  category: "image-kb",
  blurb: "A face photo, not a signature, under 20 KB with the face still clear.",
  name: "20KB photo resize",
  title: "20KB Photo Resize — Keep the Face Clear, Free, No Sign Up",
  description:
    "20KB photo resize for application forms: fit your face photo under 20 KB at 200×230 px or 3.5×4.5 cm, and keep it recognisable. Free, no sign up, your photo stays on your device.",
  eyebrow: EYEBROW,
  h1: "20KB photo resize",
  intro:
    "20KB photo resize for forms that want your face photo, not just your signature, under 20 KB. That's a tight limit for a photo, so the trick is to give the bytes to your face: crop to head and shoulders, use a small photo size the form accepts, and let Dotboard find the highest JPG quality that still fits. Pick a ready size below or keep your photo's own shape. It all runs in your browser, so your photo never leaves your device.",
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
      { id: "passport", label: "Passport 3.5×4.5 cm", exact: { w: 3.5, h: 4.5, unit: "cm", dpi: 300 } },
    ],
  },
  sections: [
    {
      id: "how",
      title: "How to resize a photo to 20KB",
      steps: [
        "Choose or drop your photo in the box above. A recent, front-facing photo works best.",
        "Keep 20 KB, and keep Photo 200×230 px or pick Passport 3.5×4.5 cm. Or pick Keep shape to keep your photo's own shape.",
        "Select Resize in Dotboard. Your photo and a 20 KB copy open side by side, and the copy's panel shows its final size and the quality used.",
        "Use Compare to check your eyes and face are still sharp, then download the copy.",
      ],
    },
    {
      id: "pixels",
      title: "Why a smaller pixel size looks better at 20 KB",
      paragraphs: [
        "A 20 KB file only holds so much detail. Spread over a full phone photo, that detail turns into blocky blur. Packed into a small photo of about 200×230 pixels, the same 20 KB keeps a clear face. That's why forms with a 20 KB photo limit usually ask for a small pixel size too, and why this page starts with one selected.",
        "If your form lists different numbers, type them under Exact size → Custom on the copy's panel in the editor, in pixels or in centimetres with a DPI. The form's own instructions always win.",
      ],
    },
    {
      id: "tips",
      title: "Taking a photo that survives 20 KB",
      bullets: [
        "Stand against a plain, light wall. A flat background costs almost nothing, leaving the bytes for your face.",
        "Use daylight from the front. Shadows and low-light grain eat into a small file.",
        "Fill the frame with head and shoulders. The ready sizes crop from the centre, so keep your face in the middle.",
        "Skip beauty filters and text overlays. They add detail the file has to pay for.",
      ],
    },
  ],
  variants: {
    title: "If your form allows a bit more",
    intro: "A higher limit means a sharper photo.",
    items: [
      { label: "Photo under 30 KB", targetKB: 30, note: "Noticeably cleaner skin and hair." },
      { label: "Resize pic to 50kb", targetKB: 50, note: "Room for a larger, clearer photo.", path: "/resize-pic-to-50kb" },
      { label: "Photo size 100 KB", targetKB: 100, note: "For forms with a generous photo limit.", path: "/photo-size-100-kb" },
    ],
  },
  faqs: [
    {
      q: "Can a face photo really fit in 20 KB?",
      a: "Yes, at a small pixel size such as 200×230. A full-size phone photo can't, so Dotboard either uses the size you pick or scales the photo down until it fits.",
    },
    {
      q: "The form says 20 to 50 KB. What should I pick?",
      a: "Pick the top of the range, 50 KB, for the clearest photo. Dotboard keeps the file at or under the number you choose.",
    },
    {
      q: "What if 20 KB can't be reached at my size?",
      a: "The copy's panel says so and shows the smallest size it got, so you don't upload a file that's still too big. Choose a smaller size or a higher limit and it tries again.",
    },
    {
      q: "Is 20 KB counted as 20,000 or 20,480 bytes?",
      a: "Dotboard aims for 20,000 bytes or less, so the photo passes either way.",
    },
    { q: "Is it free and private?", a: "Yes. There's no sign up, and the photo is resized in your browser, never uploaded." },
  ],
  related: ["/resize-image-to-20kb", "/signature-resize", "/photo-resizer-in-kb", "/resize-pic-to-50kb", "/image-resizer-in-kb", "/resize-image-in-cm"],
};

export const PHOTO_RESIZER_IN_KB: ToolPageConfig = {
  path: "/photo-resizer-in-kb",
  category: "image-kb",
  blurb: "Turn a form's photo rules into settings: KB limit and photo size in one go.",
  name: "Photo resizer in KB",
  title: "Photo Resizer in KB — Match Your Form's Photo Rules, Free",
  description:
    "Photo resizer in KB: set the KB limit and the photo size your form asks for in one step, with passport 3.5×4.5 cm, 2×2 inch and 200×230 px sizes. Free, no sign up, photos stay on your device.",
  eyebrow: EYEBROW,
  h1: "Photo resizer in KB",
  intro:
    "Photo resizer in KB for when a form gives you a list of photo rules: a KB limit, a size, sometimes a shape and a format. Read them off once, set them here, and Dotboard makes a JPG that meets them together, keeping the best quality the limit allows. Common photo sizes are one tap away, and any other limit can be typed in. Your photo is resized in your browser and never uploaded.",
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
      { id: "photo-200", label: "200×230 px", exact: { w: 200, h: 230, unit: "px", dpi: 300 } },
    ],
  },
  sections: [
    {
      id: "how",
      title: "How to use the photo resizer in KB",
      steps: [
        "Choose or drop your photo in the box above, from your phone's gallery or your computer.",
        "Pick the KB limit from your form, or type it in Custom.",
        "If the form gives a photo size, tap it. Otherwise leave Keep shape selected.",
        "Select Resize in Dotboard, check the size and dimensions on the copy's panel, then download it.",
      ],
    },
    {
      id: "rules",
      title: "Reading a form's photo rules",
      bullets: [
        "\"Max 50 KB\" or \"20–50 KB\": that's the KB limit. Choose the highest number allowed for the sharpest photo.",
        "\"3.5 cm × 4.5 cm\" or \"2 × 2 inches\": a printed size. Dotboard turns it into pixels at 300 DPI and writes the DPI into the JPG.",
        "\"200 × 230 pixels\": an exact pixel size. Use the 200×230 px chip, or type other numbers under Exact size → Custom in the editor.",
        "\"JPG/JPEG only\": the copy is always a JPG, so that one is covered.",
        "Background, glasses or how recent the photo is: Dotboard can't check these, so read them on the form and take the photo to match.",
      ],
    },
    {
      id: "order",
      title: "Size first, KB second",
      paragraphs: [
        "When a form sets both a size and a KB limit, the size is fixed, so only quality can change. Dotboard crops your photo from the centre to the size you picked, then searches for the highest quality under the limit. If the two can't both be met, the panel says so and shows the smallest file it reached, rather than handing you a photo that's over the limit.",
      ],
    },
  ],
  variants: {
    title: "Pages for one number",
    intro: "Each opens with its limit already set.",
    items: [
      { label: "20KB photo resize", targetKB: 20, note: "A face photo in a tight 20 KB.", path: "/20kb-photo-resize" },
      { label: "Resize pic to 50kb", targetKB: 50, note: "Phone pics, one or many.", path: "/resize-pic-to-50kb" },
      { label: "Photo size 100 KB", targetKB: 100, note: "Fit a 100 KB limit or range.", path: "/photo-size-100-kb" },
    ],
  },
  faqs: [
    {
      q: "Can I set the KB and the photo size at the same time?",
      a: "Yes. Pick a KB limit and a size chip, or set a custom width and height in the editor. The size is kept exactly and the KB limit is met by adjusting quality.",
    },
    {
      q: "What is 2×2 inch in pixels?",
      a: "At 300 DPI it's 600×600 pixels. That's what the 2×2 inch chip makes, and the JPG is marked as 300 DPI.",
    },
    {
      q: "My form gives a pixel size I don't see here.",
      a: "Open the photo in Dotboard and choose Exact size → Custom on the copy's panel. Type any width and height in pixels, or in centimetres with a DPI.",
    },
    {
      q: "Does the photo resizer work on a phone?",
      a: "Yes. It runs in your phone's browser; choose the photo from your gallery and download the resized copy.",
    },
    { q: "Is my photo uploaded?", a: "No. Resizing happens on your device, so the photo never leaves it." },
  ],
  related: ["/image-resizer-in-kb", "/pic-resize-in-kb", "/resize-image-in-cm", "/20kb-photo-resize", "/photo-size-100-kb", "/pan-card-photo-resizer"],
};

export const RESIZE_IMAGE_100KB: ToolPageConfig = {
  path: "/resize-image-to-100kb",
  category: "image-kb",
  blurb: "Screenshots, PNGs and graphics under 100 KB, not just photos.",
  name: "Resize image to 100kb",
  title: "Resize Image to 100KB — Screenshots, PNGs and Graphics, Free",
  description:
    "Resize image to 100KB: screenshots, PNG graphics, scans and photos under 100 KB for upload boxes, sites and email. Free, no sign up, and your image never leaves your device.",
  eyebrow: EYEBROW,
  h1: "Resize image to 100kb",
  intro:
    "Resize image to 100kb for any picture an upload box turns away: a screenshot, a PNG graphic, a poster, a scanned page or a photo. Dotboard saves it as a JPG and searches for the highest quality that lands at 100 KB or less, scaling the pixels down only if it must. Check lines and small text with Compare before you download, since that's where a squeezed image shows first. Everything runs in your browser, so the image stays on your device.",
  panel: { kind: "image-target", targetKB: 100, options: [50, 100, 200, 500], custom: true },
  sections: [
    {
      id: "how",
      title: "How to resize an image to 100KB",
      steps: [
        "Choose or drop your image in the box above: JPG, PNG or WebP.",
        "Keep 100 KB, or pick the limit the upload box gives.",
        "Select Resize in Dotboard. The original and the 100 KB copy appear side by side on the board.",
        "Zoom in with Compare to check lines and text, then download the copy.",
      ],
    },
    {
      id: "types",
      title: "Different images, different results",
      bullets: [
        "Screenshots: often large PNGs. As a JPG at 100 KB they usually keep their full width, and text stays readable.",
        "Graphics and posters with flat colours: these compress well, so 100 KB often leaves the pixel size alone.",
        "PNGs with a transparent background: the transparent parts become white, because JPG has no transparency.",
        "Busy photos with leaves, crowds or grain: these need the most bytes, so a large phone photo is scaled down to fit.",
      ],
    },
    {
      id: "uses",
      title: "Where a 100 KB limit turns up",
      paragraphs: [
        "Profile and avatar uploads, website and blog editors, support tickets, marketplace listings and some school and job portals cap each image at around 100 KB. A smaller file also opens faster for whoever receives it. If you're preparing images for your own site and don't need a JPG, PNG to WebP and Compress image can go smaller still with a modern format.",
      ],
    },
  ],
  variants: {
    title: "Other limits",
    intro: "Same tool, a different number.",
    items: [
      { label: "Resize image to 50KB", targetKB: 50, note: "For tighter upload boxes.", path: "/resize-image-to-50kb" },
      { label: "Resize image to 200 KB", targetKB: 200, note: "For large screenshots and scans." },
      { label: "Compress JPEG to 500KB", targetKB: 500, note: "For big photos meant for email or blogs.", path: "/compress-jpeg-to-500kb" },
    ],
  },
  faqs: [
    {
      q: "Can I resize a PNG to 100KB?",
      a: "Yes. Dotboard saves the copy as a JPG, which is how most PNGs get under 100 KB. Transparent areas become white.",
    },
    {
      q: "Will the text in my screenshot stay readable?",
      a: "Usually, yes: 100 KB is a lot of room for a screenshot. Use Compare on the copy to check small text before you download.",
    },
    {
      q: "Will my image keep its width and height?",
      a: "If lowering quality is enough, yes. If not, Dotboard scales it down in proportion and shows the new width and height on the copy's panel.",
    },
    {
      q: "Is 100 KB counted as 100,000 or 102,400 bytes?",
      a: "Dotboard aims for 100,000 bytes or less, so the image passes either way.",
    },
    { q: "Is it free and private?", a: "Yes. No sign up, and the image is resized in your browser, never uploaded." },
  ],
  related: ["/photo-size-100-kb", "/photo-compressor-to-100kb", "/compress-image", "/png-to-webp", "/image-resizer-in-kb", "/jpg-to-png"],
};

export const PHOTO_SIZE_100KB: ToolPageConfig = {
  path: "/photo-size-100-kb",
  category: "image-kb",
  blurb: "Fit a photo into a 100 KB limit or a range such as 50 to 100 KB.",
  name: "Photo size 100 KB",
  title: "Photo Size 100 KB — Fit a Limit or a KB Range, Free",
  description:
    "Photo size 100 KB: make your photo 100 KB or less, or land it inside a range such as 50–100 KB, with passport and 2×2 inch sizes. Free, no sign up, your photo stays on your device.",
  eyebrow: EYEBROW,
  h1: "Photo size 100 KB",
  intro:
    "Photo size 100 KB is a rule on many forms, but it can mean two things: no more than 100 KB, or somewhere in a range that ends at 100 KB. Set 100 KB here and Dotboard finds the highest quality that stays under it, which usually lands well inside the range too. The copy's panel shows the exact KB, so you can check before you upload. If your photo is too small instead, there's a page for raising it. Your photo is resized in your browser and never uploaded.",
  panel: {
    kind: "image-target",
    targetKB: 100,
    options: [50, 80, 100, 150],
    custom: true,
    sizes: true,
    presets: [
      { id: "", label: "Keep shape" },
      { id: "passport", label: "Passport 3.5×4.5 cm", exact: { w: 3.5, h: 4.5, unit: "cm", dpi: 300 } },
      { id: "2x2in", label: "2×2 inch", exact: { w: 2, h: 2, unit: "in", dpi: 300 } },
    ],
  },
  sections: [
    {
      id: "how",
      title: "How to make a photo size 100 KB",
      steps: [
        "Choose or drop your photo in the box above.",
        "Keep 100 KB. If the form also gives a photo size, tap it.",
        "Select Resize in Dotboard. The copy's panel shows its exact size in KB, so you can check it against the form's range.",
        "Download the copy and upload it.",
      ],
    },
    {
      id: "ranges",
      title: "When the form gives a range",
      bullets: [
        "\"Up to 100 KB\": choose 100 KB. Dotboard keeps the photo at or under it.",
        "\"50 KB to 100 KB\": still choose 100 KB. Aiming for the top keeps the most detail, and the copy's panel shows whether it's above 50 KB.",
        "\"Exactly 100 KB\": forms rarely mean this literally. A file just under 100 KB is what they accept.",
        "Already under the minimum? Lowering the size won't help; use Photo size increase in KB to raise it into the range.",
      ],
    },
    {
      id: "check",
      title: "Checking a photo's size before you start",
      paragraphs: [
        "On Windows, right-click the file and open Properties. On a Mac, select it and press Command-I. On Android, open the photo in your gallery and look at its details; on iPhone, swipe up on the photo in Photos. If it's already under 100 KB and the size fits, you may not need to change anything. When you drop a photo in the box above, Dotboard shows its current size too.",
      ],
    },
  ],
  variants: {
    title: "Other limits",
    intro: "Same tool, a different number.",
    items: [
      { label: "Resize pic to 50kb", targetKB: 50, note: "When the top of the range is 50 KB.", path: "/resize-pic-to-50kb" },
      { label: "Photo size 150 KB", targetKB: 150, note: "For forms that allow a bit more." },
      { label: "Photo size 200 KB", targetKB: 200, note: "For large photo boxes." },
    ],
  },
  faqs: [
    {
      q: "How do I make my photo size 100 KB?",
      a: "Choose it above, keep 100 KB selected and open it in Dotboard. The copy is a JPG at 100 KB or less, with the size shown on its panel.",
    },
    {
      q: "My photo is 30 KB but the form wants at least 50 KB.",
      a: "Use Photo size increase in KB. It raises the quality and, if needed, the pixel size until the photo is above the minimum and still under the maximum.",
    },
    {
      q: "Can I get a passport-size photo at 100 KB?",
      a: "Yes. Tap Passport 3.5×4.5 cm with 100 KB. At that size 100 KB leaves plenty of room, so quality stays high.",
    },
    {
      q: "Is 100 KB counted as 100,000 or 102,400 bytes?",
      a: "Dotboard aims for 100,000 bytes or less, which passes whichever way the form counts.",
    },
    { q: "Is my photo uploaded?", a: "No. It's resized in your browser and never leaves your device." },
  ],
  related: ["/photo-size-increase-in-kb", "/resize-image-to-100kb", "/photo-compressor-to-100kb", "/photo-resizer-in-kb", "/change-image-size-kb", "/image-resizer-in-kb"],
};

export const RESIZE_PIC_50KB: ToolPageConfig = {
  path: "/resize-pic-to-50kb",
  category: "image-kb",
  blurb: "Phone pics under 50 KB, one at a time or a whole set into one ZIP.",
  name: "Resize pic to 50kb",
  title: "Resize Pic to 50KB — One Pic or a Whole Set, Free",
  description:
    "Resize pic to 50kb straight from your phone gallery, or put a whole set of pics under 50 KB and download one ZIP. Free, no sign up, and your pics never leave your device.",
  eyebrow: EYEBROW,
  h1: "Resize pic to 50kb",
  intro:
    "Resize pic to 50kb when you've got pics on your phone and an upload that won't take them. Pick one from your gallery and Dotboard brings it to 50 KB or less at the best quality that fits. Got several, like a photo, an ID card and a certificate for the same form, or a batch of product pics? Make one 50 KB copy, save it as a pipeline, and drop the rest on it to get them all back in one ZIP. Your pics are resized in your browser and never uploaded.",
  panel: { kind: "image-target", targetKB: 50, options: [20, 30, 50, 100], custom: true },
  sections: [
    {
      id: "how",
      title: "How to resize a pic to 50KB",
      steps: [
        "Tap the box above and pick a pic from your gallery, or drop one in on a computer.",
        "Keep 50 KB selected.",
        "Select Resize in Dotboard. The pic and its 50 KB copy appear side by side, with the new size on the copy's panel.",
        "Download the copy, ready to attach.",
      ],
    },
    {
      id: "many",
      title: "Resizing many pics to 50KB at once",
      steps: [
        "Resize your first pic as above.",
        "On the board, save the pic and its 50 KB copy as a pipeline.",
        "Drop the other pics on the pipeline. Each one is brought under 50 KB the same way.",
        "Download them all together as one ZIP.",
      ],
    },
    {
      id: "phone",
      title: "Phone pics are bigger than they look",
      paragraphs: [
        "A photo from a modern phone camera is often 2 to 5 MB, which is 40 to 100 times a 50 KB limit. Lowering quality alone often can't close that gap, so Dotboard also scales the pic down in proportion, keeping its shape, until it fits. The panel shows the width and height it picked. Screenshots and pics that came through a chat app are usually smaller to begin with and keep more of their size.",
      ],
    },
  ],
  variants: {
    title: "Other limits",
    intro: "Same tool, a different number.",
    items: [
      { label: "20KB photo resize", targetKB: 20, note: "For tight photo limits.", path: "/20kb-photo-resize" },
      { label: "Resize pic to 30 KB", targetKB: 30, note: "Between the two common limits." },
      { label: "Resize image to 100kb", targetKB: 100, note: "For screenshots and larger uploads.", path: "/resize-image-to-100kb" },
    ],
  },
  faqs: [
    {
      q: "Can I resize a pic to 50KB on my phone?",
      a: "Yes. Dotboard runs in your phone's browser; pick the pic from your gallery and download the 50 KB copy. There's no app to install.",
    },
    {
      q: "Can I resize several pics to 50KB together?",
      a: "Yes. Save the first pic and its copy as a pipeline on the board, drop the rest on it and download one ZIP.",
    },
    {
      q: "Will my pic be blurry at 50 KB?",
      a: "Not usually for a face, a document or a screenshot at a typical form size. Use Compare in the editor to check before you download.",
    },
    {
      q: "Is 50 KB counted as 50,000 or 51,200 bytes?",
      a: "Dotboard aims for 50,000 bytes or less, so the pic passes either way.",
    },
    { q: "Are my pics uploaded?", a: "No. Everything runs on your device, so your pics never leave it." },
  ],
  related: ["/resize-image-to-50kb", "/compress-jpeg-to-50kb", "/pic-resize-in-kb", "/20kb-photo-resize", "/photo-resizer-in-kb", "/image-resizer-in-kb"],
};

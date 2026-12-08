export const projects = {
  evenmint: {
    name: "Evenmint",
    label: "At the table",
    summary: "Shared household expenses, in balance.",
    description: "A household ledger that turns shared bills, credits, and payments into a clear monthly settlement.",
    visual: "The ledger and receipts on the dining table",
    detail: "A household can have several bills, uneven contributions, and a credit that applies to the month. Evenmint brings those into one ledger so everyone can see what was charged and what remains.",
    decisions: [
      ["Calculate in cents", "Represent money as integer cents and allocate leftover cents deterministically. Each person’s share adds up to the original amount."],
      ["Show how the balance changes", "Treat charges, credits, and payments as distinct records. The settlement can explain where a balance came from as it changes."],
    ],
  },
  utamado: {
    name: "Utamado",
    label: "By the stereo",
    summary: "Synced lyrics, wherever you’re working.",
    description: "A macOS menu bar app that follows playback in Brave and shows timed lyrics over your other apps.",
    visual: "The stereo and headphones on the sideboard",
    detail: "A song can keep playing in the browser while you work elsewhere. Utamado follows the active track and keeps its lyrics in a movable overlay, without asking you to switch windows.",
    decisions: [
      ["Follow the playback clock", "A browser extension sends playback updates through native messaging. The overlay can follow pauses, seeks, and track changes."],
      ["Make mismatched timing visible", "Match timed lyrics by title, artist, and duration. When a music video falls back to studio timings, label the source and let the listener adjust the offset."],
    ],
  },
  "floating-scratchpad": {
    name: "Floating Scratchpad",
    label: "At the reading nook",
    summary: "Notes that stay above your work.",
    description: "A native macOS scratchpad and floating reader for keeping notes in view while you work in other apps.",
    visual: "A laptop showing a floating note beside the reading chair",
    detail: "I built Floating Scratchpad in Swift and AppKit for moments when a checklist or draft needs to stay visible. It saves plain-text notes locally and includes a library for browsing and previewing documents.",
    decisions: [
      ["Keep the reader visible during work", "The scratchpad and read-only reader float above ordinary windows. Background opacity can change while the text stays fully opaque."],
      ["Give input back to the app underneath", "The reader can pass pointer clicks through to the window below. A keyboard shortcut and the Window menu let you restore interaction from outside the reader."],
    ],
  },
} as const;

export type ProjectId = keyof typeof projects;
export const projectIds = Object.keys(projects) as ProjectId[];

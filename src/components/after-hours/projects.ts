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
  pulsepoint: {
    name: "PulsePoint",
    label: "On the phone",
    summary: "Live data and notifications on Android.",
    description: "A native Android template for frequently changing data, built with Kotlin, Jetpack Compose, and Coroutines Flow.",
    visual: "A phone running the PulsePoint dashboard on a table",
    detail: "I built PulsePoint to explore how a single Android app can present the same stream of simulated updates as a finance, sports, or rewards dashboard. The demo also shows how live values can carry through to a foreground notification.",
    decisions: [
      ["Keep state predictable", "A Model–View–Intent state model keeps incoming data, user actions, and the rendered dashboard separate. Compose, data, and notification code live in separate modules."],
      ["Control how often the UI updates", "The simulated provider emits every 300 milliseconds. An optional Flow sampling step makes it possible to reduce display updates while keeping the data stream active."],
    ],
  },
  inkflow: {
    name: "InkFlow",
    label: "On the wall",
    summary: "Organic ink transitions for Jetpack Compose.",
    description: "A Kotlin library that reveals Android interfaces with an adjustable, shader-driven ink bleed.",
    visual: "A framed blue-hour print on the apartment wall",
    detail: "I built InkFlow to make a reveal feel like ink spreading through paper. A Compose modifier takes a progress value, so the transition can follow a gesture or an animation supplied by the app.",
    decisions: [
      ["Let the edge move organically", "A procedural noise field in Android Graphics Shading Language changes the edge of the reveal. Callers can tune the origin, distortion, and softness."],
      ["Support older Android devices", "Devices with runtime-shader support use the ink effect. The library falls back to an alpha fade on older devices while preserving the same Compose API."],
    ],
  },
  maple: {
    name: "Maple", label: "By the ravine model", summary: "A desktop console for minimap tracking and replay.",
    description: "An Electron console that shows positions measured from a minimap by a Python tracking process.",
    visual: "An autumn ravine miniature with a rope footbridge and a synchronized tracking monitor",
    detail: "Maple brings tracking and replay into one desktop workspace. The minimap gives a small position change a visible location, which makes a recorded route easier to inspect.",
    decisions: [
      ["Stream positions to the desktop", "The Python tracker sends position updates over a WebSocket. The Electron interface draws those coordinates on the minimap."],
      ["Inspect a route", "The desktop tool includes a routine editor and replay controls. For this portfolio exhibit, I paired a ten-second sample route with a physical-scale model. Stop the hiker at the jump apex to see how the same motion appears in the elevation trace."],
    ],
  },
  arkanoid: {
    name: "Arkanoid", label: "At the arcade cabinet", summary: "A brick breaker written in C++ and OpenGL.",
    description: "A desktop arcade game built around a paddle, a ball, and a wall of breakable bricks.",
    visual: "A walnut-sided arcade cabinet with Arkanoid on its screen",
    detail: "I built a version of Arkanoid in C++ using OpenGL and GLUT. A short round makes the movement and collision rules easy to see. The cabinet here runs a browser adaptation.",
    decisions: [
      ["Draw the playfield", "The desktop game draws the paddle, ball, and blocks with OpenGL, then swaps buffers to present the frame."],
      ["Track the bounce", "The game keeps the ball’s previous position alongside its velocity so it can respond when a step crosses a boundary."],
    ],
  },
  travel: {
    name: "Travel Bucket List", label: "At the globe", summary: "A place to collect destinations and travel photos.",
    description: "A full-stack trip planner for collecting destinations, organizing photos and finding the next stop.",
    visual: "A printed globe in a brass stand with a box of destination postcards",
    detail: "The travel app pairs a React interface with an Express API. Travelers can search their destinations by country or region and keep photos with each place.",
    decisions: [
      ["Keep travel photos with each destination", "Supabase handles sign-in and the API issues signed upload URLs for photo storage in S3."],
      ["Plan a sample trip", "Spin the apartment globe, open a destination postcard and save a few stops. The exhibit keeps this sample itinerary for the current visit."],
    ],
  },
  telematics: {
    name: "Telematics", label: "At the night drive", summary: "How a driver takes a corner, measured in motion.",
    description: "A driving-risk prototype that turns synthetic trips into driver profiles and insurance estimates.",
    visual: "A miniature coupe on a curved strip of wet asphalt under streetlights",
    detail: "The Python pipeline generates trips, aggregates driver features and trains a random forest to estimate risk. A pricing service uses the score to adjust a sample premium.",
    decisions: [
      ["Compare the same road", "Scrub through two illustrative runs. Watch the brake lights, body roll and speed through the bend."],
      ["Read the score", "The exhibit uses a simplified score for this sample corner. The original model scores aggregated driver histories."],
    ],
  },
} as const;

export type ProjectId = keyof typeof projects;
export const projectIds = Object.keys(projects) as ProjectId[];

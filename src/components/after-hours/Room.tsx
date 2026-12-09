"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Car, Globe, ArrowDownRight, ArrowLeft, ArrowUpRight, Gamepad2, MapPin, Headphones, Image, ReceiptText, Smartphone, StickyNote } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import type { DeviceControls } from "./deviceControls";
import ProjectDemo from "./ProjectDemo";
import { projectIds, projects, type ProjectId } from "./projects";
import { initialLedger } from "./settlement";

const RoomScene = dynamic(() => import("./RoomScene"), { ssr: false });
const markerIcons = { travel: Globe, telematics: Car, evenmint: ReceiptText, utamado: Headphones, "floating-scratchpad": StickyNote, pulsepoint: Smartphone, inkflow: Image, maple: MapPin, arkanoid: Gamepad2 };

export default function Room() {
  const stage = useRef<HTMLDivElement>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const lastMarker = useRef<ProjectId | null>(null);
  const markers = useRef<Partial<Record<ProjectId, HTMLAnchorElement | null>>>({});
  const controls = useRef<DeviceControls | null>(null);
  const display = useRef<HTMLCanvasElement | null>(null);
  const repaint = useRef<(() => void) | null>(null);
  const updateDisplay = useCallback((canvas: HTMLCanvasElement) => {
    display.current = canvas;
    repaint.current?.();
  }, []);
  const [project, setProject] = useState<ProjectId | null>(null);
  const [showScene, setShowScene] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ledgerInput, setLedgerInput] = useState(initialLedger);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("project");
    const initial = projectIds.find(id => id === requested);
    if (initial) {
      setProject(initial);
      lastMarker.current = initial;
    }
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const update = () => setShowScene(motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (project) {
      detailHeading.current?.focus({ preventScroll: window.matchMedia("(min-width: 820px)").matches });
      return;
    }
    if (lastMarker.current) {
      const marker = markers.current[lastMarker.current];
      const shortcut = stage.current?.parentElement?.querySelector<HTMLAnchorElement>(`.ah-room-shortcuts a[href="/work/${lastMarker.current}/"]`);
      (marker?.offsetParent && !stage.current?.querySelector('[aria-pressed="true"]') ? marker : shortcut)?.focus({ preventScroll: true });
    }
    lastMarker.current = null;
  }, [project]);

  const selectProject = useCallback((id: ProjectId) => {
    lastMarker.current = id;
    setProject(id);
  }, []);

  function closeProject() {
    const url = new URL(window.location.href);
    if (url.searchParams.get("project") === project) {
      url.searchParams.delete("project");
      window.history.replaceState(window.history.state, "", url);
    }
    display.current = null;
    setPlaying(false);
    setLedgerInput(initialLedger);
    setProject(null);
  }

  function openProject(event: MouseEvent<HTMLAnchorElement>, id: ProjectId) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    selectProject(id);
  }

  const details = project ? projects[project] : null;

  return (
    <section
      className="ah-hero"
      data-focus={project ?? "wide"}
      aria-label="After Hours portfolio"
      onKeyDown={(event) => {
        if (event.key === "Escape" && project) closeProject();
      }}
    >
      <div className="ah-room" ref={stage}>
        {/* The poster and project links also render before the WebGL scene mounts. */}
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcSet={project ? `/after-hours/${project === "floating-scratchpad" ? "scratchpad" : project}-work.webp` : "/after-hours/apartment.webp"} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ah-room-image" src="/after-hours/apartment-exterior.webp" alt="" width={954} height={811} fetchPriority="high" />
        </picture>
        {showScene && <RoomScene controls={controls} display={display} repaint={repaint} focus={project} playing={playing} ledgerInput={ledgerInput} stage={stage} onSelect={selectProject} />}
        {!project && (
          <div className="ah-marker-viewport">
            <div className="ah-marker-frame">
              {projectIds.map((id) => {
                const item = projects[id];
                const Icon = markerIcons[id];
                return (
                  <Link
                    key={id}
                    href={`/work/${id}/`}
                    ref={(element) => { markers.current[id] = element; }}
                    className={`ah-hotspot ah-hotspot-${id}`}
                    aria-label={`Explore ${item.name}. ${item.summary}`}
                    onClick={(event) => openProject(event, id)}
                  >
                    <span className="ah-hotspot-icon"><Icon size={16} aria-hidden /></span>
                    <span className="ah-hotspot-text"><strong>{item.name}</strong><small>{item.label}</small></span>
                    <ArrowUpRight className="ah-hotspot-arrow" size={13} aria-hidden />
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {!project && (
        <nav className="ah-room-shortcuts" aria-label="Explore a project in the room">
          {projectIds.map((id) => (
            <Link key={id} href={`/work/${id}/`} onClick={(event) => openProject(event, id)}>{projects[id].name}</Link>
          ))}
        </nav>
      )}

      <div className="ah-hero-content ah-shell">
        {project && details ? (
          <div className="ah-focus">
            <h1 className="sr-only">After Hours</h1>
            <button type="button" className="ah-text-link ah-back" onClick={closeProject}><ArrowLeft size={15} aria-hidden /> Back to the room</button>
            <h2 tabIndex={-1} ref={detailHeading}>{details.name}</h2>
            <p>{details.description}</p>
            {(project === "maple" || project === "utamado" || project === "arkanoid") && <p className="ah-object-hint">{
              project === "arkanoid" ? "Press the amber button to play or pause. Drag the red joystick to steer, or slide across the cabinet screen."
                : project === "maple" ? "Watch the hiker cross the ravine. Drag the monitor dial to scrub, or press the key beneath it to resume."
                : "Press the brass key at the front right of the turntable to cue or pause the record."
            }</p>}
            {project === "inkflow" && <p className="ah-object-hint">Tap anywhere on the framed print to start an ink reveal there.</p>}
            {project === "evenmint" && <p className="ah-object-hint">Tap the ledger or receipt to apply or remove the credit.</p>}
            {project === "pulsepoint" && <p className="ah-object-hint">Tap the phone to pause or resume its scrolling feed.</p>}
            {project === "floating-scratchpad" && <p className="ah-object-hint">Tap the laptop to toggle click-through. Type in the sample note to see it on the laptop.</p>}
            {project === "travel" && <p className="ah-object-hint">Drag the globe to spin it. Tap a brass pin to draw a postcard, then tap the card to turn it over.</p>}
            {project === "telematics" && <p className="ah-object-hint">Drag the brass dial to move the car through the corner.</p>}
            <ProjectDemo controls={controls} project={project} onScreenUpdate={showScene ? updateDisplay : undefined} onPlayingChange={setPlaying} onLedgerChange={setLedgerInput} />
            <Link href={`/work/${project}/`} className="ah-text-link">Project story <ArrowUpRight size={15} aria-hidden /></Link>
          </div>
        ) : (
          <div className="ah-intro">
            <p className="ah-kicker">Software engineer <span aria-hidden="true">/</span> Boston, MA</p>
            <h1>After<br /><em>Hours.</em></h1>
            <p className="ah-intro-copy">I build tools for everyday routines and experiment with how software moves. Explore the apartment to try my work.</p>
            <div className="ah-intro-actions"><Link className="ah-primary" href="/work/arkanoid/" onClick={event => openProject(event, "arkanoid")}>Play the arcade <Gamepad2 size={17} aria-hidden /></Link>
            <a className="ah-text-link" href="#work">View the projects <ArrowDownRight size={17} aria-hidden /></a></div>
          </div>
        )}
      </div>

    </section>
  );
}

import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Room from "@/components/after-hours/Room";
import { projectIds, projects } from "@/components/after-hours/projects";

export default function Page() {
  return (
    <main id="main-content" tabIndex={-1}>
      <Room />
      <section className="ah-work ah-shell" id="work" aria-labelledby="work-heading">
        <h2 id="work-heading">Selected work</h2>
        <div className="ah-project-grid">
          {projectIds.map((id) => {
            const project = projects[id];
            return (
              <Link key={id} href={`/work/${id}/`} className="ah-project-card" style={{ "--project-preview": `url("/after-hours/previews/${id}.webp")` } as CSSProperties}>
                <div className={`ah-project-photo ah-project-photo-${id}`} role="img" aria-label={project.visual} />
                <div className="ah-project-card-copy">
                  <div><h3>{project.name}</h3><p>{project.summary}</p></div>
                  <ArrowUpRight size={21} aria-hidden />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}

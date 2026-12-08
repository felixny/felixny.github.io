import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import ProjectDemo from "@/components/after-hours/ProjectDemo";
import { projectIds, projects, type ProjectId } from "@/components/after-hours/projects";

type Props = { params: { project: string } };

function findProject(value: string): ProjectId {
  const project = projectIds.find((id) => id === value);
  if (!project) notFound();
  return project;
}

export function generateStaticParams() {
  return projectIds.map((project) => ({ project }));
}

export function generateMetadata({ params }: Props): Metadata {
  const id = findProject(params.project);
  const project = projects[id];
  return { title: project.name, description: project.description, alternates: { canonical: `/work/${id}/` } };
}

export default function ProjectPage({ params }: Props) {
  const id = findProject(params.project);
  const project = projects[id];
  const otherId = projectIds[(projectIds.indexOf(id) + 1) % projectIds.length];
  const androidRepository = id === "pulsepoint" ? "PulsePoint" : id === "inkflow" ? "InkFlow" : null;

  const repository = id === "arkanoid" ? "Arkanoid" : id === "telematics" ? id : id === "travel" ? "travel-bucketlist-app" : androidRepository;

  return (
    <main id="main-content" tabIndex={-1} className="ah-shell ah-case">
      <Link className="ah-text-link" href="/#work"><ArrowLeft size={15} aria-hidden /> Selected work</Link>
      <div className="ah-case-hero">
        <div>
          <h1>{project.name}</h1>
          <p>{project.description}</p>
          {(id === "travel" || id === "telematics") && <Link className="ah-primary" href={`/?project=${id}`}>Try it in the apartment <ArrowUpRight size={16} aria-hidden /></Link>}
          {id === "maple" && <Link className="ah-primary" href="/?project=maple">Explore the crossing in 3D <ArrowUpRight size={16} aria-hidden /></Link>}
          {id === "evenmint" && <a className="ah-primary" href="https://evenmint.vercel.app/">Open Evenmint <ArrowUpRight size={16} aria-hidden /></a>}
          {repository && <a className="ah-primary" href={`https://github.com/felixny/${repository}`}>View source <ArrowUpRight size={16} aria-hidden /></a>}
        </div>
        <div className={`ah-project-photo ah-project-photo-${id}`} role="img" aria-label={project.visual} />
      </div>
      <div className="ah-case-body">
        <article>
          <h2>What I built</h2>
          <p>{project.detail}</p>
          <h2>How it works</h2>
          {project.decisions.map(([title, description]) => (
            <section key={title}><h3>{title}</h3><p>{description}</p></section>
          ))}
        </article>
        <section className="ah-case-demo" aria-labelledby="sample-heading">
          <h2 id="sample-heading">Try a sample</h2>
          <ProjectDemo project={id} />
          {androidRepository && (
            <figure className="ah-capture ah-android-capture">
              <video
                controls
                playsInline
                muted
                preload="none"
                width={420}
                height={934}
                poster={`/after-hours/${id}-android.webp`}
                aria-label={`${project.name} running on Android`}
                src={`/after-hours/${id}-android.mp4`}
              />
              <figcaption>{project.name} running on Android.</figcaption>
            </figure>
          )}
          {id === "utamado" && (
            <figure className="ah-capture">
              <video
                controls
                playsInline
                muted
                preload="none"
                width={820}
                height={160}
                poster="/after-hours/utamado-overlay.webp"
                aria-label="Utamado overlay showing timed English and Japanese sample lines"
                src="/after-hours/utamado-overlay.mp4"
              />
              <figcaption>The Utamado overlay running with sample lyrics.</figcaption>
            </figure>
          )}
        </section>
      </div>
      <Link className="ah-text-link ah-case-next" href={`/work/${otherId}/`}>Explore {projects[otherId].name} <ArrowUpRight size={15} aria-hidden /></Link>
    </main>
  );
}

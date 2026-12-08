import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Résumé",
  description: "Software engineering experience and education for Felix Nampanya.",
  alternates: { canonical: "/resume/" },
};

export default function ResumePage() {
  return (
    <main id="main-content" tabIndex={-1} className="ah-shell ah-resume">
      <h1>Felix Nampanya</h1>
      <p>Software engineer · Boston, MA</p>
      <a className="ah-text-link" href="mailto:felixynx@gmail.com">felixynx@gmail.com</a>
      <section aria-labelledby="experience-heading">
        <h2 id="experience-heading">Experience</h2>
        <article><h3>Software Engineer · Ahold Delhaize USA</h3><p>Production web applications, React and TypeScript, API integrations, SQL, and CI/CD.</p></article>
        <article><h3>Software Engineer · Peapod Digital Labs</h3><p>Order history performance, retail and advertising features, and regression coverage for web and API workflows.</p></article>
        <article><h3>Software Engineering Intern · IDEMIA</h3><p>Android mobile identity workflows, including QR, NFC, and Bluetooth integrations.</p></article>
      </section>
      <section aria-labelledby="education-heading">
        <h2 id="education-heading">Education</h2>
        <article><h3>Northeastern University</h3><p>Master of Science in Computer Science · 2023</p></article>
      </section>
    </main>
  );
}

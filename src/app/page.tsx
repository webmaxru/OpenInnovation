import Link from "next/link";

export default function Home() {
  return (
    <main className="page">
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="OpenInnovation home">
          <span className="wordmark-mark" aria-hidden="true">
            O
          </span>
          OpenInnovation
        </Link>
        <span className="stage-label">Technical foundation</span>
      </header>

      <section className="hero" aria-labelledby="page-title">
        <p className="eyebrow">A complete event lifecycle, built carefully</p>
        <h1 id="page-title">Ideas deserve a fair path to impact.</h1>
        <p className="intro">
          OpenInnovation is a platform for organizing innovation programs from
          event setup and team formation through immutable submissions, human
          judging, and published results.
        </p>
        <div className="status" role="status">
          <span className="status-dot" aria-hidden="true" />
          The application foundation is ready. Event features are not available
          yet.
        </div>
      </section>

      <section className="foundation" aria-labelledby="foundation-title">
        <div>
          <p className="eyebrow">First release</p>
          <h2 id="foundation-title">Start with the whole lifecycle.</h2>
        </div>
        <p>
          The pilot will connect event configuration, registration, project
          teams, validated submissions, assigned human judging, and controlled
          results publication. Ideas and optional AI come later.
        </p>
      </section>

      <footer className="site-footer">
        <span>OpenInnovation</span>
        <span>Built for clear decisions and trustworthy submissions.</span>
      </footer>
    </main>
  );
}

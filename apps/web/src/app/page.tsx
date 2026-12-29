import Link from "next/link";

export default function Home() {
  return (
    <main className="landing">
      <nav className="landing-nav">
        <Link className="brand" href="/" aria-label="Nexus home">
          <span className="brand-mark">N</span>
          <span>Nexus</span>
        </Link>
        <div className="landing-actions">
          <Link className="text-link" href="/login">Sign in</Link>
          <Link className="button button-primary" href="/register">Get started</Link>
        </div>
      </nav>

      <section className="landing-hero">
        <div>
          <span className="eyebrow">AI TEAM OPERATING SYSTEM</span>
          <h1>One operating system for your entire team.</h1>
          <p>
            Plan work, align your team, collaborate in real time, and turn organizational knowledge
            into decisive action.
          </p>
          <div className="landing-actions">
            <Link className="button button-primary button-large" href="/register">Create your workspace</Link>
            <Link className="button button-secondary button-large" href="/login">Open Nexus</Link>
          </div>
        </div>
        <div className="landing-preview" aria-label="Nexus dashboard preview">
          <div className="preview-sidebar">
            <span className="brand-mark small">N</span>
            <span />
            <span />
            <span />
          </div>
          <div className="preview-content">
            <div className="preview-header"><span>Good morning, Alex</span><b>•••</b></div>
            <div className="preview-stats">
              <div><span>Active projects</span><strong>12</strong></div>
              <div><span>Open tasks</span><strong>48</strong></div>
              <div><span>Completed</span><strong>86%</strong></div>
            </div>
            <div className="preview-grid">
              <div className="preview-chart">
                <span>Team progress</span>
                <div className="bars"><i /><i /><i /><i /><i /><i /></div>
              </div>
              <div className="preview-tasks">
                <span>Today</span>
                <b /><b /><b />
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

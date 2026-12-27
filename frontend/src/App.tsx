import { useState } from "react";
import { useQuery } from "@apollo/client";
import { CreateReleaseForm } from "./components/CreateReleaseForm";
import { ReleaseCard } from "./components/ReleaseCard";
import { GET_RELEASES } from "./graphql/releases";
import type { Release } from "./types/release";

interface ReleasesData {
  releases: Release[];
}

export function App() {
  const [showCreateForm, setShowCreateForm] = useState(true);
  const { data, loading, error, refetch } = useQuery<ReleasesData>(GET_RELEASES);

  const releases = data?.releases ?? [];
  const plannedCount = releases.filter((r) => r.status === "PLANNED").length;
  const ongoingCount = releases.filter((r) => r.status === "ONGOING").length;
  const doneCount = releases.filter((r) => r.status === "DONE").length;

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>Release Checklist</h1>
          <p>
            Manage software releases and track completion across all 9 release
            steps.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => setShowCreateForm((prev) => !prev)}
        >
          {showCreateForm ? "Hide Form" : "+ New Release"}
        </button>
      </header>

      <main>
        <section className="stats-grid" aria-label="Release summary">
          <div className="stat-card">
            <span className="stat-label">Total</span>
            <strong className="stat-value">{releases.length}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Planned</span>
            <strong className="stat-value stat-value--planned">
              {plannedCount}
            </strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Ongoing</span>
            <strong className="stat-value stat-value--ongoing">
              {ongoingCount}
            </strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Done</span>
            <strong className="stat-value stat-value--done">{doneCount}</strong>
          </div>
        </section>

        {showCreateForm && <CreateReleaseForm />}

        {loading && <div className="card">Loading releases...</div>}

        {error && (
          <div className="card error-box">
            <p>Failed to load releases: {error.message}</p>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => refetch()}
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && releases.length === 0 && (
          <div className="card empty-state">
            <h2>No releases yet</h2>
            <p className="muted">
              Use the form above to create your first software release.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          releases.map((release) => (
            <ReleaseCard key={release.id} release={release} />
          ))}
      </main>
    </div>
  );
}

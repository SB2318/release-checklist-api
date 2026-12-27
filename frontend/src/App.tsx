import { useQuery } from "@apollo/client";
import { GET_RELEASES } from "./graphql/releases";
import type { Release } from "./types/release";

interface ReleasesData {
  releases: Release[];
}

export function App() {
  const { data, loading, error } = useQuery<ReleasesData>(GET_RELEASES);

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Release Checklist</h1>
        <p>Track software releases and checklist completion status.</p>
      </header>

      <main>
        {loading && <div className="card">Loading releases...</div>}

        {error && (
          <div className="card error-box">
            Failed to load releases: {error.message}
          </div>
        )}

        {!loading && !error && data?.releases.length === 0 && (
          <div className="card">No releases found yet.</div>
        )}

        {!loading &&
          !error &&
          data?.releases.map((release) => (
            <section key={release.id} className="card">
              <h2>{release.name}</h2>
              <p>
                <span
                  className={`status-badge status-badge--${release.status.toLowerCase()}`}
                >
                  {release.status}
                </span>
              </p>
              <p>
                Completed {release.completedSteps.length} /{" "}
                {release.steps.length} steps
              </p>
            </section>
          ))}
      </main>
    </div>
  );
}

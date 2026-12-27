import { useState } from "react";
import { useMutation } from "@apollo/client";
import {
  DELETE_RELEASE,
  GET_RELEASES,
  TOGGLE_RELEASE_STEP,
  UPDATE_RELEASE,
} from "../graphql/releases";
import type { Release } from "../types/release";

interface ReleaseCardProps {
  release: Release;
}

function formatReleaseDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function ReleaseCard({ release }: ReleaseCardProps) {
  const [expanded, setExpanded] = useState(true);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState(release.additionalInfo ?? "");
  const [togglingStepId, setTogglingStepId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [toggleStep] = useMutation(TOGGLE_RELEASE_STEP);
  const [updateRelease, { loading: savingNotes }] =
    useMutation(UPDATE_RELEASE);
  const [deleteRelease, { loading: deleting }] = useMutation(DELETE_RELEASE, {
    refetchQueries: [{ query: GET_RELEASES }],
  });

  const totalSteps = release.steps.length;
  const completedCount = release.completedSteps.length;
  const progressPercent =
    totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  async function handleToggle(stepId: string) {
    setActionError(null);
    setTogglingStepId(stepId);
    try {
      await toggleStep({
        variables: { releaseId: release.id, stepId },
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to toggle checklist step.",
      );
    } finally {
      setTogglingStepId(null);
    }
  }

  async function handleSaveNotes() {
    setActionError(null);
    try {
      await updateRelease({
        variables: {
          id: release.id,
          additionalInfo: notesDraft.trim() || null,
        },
      });
      setEditingNotes(false);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update release notes.",
      );
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      `Delete release "${release.name}"? This cannot be undone.`,
    );
    if (!confirmed) return;

    setActionError(null);
    try {
      await deleteRelease({ variables: { id: release.id } });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete release.",
      );
    }
  }

  function startEditingNotes() {
    setNotesDraft(release.additionalInfo ?? "");
    setEditingNotes(true);
    setActionError(null);
  }

  return (
    <section className="card release-card">
      <div className="release-card__header">
        <div>
          <div className="release-card__title-row">
            <h2>{release.name}</h2>
            <span
              className={`status-badge status-badge--${release.status.toLowerCase()}`}
            >
              {release.status}
            </span>
          </div>
          <p className="muted release-card__meta">
            Scheduled: {formatReleaseDate(release.releaseDate)}
          </p>
        </div>

        <div className="release-card__actions">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? "Hide steps" : "Show steps"}
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>

      <div className="progress-row">
        <div className="progress-track" aria-label="Checklist progress">
          <div
            className={`progress-fill progress-fill--${release.status.toLowerCase()}`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <span className="progress-label">
          {completedCount} / {totalSteps} ({progressPercent}%)
        </span>
      </div>

      <div className="notes-box">
        <div className="notes-box__header">
          <span className="notes-box__title">Additional Info</span>
          {!editingNotes && (
            <button
              type="button"
              className="btn-link"
              onClick={startEditingNotes}
            >
              {release.additionalInfo ? "Edit" : "Add notes"}
            </button>
          )}
        </div>

        {editingNotes ? (
          <div className="notes-editor">
            <textarea
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              rows={3}
              placeholder="Optional release notes..."
            />
            <div className="notes-editor__actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={handleSaveNotes}
                disabled={savingNotes}
              >
                {savingNotes ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setEditingNotes(false)}
                disabled={savingNotes}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className={release.additionalInfo ? "notes-text" : "muted"}>
            {release.additionalInfo || "No additional notes provided."}
          </p>
        )}
      </div>

      {actionError && <div className="inline-error">{actionError}</div>}

      {expanded && (
        <ul className="checklist">
          {release.steps.map((step) => {
            const isToggling = togglingStepId === step.id;
            return (
              <li
                key={step.id}
                className={`checklist-item ${
                  step.completed ? "checklist-item--done" : ""
                }`}
              >
                <label className="checklist-item__label">
                  <input
                    type="checkbox"
                    checked={step.completed}
                    disabled={isToggling}
                    onChange={() => handleToggle(step.id)}
                  />
                  <div>
                    <div className="checklist-item__title">
                      {step.label}
                      {isToggling && (
                        <span className="muted"> (updating...)</span>
                      )}
                    </div>
                    <div className="checklist-item__desc">
                      {step.description}
                    </div>
                  </div>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

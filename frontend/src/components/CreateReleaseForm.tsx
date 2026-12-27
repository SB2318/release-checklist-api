import { useState, type FormEvent } from "react";
import { useMutation } from "@apollo/client";
import { CREATE_RELEASE, GET_RELEASES } from "../graphql/releases";
import type { Release } from "../types/release";

interface CreateReleaseData {
  createRelease: Release;
}

interface CreateReleaseFormProps {
  onCreated?: () => void;
}

function getDefaultDateTimeLocal(): string {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function CreateReleaseForm({ onCreated }: CreateReleaseFormProps) {
  const [name, setName] = useState("");
  const [releaseDate, setReleaseDate] = useState(getDefaultDateTimeLocal);
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const [createRelease, { loading, error }] = useMutation<CreateReleaseData>(
    CREATE_RELEASE,
    {
      refetchQueries: [{ query: GET_RELEASES }],
    },
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setValidationError("Release name is required.");
      return;
    }

    const parsedDate = new Date(releaseDate);
    if (!releaseDate || Number.isNaN(parsedDate.getTime())) {
      setValidationError("Please select a valid release date and time.");
      return;
    }

    try {
      await createRelease({
        variables: {
          name: trimmedName,
          releaseDate: parsedDate.toISOString(),
          additionalInfo: additionalInfo.trim() || null,
        },
      });

      setName("");
      setAdditionalInfo("");
      setReleaseDate(getDefaultDateTimeLocal());
      onCreated?.();
    } catch {
      // Error is displayed via Apollo's `error` state.
    }
  }

  return (
    <form className="card create-form" onSubmit={handleSubmit}>
      <div className="section-heading">
        <h2>Create New Release</h2>
        <span className="muted">Starts with status PLANNED (0 / 9 steps)</span>
      </div>

      <div className="form-grid">
        <label className="field">
          <span>Release Name *</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. v1.2.0 — Checkout Redesign"
            maxLength={255}
            required
          />
        </label>

        <label className="field">
          <span>Release Date &amp; Time *</span>
          <input
            type="datetime-local"
            value={releaseDate}
            onChange={(e) => setReleaseDate(e.target.value)}
            required
          />
        </label>
      </div>

      <label className="field">
        <span>Additional Info</span>
        <textarea
          value={additionalInfo}
          onChange={(e) => setAdditionalInfo(e.target.value)}
          placeholder="Optional release notes, owners, or rollback instructions..."
          rows={3}
        />
      </label>

      {(validationError || error) && (
        <div className="inline-error">
          {validationError ?? error?.message}
        </div>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={loading}>
          {loading ? "Creating..." : "Create Release"}
        </button>
      </div>
    </form>
  );
}

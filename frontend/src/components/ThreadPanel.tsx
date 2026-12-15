/**
 * Show / copy the active thread_id, or resume a webhook-paused review by id.
 */

import { useState } from "react";

type Props = {
  threadId: string;
  running: boolean;
  onResume: (threadId: string) => Promise<void>;
};

export function ThreadPanel({ threadId, running, onResume }: Props) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  async function handleCopy() {
    if (!threadId) return;
    try {
      await navigator.clipboard.writeText(threadId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setLocalError("Could not copy to clipboard.");
    }
  }

  async function handleResume() {
    const id = draft.trim();
    if (!id || running || busy) return;
    setBusy(true);
    setLocalError(null);
    try {
      await onResume(id);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Resume failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="min-w-0 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/60 p-4">
      <h2 className="text-sm font-medium text-zinc-200">Thread id</h2>
      <p className="mt-1 text-xs text-zinc-500">
        Copy the active id, or paste one from a GitHub webhook comment to resume
        approve / reject.
      </p>

      {threadId ? (
        <div className="mt-3 flex gap-2">
          <code className="min-w-0 flex-1 truncate rounded border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-200">
            {threadId}
          </code>
          <button
            type="button"
            disabled={running}
            onClick={handleCopy}
            className="shrink-0 rounded border border-zinc-600 px-3 py-2 text-xs text-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      ) : (
        <p className="mt-3 text-xs text-zinc-500">No active thread yet.</p>
      )}

      <div className="mt-3 flex gap-2">
        <input
          className="min-w-0 flex-1 rounded border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-100 outline-none focus:border-zinc-500"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Paste thread_id to resume"
          disabled={running || busy}
        />
        <button
          type="button"
          disabled={running || busy || !draft.trim()}
          onClick={handleResume}
          className="shrink-0 rounded bg-sky-700 px-3 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:bg-zinc-700"
        >
          {busy ? "Loading…" : "Resume"}
        </button>
      </div>

      {localError && <p className="mt-2 text-xs text-rose-300">{localError}</p>}
    </section>
  );
}

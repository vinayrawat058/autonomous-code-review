/**
 * Monaco Diff Editor: original pasted change vs refactored_code.
 * Language is fixed to Python — this studio only reviews Python.
 */

import { DiffEditor } from "@monaco-editor/react";

/** Studio scope: Python only (no language picker). */
export const REVIEW_LANGUAGE = "python" as const;

type Props = {
  original: string;
  modified: string;
};

export function DiffViewer({ original, modified }: Props) {
  return (
    <section className="min-w-0 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/60">
      <div className="border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-zinc-200">Diff viewer</h2>
          <span className="rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-zinc-400">
            Python
          </span>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          Left: your Python change · Right: agent rewrite (Python only)
        </p>
      </div>
      <div className="relative h-[min(420px,55vh)] min-h-[280px] w-full min-w-0 overflow-hidden">
        <DiffEditor
          height="100%"
          original={original || "# Paste a Python diff and start a review"}
          modified={modified || "# Refactored Python appears here"}
          language={REVIEW_LANGUAGE}
          theme="vs-dark"
          options={{
            readOnly: true,
            renderSideBySide: true,
            automaticLayout: true,
            minimap: { enabled: false },
            fontSize: 13,
            scrollBeyondLastLine: false,
            wordWrap: "on",
          }}
        />
      </div>
    </section>
  );
}

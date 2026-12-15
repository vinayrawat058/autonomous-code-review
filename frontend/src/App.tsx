/**
 * Studio shell: form → live graph → Monaco diff → approval → GitHub PR.
 */

import { useState } from "react";
import { approveReview, rejectReview } from "./api/approve";
import { fetchReview } from "./api/review";
import { ApprovalModal } from "./components/ApprovalModal";
import { DiffViewer } from "./components/DiffViewer";
import { GraphSidebar } from "./components/GraphSidebar";
import { ReviewForm } from "./components/ReviewForm";
import { ThreadPanel } from "./components/ThreadPanel";
import { TokenStream } from "./components/TokenStream";
import { useAgentStream } from "./hooks/useAgentStream";

export default function App() {
  const {
    nodes,
    nodeStatus,
    findings,
    refactoredCode,
    testErrors,
    iteration,
    running,
    done,
    error,
    tokenNode,
    liveTokens,
    reset,
    startReview,
    stopReview,
    hydratePausedReview,
    markCreatePr,
  } = useAgentStream();

  const [originalDiff, setOriginalDiff] = useState("");
  const [threadId, setThreadId] = useState("");
  const [suggestedFilePath, setSuggestedFilePath] = useState("app.py");
  const [decision, setDecision] = useState<string | null>(null);
  const [prUrl, setPrUrl] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [approving, setApproving] = useState(false);
  const [awaitingApproval, setAwaitingApproval] = useState(false);

  async function handleSubmit(input: {
    diff_text: string;
    repo_path: string;
    test_code: string;
  }) {
    setDecision(null);
    setPrUrl(null);
    setModalOpen(false);
    setAwaitingApproval(false);
    setOriginalDiff(input.diff_text);
    const id = crypto.randomUUID();
    setThreadId(id);
    const result = await startReview({
      thread_id: id,
      diff_text: input.diff_text,
      repo_path: input.repo_path || null,
      test_code: input.test_code || null,
    });
    if (result?.suggested_file_path) {
      setSuggestedFilePath(result.suggested_file_path);
    }
    const paused = Boolean(result?.awaiting_approval);
    setAwaitingApproval(paused);
    if (!result) {
      return;
    }
    if (result.can_approve === false) {
      setDecision(
        "Review paused, but no files could be built from this diff/rewrite — Reject or paste a fuller change.",
      );
      setModalOpen(paused);
      return;
    }
    setModalOpen(paused);
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 px-6 py-4">
        <h1 className="text-xl font-semibold tracking-tight">
          Agentic PR Review Studio
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Python-only AI reviewer: paste a Python change, watch the agent
          stream live, then approve a GitHub pull request.
        </p>
      </header>

      {/* minmax(0, …) + min-w-0 keeps Monaco/diff from overflowing over the sidebar */}
      <main className="mx-auto grid w-full max-w-[1400px] grid-cols-1 gap-4 p-6 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4 lg:z-10 lg:self-start">
          <GraphSidebar
            nodes={nodes}
            nodeStatus={nodeStatus}
            awaitingApproval={awaitingApproval && done && !running}
          />
          <TokenStream node={tokenNode} text={liveTokens} running={running} />
          <ThreadPanel
            threadId={threadId}
            running={running}
            onResume={async (id) => {
              const snapshot = await fetchReview(id);
              setThreadId(snapshot.thread_id);
              setOriginalDiff(snapshot.diff_text || "");
              setSuggestedFilePath(snapshot.suggested_file_path || "app.py");
              setPrUrl(null);
              setDecision(snapshot.message || null);
              hydratePausedReview({
                findings: snapshot.findings,
                refactored_code: snapshot.refactored_code,
                test_errors: snapshot.test_errors,
                iteration: snapshot.iteration,
                awaiting_approval: snapshot.awaiting_approval,
              });
              setAwaitingApproval(Boolean(snapshot.awaiting_approval));
              setModalOpen(Boolean(snapshot.awaiting_approval));
              if (snapshot.awaiting_approval && snapshot.can_approve === false) {
                setDecision(
                  "Review paused, but no files could be built from this diff/rewrite — Reject or paste a fuller change.",
                );
              }
            }}
          />
        </aside>
        <section className="flex min-w-0 flex-col gap-4 overflow-hidden">
          <ReviewForm
            running={running}
            onSubmit={handleSubmit}
            onStop={() => {
              stopReview();
              setAwaitingApproval(false);
              setModalOpen(false);
              setDecision("Review stopped.");
            }}
          />
          {error && (
            <p className="rounded border border-rose-900 bg-rose-950/40 px-3 py-2 text-sm text-rose-200">
              {error}
            </p>
          )}
          {decision && (
            <p className="rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-300">
              {decision}
              {prUrl && (
                <>
                  {" "}
                  <a
                    className="text-emerald-400 underline"
                    href={prUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open PR
                  </a>
                </>
              )}
            </p>
          )}
          <DiffViewer original={originalDiff} modified={refactoredCode} />
        </section>
      </main>

      <ApprovalModal
        open={modalOpen && done && !running}
        findings={findings}
        testErrors={testErrors}
        iteration={iteration}
        defaultOwner="vinayrawat058"
        defaultRepo="autonomous-code-review"
        defaultFilePath={suggestedFilePath}
        approving={approving}
        onApprove={async (input) => {
          if (!threadId) return;
          setApproving(true);
          markCreatePr("running");
          try {
            const result = await approveReview({
              thread_id: threadId,
              owner: input.owner,
              repo: input.repo,
              base_branch: input.base_branch,
              file_path: input.file_path,
              title: input.title,
              force: input.force,
            });
            markCreatePr("passed");
            setAwaitingApproval(false);
            setPrUrl(result.pr_url);
            setDecision(
              result.dry_run
                ? `${result.message} Compare URL ready.`
                : result.message,
            );
            setModalOpen(false);
          } catch (err) {
            markCreatePr("failed");
            setDecision(
              err instanceof Error ? err.message : "Failed to open pull request.",
            );
          } finally {
            setApproving(false);
          }
        }}
        onReject={async () => {
          if (threadId) {
            try {
              await rejectReview(threadId);
            } catch {
              // Still clear the local session even if the thread was already gone.
            }
          }
          setDecision("Rejected — paused graph thread cleared.");
          setPrUrl(null);
          setModalOpen(false);
          setAwaitingApproval(false);
          reset();
          setOriginalDiff("");
          setThreadId("");
        }}
      />
    </div>
  );
}

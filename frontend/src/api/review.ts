/**
 * GET /api/agent/review/{thread_id} — load a paused (or stored) review for resume.
 */

export type ReviewSnapshot = {
  status: string;
  thread_id: string;
  awaiting_approval: boolean;
  can_approve: boolean;
  diff_text: string;
  refactored_code: string;
  findings: string[];
  test_errors: string[];
  iteration: number;
  suggested_file_path: string;
  suggested_file_paths: string[];
  paused_at?: string | null;
  expires_at?: string | null;
  approve_ttl_seconds?: number;
  message: string;
};

const baseUrl = () => import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ?? "";

export async function fetchReview(threadId: string): Promise<ReviewSnapshot> {
  const id = threadId.trim();
  if (!id) {
    throw new Error("thread_id is empty.");
  }
  const response = await fetch(
    `${baseUrl()}/api/agent/review/${encodeURIComponent(id)}`,
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail =
      typeof data?.detail === "string"
        ? data.detail
        : `Load review failed (${response.status})`;
    throw new Error(detail);
  }
  return data as ReviewSnapshot;
}

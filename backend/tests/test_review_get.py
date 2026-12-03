"""GET /api/agent/review/{thread_id} for Studio resume."""

from fastapi.testclient import TestClient

from app.main import app
from app.services.review_store import StoredReview, review_store

client = TestClient(app)


def setup_function() -> None:
    review_store.clear()


def test_get_review_404_when_missing():
    response = client.get("/api/agent/review/does-not-exist")
    assert response.status_code == 404


def test_get_review_from_store_without_checkpoint():
    review_store.save(
        StoredReview(
            thread_id="resume-1",
            diff_text="diff --git a/app.py b/app.py\n",
            refactored_code="def login(user):\n    return '?', (user,)\n",
            findings=["A03 | injection"],
            test_errors=[],
            iteration=1,
        )
    )
    response = client.get("/api/agent/review/resume-1")
    assert response.status_code == 200
    data = response.json()
    assert data["thread_id"] == "resume-1"
    assert data["findings"] == ["A03 | injection"]
    assert data["awaiting_approval"] is False

import threading
import time
from dataclasses import dataclass, field


@dataclass
class TokenBucket:
    capacity: float
    refill_rate: float
    tokens: float = field(init=False)
    last_refill: float = field(init=False)
    _lock: threading.Lock = field(default_factory=threading.Lock, init=False, repr=False)

    def __post_init__(self) -> None:
        if self.capacity <= 0 or self.refill_rate <= 0:
            raise ValueError("Capacity and refill_rate must be positive numbers.")
        self.tokens = float(self.capacity)
        self.last_refill = time.monotonic()

    def _refill(self) -> None:
        now = time.monotonic()
        elapsed = now - self.last_refill
        added_tokens = elapsed * self.refill_rate
        if added_tokens > 0:
            self.tokens = min(self.capacity, self.tokens + added_tokens)
            self.last_refill = now

    def consume(self, amount: float = 1.0) -> bool:
        if amount <= 0:
            raise ValueError("Token amount must be positive.")
        with self._lock:
            self._refill()
            if self.tokens >= amount:
                self.tokens -= amount
                return True
            return False

    def available_tokens(self) -> float:
        with self._lock:
            self._refill()
            return round(self.tokens, 2)


def simulate_worker(bucket: TokenBucket, worker_id: int, requests: int) -> None:
    for req in range(1, requests + 1):
        allowed = bucket.consume(1.0)
        status = "ALLOWED" if allowed else "BLOCKED"
        remaining = bucket.available_tokens()
        print(f"[Worker {worker_id}] Req {req}: {status} (Tokens left: {remaining})")
        time.sleep(0.15)


if __name__ == "__main__":
    limiter = TokenBucket(capacity=5, refill_rate=2.0)
    threads = [
        threading.Thread(target=simulate_worker, args=(limiter, i, 5))
        for i in range(1, 3)
    ]

    for t in threads:
        t.start()
    for t in threads:
        t.join()

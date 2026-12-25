export interface LoginRateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export class LoginAttemptLimiter {
  private readonly attemptsByKey = new Map<string, number[]>();

  constructor(
    private readonly maxAttempts = 5,
    private readonly windowMs = 15 * 60 * 1000,
    private readonly maxTrackedKeys = 10_000
  ) {
    if (maxAttempts < 1 || windowMs < 1 || maxTrackedKeys < 1) {
      throw new Error('Login rate limit settings must be positive.');
    }
  }

  public consume(key: string, now = Date.now()): LoginRateLimitResult {
    const normalizedKey = key.trim() || 'unknown';
    const cutoff = now - this.windowMs;
    const recentAttempts = (this.attemptsByKey.get(normalizedKey) || [])
      .filter((timestamp) => timestamp > cutoff);

    if (recentAttempts.length >= this.maxAttempts) {
      this.attemptsByKey.set(normalizedKey, recentAttempts);
      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((recentAttempts[0] + this.windowMs - now) / 1000)
        ),
      };
    }

    if (!this.attemptsByKey.has(normalizedKey) && this.attemptsByKey.size >= this.maxTrackedKeys) {
      for (const [trackedKey, timestamps] of this.attemptsByKey) {
        const activeAttempts = timestamps.filter((timestamp) => timestamp > cutoff);
        if (activeAttempts.length) this.attemptsByKey.set(trackedKey, activeAttempts);
        else this.attemptsByKey.delete(trackedKey);
      }

      if (this.attemptsByKey.size >= this.maxTrackedKeys) {
        return { allowed: false, retryAfterSeconds: Math.ceil(this.windowMs / 1000) };
      }
    }

    recentAttempts.push(now);
    this.attemptsByKey.set(normalizedKey, recentAttempts);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  public reset(key: string): void {
    this.attemptsByKey.delete(key.trim() || 'unknown');
  }
}

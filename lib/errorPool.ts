export const FAKE_DURESS_ERROR_POOL: string[] = [
  "Something went wrong. Please try again in a few minutes.",
  "We couldn't complete this transaction. Please retry.",
  "Service temporarily unavailable. Your account has not been charged.",
  "Network error — please check your connection and try again.",
  "This transaction could not be processed at this time.",
  "Request timed out. Please try again.",
  "Unable to reach the payment network. Please retry shortly.",
  "Something interrupted this transaction. No funds were moved.",
];

let lastReturnedError: string | null = null;

/**
 * Returns a random believable banking error message from the pool.
 * Prevents returning the exact same message twice consecutively.
 */
export function getRandomFakeError(excludeError?: string): string {
  const previous = excludeError || lastReturnedError;
  const availablePool = FAKE_DURESS_ERROR_POOL.filter((msg) => msg !== previous);

  const randomIndex = Math.floor(Math.random() * availablePool.length);
  const selectedError = availablePool[randomIndex] || FAKE_DURESS_ERROR_POOL[0];

  lastReturnedError = selectedError;
  return selectedError;
}

/**
 * try/catch/finally for async handlers inside components and hooks.
 *
 * React Compiler skips a whole component when it contains `finally`, or `throw`
 * inside `try`. Keeping the statement here lets the component be optimized.
 * Without `onError`, failures reject after `onSettled` has run.
 */
export async function runTask(task, onError, onSettled) {
  try {
    return await task();
  } catch (error) {
    if (!onError) throw error;
    return await onError(error);
  } finally {
    await onSettled?.();
  }
}

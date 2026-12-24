/**
 * The answer a server action returns for an error it did not expect. The details go to the log,
 * because database messages mean nothing to the reader and can reveal internals. Problems the
 * model's own validation found are shown: the person can fix those.
 */
export function actionFailure(error, context, message) {
  if (error?.digest?.startsWith?.('NEXT_')) throw error; // redirect() and notFound()

  const invalidField = Object.values(error?.errors || {}).find((issue) => issue?.name === 'ValidatorError');
  if (invalidField) return { success: false, error: invalidField.message };

  console.error(`${context}:`, error);
  return { success: false, error: message };
}

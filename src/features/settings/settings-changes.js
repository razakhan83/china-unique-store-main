/** The fields of a settings form that differ from what was last saved, so a save leaves everything else alone. */
export function pickChanges(form, saved) {
  return Object.fromEntries(
    Object.entries(form).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(saved?.[key])),
  );
}

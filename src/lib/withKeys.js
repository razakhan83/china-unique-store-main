/**
 * Pairs each item with a React key taken from the item itself, so rows keep their identity
 * when the list changes. Repeated or missing ids get a counter, which keeps every key unique.
 * For rows the user types into, use withRowId instead: their content is not an identity.
 */
export function withKeys(items, getId) {
  const seen = new Map();
  return items.map((item) => {
    const id = String(getId(item) || 'item');
    const repeat = seen.get(id) || 0;
    seen.set(id, repeat + 1);
    return { item, key: repeat ? `${id}~${repeat}` : id };
  });
}

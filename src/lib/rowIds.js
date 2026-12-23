let lastRowId = 0;

/** Gives an editable row an id for its React key. Remove it with withoutRowId before saving. */
export function withRowId(row) {
  lastRowId += 1;
  return { ...row, rowId: lastRowId };
}

export function withoutRowId({ rowId, ...row }) {
  return row;
}

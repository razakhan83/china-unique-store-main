export async function measureDataAccess(label, loader) {
  try {
    return await loader();
  } catch (error) {
    console.error(`[DATA] Failed ${label}:`, error.message);
    throw error;
  }
}

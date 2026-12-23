// Keep at most two full-size image conversions/uploads in flight. Wait for
// both to settle before unlocking the form for a retry.
export async function mapImages(images, processImage) {
  const results = [];
  for (let i = 0; i < images.length; i += 2) {
    const pair = images.slice(i, i + 2).map(async image => processImage(image));
    const outcomes = await Promise.allSettled(pair);
    for (const outcome of outcomes) {
      if (outcome.status === 'rejected') throw outcome.reason;
      results.push(outcome.value);
    }
  }
  return results;
}

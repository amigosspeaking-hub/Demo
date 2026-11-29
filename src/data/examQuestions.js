function normalizedKeyPart(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLocaleLowerCase('es')
    .replace(/[¿?¡!.,:;…"“”'‘’()[\]{}]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
}

function identity(question) {
  const prompt = normalizedKeyPart(question?.prompt ?? question?.q);
  const answer = normalizedKeyPart(question?.correct ?? question?.opts?.[question?.a]);
  return prompt && answer ? `${prompt}\u0000${answer}` : null;
}

/** Keep one copy of an exact question/answer pair, preferring its playable audio version. */
export function uniqueQuestionPool(pool) {
  const selected = new Map();
  const unkeyed = [];
  for (const question of pool) {
    const key = identity(question);
    if (!key) {
      unkeyed.push(question);
      continue;
    }
    const previous = selected.get(key);
    if (!previous || (!previous.listening && question.listening)) selected.set(key, question);
  }
  return [...selected.values(), ...unkeyed];
}

export function drawUniqueQuestions(pool, amount, random = Math.random) {
  const copy = uniqueQuestionPool(pool);
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  const count = Math.max(0, Math.min(copy.length, Math.floor(Number(amount) || 0)));
  return copy.slice(0, count);
}

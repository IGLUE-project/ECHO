/**
 * The answer Escapp verifies for the two statement puzzles — the pre-test
 * (puzzle 1) and the Community Note (puzzle 5).
 *
 * Both send the ids of the statements the player ticked, and Escapp compares
 * the string against one solution, so the same set of statements must always
 * produce the same string. Two things were getting in the way:
 *
 *   The ORDER. Sorting is not a tidy-up here, it is the difference between a
 *   right answer and a wrong one: the player can tick the statements in any
 *   order, and Escapp has one solution to compare against.
 *
 *   The SHAPE of an id. The data this app ships numbers its statements 1, 2,
 *   3…; a content bundle from the authoring tool writes them as "statement-1".
 *   The old code sorted with (a - b), which is NaN for a string — so with a
 *   bundle loaded the ids were neither converted nor sorted, and the room
 *   submitted "statement-3;statement-1;…" against a solution of "1;3;6;8;9".
 *   Both puzzles failed, and the pre-test is the first thing a class does.
 *
 * So: take the number from an id when it has one and sort numerically (a plain
 * string sort would put 10 before 2); fall back to the ids themselves, sorted
 * the same way, for a room that numbers nothing — the authoring tool derives
 * the solution by this rule too, so the two cannot drift.
 */
const numberIn = (id) => {
  const match = String(id).match(/(\d+)\s*$/);
  return match ? Number(match[1]) : null;
};

export function statementAnswer(ids) {
  const list = [...(ids ?? [])];
  const numbers = list.map(numberIn);
  if (numbers.length && numbers.every((n) => n !== null)) {
    return numbers.sort((a, b) => a - b).join(';');
  }
  return list
    .map(String)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .join(';');
}

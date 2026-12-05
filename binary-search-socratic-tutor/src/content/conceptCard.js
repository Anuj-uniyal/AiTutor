/**
 * Requirements: R2, R3, R7, S3
 * Frozen Binary Search Concept Card — the sole source of pedagogical truth.
 * Core Principle: AI judges and teaches; the application decides what is allowed.
 */

/**
 * Recursively freezes an object graph so content remains immutable at runtime.
 * @template T
 * @param {T} value
 * @returns {T}
 */
function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const prop of Object.values(value)) {
      deepFreeze(prop);
    }
  }
  return value;
}

/**
 * Frozen Concept Card defining the learning objective, evaluation checkpoints,
 * hint progression, extension idea, sample cases, sample answers, and misconceptions.
 */
export const CONCEPT_CARD = deepFreeze({
  topic: 'Binary Search',
  learningObjective:
    'the learner can explain how Binary Search works on a sorted array, trace the changes to its search boundaries, and identify the position of a target element.',
  checkpoints: [
    {
      id: 'C1',
      key: 'sorted_required',
      description: 'why Binary Search requires sorted input'
    },
    {
      id: 'C2',
      key: 'mid_calculation',
      description: 'how the middle index is calculated'
    },
    {
      id: 'C3',
      key: 'discard_half',
      description: 'why one half of the range can be discarded'
    },
    {
      id: 'C4',
      key: 'low_high_updates',
      description: 'how low and high are updated'
    },
    {
      id: 'C5',
      key: 'termination',
      description: 'why it stops when the target is found or the range becomes invalid (low > high)'
    }
  ],
  hintProgression: {
    hint1: 'guide the learner to calculate the first middle index and compare its value with the target.',
    hint2: 'help the learner narrow the remaining range from the first comparison, WITHOUT revealing the final answer.'
  },
  extensionIdea: 'trace a search where the target is absent.',
  sampleCases: [
    { array: [3, 8, 12, 17, 23, 31, 38, 42, 56], target: 31, expectedIndex: 5 },
    { array: [2, 5, 9, 14, 18, 21, 27], target: 2, expectedIndex: 0 },
    { array: [2, 5, 9, 14, 18, 21, 27], target: 27, expectedIndex: 6 },
    { array: [1, 4, 7, 10, 13], target: 6, expectedIndex: -1 },
    { array: [], target: 9, expectedIndex: -1 },
    { array: [8], target: 8, expectedIndex: 0 }
  ],
  sampleAnswers: {
    FULL:
      'low = 0, high = 8. Iteration 1: mid = 4, array[4] = 23, 31 is greater, so low = 5. Iteration 2: mid = 6, array[6] = 38, 31 is smaller, so high = 5. Iteration 3: mid = 5, array[5] = 31, found at index 5. Three middle elements inspected.',
    PARTIAL:
      'The first mid is 4 and the value is 23. Since 31 is bigger I go right. It ends at index 5.',
    INCORRECT:
      'Binary Search checks 3, 8, 12, 17, 23 and 31 one by one, so 6 elements are inspected.'
  },
  misconceptionCategories: [
    'linear_scan',
    'skipped_updates',
    'wrong_mid',
    'ignores_sorted',
    'wrong_termination',
    'off_by_one_index',
    'no_attempt',
    'none'
  ]
});

/**
 * Valid checkpoint IDs derived from the frozen Concept Card.
 */
export const CHECKPOINT_IDS = Object.freeze(CONCEPT_CARD.checkpoints.map((cp) => cp.id));

/**
 * Valid misconception category names derived from the frozen Concept Card.
 */
export const MISCONCEPTION_CATEGORIES = CONCEPT_CARD.misconceptionCategories;

/**
 * Builds deterministic grounding text exclusively from CONCEPT_CARD for AI prompts.
 * @returns {string}
 */
export function buildGroundingText() {
  const checkpointLines = CONCEPT_CARD.checkpoints
    .map((cp) => `- ${cp.id} (${cp.key}): ${cp.description}`)
    .join('\n');

  return [
    `TOPIC: ${CONCEPT_CARD.topic}`,
    `LEARNING OBJECTIVE: ${CONCEPT_CARD.learningObjective}`,
    'EVALUATION CHECKPOINTS (complete mastery covers all five):',
    checkpointLines,
    'HINT PROGRESSION:',
    `- Hint 1: ${CONCEPT_CARD.hintProgression.hint1}`,
    `- Hint 2: ${CONCEPT_CARD.hintProgression.hint2}`,
    `EXTENSION IDEA (when no gap remains): ${CONCEPT_CARD.extensionIdea}`,
    `MISCONCEPTION CATEGORIES: ${CONCEPT_CARD.misconceptionCategories.join(', ')}`
  ].join('\n');
}

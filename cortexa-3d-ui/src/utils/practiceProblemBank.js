import { sanitizeTopicInput } from './socraticLocalEngine.js';

/**
 * Generates deterministic sorted unique-choice options around a verified numeric answer.
 * @param {number} correctVal
 * @param {number[]} offsets
 * @returns {string[]}
 */
function buildNumericChoices(correctVal, offsets = [-2, -1, 1, 2]) {
  const set = new Set([String(correctVal)]);
  for (const d of offsets) {
    const candidate = correctVal + d;
    if (candidate >= 0) {
      set.add(String(candidate));
    }
    if (set.size >= 4) break;
  }
  let extra = 3;
  while (set.size < 4) {
    set.add(String(correctVal + extra));
    extra += 1;
  }
  return Array.from(set).sort((a, b) => Number(a) - Number(b));
}

function difficultyFromSeed(seed) {
  const levels = ['Easy', 'Medium', 'Hard'];
  return levels[Math.abs(seed) % levels.length];
}

const TOPIC_GENERATORS = {
  'binary-search': (seed) => {
    const base = 4 + ((seed * 3) % 11);
    const step = 3 + (seed % 5);
    const len = 7 + (seed % 3); // 7, 8, or 9 elements
    const arr = Array.from({ length: len }, (_, i) => base + i * step + (i > 3 ? (seed % 4) : 0));
    const targetIdx = (seed * 5 + 2) % len;
    const target = arr[targetIdx];
    const askMode = seed % 2 === 0;

    let low = 0;
    let high = len - 1;
    let checks = 0;
    const mids = [];
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      mids.push(mid);
      checks += 1;
      if (arr[mid] === target) break;
      if (arr[mid] < target) low = mid + 1;
      else high = mid - 1;
    }

    const answer = askMode ? targetIdx : checks;
    return {
      title: askMode ? 'Find Target Index via Binary Search' : 'Count Middle Comparisons Needed',
      prompt: askMode
        ? `Given sorted array [${arr.join(', ')}] and target ${target}, at which 0-based index does Binary Search find ${target}?`
        : `Given sorted array [${arr.join(', ')}] and target ${target}, how many middle inspections does Binary Search perform?`,
      inputLabel: `Array [${arr.join(', ')}] · Target = ${target}`,
      expectedAnswer: String(answer),
      choices: buildNumericChoices(answer, [-2, -1, 1, 2]),
      hint: `Start with low = 0 and high = ${len - 1}. First midpoint is floor((0 + ${len - 1}) / 2) = ${mids[0]} (value ${arr[mids[0]]}).`,
      explanation: `Binary Search inspects mid indices [${mids.join(' -> ')}] and locates ${target} at index ${targetIdx} in ${checks} step(s).`
    };
  },

  'merge-sort': (seed) => {
    const len = 6 + (seed % 4); // 6..9
    const arr = Array.from({ length: len }, (_, i) => ((seed * 7 + i * 19 + 5) % 89) + 10);
    const mid = Math.floor((0 + (len - 1)) / 2);
    const leftSize = mid + 1;
    const rightSize = len - leftSize;
    const askLeft = seed % 2 === 0;
    const answer = askLeft ? leftSize : mid;

    return {
      title: askLeft ? 'Compute Left Subarray Size After First Split' : 'Compute First Split Midpoint Index',
      prompt: askLeft
        ? `When Merge Sort splits [${arr.join(', ')}] at mid = floor((0 + ${len - 1}) / 2), how many elements go into the Left half [0..mid]?`
        : `For array [${arr.join(', ')}] (indices 0..${len - 1}), what midpoint index splits it into Left and Right halves?`,
      inputLabel: `Unsorted [${arr.join(', ')}] · Length = ${len}`,
      expectedAnswer: String(answer),
      choices: buildNumericChoices(answer, [-1, 1, 2, 3]),
      hint: `Use mid = Math.floor((0 + ${len - 1}) / 2) = ${mid}. Left holds [0..${mid}] and Right holds [${mid + 1}..${len - 1}].`,
      explanation: `floor((0 + ${len - 1}) / 2) = ${mid}. That puts ${leftSize} element(s) in Left [0..${mid}] and ${rightSize} element(s) in Right [${mid + 1}..${len - 1}].`
    };
  },

  'bfs-graph': (seed) => {
    const depth = 2 + (seed % 4); // 2..5 hops
    const branching = 2 + (seed % 2);
    const waveNodes = 1 + branching + (seed % 5);
    const askHops = seed % 2 === 0;
    const answer = askHops ? depth : waveNodes;

    return {
      title: askHops ? 'Shortest Unweighted Path Distance' : 'Vertices Visited Through Layer 2',
      prompt: askHops
        ? `In an unweighted graph where vertex G first enters the BFS FIFO queue from Wave ${depth - 1}, what is its shortest edge distance from the source?`
        : `Source vertex S (Wave 0) has ${branching} neighbors, and together they discover ${waveNodes - 1 - branching} unique Layer-2 nodes. How many total vertices are visited through Wave 2?`,
      inputLabel: `Unweighted BFS · Source Wave 0 · Queue Mode`,
      expectedAnswer: String(answer),
      choices: buildNumericChoices(answer, [-1, 1, 2, 3]),
      hint: askHops
        ? 'Every node discovered by a Wave k vertex sits strictly at distance k + 1.'
        : 'Sum Wave 0 (1 node) + Wave 1 + Wave 2 unique discovered vertices.',
      explanation: askHops
        ? `Because BFS explores layer by layer, discovering G from Wave ${depth - 1} guarantees minimum distance ${depth}.`
        : `Wave 0 (1) + Wave 1 (${branching}) + Wave 2 (${waveNodes - 1 - branching}) = ${waveNodes} unique visited vertices.`
    };
  },

  'stack-frames': (seed) => {
    const startDepth = 3 + (seed % 5);
    const pops = 1 + (seed % Math.max(1, startDepth - 1));
    const vals = Array.from({ length: startDepth }, (_, i) => (i + 1) * (2 + (seed % 3)));
    const remainingTop = vals[startDepth - 1 - pops];
    const remainingCount = startDepth - pops;
    const askTop = seed % 2 === 0;
    const answer = askTop ? remainingTop : remainingCount;

    return {
      title: askTop ? 'Trace Top Element After LIFO Pops' : 'Remaining Active Stack Depth',
      prompt: askTop
        ? `Frames [${vals.join(', ')}] are pushed bottom-to-top onto a Stack. After ${pops} pop() operation(s), which value sits on top?`
        : `Starting with ${startDepth} active frames, you push 2 more recursive calls and then return (pop) ${pops + 2} time(s). How many frames remain on the stack?`,
      inputLabel: `Stack Bottom->Top [${vals.join(', ')}] · Pop x${pops}`,
      expectedAnswer: String(answer),
      choices: buildNumericChoices(answer, [-4, -2, 2, 4]),
      hint: 'Stacks follow LIFO: each pop removes the rightmost/topmost value.',
      explanation: askTop
        ? `Popping ${pops} top frame(s) from [${vals.join(', ')}] leaves [${vals.slice(0, remainingCount).join(', ')}], so top = ${remainingTop}.`
        : `Depth changes as ${startDepth} + 2 - ${pops + 2} = ${remainingCount} remaining frame(s).`
    };
  },

  'dp-memo': (seed) => {
    const n = 5 + (seed % 4); // dp index 5..8
    const shift = seed % 3;
    const dp = [shift, 1 + shift];
    for (let i = 2; i <= n; i += 1) {
      dp.push(dp[i - 1] + dp[i - 2]);
    }
    const answer = dp[n];

    return {
      title: `Bottom-Up DP State dp[${n}]`,
      prompt: `Given base states dp[0] = ${dp[0]}, dp[1] = ${dp[1]} and transition dp[i] = dp[i-1] + dp[i-2], compute cached value dp[${n}].`,
      inputLabel: `dp[0..2] = [${dp[0]}, ${dp[1]}, ${dp[2]}] · Recurrence dp[i-1]+dp[i-2]`,
      expectedAnswer: String(answer),
      choices: buildNumericChoices(answer, [-3, -1, 2, 5]),
      hint: `Step forward iteratively using cached array [${dp.slice(0, 4).join(', ')}, ...]. Next is dp[4] = ${dp[3]} + ${dp[2]} = ${dp[4]}.`,
      explanation: `Filling the table once gives [${dp.join(', ')}], yielding dp[${n}] = ${answer} in O(n) time.`
    };
  },

  'bst-traversal': (seed) => {
    const base = 10 + (seed % 5) * 2;
    const keys = [base, base + 5, base + 10, base + 15, base + 20, base + 25, base + 30];
    const rootVal = keys[3];
    const targetVal = keys[seed % 2 === 0 ? 5 : 1];
    const inOrderRank = (seed % 7) + 1;
    const askRank = seed % 2 === 1;
    const answer = askRank ? keys[inOrderRank - 1] : rootVal;

    return {
      title: askRank ? 'In-Order BST Traversal Output' : 'First Split Node Value in Balanced BST',
      prompt: askRank
        ? `A Binary Search Tree stores keys {${keys.join(', ')}}. What is the ${inOrderRank}th value printed by Left -> Root -> Right In-Order traversal?`
        : `A balanced BST built from sorted keys [${keys.join(', ')}] places the median key at the root to search ${targetVal}. What is that root key?`,
      inputLabel: `BST Keys: [${keys.join(', ')}]`,
      expectedAnswer: String(answer),
      choices: buildNumericChoices(answer, [-5, 5, 10, -10]),
      hint: askRank
        ? 'In-Order traversal on any valid BST always emits keys in strictly sorted ascending order!'
        : `The balanced root sits at midpoint index 3 of [${keys.join(', ')}].`,
      explanation: askRank
        ? `Sorting gives [${keys.join(', ')}], so the ${inOrderRank}th In-Order output key is ${keys[inOrderRank - 1]}.`
        : `Picking midpoint index 3 places ${rootVal} at the root so searches branch left (< ${rootVal}) or right (> ${rootVal}).`
    };
  },

  'hash-lookup': (seed) => {
    const capacity = 7 + (seed % 5); // bucket sizes 7..11
    const key = 25 + seed * 13;
    const bucket = key % capacity;

    return {
      title: 'Direct Hash Bucket Modulo Index',
      prompt: `Using hash function bucket = key % capacity, which bucket index [0..${capacity - 1}] stores key ${key} in a table of capacity ${capacity}?`,
      inputLabel: `key = ${key} · capacity = ${capacity} · hash(k) = k % capacity`,
      expectedAnswer: String(bucket),
      choices: buildNumericChoices(bucket, [-1, 1, 2, 3]),
      hint: `Divide ${key} by ${capacity}: find the integer remainder (${key} mod ${capacity}).`,
      explanation: `${key} = ${Math.floor(key / capacity)} * ${capacity} + ${bucket}, so hash(${key}) % ${capacity} lands directly on bucket [${bucket}] in O(1).`
    };
  },

  'sliding-window': (seed) => {
    const len = 7 + (seed % 2);
    const k = 3;
    const arr = Array.from({ length: len }, (_, i) => ((seed * 5 + i * 3 + 2) % 9) + 1);
    let winSum = arr.slice(0, k).reduce((a, b) => a + b, 0);
    let maxSum = winSum;
    let bestStart = 0;
    for (let r = k; r < len; r += 1) {
      winSum += arr[r] - arr[r - k];
      if (winSum > maxSum) {
        maxSum = winSum;
        bestStart = r - k + 1;
      }
    }

    return {
      title: `Max Sum Contiguous Window (k = ${k})`,
      prompt: `Use a Fixed Sliding Window of size k = ${k} across [${arr.join(', ')}]. What is the maximum sum of any ${k} consecutive elements?`,
      inputLabel: `Array [${arr.join(', ')}] · k = ${k}`,
      expectedAnswer: String(maxSum),
      choices: buildNumericChoices(maxSum, [-3, -1, 2, 4]),
      hint: `First window [${arr.slice(0, k).join(', ')}] sums to ${arr.slice(0, k).reduce((a, b) => a + b, 0)}. Slide right adding arr[r] and subtracting arr[r - ${k}].`,
      explanation: `Sliding the k=${k} window across all elements finds max sum ${maxSum} on subarray [${arr.slice(bestStart, bestStart + k).join(', ')}] (indices [${bestStart}..${bestStart + k - 1}]).`
    };
  }
};

/**
 * Generates a fresh, verified practice problem for the requested topic and seed index.
 *
 * @param {string} topicId
 * @param {number} [seed]
 * @returns {object}
 */
export function generatePracticeProblem(topicId, seed = 0) {
  const generator = TOPIC_GENERATORS[topicId] || TOPIC_GENERATORS['binary-search'];
  const safeSeed = Math.max(0, Math.floor(Number(seed) || 0));
  const data = generator(safeSeed);
  return {
    id: `${topicId}-practice-${safeSeed}`,
    topicId,
    seed: safeSeed,
    difficulty: difficultyFromSeed(safeSeed),
    ...data
  };
}

/**
 * Verifies a learner's submitted answer against the generated problem safely.
 *
 * @param {object} problem
 * @param {unknown} rawSubmission
 * @returns {{ correct: boolean, cleanSubmission: string, feedback: string }}
 */
export function checkPracticeAnswer(problem, rawSubmission) {
  const cleanSubmission = sanitizeTopicInput(String(rawSubmission ?? ''));
  if (!cleanSubmission) {
    return {
      correct: false,
      cleanSubmission: '',
      feedback: 'Pick an option or enter a numeric value before checking.'
    };
  }

  const normalizedSub = cleanSubmission.toLowerCase();
  const normalizedExpected = String(problem.expectedAnswer).trim().toLowerCase();
  const correct = normalizedSub === normalizedExpected;

  return {
    correct,
    cleanSubmission,
    feedback: correct
      ? `Correct! ${problem.explanation}`
      : `Not quite (${cleanSubmission}). Review the hint or try reasoning step by step.`
  };
}

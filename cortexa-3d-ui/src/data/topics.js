/**
 * Scalable multi-concept curriculum registry for CORTEXA.
 * Every concept works end-to-end across Overview, Capabilities, Graphs & Voice, and Live 3D Tutor Lab.
 */
export const TOPICS = [
  {
    id: 'binary-search',
    name: 'Binary Search',
    category: 'Searching',
    complexity: 'O(log n)',
    baselineComplexity: 'Linear O(n)',
    usesLiveBackendApi: true,
    shortTag: 'Target 31 · Array [3..56]',
    target: 31,
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    overviewSummary: 'Halve sorted search space [0..8] step by step with low, high, and mid pointers.',
    promptQuestion: 'Explain how Binary Search finds 31 in the sorted array above, tracing middle indices and boundary updates.',
    placeholder: 'Start with low = 0, high = 8, compute mid = 4...',
    formula: 'mid = Math.floor((low + high) / 2)',
    sampleLearner: '"It checks 3, 8, 12, 17, 23 and 31 one by one…"',
    sampleHintTitle: 'Hint 1 (linear_scan):',
    sampleHintBody: 'With low = 0 and high = 8, compute the first midpoint using floor((low + high) / 2).',
    worstCaseLabel: 'Worst-Case Checks (N = 64)',
    worstBaselineSteps: '64 steps',
    worstFastSteps: '7 steps',
    worstFastPercent: 14,
    checkpoints: [
      { id: 'C1', short: 'C1 Sorted', title: 'Sorted Input Precondition', detail: 'Ordering guarantees every element left of mid is <= arr[mid] and right is >= arr[mid].', formula: 'arr[0] <= arr[1] <= ... <= arr[n - 1]', metric: 'Prerequisite' },
      { id: 'C2', short: 'C2 Midpoint', title: 'Integer Midpoint Formula', detail: 'mid = Math.floor((low + high) / 2) splits the active window evenly without fractional indices.', formula: 'mid = Math.floor((low + high) / 2)', metric: 'O(1) / split' },
      { id: 'C3', short: 'C3 Halving', title: 'Half-Space Elimination', detail: 'One comparison discards 50% of remaining candidates immediately, shrinking N to N/2.', formula: 'N -> N/2 -> N/4 -> ... -> 1', metric: '50% cut' },
      { id: 'C4', short: 'C4 Bounds', title: 'Exclusive Bound Updates', detail: 'Update low = mid + 1 when target > arr[mid], or high = mid - 1 when target < arr[mid].', formula: 'low = mid + 1  |  high = mid - 1', metric: '±1 shift' },
      { id: 'C5', short: 'C5 Stop', title: 'Termination Condition', detail: 'Loop halts on exact match (arr[mid] === target) or when bounds invert (low > high).', formula: 'arr[mid] === target || low > high', metric: '≤ log₂ N' }
    ],
    formulaSteps: [
      { step: 1, range: '[0..8]', low: 0, high: 8, mid: 4, value: 23, remaining: 9, note: '31 > 23 → discard left half, low = 5' },
      { step: 2, range: '[5..8]', low: 5, high: 8, mid: 6, value: 38, remaining: 4, note: '31 < 38 → discard right half, high = 5' },
      { step: 3, range: '[5..5]', low: 5, high: 5, mid: 5, value: 31, remaining: 1, note: '31 === 31 → found after 3 inspections' }
    ],
    complexityCurve: [
      { n: 4, baseline: 4, fast: 3 },
      { n: 8, baseline: 8, fast: 4 },
      { n: 16, baseline: 16, fast: 5 },
      { n: 32, baseline: 32, fast: 6 },
      { n: 64, baseline: 64, fast: 7 }
    ],
    decisionTree: {
      root: 'Compare target vs arr[mid]',
      leftTop: 'target < mid',
      leftBottom: 'high = mid - 1',
      midTop: 'equal',
      midBottom: 'Return mid',
      rightTop: 'target > mid',
      rightBottom: 'low = mid + 1'
    },
    graphNarration:
      'Concept Graph: Binary Search compares the middle element at floor((low + high) / 2), discarding half the range each step. For 64 elements, Binary Search needs at most 7 checks instead of 64.'
  },
  {
    id: 'merge-sort',
    name: 'Merge Sort',
    category: 'Sorting',
    complexity: 'O(n log n)',
    baselineComplexity: 'Quadratic O(n²)',
    usesLiveBackendApi: false,
    shortTag: 'Split & Merge · [38..54]',
    target: 3,
    array: [38, 27, 43, 3, 9, 82, 10, 54],
    overviewSummary: 'Split arrays recursively into singletons, then merge sorted halves linearly.',
    promptQuestion: 'Explain how Merge Sort sorts [38, 27, 43, 3, 9, 82, 10, 54] using recursive splitting and two-pointer merging.',
    placeholder: 'Split [0..7] at mid = 3 into two halves, recurse until size 1, then merge...',
    formula: 'T(n) = 2T(n/2) + O(n) => O(n log n)',
    sampleLearner: '"It keeps swapping neighbors until the whole array is in order…"',
    sampleHintTitle: 'Hint 1 (bubble_confusion):',
    sampleHintBody: 'Rather than neighbor swaps, split the array at mid into left [0..3] and right [4..7], then merge sorted halves.',
    worstCaseLabel: 'Comparisons at N = 64',
    worstBaselineSteps: '4,096 ops',
    worstFastSteps: '384 ops',
    worstFastPercent: 18,
    checkpoints: [
      { id: 'C1', short: 'C1 Base Case', title: 'Base Case (Size <= 1)', detail: 'A single-element or empty subarray is trivially sorted and ends recursion.', formula: 'if (left >= right) return;', metric: 'Size ≤ 1' },
      { id: 'C2', short: 'C2 Divide', title: 'Recursive Halving Tree', detail: 'Each split halves subarray length cleanly, producing O(log n) recursion depth.', formula: 'mid = Math.floor((left + right) / 2)', metric: 'log₂ N levels' },
      { id: 'C3', short: 'C3 2-Ptr Merge', title: 'Two-Pointer Linear Merge', detail: 'Compare heads of left and right sorted subarrays, appending the smaller value.', formula: 'if (L[i] <= R[j]) out.push(L[i++])', metric: 'O(n) / level' },
      { id: 'C4', short: 'C4 Stability', title: 'Stable Order Preservation', detail: 'Using <= when equal preserves relative ordering of duplicate keys.', formula: 'L[i] <= R[j] preserves tie order', metric: 'Stable Sort' },
      { id: 'C5', short: 'C5 Complexity', title: 'Guaranteed O(n log n)', detail: 'Merge Sort always runs in O(n log n) time using O(n) auxiliary merge space.', formula: 'Time O(n log n) · Space O(n)', metric: 'Worst O(n log n)' }
    ],
    formulaSteps: [
      { step: 1, range: '[0..7]', low: 0, high: 7, mid: 3, value: 3, remaining: 8, note: 'Split [0..7] into Left [38,27,43,3] & Right [9,82,10,54]' },
      { step: 2, range: '[0..3]', low: 0, high: 3, mid: 1, value: 27, remaining: 4, note: 'Sort halves independently -> [3,27,38,43] & [9,10,54,82]' },
      { step: 3, range: '[0..7]', low: 0, high: 7, mid: 3, value: 27, remaining: 8, note: 'Merge sorted halves via two pointers -> [3,9,10,27,38,43,54,82]' }
    ],
    complexityCurve: [
      { n: 4, baseline: 16, fast: 8 },
      { n: 8, baseline: 64, fast: 24 },
      { n: 16, baseline: 256, fast: 64 },
      { n: 32, baseline: 1024, fast: 160 },
      { n: 64, baseline: 4096, fast: 384 }
    ],
    decisionTree: {
      root: 'Split arr[L..R] or Merge?',
      leftTop: 'size > 1',
      leftBottom: 'Split at mid',
      midTop: 'size <= 1',
      midBottom: 'Base sorted',
      rightTop: 'merge',
      rightBottom: 'Pick min(L[i],R[j])'
    },
    localEvaluation: {
      keywords: ['split', 'half', 'mid', 'base', 'merge', 'pointer', 'log', 'recurs'],
      referenceTrace: [
        { step: 1, low: 0, high: 7, mid: 3, value: 3, decision: 'discard_left', nextLow: 0, badgeNote: 'Split into [0..3] & [4..7]', note: 'Split [0..7] into [0..3] & [4..7]' },
        { step: 2, low: 0, high: 3, mid: 1, value: 27, decision: 'discard_right', nextHigh: 3, badgeNote: 'Sort size-1 bases', note: 'Recurse to size-1 bases & sort subarrays' },
        { step: 3, low: 0, high: 7, mid: 4, value: 9, decision: 'found', badgeNote: '2-Pointer Merge', note: 'Linear two-pointer merge builds sorted array' }
      ],
      solutionText:
        'Split the array recursively at mid until reaching single-element base arrays. Then merge pairs bottom-up using two pointers, picking the smaller front element at each step for guaranteed O(n log n) time.'
    },
    graphNarration: 'Concept Graph: Merge Sort avoids quadratic O(n²) scans by dividing into log₂ n levels and merging each level cleanly in linear O(n) time.'
  },
  {
    id: 'bfs-graph',
    name: 'BFS Traversal',
    category: 'Graphs',
    complexity: 'O(V + E)',
    baselineComplexity: 'All-Paths Exp.',
    usesLiveBackendApi: false,
    shortTag: 'Level Wave · Distances [0..3]',
    target: 3,
    array: [0, 1, 1, 2, 2, 2, 3, 3],
    overviewSummary: 'Expand graph vertices layer-by-layer with a FIFO queue to guarantee shortest unweighted hops.',
    promptQuestion: 'Explain how Breadth-First Search computes shortest distances [0,1,1,2,2,2,3,3] from a source vertex.',
    placeholder: 'Enqueue source at dist=0, mark visited, dequeue wave by wave...',
    formula: 'while (queue.length) visit neighbors + mark visited',
    sampleLearner: '"It dives as deep down one neighbor branch as possible first…"',
    sampleHintTitle: 'Hint 1 (dfs_confusion):',
    sampleHintBody: 'Going deep first describes DFS with a stack. How does a FIFO queue expand vertices strictly by distance layer?',
    worstCaseLabel: 'Relaxations (V+E = 64)',
    worstBaselineSteps: 'Exp paths',
    worstFastSteps: '64 visits',
    worstFastPercent: 22,
    checkpoints: [
      { id: 'C1', short: 'C1 FIFO Queue', title: 'FIFO Queue Ordering', detail: 'Enqueueing newly discovered neighbors preserves strict level-by-level distance expansion.', formula: 'queue.push(neighbor); u = queue.shift()', metric: 'O(1) queue' },
      { id: 'C2', short: 'C2 Visited Set', title: 'Visited Guard on Enqueue', detail: 'Mark vertices visited BEFORE pushing into the queue so cycles cannot enqueue duplicates.', formula: 'if (!visited.has(v)) { visited.add(v); q.push(v); }', metric: 'No cycles' },
      { id: 'C3', short: 'C3 Level Wave', title: 'Shortest Unweighted Distance', detail: 'Every node in wave k sits strictly k edges away from the source vertex.', formula: 'dist[next] = dist[curr] + 1', metric: 'Min hops' },
      { id: 'C4', short: 'C4 Parent Map', title: 'Path Reconstruction', detail: 'Recording parent[v] = u lets you backtrack the shortest route once target is reached.', formula: 'parent[neighbor] = current', metric: 'Backtrack' },
      { id: 'C5', short: 'C5 Complexity', title: 'Linear Graph Time O(V + E)', detail: 'Each vertex and adjacency edge is inspected at most once across the traversal.', formula: 'Time O(V + E) · Space O(V)', metric: 'Single pass' }
    ],
    formulaSteps: [
      { step: 1, range: 'Wave 0', low: 0, high: 0, mid: 0, value: 0, remaining: 8, note: 'Enqueue root vertex [0] with distance = 0' },
      { step: 2, range: 'Wave 1..2', low: 1, high: 5, mid: 3, value: 2, remaining: 5, note: 'Expand distance-1 neighbors, then distance-2 layer' },
      { step: 3, range: 'Wave 3', low: 6, high: 7, mid: 7, value: 3, remaining: 2, note: 'Reach outer frontier [6..7] at shortest distance = 3' }
    ],
    complexityCurve: [
      { n: 4, baseline: 12, fast: 4 },
      { n: 8, baseline: 38, fast: 8 },
      { n: 16, baseline: 120, fast: 16 },
      { n: 32, baseline: 420, fast: 32 },
      { n: 64, baseline: 1600, fast: 64 }
    ],
    decisionTree: {
      root: 'Dequeue vertex u -> inspect v',
      leftTop: 'visited(v)',
      leftBottom: 'Skip neighbor',
      midTop: 'v == goal',
      midBottom: 'Min hops found',
      rightTop: 'unvisited',
      rightBottom: 'Enqueue & mark'
    },
    localEvaluation: {
      keywords: ['queue', 'fifo', 'visited', 'level', 'layer', 'distance', 'neighbor', 'shortest'],
      referenceTrace: [
        { step: 1, low: 0, high: 0, mid: 0, value: 0, decision: 'discard_left', nextLow: 1, badgeNote: 'Enqueue root Wave 0', note: 'Enqueue source at distance 0' },
        { step: 2, low: 1, high: 5, mid: 3, value: 2, decision: 'discard_left', nextLow: 6, badgeNote: 'Expand Waves 1 & 2', note: 'Expand Wave 1 & Wave 2 via FIFO queue' },
        { step: 3, low: 6, high: 7, mid: 6, value: 3, decision: 'found', badgeNote: 'Shortest hops found', note: 'Frontier reached in shortest 3 hops' }
      ],
      solutionText:
        'Start by enqueueing the source vertex with distance 0 and marking it visited. Repeatedly dequeue a vertex and enqueue all unvisited neighbors with distance + 1; the FIFO queue guarantees shortest-hop discovery in O(V + E).'
    },
    graphNarration: 'Concept Graph: BFS processes each vertex and edge once in O(V + E) time using a FIFO queue rather than re-exploring exponential paths.'
  },
  {
    id: 'stack-frames',
    name: 'Stack & Call Frames',
    category: 'Core CS',
    complexity: 'O(1) Push/Pop',
    baselineComplexity: 'Array Shift O(n)',
    usesLiveBackendApi: false,
    shortTag: 'LIFO Depth · Frames [1..8]',
    target: 8,
    array: [1, 2, 3, 4, 5, 6, 7, 8],
    overviewSummary: 'Trace LIFO execution frames, return pointers, base cases, and stack unwinding in recursion.',
    promptQuestion: 'Explain how a LIFO Call Stack pushes execution frames 1..8 and unwinds back when returning.',
    placeholder: 'Push main frame first (LIFO), track top pointer, pop on return...',
    formula: 'top++ (Push) · top-- (Pop) => O(1)',
    sampleLearner: '"The earliest function pushed always finishes and exits the stack first…"',
    sampleHintTitle: 'Hint 1 (fifo_confusion):',
    sampleHintBody: 'First-in first-out is a queue. In a call stack, which frame finishes first—the bottom caller or the top inner call?',
    worstCaseLabel: 'Stack Operations (1,000 calls)',
    worstBaselineSteps: 'O(n) shift',
    worstFastSteps: 'O(1) top--',
    worstFastPercent: 10,
    checkpoints: [
      { id: 'C1', short: 'C1 LIFO Order', title: 'Last-In First-Out Discipline', detail: 'Only the top frame is actively executing; inner calls finish before callers resume.', formula: 'top === activeFrame', metric: 'LIFO rule' },
      { id: 'C2', short: 'C2 Push Frame', title: 'O(1) Frame Allocation', detail: 'Invoking a function increments top in constant time to store locals and return pointer.', formula: 'stack[++top] = frame', metric: 'O(1) push' },
      { id: 'C3', short: 'C3 Return Ptr', title: 'Unwind & Return Value', detail: 'Returning pops the top frame cleanly and resumes execution right after caller invoke.', formula: 'return stack[top--]', metric: 'O(1) pop' },
      { id: 'C4', short: 'C4 Base Guard', title: 'Base Case vs Overflow', detail: 'Missing a base case pushes frames endlessly until capacity triggers stack overflow.', formula: 'depth <= MAX_STACK_FRAMES', metric: 'Overflow safe' },
      { id: 'C5', short: 'C5 Memory', title: 'Space Proportional to Depth', detail: 'Peak memory equals max nesting depth D rather than total calls executed.', formula: 'Space = O(maxDepth)', metric: 'O(D) RAM' }
    ],
    formulaSteps: [
      { step: 1, range: 'Depth [0..3]', low: 0, high: 3, mid: 3, value: 4, remaining: 4, note: 'Push caller frames [0..3] upward toward peak frame' },
      { step: 2, range: 'Depth [0..7]', low: 0, high: 7, mid: 7, value: 8, remaining: 8, note: 'Hit base condition at frame [7] (depth = 8)' },
      { step: 3, range: 'Unwind', low: 0, high: 4, mid: 0, value: 1, remaining: 1, note: 'Pop frames top-down in O(1) per return back to main' }
    ],
    complexityCurve: [
      { n: 4, baseline: 4, fast: 1 },
      { n: 8, baseline: 8, fast: 1 },
      { n: 16, baseline: 16, fast: 1 },
      { n: 32, baseline: 32, fast: 1 },
      { n: 64, baseline: 64, fast: 1 }
    ],
    decisionTree: {
      root: 'Call Stack Frame Operation',
      leftTop: 'invoke()',
      leftBottom: 'Push top++',
      midTop: 'base case',
      midBottom: 'Begin unwind',
      rightTop: 'return',
      rightBottom: 'Pop top--'
    },
    localEvaluation: {
      keywords: ['lifo', 'push', 'pop', 'top', 'unwind', 'base', 'return', 'overflow'],
      referenceTrace: [
        { step: 1, low: 0, high: 3, mid: 3, value: 4, decision: 'discard_left', nextLow: 4, badgeNote: 'Push frames [0..3]', note: 'Push frames onto top in O(1)' },
        { step: 2, low: 0, high: 7, mid: 7, value: 8, decision: 'found', badgeNote: 'Base case hit', note: 'Reach base case at top frame [7]' },
        { step: 3, low: 0, high: 0, mid: 0, value: 1, decision: 'discard_right', nextHigh: 0, badgeNote: 'Unwind stack O(1)', note: 'Pop & unwind frames back to caller' }
      ],
      solutionText:
        'A call stack follows Last-In First-Out ordering: every function call pushes a frame containing locals and return address onto top in O(1), hits a base case, then pops frames top-down back to the caller.'
    },
    graphNarration: 'Concept Graph: Unlike shifting front array elements in O(n), top-pointer push and pop operate in constant O(1) time regardless of stack height.'
  },
  {
    id: 'dp-memo',
    name: 'Dynamic Programming',
    category: 'Optimization',
    complexity: 'O(n) Memo',
    baselineComplexity: 'Tree Rec O(2ⁿ)',
    usesLiveBackendApi: false,
    shortTag: 'Fib Table · [0..21]',
    target: 21,
    array: [0, 1, 1, 2, 3, 5, 8, 13, 21],
    overviewSummary: 'Cache overlapping subproblems in a DP table to collapse exponential recursion into linear time.',
    promptQuestion: 'Explain how Dynamic Programming fills Fibonacci table [0,1,1,2,3,5,8,13,21] in O(n) instead of O(2ⁿ).',
    placeholder: 'Initialize dp[0]=0, dp[1]=1, reuse cached dp[i-1]+dp[i-2]...',
    formula: 'dp[i] = dp[i - 1] + dp[i - 2]',
    sampleLearner: '"Call fib(n-1) + fib(n-2) fresh every time until it reaches 0 or 1…"',
    sampleHintTitle: 'Hint 1 (recomputation):',
    sampleHintBody: 'Naive recursion recalculates the same smaller states millions of times. How does a memo cache avoid duplicate branches?',
    worstCaseLabel: 'Subcalls at N = 32',
    worstBaselineSteps: '4.2B calls',
    worstFastSteps: '32 steps',
    worstFastPercent: 10,
    checkpoints: [
      { id: 'C1', short: 'C1 Overlapping', title: 'Overlapping Subproblems', detail: 'Same subproblem keys appear repeatedly across branches—ideal for caching results once.', formula: 'fib(3) needed by fib(4) and fib(5)', metric: 'Zero repeat' },
      { id: 'C2', short: 'C2 Base States', title: 'Seed Base Conditions', detail: 'Initialize smallest known states dp[0] = 0 and dp[1] = 1 before iterating upward.', formula: 'dp[0] = 0; dp[1] = 1;', metric: 'Base seed' },
      { id: 'C3', short: 'C3 Transition', title: 'Recurrence State Transition', detail: 'Compute each larger state cleanly from previously stored table answers in O(1).', formula: 'dp[i] = dp[i - 1] + dp[i - 2]', metric: 'O(1) lookup' },
      { id: 'C4', short: 'C4 Topological', title: 'Bottom-Up Table Order', detail: 'Solve smaller dependencies before larger indices so lookup dependencies are always ready.', formula: 'for (i = 2; i <= n; i++)', metric: 'Ordered fill' },
      { id: 'C5', short: 'C5 Space Opt', title: 'Rolling Two-Variable O(1) RAM', detail: 'Keeping just prev2 and prev1 cuts space from O(n) array to O(1) variables.', formula: 'curr = prev1 + prev2', metric: 'O(1) space' }
    ],
    formulaSteps: [
      { step: 1, range: '[0..1]', low: 0, high: 1, mid: 1, value: 1, remaining: 9, note: 'Seed base cells dp[0] = 0, dp[1] = 1' },
      { step: 2, range: '[0..5]', low: 0, high: 5, mid: 5, value: 5, remaining: 5, note: 'Fill intermediate cache dp[5] = dp[4]+dp[3] = 5' },
      { step: 3, range: '[0..8]', low: 0, high: 8, mid: 8, value: 21, remaining: 1, note: 'Return dp[8] = 21 with zero redundant calls' }
    ],
    complexityCurve: [
      { n: 4, baseline: 8, fast: 4 },
      { n: 8, baseline: 64, fast: 8 },
      { n: 12, baseline: 320, fast: 12 },
      { n: 16, baseline: 1200, fast: 16 },
      { n: 20, baseline: 5000, fast: 20 }
    ],
    decisionTree: {
      root: 'Check Memo Cache dp[i]',
      leftTop: 'cached',
      leftBottom: 'Return dp[i]',
      midTop: 'base <= 1',
      midBottom: 'Seed 0 or 1',
      rightTop: 'missing',
      rightBottom: 'dp[i-1] + dp[i-2]'
    },
    localEvaluation: {
      keywords: ['cache', 'memo', 'table', 'dp', 'overlap', 'subproblem', 'base', 'bottom'],
      referenceTrace: [
        { step: 1, low: 0, high: 1, mid: 1, value: 1, decision: 'discard_left', nextLow: 2, badgeNote: 'Seed dp[0]=0, dp[1]=1', note: 'Seed base values dp[0]=0, dp[1]=1' },
        { step: 2, low: 2, high: 7, mid: 5, value: 5, decision: 'discard_left', nextLow: 8, badgeNote: 'Fill memo [2..7]', note: 'Reuse cached dp[i-1]+dp[i-2] in O(1)' },
        { step: 3, low: 8, high: 8, mid: 8, value: 21, decision: 'found', badgeNote: 'Solved dp[8] = 21', note: 'Target dp[8]=21 solved in O(n)' }
      ],
      solutionText:
        'Dynamic Programming avoids exponential recomputation by seeding base states dp[0]=0 and dp[1]=1, then filling or memoizing dp[i] = dp[i-1] + dp[i-2] in linear O(n) time so each overlapping subproblem runs once.'
    },
    graphNarration: 'Concept Graph: Memoization collapses exponential O(2ⁿ) branching trees into a single linear O(n) table pass.'
  },
  {
    id: 'bst-traversal',
    name: 'BST & Trees',
    category: 'Trees',
    complexity: 'O(log n) avg',
    baselineComplexity: 'Unsorted O(n)',
    usesLiveBackendApi: false,
    shortTag: 'Sorted Keys · Target 30',
    target: 30,
    array: [5, 10, 15, 20, 25, 30, 35, 40],
    overviewSummary: 'Navigate left < root < right invariants cleanly to insert, search, or traverse sorted trees.',
    promptQuestion: 'Explain how a Binary Search Tree finds key 30 and why In-order traversal produces sorted keys [5..40].',
    placeholder: 'Compare target 30 vs root; branch left if smaller, right if larger...',
    formula: 'left.val < node.val < right.val',
    sampleLearner: '"Traverse all nodes in level order with a queue just to check if 30 exists…"',
    sampleHintTitle: 'Hint 1 (prune_subtree):',
    sampleHintBody: 'Since every right child exceeds the parent and left children are smaller, can you skip an entire subtree at each hop?',
    worstCaseLabel: 'Checks in Balanced BST (N=64)',
    worstBaselineSteps: '64 nodes',
    worstFastSteps: '6 hops',
    worstFastPercent: 12,
    checkpoints: [
      { id: 'C1', short: 'C1 Invariant', title: 'Left < Root < Right Property', detail: 'Every node left subtree contains strictly smaller keys; right subtree has strictly larger keys.', formula: 'max(left) < node.val < min(right)', metric: 'Ordering' },
      { id: 'C2', short: 'C2 Prune Search', title: 'Single-Branch Descent', detail: 'At each node, choose left OR right—never both—halving balanced trees per hop.', formula: 'if (target > node.val) node = node.right', metric: 'O(h) search' },
      { id: 'C3', short: 'C3 In-Order', title: 'In-Order Yields Sorted Output', detail: 'Visiting Left -> Root -> Right recursively emits BST keys in strictly ascending order.', formula: 'inorder(L); visit(N); inorder(R);', metric: 'Sorted stream' },
      { id: 'C4', short: 'C4 Leaf Insert', title: 'Insert at Null Frontier', detail: 'Walk down using key comparison until hitting a null child pointer and attach the new node.', formula: 'if (!curr.right) curr.right = Node(k)', metric: 'O(h) insert' },
      { id: 'C5', short: 'C5 Balance', title: 'Height Matters (O(log n))', detail: 'Balanced heights keep O(log n) speed; sorted degenerate chains degrade toward O(n).', formula: 'height ≈ log₂ N (balanced)', metric: 'Balanced tree' }
    ],
    formulaSteps: [
      { step: 1, range: '[0..7]', low: 0, high: 7, mid: 3, value: 20, remaining: 8, note: 'Root 20: 30 > 20 -> descend right subtree [4..7]' },
      { step: 2, range: '[4..7]', low: 4, high: 7, mid: 6, value: 35, remaining: 4, note: 'Node 35: 30 < 35 -> descend left subtree [4..5]' },
      { step: 3, range: '[5..5]', low: 5, high: 5, mid: 5, value: 30, remaining: 1, note: 'Match key 30 at index 5 after 3 tree hops' }
    ],
    complexityCurve: [
      { n: 4, baseline: 4, fast: 2 },
      { n: 8, baseline: 8, fast: 3 },
      { n: 16, baseline: 16, fast: 4 },
      { n: 32, baseline: 32, fast: 5 },
      { n: 64, baseline: 64, fast: 6 }
    ],
    decisionTree: {
      root: 'Compare key vs node.val',
      leftTop: 'key < node',
      leftBottom: 'Go node.left',
      midTop: 'key == node',
      midBottom: 'Found node',
      rightTop: 'key > node',
      rightBottom: 'Go node.right'
    },
    localEvaluation: {
      keywords: ['left', 'right', 'root', 'subtree', 'smaller', 'larger', 'inorder', 'balanced'],
      referenceTrace: [
        { step: 1, low: 0, high: 7, mid: 3, value: 20, decision: 'discard_left', nextLow: 4, badgeNote: '30 > 20 -> go right', note: 'Root 20 < 30 -> branch right' },
        { step: 2, low: 4, high: 7, mid: 6, value: 35, decision: 'discard_right', nextHigh: 5, badgeNote: '30 < 35 -> go left', note: 'Subtree 35 > 30 -> branch left' },
        { step: 3, low: 5, high: 5, mid: 5, value: 30, decision: 'found', badgeNote: 'Found key 30', note: 'Key 30 located in O(log n)' }
      ],
      solutionText:
        'A BST guarantees keys left of any node are smaller and keys right are larger. Comparing target 30 steers search down one branch per hop in O(log n) average time, while Left-Root-Right in-order traversal prints every key sorted.'
    },
    graphNarration: 'Concept Graph: Balanced BST search descends one branch per depth level in O(log n) time compared to scanning N nodes.'
  },
  {
    id: 'hash-lookup',
    name: 'Hash Maps & Sets',
    category: 'Hashing',
    complexity: 'O(1) Lookup',
    baselineComplexity: 'Array Scan O(n)',
    usesLiveBackendApi: false,
    shortTag: 'Buckets [0..7] · Key Match',
    target: 42,
    array: [11, 24, 42, 7, 19, 33, 52, 68],
    overviewSummary: 'Map keys directly to bucket offsets via hash(key) % size for instant O(1) membership lookups.',
    promptQuestion: 'Explain how a Hash Table finds key 42 in O(1) expected time and handles bucket collisions.',
    placeholder: 'Compute bucket = hash(key) % capacity, probe or chain collisions...',
    formula: 'bucketIndex = hash(key) % capacity',
    sampleLearner: '"Loop through all buckets from index 0 until it spots 42…"',
    sampleHintTitle: 'Hint 1 (direct_address):',
    sampleHintBody: 'Rather than scanning every bucket, how does hash(key) % capacity jump straight to key 42 in one arithmetic step?',
    worstCaseLabel: 'Avg Lookup Checks (N = 10,000)',
    worstBaselineSteps: '10,000 checks',
    worstFastSteps: '1.2 checks',
    worstFastPercent: 9,
    checkpoints: [
      { id: 'C1', short: 'C1 Hash Fn', title: 'Deterministic Hash Function', detail: 'Same key always computes the exact same integer hash deterministically.', formula: 'idx = hash(key) % M', metric: 'Direct jump' },
      { id: 'C2', short: 'C2 Collisions', title: 'Chaining or Open Addressing', detail: 'Two keys hashing to the same slot resolve cleanly via bucket lists or linear probing.', formula: 'buckets[idx].push([k, v])', metric: 'Safe resolve' },
      { id: 'C3', short: 'C3 Load Factor', title: 'Load Factor & Resizing', detail: 'When size / capacity passes ~0.75, double capacity and rehash keys to keep chains short.', formula: 'alpha = size / capacity <= 0.75', metric: 'Rehash guard' },
      { id: 'C4', short: 'C4 O(1) Read', title: 'Expected Constant-Time Get/Put', detail: 'With low load factor, average insert/lookup inspects ~1 entry regardless of N.', formula: 'Expected Time = O(1)', metric: 'Constant time' },
      { id: 'C5', short: 'C5 Two-Sum', title: 'Complement Lookup Pattern', detail: 'Check seen.has(target - num) in O(1) to replace O(n²) nested loops with O(n).', formula: 'seen.has(target - x)', metric: 'Interview classic' }
    ],
    formulaSteps: [
      { step: 1, range: 'Hash Key', low: 2, high: 2, mid: 2, value: 42, remaining: 8, note: 'Compute hash(42) % 8 -> lands directly on Bucket [2]' },
      { step: 2, range: 'Verify Bucket', low: 2, high: 2, mid: 2, value: 42, remaining: 1, note: 'Compare key in Bucket [2] (handles collision chain if any)' },
      { step: 3, range: 'O(1) Return', low: 2, high: 2, mid: 2, value: 42, remaining: 1, note: 'Value returned in constant O(1) time without scanning [0..7]' }
    ],
    complexityCurve: [
      { n: 4, baseline: 4, fast: 1 },
      { n: 8, baseline: 8, fast: 1 },
      { n: 16, baseline: 16, fast: 1 },
      { n: 32, baseline: 32, fast: 1 },
      { n: 64, baseline: 64, fast: 1 }
    ],
    decisionTree: {
      root: 'bucket = hash(key) % M',
      leftTop: 'empty slot',
      leftBottom: 'Key missing',
      midTop: 'key match',
      midBottom: 'Return O(1)',
      rightTop: 'collision',
      rightBottom: 'Probe / chain'
    },
    localEvaluation: {
      keywords: ['hash', 'bucket', 'modulo', 'collision', 'load', 'rehash', 'constant', 'direct'],
      referenceTrace: [
        { step: 1, low: 0, high: 7, mid: 2, value: 42, decision: 'discard_left', nextLow: 2, badgeNote: 'hash(42)%8 -> [2]', note: 'Compute bucket index hash(42) % 8 = 2' },
        { step: 2, low: 2, high: 2, mid: 2, value: 42, decision: 'found', badgeNote: 'O(1) bucket hit', note: 'Inspect bucket [2] in O(1) expected time' }
      ],
      solutionText:
        'Compute bucket = hash(key) % capacity to jump directly to slot 2 in O(1) expected time, resolving collisions via bucket chaining or probing and resizing when load factor exceeds ~0.75.'
    },
    graphNarration: 'Concept Graph: Hashing keeps lookup cost flat at O(1) expected checks while linear array scans grow proportionally to N.'
  },
  {
    id: 'sliding-window',
    name: 'Sliding Window',
    category: 'Arrays',
    complexity: 'O(n) Single Pass',
    baselineComplexity: 'Nested O(n²)',
    usesLiveBackendApi: false,
    shortTag: 'Window k=3 · [2..9]',
    target: 9,
    array: [2, 1, 5, 1, 3, 2, 9, 4],
    overviewSummary: 'Maintain an incremental left..right window across contiguous subarrays without nested loops.',
    promptQuestion: 'Explain how a Sliding Window of size k=3 finds the maximum contiguous sum across [2,1,5,1,3,2,9,4] in O(n).',
    placeholder: 'Maintain running sum, add incoming arr[right], subtract outgoing arr[left]...',
    formula: 'windowSum += arr[right] - arr[left++]',
    sampleLearner: '"Recalculate the sum of k elements from scratch inside an inner loop at every index…"',
    sampleHintTitle: 'Hint 1 (avoid_recompute):',
    sampleHintBody: 'Consecutive windows share k - 1 elements! Instead of re-summing k items, update using just one add and one subtract.',
    worstCaseLabel: 'Additions at k=16, N=64',
    worstBaselineSteps: '1,024 adds',
    worstFastSteps: '64 adds',
    worstFastPercent: 12,
    checkpoints: [
      { id: 'C1', short: 'C1 Two Ptrs', title: 'Left & Right Boundary Pointers', detail: 'Track an active contiguous window [left..right] sliding monotonically forward.', formula: 'window = nums[left..right]', metric: 'Monotonic' },
      { id: 'C2', short: 'C2 Add Right', title: 'Expand Right Frontier', detail: 'Include incoming nums[right] in the running sum/state in O(1).', formula: 'sum += nums[right]', metric: 'O(1) expand' },
      { id: 'C3', short: 'C3 Drop Left', title: 'Evict Outgoing Left Element', detail: 'Once size hits k (or violates constraint), subtract nums[left] and increment left.', formula: 'sum -= nums[left]; left++', metric: 'O(1) shrink' },
      { id: 'C4', short: 'C4 Best Answer', title: 'Update Optimal Aggregate', detail: 'Record maxSum = Math.max(maxSum, sum) cleanly after every valid window step.', formula: 'best = Math.max(best, sum)', metric: 'Live track' },
      { id: 'C5', short: 'C5 Complexity', title: 'Amortized Linear O(n)', detail: 'Each element enters and leaves the window at most once, capping total operations at 2N.', formula: 'Time O(n) · Space O(1)', metric: 'Single pass' }
    ],
    formulaSteps: [
      { step: 1, range: '[0..2]', low: 0, high: 2, mid: 1, value: 1, remaining: 8, note: 'Initial window [2,1,5] => sum = 8' },
      { step: 2, range: '[4..6]', low: 4, high: 6, mid: 5, value: 2, remaining: 3, note: 'Slide incrementally -> window [3,2,9] hits sum = 14' },
      { step: 3, range: '[5..7]', low: 5, high: 7, mid: 6, value: 9, remaining: 3, note: 'Final window [2,9,4] reaches max sum = 15 in O(n)' }
    ],
    complexityCurve: [
      { n: 4, baseline: 12, fast: 4 },
      { n: 8, baseline: 36, fast: 8 },
      { n: 16, baseline: 128, fast: 16 },
      { n: 32, baseline: 512, fast: 32 },
      { n: 64, baseline: 1024, fast: 64 }
    ],
    decisionTree: {
      root: 'Slide Window [left..right]',
      leftTop: 'size < k',
      leftBottom: 'Add arr[right]',
      midTop: 'size == k',
      midBottom: 'Update maxSum',
      rightTop: 'slide right',
      rightBottom: 'Sub arr[left++]'
    },
    localEvaluation: {
      keywords: ['window', 'left', 'right', 'sum', 'add', 'subtract', 'slide', 'linear'],
      referenceTrace: [
        { step: 1, low: 0, high: 2, mid: 1, value: 1, decision: 'discard_left', nextLow: 4, badgeNote: 'Window [0..2] sum=8', note: 'First k=3 window [0..2] sum = 8' },
        { step: 2, low: 4, high: 6, mid: 6, value: 9, decision: 'discard_left', nextLow: 5, badgeNote: 'Slide -> sum = 14', note: 'Add incoming, subtract outgoing -> sum 14' },
        { step: 3, low: 5, high: 7, mid: 6, value: 9, decision: 'found', badgeNote: 'Max sum 15 on [5..7]', note: 'Peak sum 15 on [5..7] in O(n)' }
      ],
      solutionText:
        'Compute the sum of the first k elements, then slide right one step at a time by adding arr[right] and subtracting arr[left++] in O(1) each, reducing nested O(n²) loops cleanly into O(n).'
    },
    graphNarration: 'Concept Graph: Sliding Window reuses overlapping sums incrementally for linear O(n) scaling instead of quadratic O(n·k) nested loops.'
  }
];

export const DEFAULT_CAMERA = {
  position: [0, 1.45, 7.35],
  target: [0, 0.35, -0.35]
};

export function getTopicById(id) {
  return TOPICS.find((t) => t.id === id) || TOPICS[0];
}

export function buildTopicSceneData(topic) {
  const arr = topic.array;
  const total = arr.length;
  const spacing = total <= 8 ? 1.38 : 1.28;
  const startX = -((total - 1) * spacing) / 2;

  const arrayNodes = arr.map((value, index) => {
    const distFromCenter = Math.abs(index - (total - 1) / 2);
    return {
      id: `${topic.id}-arr-${index}`,
      kind: 'array',
      index,
      value,
      matchesTargetValue: value === topic.target,
      position: [startX + index * spacing, -0.35, -distFromCenter * 0.14],
      cameraOffset: [0, 0.75, 4.1]
    };
  });

  const conceptNodes = topic.checkpoints.map((cp, idx) => {
    const xSpread = -4.2 + idx * 2.1;
    const archY = 2.0 + Math.sin((idx / Math.max(topic.checkpoints.length - 1, 1)) * Math.PI) * 0.42;
    return {
      id: cp.id,
      kind: 'concept',
      title: `${cp.id} · ${cp.short.replace(/^C\d\s+/, '')}`,
      summary: cp.detail,
      position: [xSpread, archY, -1.9],
      cameraOffset: [0, 0.25, 3.8]
    };
  });

  return { arrayNodes, conceptNodes };
}

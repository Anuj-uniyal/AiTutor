/**
 * Static 3D scene node definitions and camera framing presets.
 * Never stores or leaks expectedIndex or reference trace before run completion.
 */

export const CONCEPT_NODES = [
  {
    id: 'C1',
    kind: 'concept',
    key: 'sorted_required',
    title: 'C1 · Sorted Input',
    summary: 'Binary Search requires sorted order so comparing the midpoint reliably eliminates half the elements.',
    position: [-3.4, 2.25, -1.7],
    cameraOffset: [0, 0.35, 4.2]
  },
  {
    id: 'C2',
    kind: 'concept',
    key: 'mid_calculation',
    title: 'C2 · Midpoint Index',
    summary: 'Compute the middle index with floor((low + high) / 2) using 0-based bounds.',
    position: [-1.7, 2.55, -2.05],
    cameraOffset: [0, 0.35, 4.2]
  },
  {
    id: 'C3',
    kind: 'concept',
    key: 'discard_half',
    title: 'C3 · Discard Half',
    summary: 'Compare target against array[mid]: discard the side where the target cannot exist.',
    position: [0, 2.68, -2.2],
    cameraOffset: [0, 0.35, 4.2]
  },
  {
    id: 'C4',
    kind: 'concept',
    key: 'low_high_updates',
    title: 'C4 · Update Bounds',
    summary: 'Move low = mid + 1 when target > array[mid], or high = mid - 1 when target < array[mid].',
    position: [1.7, 2.55, -2.05],
    cameraOffset: [0, 0.35, 4.2]
  },
  {
    id: 'C5',
    kind: 'concept',
    key: 'termination',
    title: 'C5 · Termination',
    summary: 'Stop as soon as array[mid] === target or when the search window becomes invalid (low > high).',
    position: [3.4, 2.25, -1.7],
    cameraOffset: [0, 0.35, 4.2]
  }
];

export const DEFAULT_CAMERA = {
  position: [0, 2.25, 11.8],
  target: [0, 0.75, -0.3]
};

/**
 * Computes 3D coordinates along a gentle curved rail for each array element.
 * @param {number[]} array
 * @param {number} target
 */
export function buildArrayNodes(array, target) {
  const count = array.length;
  const center = (count - 1) / 2;
  return array.map((value, index) => {
    const offset = index - center;
    const x = offset * 1.06;
    const z = Math.abs(offset) * 0.08;
    return {
      id: `array-${index}`,
      kind: 'array',
      index,
      value,
      // Keyed strictly on target value, never on position
      matchesTargetValue: value === target,
      position: [x, 0.2, z],
      cameraOffset: [0, 0.85, 3.9]
    };
  });
}

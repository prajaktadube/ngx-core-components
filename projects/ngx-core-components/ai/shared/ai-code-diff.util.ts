export type DiffLineKind = 'equal' | 'added' | 'removed';

export interface DiffLine {
  kind: DiffLineKind;
  text: string;
  originalLine?: number;
  proposedLine?: number;
}

export interface DiffHunk {
  id: string;
  origStart: number;
  origEnd: number;
  propStart: number;
  propEnd: number;
  lines: DiffLine[];
  addedCount: number;
  removedCount: number;
}

/**
 * Computes a line-by-line diff between original and proposed code using LCS.
 * Falls back to a simple prefix/suffix diff when inputs exceed the DP safety cap.
 */
export function computeLineDiff(original: string, proposed: string): DiffLine[] {
  const a = original === '' ? [] : original.replace(/\r\n/g, '\n').split('\n');
  const b = proposed === '' ? [] : proposed.replace(/\r\n/g, '\n').split('\n');

  if (a.length === 0 && b.length === 0) return [];

  // Trim shared prefix and suffix for speed and minimal DP tables.
  let prefix = 0;
  while (prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) {
    prefix++;
  }
  let suffix = 0;
  while (
    suffix < a.length - prefix &&
    suffix < b.length - prefix &&
    a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
  ) {
    suffix++;
  }

  const midA = a.slice(prefix, a.length - suffix);
  const midB = b.slice(prefix, b.length - suffix);
  const result: DiffLine[] = [];

  for (let i = 0; i < prefix; i++) {
    result.push({ kind: 'equal', text: a[i], originalLine: i + 1, proposedLine: i + 1 });
  }

  if (midA.length * midB.length > 250_000) {
    midA.forEach((text, i) => result.push({ kind: 'removed', text, originalLine: prefix + i + 1 }));
    midB.forEach((text, j) => result.push({ kind: 'added', text, proposedLine: prefix + j + 1 }));
  } else if (midA.length > 0 || midB.length > 0) {
    const m = midA.length;
    const n = midB.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (midA[i] === midB[j]) {
          dp[i][j] = dp[i + 1][j + 1] + 1;
        } else {
          dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (midA[i] === midB[j]) {
        result.push({
          kind: 'equal',
          text: midA[i],
          originalLine: prefix + i + 1,
          proposedLine: prefix + j + 1,
        });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        result.push({ kind: 'removed', text: midA[i], originalLine: prefix + i + 1 });
        i++;
      } else {
        result.push({ kind: 'added', text: midB[j], proposedLine: prefix + j + 1 });
        j++;
      }
    }
    while (i < m) {
      result.push({ kind: 'removed', text: midA[i], originalLine: prefix + i + 1 });
      i++;
    }
    while (j < n) {
      result.push({ kind: 'added', text: midB[j], proposedLine: prefix + j + 1 });
      j++;
    }
  }

  for (let k = 0; k < suffix; k++) {
    const origIdx = a.length - suffix + k;
    const propIdx = b.length - suffix + k;
    result.push({
      kind: 'equal',
      text: a[origIdx],
      originalLine: origIdx + 1,
      proposedLine: propIdx + 1,
    });
  }

  return result;
}

/**
 * Groups contiguous changed diff lines into reviewable hunks with optional context lines.
 */
export function groupDiffHunks(diffLines: DiffLine[], context = 1): DiffHunk[] {
  const changeIndices: number[] = [];
  diffLines.forEach((line, idx) => {
    if (line.kind !== 'equal') changeIndices.push(idx);
  });
  if (changeIndices.length === 0) return [];

  const ranges: [number, number][] = [];
  for (const idx of changeIndices) {
    const start = Math.max(0, idx - context);
    const end = Math.min(diffLines.length - 1, idx + context);
    const prev = ranges[ranges.length - 1];
    if (prev && start <= prev[1] + 1) {
      prev[1] = Math.max(prev[1], end);
    } else {
      ranges.push([start, end]);
    }
  }

  return ranges.map(([start, end], idx) => {
    const lines = diffLines.slice(start, end + 1);
    const origNums = lines.map(l => l.originalLine).filter((n): n is number => n !== undefined);
    const propNums = lines.map(l => l.proposedLine).filter((n): n is number => n !== undefined);
    return {
      id: `hunk-${idx + 1}`,
      origStart: origNums[0] ?? 1,
      origEnd: origNums[origNums.length - 1] ?? 0,
      propStart: propNums[0] ?? 1,
      propEnd: propNums[propNums.length - 1] ?? 0,
      lines,
      addedCount: lines.filter(l => l.kind === 'added').length,
      removedCount: lines.filter(l => l.kind === 'removed').length,
    };
  });
}

/**
 * Reconstructs resulting code when individual hunks are accepted or rejected.
 * Unspecified hunks default to 'accept' when applying full suggestion, or caller passes explicit decisions.
 */
export function applyDiffHunks(
  diffLines: DiffLine[],
  hunks: DiffHunk[],
  decisions: Record<string, 'accept' | 'reject'>,
  defaultDecision: 'accept' | 'reject' = 'reject'
): string {
  const lineHunkMap = new Map<DiffLine, string>();
  for (const hunk of hunks) {
    for (const line of hunk.lines) {
      if (line.kind !== 'equal') {
        lineHunkMap.set(line, hunk.id);
      }
    }
  }

  const output: string[] = [];
  for (const line of diffLines) {
    if (line.kind === 'equal') {
      output.push(line.text);
      continue;
    }
    const hunkId = lineHunkMap.get(line);
    const decision = hunkId ? (decisions[hunkId] ?? defaultDecision) : defaultDecision;
    if (decision === 'accept') {
      if (line.kind === 'added') output.push(line.text);
    } else {
      if (line.kind === 'removed') output.push(line.text);
    }
  }
  return output.join('\n');
}

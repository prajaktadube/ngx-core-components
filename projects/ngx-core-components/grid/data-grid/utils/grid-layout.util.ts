export function computeRowDragTransform(
  index: number,
  draggingIdx: number | null,
  dragOverIdx: number | null,
  isGrouped: boolean,
  rowHeight = 49
): string {
  if (draggingIdx === null || dragOverIdx === null || draggingIdx === dragOverIdx || isGrouped) {
    return '';
  }
  if (draggingIdx < dragOverIdx) {
    if (index > draggingIdx && index <= dragOverIdx) return `translateY(-${rowHeight}px)`;
    if (index === draggingIdx) return `translateY(${(dragOverIdx - draggingIdx) * rowHeight}px)`;
  } else if (draggingIdx > dragOverIdx) {
    if (index >= dragOverIdx && index < draggingIdx) return `translateY(${rowHeight}px)`;
    if (index === draggingIdx) return `translateY(-${(draggingIdx - dragOverIdx) * rowHeight}px)`;
  }
  return '';
}

export function computeColumnRowSpan<T>(items: T[], rowIndex: number, getVal: (row: T) => unknown): number {
  const currentValue = getVal(items[rowIndex]);
  if (rowIndex > 0 && getVal(items[rowIndex - 1]) === currentValue) {
    return 0;
  }
  let span = 1;
  for (let i = rowIndex + 1; i < items.length; i++) {
    if (getVal(items[i]) === currentValue) {
      span++;
    } else {
      break;
    }
  }
  return span;
}

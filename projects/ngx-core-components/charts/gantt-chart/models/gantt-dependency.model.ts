export enum DependencyType {
  FinishToStart = 'FS',
  StartToStart = 'SS',
  FinishToFinish = 'FF',
  StartToFinish = 'SF',
}

export interface GanttDependency {
  fromId: string;
  toId: string;
  type: DependencyType;
  /** Lag (+) or lead (-) offset in working days for auto-scheduling. */
  lagDays?: number;
  color?: string | { default: string; active?: string };
  cssClass?: string;
}

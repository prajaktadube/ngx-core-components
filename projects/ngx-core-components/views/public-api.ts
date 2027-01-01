/*
 * Public API Surface — secondary entry point: ngx-core-components/views
 */

// Tree View — hierarchical/nested data with expand/collapse
export { TreeViewComponent } from './tree-view/tree-view.component';
export type { TreeNode, TreeNodeEvent } from './tree-view/tree-view.component';

// List View — flat data arrays with selection and custom templates
export { ListViewComponent } from './list-view/list-view.component';
export type {
  ListViewItemClickEvent,
  ListViewSelectionEvent,
  ListViewPageChangeEvent,
} from './list-view/list-view.component';

// Kanban Board — visual drag-and-drop workflow task board
export { KanbanComponent } from './kanban/kanban.component';
export { DEFAULT_AGENTIC_SDLC_COLUMNS, DEFAULT_WORK_ITEM_TYPES } from './kanban/models';
export type {
  KanbanCard,
  KanbanColumn,
  KanbanSwimlane,
  KanbanCardMoveEvent,
  KanbanMoveRejectedEvent,
  KanbanMoveRejectionReason,
  KanbanBulkActionEvent,
  KanbanBoardExportEvent,
  KanbanBoardConfig,
  KanbanWorkItemTypeConfig,
  KanbanCustomFieldSchema,
  KanbanPermissions,
  KanbanWorkflowRules,
  KanbanFeatureFlags,
  KanbanComment,
  KanbanAttachment,
  KanbanLink,
  KanbanSubtask,
  KanbanWorkItemType,
  KanbanStageKind,
  KanbanTestReport,
  KanbanApprovalGate,
  KanbanAgentActionType,
  KanbanAgentStatus,
  KanbanAgentLogEntry,
  KanbanAgentArtifact,
  KanbanAgentRunHistoryEntry,
  KanbanAgentRun,
  KanbanActivityEntry,
} from './kanban/models';

// Timeline Component — chronological events list vertical/horizontal
export {
  TimelineComponent,
  NgxTimelineMarkerTemplateDirective,
  NgxTimelineCardTemplateDirective,
} from './timeline/timeline.component';
export type { TimelineItem } from './timeline/timeline.component';

// Scheduler Component — Day/Week/Month appointment planner
export { SchedulerComponent, NgxSchedulerEventTemplateDirective } from './scheduler/scheduler.component';
export type {
  SchedulerEvent,
  SchedulerRecurrence,
  SchedulerSlotClickEvent,
  SchedulerEventChangeEvent,
  SchedulerResource,
  SchedulerSlotRangeSelectEvent,
} from './scheduler/models';

// Virtual List — high-performance windowed list for large datasets
export { VirtualListComponent } from './virtual-list/virtual-list.component';
export type { VirtualListItem, VirtualListItemClickEvent } from './virtual-list/virtual-list.component';

// Image Compare Slider
export { ImageCompareComponent } from './image-compare/image-compare.component';

// Key Value Details List
export { KeyValueListComponent } from './key-value-list/key-value-list.component';
export type { KeyValueItem } from './key-value-list/key-value-list.component';

// Org Chart
export { OrgChartComponent } from './org-chart/org-chart.component';
export type { OrgChartNode } from './org-chart/org-chart.component';

// JSON Viewer
export { JsonViewerComponent } from './json-viewer/json-viewer.component';

// Calendar View — interactive month calendar with event indicators
export { CalendarComponent } from './calendar/calendar.component';
export type { CalendarEvent, CalendarCell } from './calendar/calendar.component';

// PDF Viewer — zero-dep PDF preview, zoom, search, annotate, print
export { PdfViewerComponent } from './pdf-viewer/pdf-viewer.component';
export {
  inspectPdfBytes,
  searchDocumentPages,
  highlightTextParts,
  pointsToSvgPath,
  escapePrintHtml,
  sanitizePdfResourceUrl,
} from './pdf-viewer/pdf-viewer.util';
export type {
  PdfAnnotation,
  PdfAnnotationTool,
  PdfDocumentPage,
  PdfSearchMatch,
  PdfMetadata,
  TextHighlightPart,
} from './pdf-viewer/pdf-viewer.util';

// Flow Editor — interactive node-graph & AI agent pipeline builder
export { FlowEditorComponent } from './flow-editor/flow-editor.component';
export type {
  FlowNodeTemplateContext,
  FlowIconTemplateContext,
  FlowSchemaFormat,
} from './flow-editor/flow-editor.component';
export {
  FLOW_NODE_META,
  FLOW_NODE_WIDTH,
  FLOW_NODE_HEIGHT,
  FLOW_ACCENT_SWATCHES,
  snapToGrid,
  getPortCoords,
  getNearestPortPair,
  getOutputPorts,
  getNodeWidth,
  getNodeHeight,
  computeEdgePath,
  computeSmartOrthogonalPath,
  computeWaypointedEdgePath,
  computeEdgeMidpoint,
  computePointAlongEdge,
  computeAlignmentGuides,
  computeGraphBounds,
  collectGroupDescendants,
  expandAncestorGroups,
  applyEdgeCrossingBridges,
  findContainingGroup,
  fitGroupToChildren,
  findSpatialNeighbor,
  isRectInViewport,
  extractUpstreamVariables,
  wouldCreateCycle,
  canAddEdge,
  alignNodes,
  validateFlowGraph,
  buildExecutionPlan,
  autoLayoutFlow,
  swimlaneLayoutFlow,
  serializeFlowGraph,
  parseFlowGraph,
} from './flow-editor/flow-editor.util';
export {
  NgxFlowCanvasDirective,
  NgxFlowNodeDirective,
  NgxFlowPortDirective,
} from './flow-editor/flow-editor.directives';
export { BroadcastChannelCollabAdapter, WebSocketCollabAdapter } from './flow-editor/flow-editor.collab';
export type { FlowCollabMessage, NgxFlowCollabAdapter } from './flow-editor/flow-editor.collab';
export {
  exportFlowToSvg,
  exportToMermaid,
  importFromMermaid,
  exportToN8n,
  importFromN8n,
  exportToLangGraph,
  exportToBpmnXml,
} from './flow-editor/flow-editor.adapters';
export type {
  FlowNodeType,
  FlowNodeKind,
  FlowLayoutDirection,
  FlowEdgeStyle,
  FlowBackgroundPattern,
  FlowConnectorMode,
  FlowLayoutFn,
  FlowCanConnectFn,
  FlowHistoryEntry,
  FlowExecutionStatus,
  FlowAlignMode,
  FlowNode,
  FlowEdge,
  FlowGraph,
  FlowBounds,
  FlowValidationIssue,
  FlowExecutionStep,
  FlowExecuteResult,
  FlowExecuteHandler,
  FlowAlignmentGuide,
  FlowSwimlaneBand,
  FlowCollaborator,
  FlowComment,
  FlowUpstreamVar,
  FlowNodeMeta,
  FlowPaletteItem,
} from './flow-editor/flow-editor.util';
export {
  FLOW_GRAPH_SCHEMA_VERSION,
  redactFlowSecrets,
  redactErrorMessage,
  migrateFlowGraph,
  diffFlowGraphs,
  InMemoryFlowRevisionAdapter,
} from './flow-editor/flow-editor.lifecycle';
export type {
  FlowLifecycleStatus,
  VersionedFlowGraph,
  FlowGraphDiff,
  FlowRevisionRecord,
  FlowRevisionAdapter,
  FlowStepLog,
  FlowExecutionAdapter,
} from './flow-editor/flow-editor.lifecycle';

// Scheduler Recurrence Scopes, Conflicts & Timezone Helpers
export { applyRecurringEdit, detectSchedulerConflicts, toWallClockInZone } from './scheduler/scheduler-recurrence.util';
export type { SchedulerEditScope, SchedulerConflict } from './scheduler/scheduler-recurrence.util';

// Diff Viewer — zero-dep side-by-side & unified text/JSON diff viewer
export { DiffViewerComponent } from './diff-viewer/diff-viewer.component';
export {
  sortKeysDeep,
  canonicalizeJson,
  computeJsonChanges,
  computeWordDiff,
  computeDiff,
  buildUnifiedPatch,
} from './diff-viewer/diff-viewer.util';
export type {
  DiffMode,
  DiffLayout,
  DiffLineKind,
  DiffWordSpan,
  DiffSplitRow,
  DiffUnifiedRow,
  DiffStats,
  DiffJsonChange,
  DiffOptions,
  DiffResult,
} from './diff-viewer/diff-viewer.util';

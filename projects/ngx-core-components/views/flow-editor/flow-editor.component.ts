import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  TemplateRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FLOW_ACCENT_SWATCHES,
  FLOW_NODE_HEIGHT,
  FLOW_NODE_META,
  FLOW_NODE_WIDTH,
  alignNodes,
  applyEdgeCrossingBridges,
  autoLayoutFlow,
  buildExecutionPlan,
  canAddEdge,
  collectGroupDescendants,
  computeAlignmentGuides,
  computeEdgeMidpoint,
  computeEdgePath,
  computeGraphBounds,
  computePointAlongEdge,
  computeWaypointedEdgePath,
  expandAncestorGroups,
  extractUpstreamVariables,
  findContainingGroup,
  findSpatialNeighbor,
  fitGroupToChildren,
  getNearestPortPair,
  getNodeHeight,
  getNodeWidth,
  getOutputPorts,
  getPortCoords,
  isRectInViewport,
  parseFlowGraph,
  serializeFlowGraph,
  snapToGrid,
  swimlaneLayoutFlow,
  validateFlowGraph,
  wouldCreateCycle,
  type FlowAlignMode,
  type FlowAlignmentGuide,
  type FlowBackgroundPattern,
  type FlowCanConnectFn,
  type FlowCollaborator,
  type FlowComment,
  type FlowConnectorMode,
  type FlowEdge,
  type FlowEdgeStyle,
  type FlowExecuteHandler,
  type FlowExecuteResult,
  type FlowExecutionStatus,
  type FlowExecutionStep,
  type FlowGraph,
  type FlowHistoryEntry,
  type FlowLayoutDirection,
  type FlowLayoutFn,
  type FlowNode,
  type FlowNodeKind,
  type FlowNodeType,
  type FlowPaletteItem,
  type FlowSwimlaneBand,
} from './flow-editor.util';
import {
  exportFlowToSvg,
  exportToBpmnXml,
  exportToLangGraph,
  exportToMermaid,
  exportToN8n,
  importFromMermaid,
  importFromN8n,
} from './flow-editor.adapters';
import { FLOW_EDITOR_STYLES } from './flow-editor.styles';
import { redactErrorMessage, redactFlowSecrets } from './flow-editor.lifecycle';
import type { NgxFlowCollabAdapter } from './flow-editor.collab';

let nextFlowEditorId = 1;

export type FlowSchemaFormat = 'json' | 'mermaid' | 'n8n' | 'langgraph' | 'bpmn';

export interface FlowNodeTemplateContext {
  $implicit: FlowNode;
  selected: boolean;
  status: FlowExecutionStatus;
  accent: string;
}

export interface FlowIconTemplateContext {
  $implicit: string;
  iconClass?: string;
  label?: string;
  accent?: string;
}

interface ActiveGroupDrag {
  items: { id: string; el: HTMLElement; origX: number; origY: number; lastX: number; lastY: number }[];
  startClientX: number;
  startClientY: number;
  moved: boolean;
  edgeEls: {
    edge: FlowEdge;
    srcInGroup: boolean;
    tgtInGroup: boolean;
    hitEl: SVGPathElement | null;
    lineEl: SVGPathElement | null;
    labelEl: SVGTextElement | null;
    staticSrc?: FlowNode;
    staticTgt?: FlowNode;
  }[];
}

interface ActivePan {
  startClientX: number;
  startClientY: number;
  origPanX: number;
  origPanY: number;
  lastPanX: number;
  lastPanY: number;
  moved: boolean;
}

interface ActiveBoxSelect {
  startWorldX: number;
  startWorldY: number;
  lastWorldX: number;
  lastWorldY: number;
  rectEl: HTMLElement | null;
}

interface ActiveResize {
  id: string;
  el: HTMLElement;
  startClientX: number;
  startClientY: number;
  origW: number;
  origH: number;
  lastW: number;
  lastH: number;
  minW: number;
  minH: number;
}

interface ActiveRotate {
  id: string;
  el: HTMLElement;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  lastDeg: number;
}

interface ActiveWaypointDrag {
  edgeId: string;
  index: number;
  lastX: number;
  lastY: number;
}

interface ActiveMinimapDrag {
  rect: DOMRect;
}

@Component({
  selector: 'ngx-flow-editor',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template #iconHost let-icon let-iconClass="iconClass" let-label="label" let-accent="accent">
      @if (iconTemplate(); as itpl) {
        <ng-container *ngTemplateOutlet="itpl; context: { $implicit: icon, iconClass, label, accent }" />
      } @else if (iconClass) {
        <i [class]="iconClass" aria-hidden="true"></i>
      } @else {
        <span aria-hidden="true">{{ icon }}</span>
      }
    </ng-template>

    <div class="ngx-flow" [class.dark]="theme() === 'dark'" [style.height.px]="height()">
      <!-- Toolbar -->
      <div class="flow-toolbar" role="toolbar" aria-label="Workflow editor toolbar">
        <div class="tb-group">
          <button
            type="button"
            class="tb-btn"
            [class.active]="paletteOpen()"
            (click)="paletteOpen.set(!paletteOpen())"
            title="Toggle node palette"
          >
            ☰ <span class="tb-text">Palette</span>
          </button>
          @if (!readonly()) {
            @if (effectivePaletteItems(); as items) {
              @for (item of items.slice(0, 6); track item.id) {
                <button type="button" class="tb-btn" (click)="addPaletteItem(item)" [title]="'Add ' + item.label">
                  <ng-container
                    *ngTemplateOutlet="
                      iconHost;
                      context: {
                        $implicit: item.icon,
                        iconClass: item.iconClass,
                        label: item.label,
                        accent: item.accent,
                      }
                    "
                  />
                  <span class="tb-text">{{ item.label }}</span>
                </button>
              }
            }
          } @else {
            <span class="tb-label">Read-only</span>
          }
        </div>
        <div class="tb-group">
          <div class="tb-seg" role="group" aria-label="Pointer tool">
            <button
              type="button"
              class="tb-btn"
              [class.active]="toolMode() === 'pan'"
              [attr.aria-pressed]="toolMode() === 'pan'"
              (click)="toolMode.set('pan')"
              title="Pan canvas (or hold Space)"
            >
              ✋
            </button>
            <button
              type="button"
              class="tb-btn"
              [class.active]="toolMode() === 'select'"
              [attr.aria-pressed]="toolMode() === 'select'"
              (click)="toolMode.set('select')"
              title="Box-select nodes (or Shift+drag)"
            >
              ⬚
            </button>
          </div>
          <button
            type="button"
            class="tb-btn run-btn"
            [class.running]="isRunning()"
            (click)="isRunning() ? stopSimulation() : runSimulation()"
            [disabled]="nodes().length === 0"
            [title]="isRunning() ? 'Stop execution' : 'Run workflow'"
          >
            {{ isRunning() ? '■ Stop' : '▶ Run' }}
          </button>
          @if (pausedAtNodeId()) {
            <button type="button" class="tb-btn active" (click)="continueSimulation()" title="Continue from breakpoint">
              ⏭ Continue
            </button>
          }
          <button type="button" class="tb-btn" (click)="toggleLayoutDirection()" title="Switch LR / TB direction">
            {{ direction() === 'LR' ? '→ LR' : '↓ TB' }}
          </button>
          <button type="button" class="tb-btn" (click)="autoLayout()" title="Auto-arrange nodes">⊞</button>
          <button type="button" class="tb-btn" (click)="applySwimlanes()" title="Organize into swimlanes">
            ▤ Lanes
          </button>
          <button type="button" class="tb-btn" (click)="toggleEdgeStyle()" title="Cycle edge style">
            {{ edgeStyleLabel() }}
          </button>
          <button
            type="button"
            class="tb-btn"
            [class.active]="animateEdges()"
            [attr.aria-pressed]="animateEdges()"
            (click)="animateEdges.set(!animateEdges())"
            title="Animate edge flow"
          >
            ⋯
          </button>
          <button
            type="button"
            class="tb-btn"
            [class.active]="snapEnabled()"
            [attr.aria-pressed]="snapEnabled()"
            (click)="snapEnabled.set(!snapEnabled())"
            title="Snap to grid"
          >
            #
          </button>
          <button
            type="button"
            class="tb-btn"
            (click)="cycleBackground()"
            title="Cycle canvas background (dots / lines / cross / none)"
          >
            ⊞ {{ activeBg() }}
          </button>
          <button
            type="button"
            class="tb-btn"
            [class.active]="activeConnectorMode() === 'auto'"
            (click)="toggleConnectorMode()"
            title="Toggle AUTO nearest-side connector routing"
          >
            {{ activeConnectorMode() === 'auto' ? '✦ Auto' : '→ Side' }}
          </button>
          @if (!readonly()) {
            <button type="button" class="tb-btn" [disabled]="!canUndo()" (click)="undo()" title="Undo (Ctrl+Z)">
              ↶
            </button>
            <button type="button" class="tb-btn" [disabled]="!canRedo()" (click)="redo()" title="Redo (Ctrl+Y)">
              ↷
            </button>
            <button
              type="button"
              class="tb-btn"
              [class.active]="historyOpen()"
              (click)="historyOpen.set(!historyOpen())"
              title="Toggle undo/redo history"
            >
              ⏱ {{ history().length }}
            </button>
          }
          <button type="button" class="tb-btn" (click)="adjustZoom(-0.15)" aria-label="Zoom out">−</button>
          <span class="zoom-readout">{{ Math.round(zoom() * 100) }}%</span>
          <button type="button" class="tb-btn" (click)="adjustZoom(0.15)" aria-label="Zoom in">+</button>
          <button type="button" class="tb-btn" (click)="fitView()" title="Fit graph">Fit</button>
          <input
            type="search"
            class="tb-search"
            [value]="searchQuery()"
            (input)="onSearchInput($event)"
            (keydown.enter)="jumpToSearchMatch()"
            placeholder="Find node..."
            aria-label="Find node"
          />
          <button type="button" class="tb-btn" (click)="openSchemaModal()" title="Import / Export Schemas">
            ⇄ Schema
          </button>
          <button type="button" class="tb-btn" (click)="downloadSvg()" title="Export SVG diagram">SVG</button>
          <button type="button" class="tb-btn" (click)="downloadPng()" title="Export PNG image">PNG</button>
          @if (!readonly()) {
            <button
              type="button"
              class="tb-btn danger"
              [disabled]="nodes().length === 0"
              (click)="clearCanvas()"
              title="Clear canvas"
            >
              Clear
            </button>
          }
        </div>
      </div>

      <!-- Workspace -->
      <div class="flow-body">
        <!-- Draggable Node Palette Sidebar -->
        @if (paletteOpen()) {
          <aside class="flow-palette" aria-label="Node palette">
            <input
              type="search"
              class="insp-input"
              [value]="paletteSearch()"
              (input)="onPaletteSearch($event)"
              placeholder="Filter..."
              aria-label="Filter palette items"
            />
            <div class="pal-cat">Nodes</div>
            @for (item of filteredPaletteItems(); track item.id) {
              <button
                type="button"
                class="pal-item"
                [style.border-left-color]="item.accent"
                [draggable]="!readonly()"
                (dragstart)="onPaletteItemDragStart($event, item)"
                (click)="addPaletteItem(item)"
              >
                <span class="pal-icon">
                  <ng-container
                    *ngTemplateOutlet="
                      iconHost;
                      context: {
                        $implicit: item.icon,
                        iconClass: item.iconClass,
                        label: item.label,
                        accent: item.accent,
                      }
                    "
                  />
                </span>
                <span>{{ item.label }}</span>
              </button>
            }
            <div class="pal-cat">Canvas</div>
            <button
              type="button"
              class="pal-item"
              style="border-left-color: #6366f1"
              [draggable]="!readonly()"
              (dragstart)="onPaletteDragStart($event, 'group', 'action')"
              (click)="addKind('group')"
            >
              ▭ Group Frame
            </button>
            <button
              type="button"
              class="pal-item"
              style="border-left-color: #eab308"
              [draggable]="!readonly()"
              (dragstart)="onPaletteDragStart($event, 'note', 'action')"
              (click)="addKind('note')"
            >
              📝 Sticky Note
            </button>
          </aside>
        }

        <div
          #viewport
          class="flow-viewport"
          [class.snap-grid]="snapEnabled()"
          [class.bg-dots]="activeBg() === 'dots'"
          [class.bg-lines]="activeBg() === 'lines'"
          [class.bg-cross]="activeBg() === 'cross'"
          [class.bg-none]="activeBg() === 'none'"
          [class.is-panning]="isPanning()"
          [class.is-selecting]="toolMode() === 'select' && !spaceHeld()"
          [class.is-connecting]="connectingFrom() !== null || reconnectingEdge() !== null"
          [class.dir-tb]="direction() === 'TB'"
          tabindex="0"
          aria-label="Workflow node canvas"
          [style.background-size]="gridSizePx()"
          [style.background-position]="gridPositionPx()"
          (pointerdown)="onViewportPointerDown($event)"
          (dblclick)="onViewportDblClick($event)"
          (dragover)="onCanvasDragOver($event)"
          (drop)="onCanvasDrop($event)"
          (wheel)="onWheel($event)"
          (keydown)="onCanvasKeydown($event)"
          (keyup)="onCanvasKeyup($event)"
        >
          <span class="sr-only" aria-live="polite" aria-atomic="true">{{ liveAnnouncement() }}</span>
          <div
            #world
            class="flow-world"
            [style.transform]="'translate3d(' + panX() + 'px, ' + panY() + 'px, 0) scale(' + zoom() + ')'"
          >
            <!-- Swimlane Bands -->
            @for (lane of swimlanes(); track lane.name) {
              <div
                class="flow-lane"
                [style.left.px]="lane.x"
                [style.top.px]="lane.y"
                [style.width.px]="lane.width"
                [style.height.px]="lane.height"
              >
                <span class="lane-title">{{ lane.name }}</span>
              </div>
            }

            <!-- SVG Edges -->
            <svg #edgeSvg class="flow-edges" aria-hidden="true">
              <defs>
                <marker
                  [attr.id]="arrowMarkerId"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
                </marker>
                <marker
                  [attr.id]="arrowActiveMarkerId"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#4f46e5" />
                </marker>
              </defs>
              @for (edge of renderedEdges(); track edge.id) {
                <g
                  class="edge-group"
                  [class.selected]="selectedEdgeId() === edge.id"
                  [class.animated]="animateEdges() || isEdgeActive(edge)"
                  [class.run-active]="isEdgeActive(edge)"
                  [attr.data-edge-id]="edge.id"
                >
                  <path
                    class="edge-hit"
                    [attr.data-edge-hit]="edge.id"
                    [attr.d]="edge.path"
                    (click)="selectEdge(edge.id, $event)"
                    (dblclick)="startInlineEdgeEdit(edge, $event)"
                  />
                  <path
                    class="edge-line"
                    [attr.data-edge-line]="edge.id"
                    [attr.d]="edge.path"
                    [attr.marker-end]="
                      selectedEdgeId() === edge.id || isEdgeActive(edge)
                        ? 'url(#' + arrowActiveMarkerId + ')'
                        : 'url(#' + arrowMarkerId + ')'
                    "
                  />
                  @if (edge.startLabel) {
                    <text
                      class="edge-end-label"
                      [attr.x]="edge.startPt.x"
                      [attr.y]="edge.startPt.y - 6"
                      text-anchor="middle"
                    >
                      {{ edge.startLabel }}
                    </text>
                  }
                  @if (edge.endLabel) {
                    <text
                      class="edge-end-label"
                      [attr.x]="edge.endPt.x"
                      [attr.y]="edge.endPt.y - 6"
                      text-anchor="middle"
                    >
                      {{ edge.endLabel }}
                    </text>
                  }
                  @if (edge.displayLabel) {
                    <text
                      class="edge-label"
                      [attr.data-edge-label]="edge.id"
                      [attr.x]="edge.mid.x"
                      [attr.y]="edge.mid.y - 6"
                      text-anchor="middle"
                      (dblclick)="startInlineEdgeEdit(edge, $event)"
                    >
                      {{ edge.displayLabel }}
                    </text>
                  }
                  @if (!readonly()) {
                    <g class="edge-hover-edit" (click)="startInlineEdgeEdit(edge, $event)">
                      <circle [attr.cx]="edge.mid.x" [attr.cy]="edge.mid.y + 12" r="8" fill="#4f46e5" />
                      <text
                        [attr.x]="edge.mid.x"
                        [attr.y]="edge.mid.y + 15"
                        font-size="9"
                        fill="#fff"
                        text-anchor="middle"
                      >
                        ✎
                      </text>
                    </g>
                  }
                  @if (selectedEdgeId() === edge.id && !readonly()) {
                    <circle
                      class="edge-add-wp"
                      [attr.cx]="edge.mid.x"
                      [attr.cy]="edge.mid.y"
                      r="5"
                      (pointerdown)="addWaypointAtMidpoint(edge, $event)"
                    >
                      <title>Click to add bend waypoint</title>
                    </circle>
                    <circle
                      class="edge-reconnect"
                      [attr.cx]="edge.to.x"
                      [attr.cy]="edge.to.y"
                      r="6"
                      (pointerdown)="startReconnectEdge(edge, $event)"
                    >
                      <title>Drag to reconnect edge</title>
                    </circle>
                  }
                  @for (wp of edge.waypoints || []; track $index; let wi = $index) {
                    <circle
                      class="edge-waypoint"
                      [attr.cx]="wp.x"
                      [attr.cy]="wp.y"
                      r="5"
                      (pointerdown)="startDragWaypoint(edge.id, wi, wp, $event)"
                      (dblclick)="removeWaypoint(edge.id, wi, $event)"
                    >
                      <title>Drag waypoint (double-click to delete)</title>
                    </circle>
                  }
                </g>
              }
              <path #previewPath class="edge-preview" d="" />
            </svg>

            <!-- Inline Edge Label Editor -->
            @if (editingEdge(); as ed) {
              <input
                type="text"
                class="inline-edge-edit"
                [style.left.px]="ed.x"
                [style.top.px]="ed.y"
                [value]="ed.value"
                aria-label="Edit edge label"
                (input)="onInlineEdgeInput($event)"
                (keydown.enter)="commitInlineEdgeEdit()"
                (keydown.escape)="editingEdge.set(null)"
                (blur)="commitInlineEdgeEdit()"
                (pointerdown)="$event.stopPropagation()"
              />
            }

            <!-- Smart Alignment Guides -->
            @for (guide of alignmentGuides(); track guide.axis + ':' + guide.pos) {
              <div
                class="guide-line"
                [class.guide-x]="guide.axis === 'x'"
                [class.guide-y]="guide.axis === 'y'"
                [style.left.px]="guide.axis === 'x' ? guide.pos : null"
                [style.top.px]="guide.axis === 'y' ? guide.pos : null"
              ></div>
            }

            <!-- Rubber-band box select -->
            <div #selectBox class="select-box" hidden></div>

            <!-- Virtualized HTML Nodes (GPU-composited via translate3d) -->
            @for (node of visibleNodes(); track node.id) {
              <div
                class="flow-node"
                [class.kind-group]="node.kind === 'group'"
                [class.kind-note]="node.kind === 'note'"
                [class.is-locked]="!!node.locked"
                [class.selected]="selectedNodeIds().has(node.id)"
                [class.search-hit]="isSearchMatch(node)"
                [class.run-running]="execStatus(node.id) === 'running'"
                [class.run-paused]="execStatus(node.id) === 'paused'"
                [class.run-success]="execStatus(node.id) === 'success'"
                [class.run-error]="execStatus(node.id) === 'error'"
                [class.run-skipped]="execStatus(node.id) === 'skipped'"
                [attr.data-node-id]="node.id"
                [style.transform]="nodeTransform(node)"
                [style.width.px]="nodeWidthOf(node)"
                [style.height.px]="nodeHeightOf(node)"
                [style.border-left-color]="
                  node.kind === 'group' ? '#6366f1' : node.kind === 'note' ? '#eab308' : nodeAccent(node)
                "
                role="button"
                tabindex="0"
                [attr.aria-label]="node.label + ' (' + (node.kind || meta(node.type).label) + ')'"
                (pointerdown)="startDragNode(node, $event)"
                (click)="selectNode(node.id, $event)"
                (keydown.enter)="selectNode(node.id, $event)"
              >
                @if (node.kind !== 'group' && node.kind !== 'note') {
                  <button
                    type="button"
                    class="flow-port port-in"
                    [class.connecting]="
                      (connectingFrom() !== null && connectingFrom()!.nodeId !== node.id) ||
                      (reconnectingEdge() !== null && reconnectingEdge()!.sourceId !== node.id)
                    "
                    [attr.data-port-in]="node.id"
                    title="Drop or click to connect input"
                    aria-label="Input port"
                    (pointerup)="completeConnection(node.id, $event)"
                    (click)="completeConnection(node.id, $event)"
                  ></button>
                }

                <div class="badge-strip">
                  @if (node.breakpoint) {
                    <span class="bp-dot" title="Breakpoint enabled">●</span>
                  }
                  @if (node.locked) {
                    <span class="lock-dot" title="Locked node">🔒</span>
                  }
                  @if (commentCount(node.id) > 0) {
                    <button
                      type="button"
                      class="comment-dot"
                      (click)="openNodeComments(node.id, $event)"
                      title="View comments"
                    >
                      {{ commentCount(node.id) }}
                    </button>
                  }
                  @if (execStatus(node.id) !== 'idle') {
                    <span class="exec-badge" [attr.data-status]="execStatus(node.id)">
                      {{ execIcon(execStatus(node.id)) }}
                    </span>
                  } @else if (hasIssue(node.id)) {
                    <span class="issue-dot" title="Validation warning">!</span>
                  }
                </div>

                @if (node.kind === 'group') {
                  <div class="group-head">
                    <span class="node-title">{{ node.label }}</span>
                    <div class="insp-head-actions">
                      <button
                        type="button"
                        class="mini-toggle"
                        (click)="fitGroup(node, $event)"
                        title="Fit group to children"
                      >
                        Fit
                      </button>
                      <button type="button" class="mini-toggle" (click)="toggleGroupCollapse(node, $event)">
                        {{ node.collapsed ? 'Expand' : 'Collapse' }}
                      </button>
                    </div>
                  </div>
                } @else if (node.kind === 'note') {
                  <div class="node-title">📝 {{ node.label }}</div>
                  @if (node.description) {
                    <div class="node-desc">{{ node.description }}</div>
                  }
                } @else {
                  @if (nodeTemplate(); as tpl) {
                    <ng-container
                      *ngTemplateOutlet="
                        tpl;
                        context: {
                          $implicit: node,
                          selected: selectedNodeIds().has(node.id),
                          status: execStatus(node.id),
                          accent: nodeAccent(node),
                        }
                      "
                    />
                  } @else {
                    <div class="node-header" [style.color]="nodeAccent(node)">
                      <ng-container
                        *ngTemplateOutlet="
                          iconHost;
                          context: {
                            $implicit: node.icon || meta(node.type).icon,
                            iconClass: node.iconClass,
                            label: node.label,
                            accent: nodeAccent(node),
                          }
                        "
                      />
                      <span class="node-type">{{ meta(node.type).label }}</span>
                    </div>
                    <div class="node-title">{{ node.label }}</div>
                    @if (node.description) {
                      <div class="node-desc">{{ node.description }}</div>
                    }
                  }
                }

                @if (
                  !readonly() &&
                  !node.locked &&
                  (selectedNodeIds().has(node.id) || node.kind === 'group' || node.kind === 'note')
                ) {
                  <div
                    class="node-resize-handle"
                    title="Drag to resize"
                    (pointerdown)="startResizeNode(node, $event)"
                  ></div>
                }
                @if (!readonly() && !node.locked && selectedNodeIds().has(node.id) && node.kind !== 'group') {
                  <button
                    type="button"
                    class="node-rotate-handle"
                    title="Drag to rotate (Shift snaps 15°, double-click resets)"
                    aria-label="Rotate node"
                    (pointerdown)="startRotateNode(node, $event)"
                    (dblclick)="resetNodeRotation(node.id, $event)"
                  >
                    ↻
                  </button>
                }
                @for (port of portsFor(node); track port; let idx = $index; let count = $count) {
                  <button
                    type="button"
                    class="flow-port port-out"
                    [class.active]="connectingFrom()?.nodeId === node.id && connectingFrom()?.port === port"
                    [style.top]="direction() === 'LR' ? portOffsetPct(idx, count) : null"
                    [style.left]="direction() === 'TB' ? portOffsetPct(idx, count) : null"
                    [title]="count > 1 ? 'Output branch: ' + port : 'Drag or click to wire output'"
                    [attr.aria-label]="count > 1 ? 'Output port ' + port : 'Output port'"
                    (pointerdown)="startWireDrag(node.id, port, $event)"
                    (click)="startConnection(node.id, $event, port)"
                  >
                    @if (count > 1) {
                      <span class="port-tag">{{ port }}</span>
                    }
                  </button>
                }
              </div>
            }

            <!-- Live Multiplayer Collaborator Cursors -->
            @for (c of mergedCollaborators(); track c.id) {
              <div
                class="remote-cursor"
                [style.transform]="'translate3d(' + c.x + 'px, ' + c.y + 'px, 0)'"
                aria-hidden="true"
              >
                <span [style.color]="c.color">➤</span>
                <span class="cursor-tag" [style.background]="c.color">{{ c.name }}</span>
              </div>
            }
          </div>

          <!-- Multi-Select Align Bar -->
          @if (selectedNodeIds().size >= 2 && !readonly()) {
            <div class="align-bar" role="toolbar" aria-label="Selection alignment tools">
              <span class="align-count">{{ selectedNodeIds().size }} selected</span>
              <button type="button" class="tb-btn" (click)="alignSelected('left')" title="Align left">⫷</button>
              <button type="button" class="tb-btn" (click)="alignSelected('top')" title="Align top">⊤</button>
              <button type="button" class="tb-btn" (click)="alignSelected('center-x')" title="Align X center">⫿</button>
              <button type="button" class="tb-btn" (click)="alignSelected('center-y')" title="Align Y center">⊟</button>
              @if (selectedNodeIds().size >= 3) {
                <button type="button" class="tb-btn" (click)="alignSelected('distribute-h')" title="Distribute H">
                  ↔
                </button>
                <button type="button" class="tb-btn" (click)="alignSelected('distribute-v')" title="Distribute V">
                  ↕
                </button>
              }
              <button type="button" class="tb-btn" (click)="duplicateSelectedNode()">Copy</button>
              <button type="button" class="tb-btn danger" (click)="deleteSelectedNode()">Del</button>
            </div>
          }

          <!-- History Drawer -->
          @if (historyOpen()) {
            <div class="history-popover" role="region" aria-label="Undo and redo history">
              <div class="insp-head">
                <strong>History ({{ history().length }})</strong>
                <button type="button" class="tb-btn" (click)="historyOpen.set(false)">✕</button>
              </div>
              @if (history().length === 0 && future().length === 0) {
                <span class="insp-coords">No snapshots yet.</span>
              }
              @for (entry of historyReversed(); track $index) {
                <button type="button" class="hist-row" (click)="restoreHistoryIndex(history().length - 1 - $index)">
                  <span>↶ {{ entry.label }}</span>
                </button>
              }
              @for (entry of future(); track $index) {
                <button type="button" class="hist-row is-future" (click)="redo()">
                  <span>↷ {{ entry.label }}</span>
                </button>
              }
            </div>
          }

          <!-- Status / Validation / Virtualization HUD -->
          <div class="flow-hud-left">
            <span class="hud-pill">
              @if (isVirtualized()) {
                {{ visibleNodes().length }}/{{ nodes().length }} nodes
              } @else {
                {{ nodes().length }} nodes
              }
              · {{ edges().length }} edges
            </span>
            @if (draftSavedAt()) {
              <span class="hud-pill">Saved {{ draftSavedAt() }}</span>
            }
            @if (hasSavedDraft()) {
              <button
                type="button"
                class="issue-pill"
                (click)="restoreDraft()"
                title="Restore saved localStorage draft"
              >
                ↺ Restore draft
              </button>
            }
            @if (validationIssues().length > 0) {
              <button
                type="button"
                class="issue-pill"
                [class.is-error]="hasCycleIssue()"
                (click)="showIssues.set(!showIssues())"
              >
                ⚠ {{ validationIssues().length }}
              </button>
            }
            @if (connectingFrom() || reconnectingEdge()) {
              <span class="connect-hint">Drop/click input port (Esc cancels)</span>
            } @else if (notice()) {
              <span class="notice-pill">{{ notice() }}</span>
            }
          </div>

          @if (showIssues() && validationIssues().length > 0) {
            <div class="issues-popover" role="region" aria-label="Graph validation issues">
              <div class="insp-head">
                <strong>Validation</strong>
                <button type="button" class="tb-btn" (click)="showIssues.set(false)">✕</button>
              </div>
              @for (issue of validationIssues(); track issue.message) {
                <button type="button" class="issue-row" (click)="focusIssue(issue.nodeId)">
                  <span [class.err-txt]="issue.severity === 'error'">{{ issue.severity === 'error' ? '✕' : '⚠' }}</span>
                  <span>{{ issue.message }}</span>
                </button>
              }
            </div>
          }

          <!-- Interactive Minimap -->
          @if (showMinimap() && nodes().length > 0) {
            <div
              class="flow-minimap"
              role="img"
              aria-label="Graph overview minimap — click to pan"
              (pointerdown)="onMinimapPointerDown($event)"
            >
              <svg [attr.viewBox]="minimapViewBox()">
                @for (edge of allMinimapEdges(); track edge.id) {
                  <path class="mm-edge" [attr.d]="edge.path" />
                }
                @for (n of nodes(); track n.id) {
                  <rect
                    [attr.x]="n.x"
                    [attr.y]="n.y"
                    [attr.width]="nodeWidthOf(n)"
                    [attr.height]="nodeHeightOf(n)"
                    rx="10"
                    [attr.fill]="selectedNodeIds().has(n.id) ? '#4f46e5' : nodeAccent(n)"
                    opacity="0.82"
                  />
                }
                @if (minimapViewportRect(); as vr) {
                  <rect
                    class="mm-viewport"
                    [attr.x]="vr.x"
                    [attr.y]="vr.y"
                    [attr.width]="vr.w"
                    [attr.height]="vr.h"
                    rx="6"
                  />
                }
              </svg>
            </div>
          }
        </div>

        <!-- Inspector Drawer -->
        @if (selectedNode(); as node) {
          <aside class="flow-inspector" aria-label="Node inspector">
            <div class="insp-head">
              <strong>{{ node.kind === 'group' ? 'Group' : node.kind === 'note' ? 'Note' : 'Node Inspector' }}</strong>
              @if (!readonly()) {
                <div class="insp-head-actions">
                  <button type="button" class="tb-btn" (click)="duplicateSelectedNode()">Copy</button>
                  <button type="button" class="tb-btn danger" (click)="deleteSelectedNode()">Del</button>
                </div>
              }
            </div>
            <div class="insp-tabs">
              <button
                type="button"
                class="tb-btn"
                [class.active]="inspectorTab() === 'props'"
                (click)="inspectorTab.set('props')"
              >
                Props
              </button>
              <button
                type="button"
                class="tb-btn"
                [class.active]="inspectorTab() === 'comments'"
                (click)="inspectorTab.set('comments')"
              >
                Comments ({{ commentCount(node.id) }})
              </button>
            </div>

            @if (inspectorTab() === 'props') {
              @if (node.kind !== 'group' && node.kind !== 'note') {
                <label class="insp-field">
                  <span>Type</span>
                  <select
                    class="insp-input"
                    [disabled]="readonly()"
                    [value]="node.type"
                    (change)="onNodeTypeChange(node.id, $event)"
                  >
                    @for (t of nodeTypes; track t) {
                      <option [value]="t">{{ meta(t).label }}</option>
                    }
                  </select>
                </label>
              }
              <label class="insp-field">
                <span>Label</span>
                <input
                  type="text"
                  class="insp-input"
                  [disabled]="readonly()"
                  [value]="node.label"
                  (input)="onNodeLabelInput(node.id, $event)"
                />
              </label>
              <label class="insp-field">
                <span>{{ node.kind === 'note' ? 'Note Body' : 'Description' }}</span>
                <input
                  type="text"
                  class="insp-input"
                  [disabled]="readonly()"
                  [value]="node.description || ''"
                  (input)="onNodeDescInput(node.id, $event)"
                />
              </label>
              @if (node.kind !== 'group' && node.kind !== 'note') {
                <label class="insp-field">
                  <span>Swimlane</span>
                  <input
                    type="text"
                    class="insp-input"
                    [disabled]="readonly()"
                    [value]="node.swimlane || ''"
                    (input)="onNodeSwimlaneInput(node.id, $event)"
                    placeholder="e.g. AI / Ops / Legal"
                  />
                </label>
                <div class="insp-head-actions">
                  <label class="insp-check">
                    <input
                      type="checkbox"
                      [disabled]="readonly()"
                      [checked]="!!node.breakpoint"
                      (change)="updateNode(node.id, { breakpoint: !node.breakpoint })"
                    />
                    Breakpoint
                  </label>
                  <label class="insp-check">
                    <input
                      type="checkbox"
                      [disabled]="readonly()"
                      [checked]="!!node.locked"
                      (change)="updateNode(node.id, { locked: !node.locked })"
                    />
                    Lock
                  </label>
                </div>
                <div class="insp-field">
                  <span>Accent Color</span>
                  <div class="swatch-row">
                    @for (c of accentSwatches; track c) {
                      <button
                        type="button"
                        class="swatch-btn"
                        [class.active]="nodeAccent(node) === c"
                        [disabled]="readonly()"
                        [style.background]="c"
                        (click)="updateNode(node.id, { color: c })"
                        [attr.aria-label]="'Color ' + c"
                      ></button>
                    }
                  </div>
                </div>
                <label class="insp-field">
                  <span>Output Ports</span>
                  <input
                    type="text"
                    class="insp-input"
                    [disabled]="readonly()"
                    [value]="portsDraft()"
                    (input)="onNodeOutputsInput(node.id, $event)"
                    placeholder="true, false"
                  />
                </label>
                @if (upstreamVars().length > 0 && !readonly()) {
                  <div class="insp-field">
                    <span>Upstream Variables</span>
                    <div class="var-chips">
                      @for (v of upstreamVars().slice(0, 8); track v.expression) {
                        <button
                          type="button"
                          class="var-chip"
                          (click)="insertUpstreamVar(node.id, v.expression)"
                          [title]="'Insert from ' + v.nodeLabel"
                        >
                          {{ v.expression }}
                        </button>
                      }
                    </div>
                  </div>
                }
                <label class="insp-field">
                  <span>Config (JSON)</span>
                  <textarea
                    class="insp-input insp-textarea"
                    rows="3"
                    [disabled]="readonly()"
                    [value]="configDraft()"
                    (input)="onNodeConfigInput(node.id, $event)"
                    placeholder='{"model": "gpt-4.1"}'
                  ></textarea>
                  @if (configError()) {
                    <span class="insp-error">{{ configError() }}</span>
                  }
                </label>
              }
              <div class="insp-coords">{{ node.id }} · X {{ node.x }} · Y {{ node.y }}</div>
            } @else {
              @for (c of commentsForNode(node.id); track c.id) {
                <div class="comment-card">
                  <div class="comment-meta">
                    <strong>{{ c.author }}</strong>
                    <button type="button" class="mini-toggle" (click)="deleteComment(c.id)">✕</button>
                  </div>
                  <div>{{ c.text }}</div>
                </div>
              }
              <textarea
                class="insp-input"
                rows="2"
                [value]="commentDraft()"
                (input)="onCommentDraftInput($event)"
                placeholder="Add a comment..."
              ></textarea>
              <button type="button" class="tb-btn active" (click)="addComment(node.id)">Post Comment</button>
            }
          </aside>
        } @else {
          @if (selectedEdge(); as edge) {
            <aside class="flow-inspector" aria-label="Edge inspector">
              <div class="insp-head">
                <strong>Edge Inspector</strong>
                @if (!readonly()) {
                  <button type="button" class="tb-btn danger" (click)="deleteSelectedEdge()">Del</button>
                }
              </div>
              <label class="insp-field">
                <span>Label</span>
                <input
                  type="text"
                  class="insp-input"
                  [disabled]="readonly()"
                  [value]="edge.label || ''"
                  (input)="onEdgeLabelInput(edge.id, $event)"
                  placeholder="e.g. true / retry"
                />
              </label>
              <label class="insp-field">
                <span>Start Label</span>
                <input
                  type="text"
                  class="insp-input"
                  [disabled]="readonly()"
                  [value]="edge.startLabel || ''"
                  (input)="onEdgeEndLabelInput(edge.id, 'startLabel', $event)"
                  placeholder="e.g. 1..1"
                />
              </label>
              <label class="insp-field">
                <span>End Label</span>
                <input
                  type="text"
                  class="insp-input"
                  [disabled]="readonly()"
                  [value]="edge.endLabel || ''"
                  (input)="onEdgeEndLabelInput(edge.id, 'endLabel', $event)"
                  placeholder="e.g. 0..*"
                />
              </label>
              <div class="insp-coords">
                {{ edge.sourceId }}{{ edge.sourcePort ? ':' + edge.sourcePort : '' }} → {{ edge.targetId }}
              </div>
            </aside>
          }
        }
      </div>

      <!-- Execution Run Log Bar -->
      @if (executionLog().length > 0) {
        <div class="run-log" role="region" aria-label="Execution log">
          <div class="run-log-head">
            <strong>Run Log ({{ executionLog().length }} steps)</strong>
            <button type="button" class="tb-btn" (click)="resetSimulation()">Clear Log</button>
          </div>
          <div class="run-log-items">
            @for (step of executionLog(); track step.nodeId + step.timestamp) {
              <button
                type="button"
                class="log-chip"
                [attr.data-status]="step.status"
                (click)="inspectedStep.set(inspectedStep()?.nodeId === step.nodeId ? null : step)"
              >
                {{ execIcon(step.status) }} {{ step.label }}
                @if (step.durationMs > 0) {
                  <em>{{ step.durationMs }}ms</em>
                }
              </button>
            }
          </div>
          @if (inspectedStep(); as st) {
            <pre class="log-payload">{{ formatStepPayload(st) }}</pre>
          }
        </div>
      }

      <!-- Schema Adapters Import/Export Modal -->
      @if (schemaModalOpen()) {
        <div
          class="flow-modal-backdrop"
          tabindex="-1"
          (click)="schemaModalOpen.set(false)"
          (keydown.escape)="schemaModalOpen.set(false)"
        >
          <div
            class="flow-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Import or export workflow schema"
            tabindex="-1"
            (click)="$event.stopPropagation()"
            (keydown.escape)="schemaModalOpen.set(false)"
          >
            <div class="insp-head">
              <strong>Workflow Schema Adapters</strong>
              <button type="button" class="tb-btn" (click)="schemaModalOpen.set(false)" aria-label="Close">✕</button>
            </div>
            <div class="tb-group">
              @for (fmt of schemaFormats; track fmt.id) {
                <button
                  type="button"
                  class="tb-btn"
                  [class.active]="schemaFormat() === fmt.id"
                  (click)="switchSchemaFormat(fmt.id)"
                >
                  {{ fmt.label }}
                </button>
              }
            </div>
            <textarea
              class="insp-input insp-textarea"
              rows="12"
              [value]="schemaDraft()"
              (input)="onSchemaDraftInput($event)"
            ></textarea>
            @if (schemaError()) {
              <div class="insp-error">{{ schemaError() }}</div>
            }
            <div class="modal-actions">
              <button type="button" class="tb-btn" (click)="copySchema()">{{ copied() ? '✓ Copied' : 'Copy' }}</button>
              <button type="button" class="tb-btn" (click)="downloadSchema()">Download</button>
              @if (
                !readonly() && (schemaFormat() === 'json' || schemaFormat() === 'mermaid' || schemaFormat() === 'n8n')
              ) {
                <button type="button" class="tb-btn active" (click)="importFromSchema()">Import</button>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [FLOW_EDITOR_STYLES],
})
export class FlowEditorComponent implements OnDestroy {
  private readonly ngZone = inject(NgZone);
  private readonly instanceId = nextFlowEditorId++;

  readonly Math = Math;
  readonly nodeWidth = FLOW_NODE_WIDTH;
  readonly nodeHeight = FLOW_NODE_HEIGHT;
  readonly accentSwatches = FLOW_ACCENT_SWATCHES;
  readonly nodeTypes: FlowNodeType[] = ['trigger', 'action', 'condition', 'ai-agent', 'output'];
  readonly schemaFormats: { id: FlowSchemaFormat; label: string }[] = [
    { id: 'json', label: 'Flow JSON' },
    { id: 'mermaid', label: 'Mermaid' },
    { id: 'n8n', label: 'n8n' },
    { id: 'langgraph', label: 'LangGraph' },
    { id: 'bpmn', label: 'BPMN XML' },
  ];
  readonly arrowMarkerId = `ngx-flow-arrow-${this.instanceId}`;
  readonly arrowActiveMarkerId = `ngx-flow-arrow-active-${this.instanceId}`;

  readonly graph = input<FlowGraph>({ nodes: [], edges: [] });
  readonly height = input<number>(520);
  readonly theme = input<'light' | 'dark'>('light');
  readonly showMinimap = input<boolean>(true);
  readonly preventCycles = input<boolean>(false);
  readonly readonly = input<boolean>(false);
  readonly virtualize = input<boolean | 'auto'>('auto');
  readonly autoSaveKey = input<string | null>(null);
  readonly background = input<FlowBackgroundPattern>('dots');
  readonly connectorMode = input<FlowConnectorMode>('directional');
  readonly layoutFn = input<FlowLayoutFn | null>(null);
  readonly paletteItems = input<FlowPaletteItem[] | null>(null);
  readonly nodeTemplate = input<TemplateRef<FlowNodeTemplateContext> | null>(null);
  readonly iconTemplate = input<TemplateRef<FlowIconTemplateContext> | null>(null);
  readonly executeNode = input<FlowExecuteHandler | null>(null);
  readonly canConnect = input<FlowCanConnectFn | null>(null);
  readonly edgeBridges = input<boolean>(true);
  readonly collabAdapter = input<NgxFlowCollabAdapter | null>(null);
  readonly collaborators = input<FlowCollaborator[]>([]);
  readonly comments = input<FlowComment[]>([]);

  readonly graphChange = output<FlowGraph>();
  readonly nodeSelect = output<FlowNode | null>();
  readonly runComplete = output<FlowExecutionStep[]>();
  readonly commentsChange = output<FlowComment[]>();

  readonly nodes = signal<FlowNode[]>([]);
  readonly edges = signal<FlowEdge[]>([]);
  readonly swimlanes = signal<FlowSwimlaneBand[]>([]);
  readonly selectedNodeId = signal<string | null>(null);
  readonly selectedNodeIds = signal<Set<string>>(new Set());
  readonly selectedEdgeId = signal<string | null>(null);
  readonly connectingFrom = signal<{ nodeId: string; port: string } | null>(null);
  readonly reconnectingEdge = signal<FlowEdge | null>(null);
  readonly editingEdge = signal<{ id: string; x: number; y: number; value: string } | null>(null);
  readonly isPanning = signal(false);
  readonly toolMode = signal<'pan' | 'select'>('pan');
  readonly spaceHeld = signal(false);
  readonly paletteOpen = signal(false);
  readonly paletteSearch = signal('');
  readonly inspectorTab = signal<'props' | 'comments'>('props');

  readonly snapEnabled = signal(true);
  readonly activeBg = signal<FlowBackgroundPattern>('dots');
  readonly activeConnectorMode = signal<FlowConnectorMode>('directional');
  readonly liveAnnouncement = signal('');
  readonly edgeStyle = signal<FlowEdgeStyle>('bezier');
  readonly direction = signal<FlowLayoutDirection>('LR');
  readonly animateEdges = signal(false);
  readonly zoom = signal(1);
  readonly panX = signal(20);
  readonly panY = signal(20);
  readonly copied = signal(false);
  readonly notice = signal<string | null>(null);
  readonly searchQuery = signal('');
  readonly showIssues = signal(false);
  readonly historyOpen = signal(false);
  readonly draftSavedAt = signal<string | null>(null);
  readonly alignmentGuides = signal<FlowAlignmentGuide[]>([]);
  private readonly adapterCursors = signal<FlowCollaborator[]>([]);
  readonly mergedCollaborators = computed(() => [...this.collaborators(), ...this.adapterCursors()]);

  readonly schemaModalOpen = signal(false);
  readonly schemaFormat = signal<FlowSchemaFormat>('json');
  readonly schemaDraft = signal('');
  readonly schemaError = signal<string | null>(null);
  readonly configDraft = signal('');
  readonly configError = signal<string | null>(null);
  readonly portsDraft = signal('');
  readonly commentDraft = signal('');
  readonly localComments = signal<FlowComment[]>([]);

  readonly isRunning = signal(false);
  readonly pausedAtNodeId = signal<string | null>(null);
  readonly executionStates = signal<Record<string, FlowExecutionStatus>>({});
  readonly executionLog = signal<FlowExecutionStep[]>([]);
  readonly inspectedStep = signal<FlowExecutionStep | null>(null);

  readonly history = signal<FlowHistoryEntry[]>([]);
  readonly future = signal<FlowHistoryEntry[]>([]);
  readonly historyReversed = computed(() => [...this.history()].reverse());
  private readonly viewportSize = signal<{ w: number; h: number }>({ w: 800, h: 460 });

  private activeGroupDrag: ActiveGroupDrag | null = null;
  private activePan: ActivePan | null = null;
  private activeBoxSelect: ActiveBoxSelect | null = null;
  private activeResize: ActiveResize | null = null;
  private activeRotate: ActiveRotate | null = null;
  private activeWaypointDrag: ActiveWaypointDrag | null = null;
  private activeMinimapDrag: ActiveMinimapDrag | null = null;
  private activeWireSource: { nodeId: string; port: string } | null = null;
  private wireMoved = false;
  private cachedRect: DOMRect | null = null;
  private rafId: number | null = null;
  private pendingPointer: { clientX: number; clientY: number; shiftKey: boolean } | null = null;
  private lastInspectorHistoryKey = '';
  private lastInspectorHistoryTs = 0;
  private noticeTimer: ReturnType<typeof setTimeout> | null = null;
  private simTimers: ReturnType<typeof setTimeout>[] = [];
  private simResumeResolver: (() => void) | null = null;
  private simRunToken = 0;
  private collabCleanups: (() => void)[] = [];
  private resizeObserver: ResizeObserver | null = null;
  private windowMoveListener: ((e: PointerEvent) => void) | null = null;
  private windowUpListener: ((e: PointerEvent) => void) | null = null;

  private readonly viewportRef = viewChild<ElementRef<HTMLElement>>('viewport');
  private readonly worldRef = viewChild<ElementRef<HTMLElement>>('world');
  private readonly edgeSvgRef = viewChild<ElementRef<SVGSVGElement>>('edgeSvg');
  private readonly previewPathRef = viewChild<ElementRef<SVGPathElement>>('previewPath');
  private readonly selectBoxRef = viewChild<ElementRef<HTMLElement>>('selectBox');

  readonly canUndo = computed(() => this.history().length > 0);
  readonly canRedo = computed(() => this.future().length > 0);
  readonly selectedNode = computed(() => {
    if (this.selectedNodeIds().size > 1) return null;
    return this.nodes().find(n => n.id === this.selectedNodeId()) ?? null;
  });
  readonly selectedEdge = computed(() => this.edges().find(e => e.id === this.selectedEdgeId()) ?? null);
  readonly validationIssues = computed(() => validateFlowGraph(this.nodes(), this.edges()));
  readonly hasCycleIssue = computed(() => this.validationIssues().some(i => i.severity === 'error'));
  private readonly issueNodeIds = computed(
    () =>
      new Set(
        this.validationIssues()
          .map(i => i.nodeId)
          .filter((id): id is string => !!id)
      )
  );

  readonly effectivePaletteItems = computed<FlowPaletteItem[]>(() => {
    const custom = this.paletteItems();
    if (custom && custom.length > 0) return custom;
    return this.nodeTypes.map(type => ({
      id: `def-${type}`,
      label: FLOW_NODE_META[type].label,
      icon: FLOW_NODE_META[type].icon,
      accent: FLOW_NODE_META[type].accent,
      type,
      kind: 'node' as const,
      ...(type === 'condition' ? { outputs: ['true', 'false'] } : {}),
    }));
  });

  readonly filteredPaletteItems = computed(() => {
    const q = this.paletteSearch().trim().toLowerCase();
    return this.effectivePaletteItems().filter(item => !q || item.label.toLowerCase().includes(q));
  });

  readonly filteredPaletteTypes = computed(() => {
    const q = this.paletteSearch().trim().toLowerCase();
    return this.nodeTypes.filter(t => !q || FLOW_NODE_META[t].label.toLowerCase().includes(q));
  });

  readonly upstreamVars = computed(() => {
    const id = this.selectedNodeId();
    return id ? extractUpstreamVariables(id, this.nodes(), this.edges()) : [];
  });

  readonly isVirtualized = computed(() => {
    const mode = this.virtualize();
    return mode === true || (mode === 'auto' && this.nodes().length > 60);
  });

  readonly visibleNodes = computed(() => {
    const all = this.nodes();
    if (!this.isVirtualized()) return all;
    const z = this.zoom();
    const { w, h } = this.viewportSize();
    const view = { x: -this.panX() / z, y: -this.panY() / z, w: w / z, h: h / z };
    return all.filter(
      n => this.selectedNodeIds().has(n.id) || isRectInViewport(n.x, n.y, getNodeWidth(n), getNodeHeight(n), view, 160)
    );
  });

  private readonly visibleNodeIdSet = computed(() => new Set(this.visibleNodes().map(n => n.id)));

  readonly gridSizePx = computed(() => `${Math.max(8, 20 * this.zoom())}px ${Math.max(8, 20 * this.zoom())}px`);
  readonly gridPositionPx = computed(() => `${this.panX()}px ${this.panY()}px`);
  readonly edgeStyleLabel = computed(() => {
    const s = this.edgeStyle();
    return s === 'bezier' ? '∿ Curve' : s === 'orthogonal' ? '⏠ Ortho' : s === 'smart' ? '↱ Smart' : '╱ Line';
  });

  readonly renderedEdges = computed(() => {
    const nodeMap = new Map(this.nodes().map(n => [n.id, n]));
    const style = this.edgeStyle();
    const dir = this.direction();
    const connMode = this.activeConnectorMode();
    const vis = this.visibleNodeIdSet();
    const useVirt = this.isVirtualized();
    const obstacles = style === 'smart' ? this.nodes() : [];
    const base = this.edges()
      .filter(e => !useVirt || vis.has(e.sourceId) || vis.has(e.targetId))
      .map(edge => {
        const src = nodeMap.get(edge.sourceId);
        const tgt = nodeMap.get(edge.targetId);
        if (!src || !tgt) return null;
        const pair =
          connMode === 'auto'
            ? getNearestPortPair(src, tgt, edge.sourcePort)
            : {
                from: getPortCoords(src, 'out', undefined, undefined, dir, edge.sourcePort),
                to: getPortCoords(tgt, 'in', undefined, undefined, dir),
                direction: dir,
              };
        const displayLabel = edge.label || (edge.sourcePort && edge.sourcePort !== 'out' ? edge.sourcePort : undefined);
        const path = computeWaypointedEdgePath(pair.from, pair.to, edge.waypoints, style, pair.direction, obstacles);
        return {
          ...edge,
          from: pair.from,
          to: pair.to,
          startPt: computePointAlongEdge(pair.from, pair.to, 0.16),
          endPt: computePointAlongEdge(pair.from, pair.to, 0.84),
          displayLabel,
          path,
          mid: computeEdgeMidpoint(pair.from, pair.to),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (this.edgeBridges() && base.length > 1) {
      const bridged = applyEdgeCrossingBridges(base.map(e => e.path));
      return base.map((e, i) => ({ ...e, path: bridged[i] }));
    }
    return base;
  });

  readonly allMinimapEdges = computed(() => {
    if (this.nodes().length > 150) return [];
    const nodeMap = new Map(this.nodes().map(n => [n.id, n]));
    const dir = this.direction();
    const autoMode = this.activeConnectorMode() === 'auto';
    return this.edges()
      .map(e => {
        const src = nodeMap.get(e.sourceId);
        const tgt = nodeMap.get(e.targetId);
        if (!src || !tgt) return null;
        const pair = autoMode
          ? getNearestPortPair(src, tgt, e.sourcePort)
          : {
              from: getPortCoords(src, 'out', undefined, undefined, dir, e.sourcePort),
              to: getPortCoords(tgt, 'in', undefined, undefined, dir),
            };
        return {
          id: e.id,
          path: computeEdgePath(pair.from, pair.to, 'straight', dir),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  });

  private readonly minimapBounds = computed(() => {
    const b = computeGraphBounds(this.nodes());
    const pad = 80;
    return { minX: b.minX - pad, minY: b.minY - pad, w: b.width + pad * 2, h: b.height + pad * 2 };
  });
  readonly minimapViewBox = computed(() => {
    const mb = this.minimapBounds();
    return `${mb.minX} ${mb.minY} ${mb.w} ${mb.h}`;
  });
  readonly minimapViewportRect = computed(() => {
    const z = this.zoom();
    const { w, h } = this.viewportSize();
    return { x: -this.panX() / z, y: -this.panY() / z, w: w / z, h: h / z };
  });

  // Backwards-compatible alias for existing specs/callers
  readonly importOpen = this.schemaModalOpen;
  readonly importDraft = this.schemaDraft;
  readonly importError = this.schemaError;

  constructor() {
    effect(() => {
      const g = this.graph();
      this.stopSimulation();
      this.swimlanes.set([]);
      this.nodes.set((g.nodes ?? []).map(n => ({ ...n })));
      this.edges.set((g.edges ?? []).map(e => ({ ...e })));
      this.selectedNodeId.set(null);
      this.selectedNodeIds.set(new Set());
      this.selectedEdgeId.set(null);
    });

    effect(() => {
      this.localComments.set([...this.comments()]);
    });

    effect(() => {
      this.activeBg.set(this.background());
    });

    effect(() => {
      this.activeConnectorMode.set(this.connectorMode());
    });

    effect(() => {
      for (const fn of this.collabCleanups) fn();
      this.collabCleanups = [];
      const adapter = this.collabAdapter();
      if (!adapter) {
        this.adapterCursors.set([]);
        return;
      }
      adapter.connect();
      const unCur = adapter.onCursors(list => this.ngZone.run(() => this.adapterCursors.set(list)));
      const unGrp = adapter.onGraph(g =>
        this.ngZone.run(() => {
          this.nodes.set(g.nodes);
          this.edges.set(g.edges);
        })
      );
      this.collabCleanups.push(unCur, unGrp, () => adapter.disconnect());
    });

    effect(() => {
      const node = this.selectedNode();
      this.configError.set(null);
      this.configDraft.set(node?.config ? JSON.stringify(node.config, null, 2) : '');
      this.portsDraft.set(node ? getOutputPorts(node).join(', ') : '');
    });

    effect(() => {
      const vp = this.viewportRef()?.nativeElement;
      if (!vp || typeof ResizeObserver === 'undefined') return;
      this.resizeObserver?.disconnect();
      this.viewportSize.set({ w: vp.clientWidth || 800, h: vp.clientHeight || 460 });
      this.resizeObserver = new ResizeObserver(entries => {
        const rect = entries[0]?.contentRect;
        if (rect && rect.width > 0 && rect.height > 0) {
          this.viewportSize.set({ w: rect.width, h: rect.height });
        }
      });
      this.resizeObserver.observe(vp);
    });
  }

  ngOnDestroy(): void {
    this.detachGlobalListeners();
    this.stopSimulation();
    for (const fn of this.collabCleanups) fn();
    this.collabCleanups = [];
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
    this.resizeObserver?.disconnect();
  }

  meta(type: FlowNodeType) {
    return FLOW_NODE_META[type];
  }
  nodeAccent(node: FlowNode): string {
    return node.color || FLOW_NODE_META[node.type].accent;
  }
  nodeWidthOf(node: FlowNode): number {
    return getNodeWidth(node);
  }
  nodeHeightOf(node: FlowNode): number {
    return getNodeHeight(node);
  }
  nodeTransform(node: FlowNode): string {
    const rot = node.rotation ? ` rotate(${node.rotation}deg)` : '';
    return `translate3d(${node.x}px, ${node.y}px, 0)${rot}`;
  }
  cycleBackground(): void {
    const order: FlowBackgroundPattern[] = ['dots', 'lines', 'cross', 'none'];
    this.activeBg.update(cur => order[(order.indexOf(cur) + 1) % order.length]);
    this.announce(`Background changed to ${this.activeBg()}`);
  }
  toggleConnectorMode(): void {
    this.activeConnectorMode.update(m => (m === 'auto' ? 'directional' : 'auto'));
    this.announce(`Connector mode: ${this.activeConnectorMode()}`);
  }
  fitGroup(group: FlowNode, event: Event): void {
    event.stopPropagation();
    const fitted = fitGroupToChildren(group, this.nodes(), 28, 36, false);
    this.pushHistory();
    this.nodes.update(list => list.map(n => (n.id === group.id ? fitted : n)));
    this.emitGraph();
    this.announce(`Fitted group ${group.label}`);
  }
  startResizeNode(node: FlowNode, event: PointerEvent): void {
    if (this.readonly() || node.locked || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const el = (event.currentTarget as HTMLElement).closest('.flow-node') as HTMLElement | null;
    if (!el) return;
    const origW = getNodeWidth(node);
    const origH = getNodeHeight(node);
    this.activeResize = {
      id: node.id,
      el,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origW,
      origH,
      lastW: origW,
      lastH: origH,
      minW: node.kind === 'group' ? 200 : 120,
      minH: node.kind === 'group' ? 100 : 54,
    };
    this.attachGlobalListeners();
  }
  startRotateNode(node: FlowNode, event: PointerEvent): void {
    if (this.readonly() || node.locked || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const el = (event.currentTarget as HTMLElement).closest('.flow-node') as HTMLElement | null;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    this.activeRotate = {
      id: node.id,
      el,
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      tx: node.x,
      ty: node.y,
      lastDeg: node.rotation ?? 0,
    };
    this.attachGlobalListeners();
  }
  resetNodeRotation(id: string, event: Event): void {
    event.stopPropagation();
    this.pushHistory();
    this.nodes.update(list => list.map(n => (n.id === id ? { ...n, rotation: 0 } : n)));
    this.emitGraph();
  }
  addWaypointAtMidpoint(edge: { id: string; mid: { x: number; y: number } }, event: PointerEvent): void {
    if (this.readonly()) return;
    event.stopPropagation();
    event.preventDefault();
    this.pushHistory();
    this.edges.update(list =>
      list.map(e =>
        e.id === edge.id
          ? { ...e, waypoints: [...(e.waypoints ?? []), { x: Math.round(edge.mid.x), y: Math.round(edge.mid.y) }] }
          : e
      )
    );
    this.emitGraph();
  }
  startDragWaypoint(edgeId: string, index: number, wp: { x: number; y: number }, event: PointerEvent): void {
    if (this.readonly() || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    this.cachedRect = this.viewportRef()?.nativeElement.getBoundingClientRect() ?? null;
    this.activeWaypointDrag = { edgeId, index, lastX: wp.x, lastY: wp.y };
    this.attachGlobalListeners();
  }
  removeWaypoint(edgeId: string, index: number, event: Event): void {
    if (this.readonly()) return;
    event.stopPropagation();
    this.pushHistory();
    this.edges.update(list =>
      list.map(e => (e.id === edgeId ? { ...e, waypoints: (e.waypoints ?? []).filter((_, i) => i !== index) } : e))
    );
    this.emitGraph();
  }
  private announce(msg: string): void {
    this.liveAnnouncement.set(msg);
  }
  portsFor(node: FlowNode): string[] {
    return getOutputPorts(node);
  }
  portOffsetPct(idx: number, total: number): string {
    return `${((idx + 1) / (total + 1)) * 100}%`;
  }
  execStatus(nodeId: string): FlowExecutionStatus {
    return this.executionStates()[nodeId] ?? 'idle';
  }
  execIcon(status: FlowExecutionStatus): string {
    if (status === 'running') return '●';
    if (status === 'paused') return '❚❚';
    if (status === 'success') return '✓';
    if (status === 'skipped') return '–';
    return '✕';
  }
  isEdgeActive(edge: FlowEdge): boolean {
    const s = this.executionStates();
    return s[edge.sourceId] === 'success' && (s[edge.targetId] === 'running' || s[edge.targetId] === 'paused');
  }
  hasIssue(nodeId: string): boolean {
    return this.issueNodeIds().has(nodeId);
  }
  isSearchMatch(node: FlowNode): boolean {
    const q = this.searchQuery().trim().toLowerCase();
    return !!q && (node.label.toLowerCase().includes(q) || (node.description?.toLowerCase().includes(q) ?? false));
  }
  commentCount(nodeId: string): number {
    return this.localComments().filter(c => c.nodeId === nodeId).length;
  }
  commentsForNode(nodeId: string): FlowComment[] {
    return this.localComments().filter(c => c.nodeId === nodeId);
  }
  openNodeComments(nodeId: string, event: Event): void {
    event.stopPropagation();
    this.setSingleSelection(nodeId);
    this.inspectorTab.set('comments');
  }
  onCommentDraftInput(event: Event): void {
    this.commentDraft.set((event.target as HTMLTextAreaElement).value);
  }
  addComment(nodeId: string): void {
    const text = this.commentDraft().trim();
    if (!text) return;
    const entry: FlowComment = {
      id: `cmt-${Date.now()}`,
      nodeId,
      author: 'You',
      text,
      timestamp: new Date().toISOString(),
    };
    this.localComments.update(list => [...list, entry]);
    this.commentDraft.set('');
    this.commentsChange.emit(this.localComments());
  }
  deleteComment(id: string): void {
    this.localComments.update(list => list.filter(c => c.id !== id));
    this.commentsChange.emit(this.localComments());
  }
  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }
  onPaletteSearch(event: Event): void {
    this.paletteSearch.set((event.target as HTMLInputElement).value);
  }
  jumpToSearchMatch(): void {
    const hit = this.nodes().find(n => this.isSearchMatch(n));
    if (hit) this.focusNode(hit);
  }
  focusIssue(nodeId?: string): void {
    const n = nodeId ? this.nodes().find(x => x.id === nodeId) : undefined;
    if (n) this.focusNode(n);
  }
  private focusNode(node: FlowNode): void {
    this.setSingleSelection(node.id);
    const { w, h } = this.viewportSize();
    const z = this.zoom();
    this.panX.set(Math.round(w / 2 - (node.x + getNodeWidth(node) / 2) * z));
    this.panY.set(Math.round(h / 2 - (node.y + getNodeHeight(node) / 2) * z));
  }

  onPaletteDragStart(event: DragEvent, kind: FlowNodeKind, type: FlowNodeType): void {
    event.dataTransfer?.setData('application/x-ngx-flow', JSON.stringify({ kind, type }));
  }
  onPaletteItemDragStart(event: DragEvent, item: FlowPaletteItem): void {
    event.dataTransfer?.setData('application/x-ngx-flow', JSON.stringify({ customItem: item }));
  }
  addPaletteItem(item: FlowPaletteItem, worldPos?: { x: number; y: number }): void {
    if (this.readonly()) return;
    this.pushHistory();
    const idx = this.nodes().length + 1;
    const z = this.zoom();
    const { w, h } = this.viewportSize();
    const baseX = worldPos
      ? worldPos.x - (item.width ?? this.nodeWidth) / 2
      : (-this.panX() + w / 2) / z - (item.width ?? this.nodeWidth) / 2;
    const baseY = worldPos
      ? worldPos.y - (item.height ?? this.nodeHeight) / 2
      : (-this.panY() + h / 2) / z - (item.height ?? this.nodeHeight) / 2;
    const jitter = worldPos ? 0 : ((idx % 5) - 2) * 24;
    const step = this.snapEnabled() ? 20 : 1;
    const node: FlowNode = {
      id: `node-${Date.now()}-${idx}`,
      type: item.type,
      kind: item.kind ?? 'node',
      label: item.label,
      description: item.description ?? 'Configure in inspector',
      x: snapToGrid(baseX + jitter, step),
      y: snapToGrid(baseY + jitter, step),
      width: item.width,
      height: item.height,
      color: item.accent,
      icon: item.icon,
      iconClass: item.iconClass,
      outputs: item.outputs ? [...item.outputs] : item.type === 'condition' ? ['true', 'false'] : undefined,
      config: item.config ? { ...item.config } : undefined,
    };
    this.nodes.update(list => [...list, node]);
    this.setSingleSelection(node.id);
    this.emitGraph();
  }
  onCanvasDragOver(event: DragEvent): void {
    if (this.readonly()) return;
    event.preventDefault();
  }
  onCanvasDrop(event: DragEvent): void {
    if (this.readonly()) return;
    const raw = event.dataTransfer?.getData('application/x-ngx-flow');
    if (!raw) return;
    event.preventDefault();
    const vp = this.viewportRef()?.nativeElement;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    const z = this.zoom();
    const pos = { x: (event.clientX - rect.left - this.panX()) / z, y: (event.clientY - rect.top - this.panY()) / z };
    try {
      const payload = JSON.parse(raw) as { kind?: FlowNodeKind; type?: FlowNodeType; customItem?: FlowPaletteItem };
      if (payload.customItem) this.addPaletteItem(payload.customItem, pos);
      else if (payload.kind === 'group' || payload.kind === 'note') this.addKind(payload.kind, pos);
      else if (payload.type) this.addNode(payload.type, pos);
    } catch {
      // Ignore malformed drop payload
    }
  }

  addKind(kind: 'group' | 'note', worldPos?: { x: number; y: number }): void {
    if (this.readonly()) return;
    this.pushHistory();
    const z = this.zoom();
    const { w, h } = this.viewportSize();
    const step = this.snapEnabled() ? 20 : 1;
    const x = snapToGrid((worldPos ? worldPos.x : (-this.panX() + w / 2) / z) - 90, step);
    const y = snapToGrid((worldPos ? worldPos.y : (-this.panY() + h / 2) / z) - 60, step);
    const node: FlowNode = {
      id: `${kind}-${Date.now()}`,
      type: 'action',
      kind,
      label: kind === 'group' ? 'Group Frame' : 'Sticky Note',
      description: kind === 'note' ? 'Double-click or edit in inspector' : undefined,
      x,
      y,
    };
    this.nodes.update(list => [...list, node]);
    this.setSingleSelection(node.id);
    this.emitGraph();
  }

  toggleGroupCollapse(node: FlowNode, event: Event): void {
    event.stopPropagation();
    this.updateNode(node.id, { collapsed: !node.collapsed });
  }

  addNode(type: FlowNodeType, worldPos?: { x: number; y: number }): void {
    if (this.readonly()) return;
    this.pushHistory();
    const idx = this.nodes().length + 1;
    const z = this.zoom();
    const { w, h } = this.viewportSize();
    const baseX = worldPos ? worldPos.x - this.nodeWidth / 2 : (-this.panX() + w / 2) / z - this.nodeWidth / 2;
    const baseY = worldPos ? worldPos.y - this.nodeHeight / 2 : (-this.panY() + h / 2) / z - this.nodeHeight / 2;
    const jitter = worldPos ? 0 : ((idx % 5) - 2) * 24;
    const step = this.snapEnabled() ? 20 : 1;
    const node: FlowNode = {
      id: `node-${Date.now()}-${idx}`,
      type,
      kind: 'node',
      label: `${FLOW_NODE_META[type].label} ${idx}`,
      description: 'Configure in inspector',
      x: snapToGrid(baseX + jitter, step),
      y: snapToGrid(baseY + jitter, step),
      ...(type === 'condition' ? { outputs: ['true', 'false'] } : {}),
    };
    this.nodes.update(list => [...list, node]);
    this.setSingleSelection(node.id);
    this.emitGraph();
  }

  updateNode(
    id: string,
    patch: Partial<
      Pick<
        FlowNode,
        | 'label'
        | 'description'
        | 'type'
        | 'color'
        | 'outputs'
        | 'config'
        | 'swimlane'
        | 'breakpoint'
        | 'locked'
        | 'collapsed'
      >
    >
  ): void {
    if (this.readonly()) return;
    this.pushCoalescedHistory(`node:${id}:${Object.keys(patch).sort().join(',')}`);
    this.nodes.update(list => list.map(n => (n.id === id ? { ...n, ...patch } : n)));
    this.emitGraph();
  }

  onNodeTypeChange(id: string, event: Event): void {
    if (this.readonly()) return;
    const val = (event.target as HTMLSelectElement).value as FlowNodeType;
    this.pushHistory();
    this.nodes.update(list => list.map(n => (n.id === id ? { ...n, type: val } : n)));
    this.emitGraph();
  }
  onNodeLabelInput(id: string, event: Event): void {
    this.updateNode(id, { label: (event.target as HTMLInputElement).value });
  }
  onNodeDescInput(id: string, event: Event): void {
    this.updateNode(id, { description: (event.target as HTMLInputElement).value });
  }
  onNodeSwimlaneInput(id: string, event: Event): void {
    this.updateNode(id, { swimlane: (event.target as HTMLInputElement).value });
  }
  onNodeOutputsInput(id: string, event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this.portsDraft.set(raw);
    const parsed = raw
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    this.updateNode(id, { outputs: parsed.length > 0 ? parsed : undefined });
  }
  insertUpstreamVar(nodeId: string, expr: string): void {
    const node = this.nodes().find(n => n.id === nodeId);
    if (!node) return;
    const nextConfig = { ...(node.config ?? {}), inputExpr: expr };
    this.configDraft.set(JSON.stringify(nextConfig, null, 2));
    this.updateNode(nodeId, { config: nextConfig });
    this.showNotice(`Inserted ${expr}`);
  }
  onNodeConfigInput(id: string, event: Event): void {
    const raw = (event.target as HTMLTextAreaElement).value;
    this.configDraft.set(raw);
    if (!raw.trim()) {
      this.configError.set(null);
      this.updateNode(id, { config: undefined });
      return;
    }
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        this.configError.set('Config must be a JSON object.');
        return;
      }
      this.configError.set(null);
      this.updateNode(id, { config: parsed as Record<string, unknown> });
    } catch {
      this.configError.set('Invalid JSON syntax.');
    }
  }

  duplicateSelectedNode(): void {
    if (this.readonly()) return;
    const ids = new Set(this.selectedNodeIds());
    if (ids.size === 0 && this.selectedNodeId()) ids.add(this.selectedNodeId()!);
    if (ids.size === 0) return;
    this.cloneSubgraph(
      this.nodes().filter(n => ids.has(n.id)),
      this.edges().filter(e => ids.has(e.sourceId) && ids.has(e.targetId))
    );
  }

  private cloneSubgraph(srcNodes: FlowNode[], srcEdges: FlowEdge[]): void {
    if (srcNodes.length === 0) return;
    this.pushHistory();
    const step = this.snapEnabled() ? 20 : 1;
    const ts = Date.now();
    const idMap = new Map<string, string>();
    const clones: FlowNode[] = srcNodes.map((src, i) => {
      const newId = `node-${ts}-${i + 1}`;
      idMap.set(src.id, newId);
      return {
        ...src,
        id: newId,
        locked: false,
        label: srcNodes.length === 1 ? `${src.label} Copy` : src.label,
        x: snapToGrid(src.x + 40, step),
        y: snapToGrid(src.y + 40, step),
        outputs: src.outputs ? [...src.outputs] : undefined,
        config: src.config ? { ...src.config } : undefined,
      };
    });
    const clonedEdges = srcEdges
      .filter(e => idMap.has(e.sourceId) && idMap.has(e.targetId))
      .map((e, i) => ({
        ...e,
        id: `edge-${ts}-${i + 1}`,
        sourceId: idMap.get(e.sourceId)!,
        targetId: idMap.get(e.targetId)!,
      }));
    this.nodes.update(list => [...list, ...clones]);
    if (clonedEdges.length > 0) this.edges.update(list => [...list, ...clonedEdges]);
    this.selectedNodeIds.set(new Set(clones.map(c => c.id)));
    this.selectedNodeId.set(clones[0]?.id ?? null);
    this.nodeSelect.emit(clones.length === 1 ? clones[0] : null);
    this.emitGraph();
  }

  deleteSelectedNode(): void {
    if (this.readonly()) return;
    const ids = new Set(this.selectedNodeIds());
    if (ids.size === 0 && this.selectedNodeId()) ids.add(this.selectedNodeId()!);
    if (ids.size === 0) return;
    const deletable = new Set(
      this.nodes()
        .filter(n => ids.has(n.id) && !n.locked)
        .map(n => n.id)
    );
    if (deletable.size === 0) {
      this.showNotice('Selected node is locked');
      return;
    }
    this.pushHistory();
    this.nodes.update(list => list.filter(n => !deletable.has(n.id)));
    this.edges.update(list => list.filter(e => !deletable.has(e.sourceId) && !deletable.has(e.targetId)));
    this.selectedNodeId.set(null);
    this.selectedNodeIds.set(new Set());
    this.nodeSelect.emit(null);
    this.emitGraph();
  }

  deleteSelectedEdge(): void {
    if (this.readonly()) return;
    const id = this.selectedEdgeId();
    if (!id) return;
    this.pushHistory();
    this.edges.update(list => list.filter(e => e.id !== id));
    this.selectedEdgeId.set(null);
    this.emitGraph();
  }

  updateEdgeLabel(id: string, label: string): void {
    if (this.readonly()) return;
    this.pushCoalescedHistory(`edge:${id}`);
    this.edges.update(list => list.map(e => (e.id === id ? { ...e, label } : e)));
    this.emitGraph();
  }
  onEdgeLabelInput(id: string, event: Event): void {
    this.updateEdgeLabel(id, (event.target as HTMLInputElement).value);
  }
  onEdgeEndLabelInput(id: string, field: 'startLabel' | 'endLabel', event: Event): void {
    if (this.readonly()) return;
    const value = (event.target as HTMLInputElement).value;
    this.pushCoalescedHistory(`edge:${id}:${field}`);
    this.edges.update(list => list.map(e => (e.id === id ? { ...e, [field]: value } : e)));
    this.emitGraph();
  }
  startInlineEdgeEdit(edge: { id: string; mid: { x: number; y: number }; label?: string }, event: Event): void {
    if (this.readonly()) return;
    event.stopPropagation();
    this.editingEdge.set({ id: edge.id, x: edge.mid.x, y: edge.mid.y, value: edge.label ?? '' });
  }
  onInlineEdgeInput(event: Event): void {
    const ed = this.editingEdge();
    if (ed) this.editingEdge.set({ ...ed, value: (event.target as HTMLInputElement).value });
  }
  commitInlineEdgeEdit(): void {
    const ed = this.editingEdge();
    if (!ed) return;
    this.updateEdgeLabel(ed.id, ed.value);
    this.editingEdge.set(null);
  }
  startReconnectEdge(edge: FlowEdge, event: PointerEvent): void {
    if (this.readonly()) return;
    event.stopPropagation();
    event.preventDefault();
    this.reconnectingEdge.set(edge);
    this.cachedRect = this.viewportRef()?.nativeElement.getBoundingClientRect() ?? null;
    this.attachGlobalListeners();
  }

  alignSelected(mode: FlowAlignMode): void {
    if (this.readonly() || this.selectedNodeIds().size < 2) return;
    this.pushHistory();
    this.nodes.set(alignNodes(this.nodes(), this.selectedNodeIds(), mode));
    this.emitGraph();
  }

  selectNode(id: string, event: Event): void {
    event.stopPropagation();
    if (event instanceof MouseEvent && event.shiftKey) {
      const next = new Set(this.selectedNodeIds());
      if (next.has(id)) next.delete(id);
      else next.add(id);
      this.selectedNodeIds.set(next);
      this.selectedNodeId.set(next.size === 1 ? Array.from(next)[0] : id);
      this.selectedEdgeId.set(null);
      return;
    }
    this.setSingleSelection(id);
  }

  selectEdge(id: string, event: Event): void {
    event.stopPropagation();
    this.selectedEdgeId.set(id);
    this.selectedNodeId.set(null);
    this.selectedNodeIds.set(new Set());
    this.nodeSelect.emit(null);
  }

  startConnection(sourceId: string, event: Event, port = 'out'): void {
    if (this.readonly()) return;
    event.stopPropagation();
    if (this.wireMoved) {
      this.wireMoved = false;
      return;
    }
    this.connectingFrom.set({ nodeId: sourceId, port });
    this.cachedRect = this.viewportRef()?.nativeElement.getBoundingClientRect() ?? null;
    this.attachGlobalListeners();
  }

  startWireDrag(sourceId: string, port: string, event: PointerEvent): void {
    if (this.readonly() || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    this.activeWireSource = { nodeId: sourceId, port };
    this.wireMoved = false;
    this.connectingFrom.set({ nodeId: sourceId, port });
    this.cachedRect = this.viewportRef()?.nativeElement.getBoundingClientRect() ?? null;
    this.attachGlobalListeners();
  }

  completeConnection(targetId: string, event: Event): void {
    if (this.readonly()) return;
    event.stopPropagation();
    const rec = this.reconnectingEdge();
    if (rec) {
      if (
        canAddEdge(
          this.edges().filter(e => e.id !== rec.id),
          rec.sourceId,
          targetId,
          this.preventCycles(),
          rec.sourcePort
        )
      ) {
        this.pushHistory();
        this.edges.update(list => list.map(e => (e.id === rec.id ? { ...e, targetId } : e)));
        this.emitGraph();
      }
      this.cancelConnection();
      return;
    }
    const src = this.connectingFrom();
    if (!src) return;
    this.tryCommitEdge(src.nodeId, targetId, src.port);
    this.cancelConnection();
  }

  onViewportDblClick(event: MouseEvent): void {
    if (this.readonly()) return;
    if ((event.target as HTMLElement | null)?.closest('.flow-node, .flow-port, .flow-minimap, .edge-hit, .edge-label'))
      return;
    const vp = this.viewportRef()?.nativeElement;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    const z = this.zoom();
    this.addNode('action', {
      x: (event.clientX - rect.left - this.panX()) / z,
      y: (event.clientY - rect.top - this.panY()) / z,
    });
  }

  onViewportPointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.button !== 1) return;
    const target = event.target as HTMLElement | null;
    if (
      target?.closest(
        '.flow-node, .flow-port, .flow-minimap, .edge-hit, .edge-reconnect, .inline-edge-edit, .align-bar, .issues-popover'
      )
    )
      return;
    if (this.connectingFrom() || this.reconnectingEdge()) {
      this.cancelConnection();
      return;
    }
    if ((this.toolMode() === 'select' || event.shiftKey) && !this.spaceHeld() && event.button === 0) {
      const vp = this.viewportRef()?.nativeElement;
      if (!vp) return;
      this.cachedRect = vp.getBoundingClientRect();
      const z = this.zoom();
      const wx = (event.clientX - this.cachedRect.left - this.panX()) / z;
      const wy = (event.clientY - this.cachedRect.top - this.panY()) / z;
      const rectEl = this.selectBoxRef()?.nativeElement ?? null;
      if (rectEl) {
        rectEl.hidden = false;
        rectEl.style.left = `${wx}px`;
        rectEl.style.top = `${wy}px`;
        rectEl.style.width = '0px';
        rectEl.style.height = '0px';
      }
      this.activeBoxSelect = { startWorldX: wx, startWorldY: wy, lastWorldX: wx, lastWorldY: wy, rectEl };
      this.attachGlobalListeners();
      return;
    }
    this.selectedNodeId.set(null);
    this.selectedNodeIds.set(new Set());
    this.selectedEdgeId.set(null);
    this.nodeSelect.emit(null);
    this.activePan = {
      startClientX: event.clientX,
      startClientY: event.clientY,
      origPanX: this.panX(),
      origPanY: this.panY(),
      lastPanX: this.panX(),
      lastPanY: this.panY(),
      moved: false,
    };
    this.isPanning.set(true);
    this.attachGlobalListeners();
  }

  startDragNode(node: FlowNode, event: PointerEvent): void {
    if (this.readonly() || node.locked || event.button !== 0 || this.spaceHeld()) return;
    if ((event.target as HTMLElement | null)?.closest('.flow-port, .mini-toggle, .comment-dot')) return;
    event.stopPropagation();

    const currentSel = this.selectedNodeIds();
    const dragIds = currentSel.has(node.id)
      ? new Set(Array.from(currentSel).filter(id => !this.nodes().find(n => n.id === id)?.locked))
      : new Set([node.id]);
    // Moving a group recursively drags all nested sub-groups & leaf children
    for (const id of Array.from(dragIds)) {
      const grp = this.nodes().find(n => n.id === id && n.kind === 'group');
      if (grp) {
        for (const descId of collectGroupDescendants(grp.id, this.nodes())) {
          if (!this.nodes().find(n => n.id === descId)?.locked) dragIds.add(descId);
        }
      }
    }
    this.cachedRect = this.viewportRef()?.nativeElement.getBoundingClientRect() ?? null;
    const worldEl = this.worldRef()?.nativeElement;
    const svg = this.edgeSvgRef()?.nativeElement;
    const nodeMap = new Map(this.nodes().map(n => [n.id, n]));
    const items: ActiveGroupDrag['items'] = [];
    for (const id of dragIds) {
      const n = nodeMap.get(id);
      const el = (worldEl?.querySelector(`[data-node-id="${id}"]`) ??
        (id === node.id ? event.currentTarget : null)) as HTMLElement | null;
      if (n && el) {
        el.classList.add('is-dragging');
        items.push({ id, el, origX: n.x, origY: n.y, lastX: n.x, lastY: n.y });
      }
    }
    const edgeEls: ActiveGroupDrag['edgeEls'] = [];
    if (svg) {
      for (const edge of this.edges()) {
        const srcInGroup = dragIds.has(edge.sourceId);
        const tgtInGroup = dragIds.has(edge.targetId);
        if (!srcInGroup && !tgtInGroup) continue;
        edgeEls.push({
          edge,
          srcInGroup,
          tgtInGroup,
          staticSrc: srcInGroup ? undefined : nodeMap.get(edge.sourceId),
          staticTgt: tgtInGroup ? undefined : nodeMap.get(edge.targetId),
          hitEl: svg.querySelector(`[data-edge-hit="${edge.id}"]`),
          lineEl: svg.querySelector(`[data-edge-line="${edge.id}"]`),
          labelEl: svg.querySelector(`[data-edge-label="${edge.id}"]`),
        });
      }
    }
    this.activeGroupDrag = { items, startClientX: event.clientX, startClientY: event.clientY, moved: false, edgeEls };
    this.attachGlobalListeners();
  }

  onWheel(event: WheelEvent): void {
    const vp = this.viewportRef()?.nativeElement;
    if (!vp) return;
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      const rect = vp.getBoundingClientRect();
      this.zoomAtPoint(event.deltaY < 0 ? 0.12 : -0.12, event.clientX - rect.left, event.clientY - rect.top);
    } else if (Math.abs(event.deltaX) > 0 || Math.abs(event.deltaY) > 0) {
      event.preventDefault();
      this.panX.update(x => Math.round(x - event.deltaX));
      this.panY.update(y => Math.round(y - event.deltaY));
    }
  }

  onMinimapPointerDown(event: PointerEvent): void {
    event.stopPropagation();
    const el = event.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    this.activeMinimapDrag = { rect };
    this.panToMinimapPoint(event.clientX, event.clientY, rect);
    this.attachGlobalListeners();
  }

  private panToMinimapPoint(clientX: number, clientY: number, rect: DOMRect): void {
    const mb = this.minimapBounds();
    const worldX = mb.minX + ((clientX - rect.left) / rect.width) * mb.w;
    const worldY = mb.minY + ((clientY - rect.top) / rect.height) * mb.h;
    const { w, h } = this.viewportSize();
    const z = this.zoom();
    this.panX.set(Math.round(w / 2 - worldX * z));
    this.panY.set(Math.round(h / 2 - worldY * z));
  }

  onCanvasKeydown(event: KeyboardEvent): void {
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (event.key === 'Escape') {
      this.cancelConnection();
      this.schemaModalOpen.set(false);
      this.editingEdge.set(null);
      this.showIssues.set(false);
      return;
    }
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (event.code === 'Space') {
      event.preventDefault();
      this.spaceHeld.set(true);
      return;
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key) && this.selectedNodeIds().size > 0) {
      event.preventDefault();
      // Spatial keyboard navigation (Alt+Arrow or Arrow in readonly mode)
      if (event.altKey || this.readonly()) {
        const cur = this.nodes().find(n => n.id === this.selectedNodeId());
        if (cur) {
          const dirMap = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as const;
          const neighbor = findSpatialNeighbor(cur, this.nodes(), dirMap[event.key as keyof typeof dirMap]);
          if (neighbor) {
            this.focusNode(neighbor);
            this.announce(`Selected ${neighbor.label}`);
          }
        }
        return;
      }
      const step = event.shiftKey ? 40 : this.snapEnabled() ? 20 : 4;
      const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
      const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
      this.pushCoalescedHistory('nudge');
      const ids = this.selectedNodeIds();
      this.nodes.update(list => list.map(n => (ids.has(n.id) && !n.locked ? { ...n, x: n.x + dx, y: n.y + dy } : n)));
      this.emitGraph();
      return;
    }
    if (event.key === 'Delete' || event.key === 'Backspace') {
      if (this.selectedNodeIds().size > 0 || this.selectedNodeId()) this.deleteSelectedNode();
      else if (this.selectedEdgeId()) this.deleteSelectedEdge();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      this.selectedNodeIds.set(new Set(this.nodes().map(n => n.id)));
      this.selectedNodeId.set(this.nodes()[0]?.id ?? null);
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') {
      const ids = this.selectedNodeIds();
      if (ids.size > 0) {
        const sub: FlowGraph = {
          nodes: this.nodes().filter(n => ids.has(n.id)),
          edges: this.edges().filter(e => ids.has(e.sourceId) && ids.has(e.targetId)),
        };
        navigator.clipboard?.writeText(serializeFlowGraph(sub)).catch(() => undefined);
        this.showNotice(`Copied ${sub.nodes.length} node(s)`);
      }
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v' && !this.readonly()) {
      navigator.clipboard
        ?.readText()
        .then(txt => {
          const parsed = parseFlowGraph(txt);
          if (parsed && parsed.nodes.length > 0) this.cloneSubgraph(parsed.nodes, parsed.edges);
        })
        .catch(() => undefined);
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) this.redo();
      else this.undo();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      this.redo();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') {
      event.preventDefault();
      this.duplicateSelectedNode();
    }
  }
  onCanvasKeyup(event: KeyboardEvent): void {
    if (event.code === 'Space') this.spaceHeld.set(false);
  }

  /**
   * Executes the graph wave-by-wave, invoking optional `[executeNode]`,
   * supporting conditional branch routing, breakpoints, and payload inspection.
   */
  async runSimulation(): Promise<void> {
    this.stopSimulation();
    const token = ++this.simRunToken;
    const waves = buildExecutionPlan(this.nodes(), this.edges());
    if (waves.length === 0) return;

    this.isRunning.set(true);
    this.pausedAtNodeId.set(null);
    this.executionStates.set({});
    this.executionLog.set([]);
    const steps: FlowExecutionStep[] = [];
    const outputs = new Map<string, Record<string, unknown>>();
    const activeSet = new Set<string>(waves[0].map(n => n.id));
    const handler = this.executeNode();

    for (const wave of waves) {
      if (token !== this.simRunToken) return;
      const waveResults = await Promise.all(
        wave.map(async node => {
          if (!activeSet.has(node.id) && this.edges().some(e => e.targetId === node.id)) {
            this.executionStates.update(s => ({ ...s, [node.id]: 'skipped' }));
            return {
              nodeId: node.id,
              label: node.label,
              status: 'skipped' as FlowExecutionStatus,
              durationMs: 0,
              timestamp: new Date().toISOString(),
            };
          }

          if (node.breakpoint) {
            this.executionStates.update(s => ({ ...s, [node.id]: 'paused' }));
            this.pausedAtNodeId.set(node.id);
            await new Promise<void>(resolve => {
              this.simResumeResolver = resolve;
            });
            if (token !== this.simRunToken) return null;
            this.pausedAtNodeId.set(null);
          }

          this.executionStates.update(s => ({ ...s, [node.id]: 'running' }));
          const inputData: Record<string, unknown> = {};
          for (const e of this.edges().filter(x => x.targetId === node.id)) {
            if (outputs.has(e.sourceId)) inputData[e.sourceId] = outputs.get(e.sourceId);
          }

          const t0 = Date.now();
          let out: Record<string, unknown> = node.mockOutput ?? { ok: true, node: node.label };
          let chosenBranch: string | undefined;
          let status: FlowExecutionStatus = 'success';
          let errMsg: string | undefined;
          const maxAttempts = Math.max(1, (node.retryCount ?? 0) + 1);
          let attempts = 0;

          while (attempts < maxAttempts) {
            attempts++;
            errMsg = undefined;
            status = 'success';
            try {
              if (node.subWorkflow && node.subWorkflow.nodes.length > 0) {
                const subWaves = buildExecutionPlan(node.subWorkflow.nodes, node.subWorkflow.edges);
                out = { subWorkflowNodes: node.subWorkflow.nodes.length, subWaves: subWaves.length };
              } else if (handler) {
                const raw = await handler(node, inputData);
                if ('branch' in raw || 'output' in raw) {
                  const typed = raw as FlowExecuteResult;
                  if (typed.output) out = typed.output;
                  chosenBranch = typed.branch;
                } else {
                  out = raw as Record<string, unknown>;
                }
              } else {
                await new Promise<void>(resolve => {
                  const t = setTimeout(resolve, 200);
                  this.simTimers.push(t);
                });
                if (node.type === 'condition') chosenBranch = getOutputPorts(node)[0];
              }
              break;
            } catch (err) {
              status = 'error';
              errMsg = redactErrorMessage(err);
            }
          }

          if (token !== this.simRunToken) return null;
          outputs.set(node.id, out);
          this.executionStates.update(s => ({ ...s, [node.id]: status }));
          if (status === 'success') {
            for (const e of this.edges().filter(x => x.sourceId === node.id)) {
              if (!chosenBranch || !e.sourcePort || e.sourcePort === 'out' || e.sourcePort === chosenBranch) {
                activeSet.add(e.targetId);
              }
            }
          }

          return {
            nodeId: node.id,
            label: node.label,
            status,
            attempts,
            durationMs: Math.max(1, Date.now() - t0),
            timestamp: new Date().toISOString(),
            input: inputData,
            output: out,
            branch: chosenBranch,
            error: errMsg,
          } satisfies FlowExecutionStep;
        })
      );

      for (const step of waveResults) {
        if (step) steps.push(step);
      }
      this.executionLog.set([...steps]);
    }

    this.isRunning.set(false);
    this.runComplete.emit(steps);
  }

  continueSimulation(): void {
    const res = this.simResumeResolver;
    this.simResumeResolver = null;
    res?.();
  }

  stopSimulation(): void {
    this.simRunToken++;
    for (const t of this.simTimers) clearTimeout(t);
    this.simTimers = [];
    this.simResumeResolver = null;
    this.pausedAtNodeId.set(null);
    this.isRunning.set(false);
  }

  resetSimulation(): void {
    this.stopSimulation();
    this.executionStates.set({});
    this.executionLog.set([]);
    this.inspectedStep.set(null);
  }

  formatStepPayload(step: FlowExecutionStep): string {
    return JSON.stringify(
      {
        node: step.label,
        status: step.status,
        branch: step.branch,
        input: step.input,
        output: step.output,
        error: step.error,
      },
      null,
      2
    );
  }

  autoLayout(): void {
    this.pushHistory();
    this.swimlanes.set([]);
    const customFn = this.layoutFn();
    const laid = customFn
      ? customFn(this.nodes(), this.edges(), this.direction())
      : autoLayoutFlow(this.nodes(), this.edges(), this.direction());
    this.nodes.set(laid);
    this.emitGraph();
    this.fitView();
    this.announce('Auto-layout applied');
  }
  applySwimlanes(): void {
    this.pushHistory();
    const res = swimlaneLayoutFlow(this.nodes(), this.edges());
    this.nodes.set(res.nodes);
    this.swimlanes.set(res.lanes);
    this.emitGraph();
    this.fitView();
  }
  toggleLayoutDirection(): void {
    this.direction.update(d => (d === 'LR' ? 'TB' : 'LR'));
    this.autoLayout();
  }
  toggleEdgeStyle(): void {
    this.edgeStyle.update(s =>
      s === 'bezier' ? 'orthogonal' : s === 'orthogonal' ? 'smart' : s === 'smart' ? 'straight' : 'bezier'
    );
  }
  adjustZoom(delta: number): void {
    const { w, h } = this.viewportSize();
    this.zoomAtPoint(delta, w / 2, h / 2);
  }
  fitView(): void {
    const list = this.nodes();
    if (list.length === 0) {
      this.zoom.set(1);
      this.panX.set(20);
      this.panY.set(20);
      return;
    }
    const vp = this.viewportRef()?.nativeElement;
    const vw = vp?.clientWidth || this.viewportSize().w;
    const vh = vp?.clientHeight || this.viewportSize().h;
    const pad = 48;
    const b = computeGraphBounds(list);
    const nextZoom = Math.min(
      1.25,
      Math.max(0.25, Number(Math.min((vw - pad * 2) / b.width, (vh - pad * 2) / b.height).toFixed(2)))
    );
    this.zoom.set(nextZoom);
    this.panX.set(Math.round((vw - b.width * nextZoom) / 2 - b.minX * nextZoom));
    this.panY.set(Math.round((vh - b.height * nextZoom) / 2 - b.minY * nextZoom));
  }

  clearCanvas(): void {
    if (this.readonly() || this.nodes().length === 0) return;
    this.pushHistory();
    this.stopSimulation();
    this.swimlanes.set([]);
    this.nodes.set([]);
    this.edges.set([]);
    this.selectedNodeId.set(null);
    this.selectedNodeIds.set(new Set());
    this.selectedEdgeId.set(null);
    this.executionStates.set({});
    this.executionLog.set([]);
    this.nodeSelect.emit(null);
    this.emitGraph();
  }

  exportJson(): string {
    return serializeFlowGraph(redactFlowSecrets({ nodes: this.nodes(), edges: this.edges() }));
  }
  importJson(raw: string): boolean {
    const parsed = parseFlowGraph(raw);
    if (!parsed) return false;
    this.pushHistory();
    this.nodes.set(parsed.nodes);
    this.edges.set(parsed.edges);
    this.selectedNodeId.set(null);
    this.selectedNodeIds.set(new Set());
    this.selectedEdgeId.set(null);
    this.emitGraph();
    this.fitView();
    return true;
  }

  openSchemaModal(): void {
    this.schemaModalOpen.set(true);
    this.switchSchemaFormat(this.schemaFormat());
  }
  openImportModal(): void {
    this.schemaFormat.set('json');
    this.openSchemaModal();
  }
  closeImportModal(): void {
    this.schemaModalOpen.set(false);
    this.schemaError.set(null);
  }
  switchSchemaFormat(fmt: FlowSchemaFormat): void {
    this.schemaFormat.set(fmt);
    this.schemaError.set(null);
    const g: FlowGraph = { nodes: this.nodes(), edges: this.edges() };
    if (fmt === 'mermaid') this.schemaDraft.set(exportToMermaid(g, this.direction()));
    else if (fmt === 'n8n') this.schemaDraft.set(exportToN8n(g));
    else if (fmt === 'langgraph') this.schemaDraft.set(exportToLangGraph(g));
    else if (fmt === 'bpmn') this.schemaDraft.set(exportToBpmnXml(g));
    else this.schemaDraft.set(serializeFlowGraph(g));
  }
  onSchemaDraftInput(event: Event): void {
    this.schemaDraft.set((event.target as HTMLTextAreaElement).value);
  }
  copySchema(): void {
    navigator.clipboard?.writeText(this.schemaDraft()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1600);
    });
  }
  downloadSchema(): void {
    const ext = this.schemaFormat() === 'mermaid' ? 'mmd' : this.schemaFormat() === 'bpmn' ? 'bpmn' : 'json';
    this.triggerDownload(this.schemaDraft(), `workflow.${ext}`, ext === 'bpmn' ? 'application/xml' : 'text/plain');
  }
  importFromSchema(): void {
    const fmt = this.schemaFormat();
    const raw = this.schemaDraft();
    const parsed =
      fmt === 'mermaid' ? importFromMermaid(raw) : fmt === 'n8n' ? importFromN8n(raw) : parseFlowGraph(raw);
    if (!parsed) {
      this.schemaError.set(`Could not parse ${fmt.toUpperCase()} input.`);
      return;
    }
    this.pushHistory();
    this.nodes.set(parsed.nodes);
    this.edges.set(parsed.edges);
    this.schemaModalOpen.set(false);
    this.schemaError.set(null);
    this.emitGraph();
    this.fitView();
    this.showNotice(`Imported ${fmt.toUpperCase()} graph`);
  }
  confirmImport(): void {
    this.importFromSchema();
  }
  copyJson(): void {
    navigator.clipboard?.writeText(this.exportJson()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    });
  }
  downloadJson(): void {
    this.triggerDownload(this.exportJson(), 'workflow-graph.json', 'application/json');
  }
  downloadSvg(): void {
    const svg = exportFlowToSvg(
      { nodes: this.nodes(), edges: this.edges() },
      { style: this.edgeStyle(), direction: this.direction(), dark: this.theme() === 'dark' }
    );
    this.triggerDownload(svg, 'workflow-diagram.svg', 'image/svg+xml');
  }
  downloadPng(): void {
    if (typeof document === 'undefined' || typeof Image === 'undefined') return;
    const svg = exportFlowToSvg(
      { nodes: this.nodes(), edges: this.edges() },
      { style: this.edgeStyle(), direction: this.direction(), dark: this.theme() === 'dark' }
    );
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width || 960;
      canvas.height = img.height || 540;
      canvas.getContext('2d')?.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob(png => {
        if (!png) return;
        const pngUrl = URL.createObjectURL(png);
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = 'workflow-diagram.png';
        a.click();
        URL.revokeObjectURL(pngUrl);
      }, 'image/png');
    };
    img.src = url;
  }

  private triggerDownload(content: string, filename: string, mime: string): void {
    if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return;
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  hasSavedDraft(): boolean {
    const key = this.autoSaveKey();
    if (!key || typeof localStorage === 'undefined') return false;
    try {
      return !!localStorage.getItem(key);
    } catch {
      return false;
    }
  }

  restoreDraft(): boolean {
    const key = this.autoSaveKey();
    if (!key || typeof localStorage === 'undefined') return false;
    try {
      const raw = localStorage.getItem(key);
      if (raw && this.importJson(raw)) {
        this.showNotice('Draft restored');
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  undo(): void {
    const stack = this.history();
    if (stack.length === 0) return;
    const prev = stack[stack.length - 1];
    this.future.update(f => [{ label: prev.label, graph: { nodes: this.nodes(), edges: this.edges() } }, ...f]);
    this.history.set(stack.slice(0, -1));
    this.nodes.set(prev.graph.nodes);
    this.edges.set(prev.graph.edges);
    this.emitGraph();
  }
  redo(): void {
    const stack = this.future();
    if (stack.length === 0) return;
    const next = stack[0];
    this.history.update(h => [...h, { label: next.label, graph: { nodes: this.nodes(), edges: this.edges() } }]);
    this.future.set(stack.slice(1));
    this.nodes.set(next.graph.nodes);
    this.edges.set(next.graph.edges);
    this.emitGraph();
  }
  restoreHistoryIndex(index: number): void {
    const stack = this.history();
    if (index < 0 || index >= stack.length) return;
    const target = stack[index];
    const undone = stack.slice(index + 1).reverse();
    this.future.update(f => [
      ...undone,
      { label: target.label, graph: { nodes: this.nodes(), edges: this.edges() } },
      ...f,
    ]);
    this.history.set(stack.slice(0, index));
    this.nodes.set(target.graph.nodes);
    this.edges.set(target.graph.edges);
    this.emitGraph();
  }

  private setSingleSelection(id: string): void {
    this.selectedNodeId.set(id);
    this.selectedNodeIds.set(new Set([id]));
    this.selectedEdgeId.set(null);
    this.nodeSelect.emit(this.nodes().find(n => n.id === id) ?? null);
  }

  private tryCommitEdge(sourceId: string, targetId: string, sourcePort = 'out'): void {
    const srcNode = this.nodes().find(n => n.id === sourceId);
    const tgtNode = this.nodes().find(n => n.id === targetId);
    const validator = this.canConnect();
    if (validator && srcNode && tgtNode && !validator(srcNode, tgtNode, sourcePort)) {
      this.showNotice('Connection rejected by canConnect');
      return;
    }
    if (this.preventCycles() && wouldCreateCycle(this.edges(), sourceId, targetId)) {
      this.showNotice('Cycle blocked (preventCycles enabled)');
      return;
    }
    if (!canAddEdge(this.edges(), sourceId, targetId, this.preventCycles(), sourcePort)) return;
    this.pushHistory('Connected edge');
    this.edges.update(list => [
      ...list,
      {
        id: `edge-${Date.now()}-${list.length + 1}`,
        sourceId,
        targetId,
        ...(sourcePort !== 'out' ? { sourcePort, label: sourcePort } : {}),
      },
    ]);
    this.emitGraph();
  }

  private cancelConnection(): void {
    this.activeWireSource = null;
    this.connectingFrom.set(null);
    this.reconnectingEdge.set(null);
    this.previewPathRef()?.nativeElement.setAttribute('d', '');
    if (
      !this.activeGroupDrag &&
      !this.activePan &&
      !this.activeBoxSelect &&
      !this.activeResize &&
      !this.activeRotate &&
      !this.activeWaypointDrag &&
      !this.activeMinimapDrag
    ) {
      this.detachGlobalListeners();
    }
  }

  private zoomAtPoint(delta: number, focalX: number, focalY: number): void {
    const oldZoom = this.zoom();
    const newZoom = Math.min(2, Math.max(0.25, Number((oldZoom + delta).toFixed(2))));
    if (newZoom === oldZoom) return;
    const wx = (focalX - this.panX()) / oldZoom;
    const wy = (focalY - this.panY()) / oldZoom;
    this.zoom.set(newZoom);
    this.panX.set(Math.round(focalX - wx * newZoom));
    this.panY.set(Math.round(focalY - wy * newZoom));
  }

  private attachGlobalListeners(): void {
    if (this.windowMoveListener) return;
    this.ngZone.runOutsideAngular(() => {
      this.windowMoveListener = (e: PointerEvent) => {
        this.pendingPointer = { clientX: e.clientX, clientY: e.clientY, shiftKey: e.shiftKey };
        if (this.rafId !== null) return;
        this.rafId = requestAnimationFrame(() => {
          this.rafId = null;
          this.flushPointerFrame();
        });
      };
      this.windowUpListener = (e: PointerEvent) => {
        if (this.rafId !== null) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
          this.flushPointerFrame();
        }
        this.finishPointerInteraction(e);
      };
      window.addEventListener('pointermove', this.windowMoveListener, { passive: true });
      window.addEventListener('pointerup', this.windowUpListener);
      window.addEventListener('pointercancel', this.windowUpListener);
    });
  }

  private detachGlobalListeners(): void {
    if (this.windowMoveListener) {
      window.removeEventListener('pointermove', this.windowMoveListener);
      this.windowMoveListener = null;
    }
    if (this.windowUpListener) {
      window.removeEventListener('pointerup', this.windowUpListener);
      window.removeEventListener('pointercancel', this.windowUpListener);
      this.windowUpListener = null;
    }
    this.cachedRect = null;
  }

  private autoPanNearEdges(clientX: number, clientY: number): void {
    const rect = this.cachedRect;
    if (!rect) return;
    const edgeZone = 34;
    const speed = 10;
    let dx = 0;
    let dy = 0;
    if (clientX < rect.left + edgeZone) dx = speed;
    else if (clientX > rect.right - edgeZone) dx = -speed;
    if (clientY < rect.top + edgeZone) dy = speed;
    else if (clientY > rect.bottom - edgeZone) dy = -speed;
    if (dx !== 0 || dy !== 0) {
      const nextX = this.panX() + dx;
      const nextY = this.panY() + dy;
      this.ngZone.run(() => {
        this.panX.set(nextX);
        this.panY.set(nextY);
      });
      const worldEl = this.worldRef()?.nativeElement;
      if (worldEl) worldEl.style.transform = `translate3d(${nextX}px, ${nextY}px, 0) scale(${this.zoom()})`;
      const vpEl = this.viewportRef()?.nativeElement;
      if (vpEl && this.snapEnabled()) vpEl.style.backgroundPosition = `${nextX}px ${nextY}px`;
    }
  }

  private patchConnectedEdgesDom(nodeId: string, virtualOverride: FlowNode): void {
    const svg = this.edgeSvgRef()?.nativeElement;
    if (!svg) return;
    const dir = this.direction();
    const style = this.edgeStyle();
    const autoMode = this.activeConnectorMode() === 'auto';
    const nodeMap = new Map(this.nodes().map(n => [n.id, n]));
    nodeMap.set(nodeId, virtualOverride);
    const obstacles = style === 'smart' ? Array.from(nodeMap.values()) : [];
    for (const edge of this.edges()) {
      if (edge.sourceId !== nodeId && edge.targetId !== nodeId) continue;
      const src = nodeMap.get(edge.sourceId);
      const tgt = nodeMap.get(edge.targetId);
      if (!src || !tgt) continue;
      const pair = autoMode
        ? getNearestPortPair(src, tgt, edge.sourcePort)
        : {
            from: getPortCoords(src, 'out', undefined, undefined, dir, edge.sourcePort),
            to: getPortCoords(tgt, 'in', undefined, undefined, dir),
            direction: dir,
          };
      const d = computeWaypointedEdgePath(pair.from, pair.to, edge.waypoints, style, pair.direction, obstacles);
      svg.querySelector(`[data-edge-hit="${edge.id}"]`)?.setAttribute('d', d);
      svg.querySelector(`[data-edge-line="${edge.id}"]`)?.setAttribute('d', d);
      const labelEl = svg.querySelector(`[data-edge-label="${edge.id}"]`);
      if (labelEl) {
        const mid = computeEdgeMidpoint(pair.from, pair.to);
        labelEl.setAttribute('x', String(mid.x));
        labelEl.setAttribute('y', String(mid.y - 6));
      }
    }
  }

  private flushPointerFrame(): void {
    const pt = this.pendingPointer;
    if (!pt) return;

    if (this.activeMinimapDrag) {
      this.ngZone.run(() => this.panToMinimapPoint(pt.clientX, pt.clientY, this.activeMinimapDrag!.rect));
      return;
    }

    if (this.activeResize) {
      const rs = this.activeResize;
      const z = this.zoom();
      const step = this.snapEnabled() ? 10 : 1;
      const nextW = Math.max(rs.minW, snapToGrid(rs.origW + (pt.clientX - rs.startClientX) / z, step));
      const nextH = Math.max(rs.minH, snapToGrid(rs.origH + (pt.clientY - rs.startClientY) / z, step));
      if (nextW === rs.lastW && nextH === rs.lastH) return;
      rs.lastW = nextW;
      rs.lastH = nextH;
      rs.el.style.width = `${nextW}px`;
      rs.el.style.height = `${nextH}px`;
      const base = this.nodes().find(n => n.id === rs.id);
      if (base) this.patchConnectedEdgesDom(rs.id, { ...base, width: nextW, height: nextH });
      return;
    }

    if (this.activeRotate) {
      const rot = this.activeRotate;
      let deg = Math.round((Math.atan2(pt.clientY - rot.cy, pt.clientX - rot.cx) * 180) / Math.PI + 90);
      const snapDeg = pt.shiftKey ? 15 : 5;
      deg = Math.round(deg / snapDeg) * snapDeg;
      rot.lastDeg = deg;
      rot.el.style.transform = `translate3d(${rot.tx}px, ${rot.ty}px, 0) rotate(${deg}deg)`;
      return;
    }

    if (this.activeWaypointDrag && this.cachedRect) {
      const wd = this.activeWaypointDrag;
      const z = this.zoom();
      const step = this.snapEnabled() ? 10 : 1;
      wd.lastX = snapToGrid((pt.clientX - this.cachedRect.left - this.panX()) / z, step);
      wd.lastY = snapToGrid((pt.clientY - this.cachedRect.top - this.panY()) / z, step);
      this.ngZone.run(() => {
        this.edges.update(list =>
          list.map(e => {
            if (e.id !== wd.edgeId) return e;
            const wps = [...(e.waypoints ?? [])];
            wps[wd.index] = { x: wd.lastX, y: wd.lastY };
            return { ...e, waypoints: wps };
          })
        );
      });
      return;
    }

    if (this.activeGroupDrag) {
      this.autoPanNearEdges(pt.clientX, pt.clientY);
      const drag = this.activeGroupDrag;
      const z = this.zoom();
      const dx = (pt.clientX - drag.startClientX) / z;
      const dy = (pt.clientY - drag.startClientY) / z;
      const step = this.snapEnabled() ? 20 : 1;
      const dragIds = new Set(drag.items.map(i => i.id));
      const movedMap = new Map<string, FlowNode>();
      let changed = false;

      // Smart alignment snap for single-node drag
      let snapDx = 0;
      let snapDy = 0;
      if (drag.items.length === 1) {
        const solo = drag.items[0];
        const rawX = solo.origX + dx;
        const rawY = solo.origY + dy;
        const nObj = this.nodes().find(n => n.id === solo.id);
        if (nObj) {
          const res = computeAlignmentGuides(
            { x: rawX, y: rawY, w: getNodeWidth(nObj), h: getNodeHeight(nObj) },
            this.nodes().filter(n => !dragIds.has(n.id)),
            6
          );
          if (res.snapX !== null) snapDx = res.snapX - snapToGrid(rawX, step);
          if (res.snapY !== null) snapDy = res.snapY - snapToGrid(rawY, step);
          if (
            res.guides.length !== this.alignmentGuides().length ||
            res.guides.some((g, i) => g.pos !== this.alignmentGuides()[i]?.pos)
          ) {
            this.ngZone.run(() => this.alignmentGuides.set(res.guides));
          }
        }
      }

      for (const item of drag.items) {
        const x = snapToGrid(item.origX + dx, step) + snapDx;
        const y = snapToGrid(item.origY + dy, step) + snapDy;
        if (x !== item.lastX || y !== item.lastY) {
          item.lastX = x;
          item.lastY = y;
          changed = true;
          item.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        }
        const real = this.nodes().find(n => n.id === item.id);
        movedMap.set(
          item.id,
          real
            ? { ...real, x: item.lastX, y: item.lastY }
            : { id: item.id, type: 'action', label: '', x: item.lastX, y: item.lastY }
        );
      }
      if (!changed) return;
      drag.moved = true;

      const dir = this.direction();
      const style = this.edgeStyle();
      const autoMode = this.activeConnectorMode() === 'auto';
      const obstacles = style === 'smart' ? this.nodes() : [];
      for (const ref of drag.edgeEls) {
        const src = ref.srcInGroup ? movedMap.get(ref.edge.sourceId) : ref.staticSrc;
        const tgt = ref.tgtInGroup ? movedMap.get(ref.edge.targetId) : ref.staticTgt;
        if (!src || !tgt) continue;
        const pair = autoMode
          ? getNearestPortPair(src, tgt, ref.edge.sourcePort)
          : {
              from: getPortCoords(src, 'out', undefined, undefined, dir, ref.edge.sourcePort),
              to: getPortCoords(tgt, 'in', undefined, undefined, dir),
              direction: dir,
            };
        const d = computeWaypointedEdgePath(pair.from, pair.to, ref.edge.waypoints, style, pair.direction, obstacles);
        ref.hitEl?.setAttribute('d', d);
        ref.lineEl?.setAttribute('d', d);
        if (ref.labelEl) {
          const mid = computeEdgeMidpoint(pair.from, pair.to);
          ref.labelEl.setAttribute('x', String(mid.x));
          ref.labelEl.setAttribute('y', String(mid.y - 6));
        }
      }
      return;
    }

    if (this.activeBoxSelect && this.cachedRect) {
      const box = this.activeBoxSelect;
      const z = this.zoom();
      box.lastWorldX = (pt.clientX - this.cachedRect.left - this.panX()) / z;
      box.lastWorldY = (pt.clientY - this.cachedRect.top - this.panY()) / z;
      if (box.rectEl) {
        box.rectEl.style.left = `${Math.min(box.startWorldX, box.lastWorldX)}px`;
        box.rectEl.style.top = `${Math.min(box.startWorldY, box.lastWorldY)}px`;
        box.rectEl.style.width = `${Math.abs(box.lastWorldX - box.startWorldX)}px`;
        box.rectEl.style.height = `${Math.abs(box.lastWorldY - box.startWorldY)}px`;
      }
      return;
    }

    if (this.activePan) {
      const pan = this.activePan;
      const nextX = Math.round(pan.origPanX + (pt.clientX - pan.startClientX));
      const nextY = Math.round(pan.origPanY + (pt.clientY - pan.startClientY));
      if (nextX === pan.lastPanX && nextY === pan.lastPanY) return;
      pan.lastPanX = nextX;
      pan.lastPanY = nextY;
      pan.moved = true;
      const worldEl = this.worldRef()?.nativeElement;
      if (worldEl) worldEl.style.transform = `translate3d(${nextX}px, ${nextY}px, 0) scale(${this.zoom()})`;
      const vpEl = this.viewportRef()?.nativeElement;
      if (vpEl && this.snapEnabled()) vpEl.style.backgroundPosition = `${nextX}px ${nextY}px`;
      return;
    }

    const activeSrc =
      this.connectingFrom() ??
      (this.reconnectingEdge()
        ? { nodeId: this.reconnectingEdge()!.sourceId, port: this.reconnectingEdge()!.sourcePort ?? 'out' }
        : null);
    if (activeSrc && this.cachedRect) {
      const src = this.nodes().find(n => n.id === activeSrc.nodeId);
      const preview = this.previewPathRef()?.nativeElement;
      if (src && preview) {
        if (this.activeWireSource) this.wireMoved = true;
        const z = this.zoom();
        const cursor = {
          x: (pt.clientX - this.cachedRect.left - this.panX()) / z,
          y: (pt.clientY - this.cachedRect.top - this.panY()) / z,
        };
        const from = getPortCoords(src, 'out', undefined, undefined, this.direction(), activeSrc.port);
        preview.setAttribute('d', computeEdgePath(from, cursor, this.edgeStyle(), this.direction()));
      }
    }
  }

  private finishPointerInteraction(event: PointerEvent): void {
    const drag = this.activeGroupDrag;
    const pan = this.activePan;
    const box = this.activeBoxSelect;
    const resize = this.activeResize;
    const rotate = this.activeRotate;
    const wpDrag = this.activeWaypointDrag;
    const mmDrag = this.activeMinimapDrag;
    const wireSrc = this.activeWireSource;
    const rec = this.reconnectingEdge();

    this.activeGroupDrag = null;
    this.activePan = null;
    this.activeBoxSelect = null;
    this.activeResize = null;
    this.activeRotate = null;
    this.activeWaypointDrag = null;
    this.activeMinimapDrag = null;
    this.pendingPointer = null;
    this.alignmentGuides.set([]);

    if (mmDrag || wpDrag) {
      this.detachGlobalListeners();
      if (wpDrag) {
        this.ngZone.run(() => this.emitGraph());
      }
      return;
    }

    if (resize) {
      this.detachGlobalListeners();
      if (resize.lastW !== resize.origW || resize.lastH !== resize.origH) {
        this.ngZone.run(() => {
          this.pushHistory();
          this.nodes.update(list =>
            list.map(n => (n.id === resize.id ? { ...n, width: resize.lastW, height: resize.lastH } : n))
          );
          this.emitGraph();
        });
      }
      return;
    }

    if (rotate) {
      this.detachGlobalListeners();
      this.ngZone.run(() => {
        this.pushHistory();
        this.nodes.update(list => list.map(n => (n.id === rotate.id ? { ...n, rotation: rotate.lastDeg } : n)));
        this.emitGraph();
      });
      return;
    }

    if (drag) {
      for (const item of drag.items) item.el.classList.remove('is-dragging');
      this.detachGlobalListeners();
      if (drag.moved) {
        const posMap = new Map(drag.items.map(i => [i.id, { x: i.lastX, y: i.lastY }]));
        this.ngZone.run(() => {
          this.pushHistory();
          let updated = this.nodes().map(n => (posMap.has(n.id) ? { ...n, ...posMap.get(n.id)! } : n));
          // Re-parent single dragged node into/out of groups & auto-expand parent groups
          if (drag.items.length === 1) {
            const movedId = drag.items[0].id;
            const movedNode = updated.find(n => n.id === movedId);
            if (movedNode && movedNode.kind !== 'group') {
              const groups = updated.filter(n => n.kind === 'group');
              const host = findContainingGroup(movedNode, groups);
              updated = updated.map(n => (n.id === movedId ? { ...n, parentId: host?.id } : n));
              if (host) {
                updated = expandAncestorGroups(movedId, updated, 28, 36);
              }
            }
          }
          this.nodes.set(updated);
          this.emitGraph();
        });
      }
      return;
    }

    if (box) {
      if (box.rectEl) box.rectEl.hidden = true;
      this.detachGlobalListeners();
      const x1 = Math.min(box.startWorldX, box.lastWorldX);
      const x2 = Math.max(box.startWorldX, box.lastWorldX);
      const y1 = Math.min(box.startWorldY, box.lastWorldY);
      const y2 = Math.max(box.startWorldY, box.lastWorldY);
      this.ngZone.run(() => {
        const hits = this.nodes().filter(
          n => n.x + getNodeWidth(n) >= x1 && n.x <= x2 && n.y + getNodeHeight(n) >= y1 && n.y <= y2
        );
        this.selectedNodeIds.set(new Set(hits.map(n => n.id)));
        this.selectedNodeId.set(hits.length === 1 ? hits[0].id : null);
        this.selectedEdgeId.set(null);
      });
      return;
    }

    if (pan) {
      this.detachGlobalListeners();
      this.ngZone.run(() => {
        this.isPanning.set(false);
        if (pan.moved) {
          this.panX.set(pan.lastPanX);
          this.panY.set(pan.lastPanY);
        }
      });
      return;
    }

    if ((wireSrc && this.wireMoved) || rec) {
      const targetEl = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
      const targetId = targetEl?.closest('[data-port-in]')?.getAttribute('data-port-in');
      this.activeWireSource = null;
      this.detachGlobalListeners();
      this.ngZone.run(() => {
        if (rec && targetId) {
          if (
            canAddEdge(
              this.edges().filter(e => e.id !== rec.id),
              rec.sourceId,
              targetId,
              this.preventCycles(),
              rec.sourcePort
            )
          ) {
            this.pushHistory();
            this.edges.update(list => list.map(e => (e.id === rec.id ? { ...e, targetId } : e)));
            this.emitGraph();
          }
        } else if (wireSrc && targetId) {
          this.tryCommitEdge(wireSrc.nodeId, targetId, wireSrc.port);
        }
        this.cancelConnection();
      });
    } else if (!this.connectingFrom()) {
      this.detachGlobalListeners();
    }
  }

  private pushCoalescedHistory(key: string): void {
    const now = Date.now();
    if (this.lastInspectorHistoryKey === key && now - this.lastInspectorHistoryTs < 600) {
      this.lastInspectorHistoryTs = now;
      return;
    }
    this.lastInspectorHistoryKey = key;
    this.lastInspectorHistoryTs = now;
    this.pushHistory(
      key.startsWith('node:') ? 'Edited node' : key.startsWith('edge:') ? 'Edited edge' : 'Updated graph'
    );
  }
  private pushHistory(label = 'Graph edit'): void {
    this.history.update(h => [
      ...h.slice(-29),
      { label, graph: { nodes: this.nodes().map(n => ({ ...n })), edges: this.edges().map(e => ({ ...e })) } },
    ]);
    this.future.set([]);
  }
  private showNotice(msg: string): void {
    this.notice.set(msg);
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => this.notice.set(null), 2600);
  }
  private emitGraph(): void {
    const g: FlowGraph = { nodes: this.nodes(), edges: this.edges() };
    this.graphChange.emit(g);
    const safeGraph = redactFlowSecrets(g);
    this.collabAdapter()?.broadcastGraph(safeGraph);
    const key = this.autoSaveKey();
    if (key && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(key, serializeFlowGraph(safeGraph));
        this.draftSavedAt.set(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      } catch {
        // Ignore storage quota errors
      }
    }
  }
}

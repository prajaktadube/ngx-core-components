export const FLOW_EDITOR_STYLES = `
:host { display: block; width: 100%; }
.ngx-flow {
  position: relative; display: flex; flex-direction: column; min-width: 0;
  border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;
  background: #f8fafc; color: #0f172a; font-family: inherit;
}
.flow-toolbar {
  display: flex; flex-wrap: wrap; justify-content: space-between; gap: 5px 8px;
  padding: 6px 10px; background: #fff; border-bottom: 1px solid #e2e8f0;
}
.tb-group, .tb-seg { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.tb-seg { padding-right: 4px; border-right: 1px solid #e2e8f0; }
.tb-label, .zoom-readout { font-size: 11px; font-weight: 700; color: #64748b; min-width: 30px; text-align: center; }
.tb-btn {
  display: inline-flex; align-items: center; gap: 3px; min-height: 26px; padding: 2px 7px;
  border-radius: 6px; border: 1px solid #cbd5e1; background: #fff; color: #334155;
  font: inherit; font-size: 11px; font-weight: 600; white-space: nowrap; cursor: pointer;
}
.tb-btn:hover:not(:disabled) { border-color: #4f46e5; background: #eef2ff; }
.tb-btn.active { background: #4f46e5; border-color: #4f46e5; color: #fff; }
.tb-btn.run-btn { color: #047857; border-color: #6ee7b7; background: #ecfdf5; }
.tb-btn.run-btn.running { color: #fff; background: #dc2626; border-color: #dc2626; }
.tb-btn.danger { color: #dc2626; border-color: #fecaca; }
.tb-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.tb-search {
  width: 100px; min-height: 26px; padding: 2px 7px; border-radius: 6px;
  border: 1px solid #cbd5e1; font: inherit; font-size: 11px; background: #fff; color: #0f172a;
}
.flow-body { display: flex; flex: 1; min-height: 0; min-width: 0; position: relative; }
.flow-palette {
  width: 176px; flex-shrink: 0; padding: 10px; background: #fff; border-right: 1px solid #e2e8f0;
  display: flex; flex-direction: column; gap: 8px; overflow-y: auto; font-size: 12px;
}
.pal-cat { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-top: 4px; }
.pal-item {
  display: flex; align-items: center; gap: 6px; padding: 6px 8px; border-radius: 8px;
  border: 1px solid #e2e8f0; border-left-width: 3px; background: #f8fafc;
  color: inherit; font: inherit; font-size: 12px; font-weight: 600; cursor: grab; text-align: left;
}
.pal-item:hover { border-color: #4f46e5; background: #eef2ff; }
.flow-viewport {
  flex: 1; min-width: 0; position: relative; overflow: hidden; outline: none;
  touch-action: none; cursor: grab; background-color: #f8fafc;
}
.flow-viewport.is-panning { cursor: grabbing; }
.flow-viewport.is-selecting, .flow-viewport.is-connecting { cursor: crosshair; }
.flow-viewport.snap-grid.bg-dots { background-image: radial-gradient(#cbd5e1 1px, transparent 1px); }
.flow-viewport.bg-lines {
  background-image: linear-gradient(to right, rgba(148, 163, 184, 0.22) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(148, 163, 184, 0.22) 1px, transparent 1px);
}
.flow-viewport.bg-cross {
  background-image: radial-gradient(#94a3b8 1.2px, transparent 1.2px),
    linear-gradient(to right, rgba(148, 163, 184, 0.14) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(148, 163, 184, 0.14) 1px, transparent 1px);
}
.flow-viewport.bg-none { background-image: none; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; }
.node-resize-handle {
  position: absolute; right: 2px; bottom: 2px; width: 11px; height: 11px;
  border-right: 2.5px solid #4f46e5; border-bottom: 2.5px solid #4f46e5;
  border-radius: 0 0 4px 0; cursor: nwse-resize; touch-action: none; z-index: 15;
}
.node-rotate-handle {
  position: absolute; top: -22px; left: 50%; transform: translateX(-50%);
  width: 14px; height: 14px; border-radius: 50%; border: 2px solid #4f46e5;
  background: #fff; cursor: grab; padding: 0; font-size: 8px; line-height: 1;
  display: grid; place-items: center; color: #4f46e5; touch-action: none; z-index: 15;
}
.node-rotate-handle::after {
  content: ''; position: absolute; top: 12px; left: 50%; transform: translateX(-50%);
  width: 1.5px; height: 9px; background: #4f46e5;
}
.edge-waypoint { fill: #fff; stroke: #4f46e5; stroke-width: 2; pointer-events: auto; cursor: move; }
.edge-waypoint:hover { fill: #4f46e5; }
.edge-add-wp { fill: #eef2ff; stroke: #4f46e5; stroke-width: 1.5; pointer-events: auto; cursor: copy; }
.edge-end-label { font-size: 9px; font-weight: 700; fill: #64748b; pointer-events: none; }
.edge-hover-edit { opacity: 0; transition: opacity 0.12s ease; pointer-events: auto; cursor: pointer; }
.edge-group:hover .edge-hover-edit, .edge-group.selected .edge-hover-edit { opacity: 1; }
.history-popover {
  position: absolute; top: 10px; right: 12px; width: 220px; max-height: 240px; overflow-y: auto;
  padding: 8px; border-radius: 10px; border: 1px solid #cbd5e1; background: #fff;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.16); display: flex; flex-direction: column; gap: 3px; z-index: 34; font-size: 11px;
}
.hist-row {
  display: flex; justify-content: space-between; align-items: center; padding: 4px 6px;
  border-radius: 6px; border: none; background: transparent; color: inherit; font: inherit; cursor: pointer; text-align: left;
}
.hist-row:hover { background: #eef2ff; }
.hist-row.is-future { opacity: 0.55; }
.ngx-flow.dark .history-popover { background: #1e293b; border-color: #334155; color: #f8fafc; }
.flow-world { position: absolute; inset: 0; transform-origin: 0 0; will-change: transform; }
.flow-lane {
  position: absolute; border: 1px dashed #cbd5e1; border-radius: 10px;
  background: rgba(148, 163, 184, 0.06); pointer-events: none;
}
.lane-title {
  position: absolute; left: 10px; top: 10px; font-size: 11px; font-weight: 800;
  text-transform: uppercase; letter-spacing: 0.5px; color: #475569;
  background: rgba(255, 255, 255, 0.85); padding: 2px 7px; border-radius: 6px;
}
.flow-edges { position: absolute; top: 0; left: 0; width: 1px; height: 1px; pointer-events: none; overflow: visible; }
.edge-hit { fill: none; stroke: transparent; stroke-width: 16; pointer-events: stroke; cursor: pointer; }
.edge-line { fill: none; stroke: #64748b; stroke-width: 2; }
.edge-group.animated .edge-line { stroke-dasharray: 8 5; animation: ngx-flow-dash 0.7s linear infinite; }
.edge-group.selected .edge-line, .edge-group.run-active .edge-line { stroke: #4f46e5; stroke-width: 3; }
@keyframes ngx-flow-dash { to { stroke-dashoffset: -13; } }
.edge-preview { fill: none; stroke: #4f46e5; stroke-width: 2.25; stroke-dasharray: 6 4; }
.edge-label {
  font-size: 11px; font-weight: 600; fill: #475569; pointer-events: auto; cursor: text;
  paint-order: stroke; stroke: #f8fafc; stroke-width: 4px; stroke-linejoin: round;
}
.edge-reconnect { fill: #4f46e5; stroke: #fff; stroke-width: 2; pointer-events: auto; cursor: grab; }
.inline-edge-edit {
  position: absolute; transform: translate(-50%, -50%); padding: 3px 6px; border-radius: 6px;
  border: 1.5px solid #4f46e5; background: #fff; font: inherit; font-size: 11px; z-index: 35; min-width: 90px;
}
.guide-line { position: absolute; background: #ec4899; pointer-events: none; z-index: 32; }
.guide-x { width: 1px; top: -4000px; height: 8000px; }
.guide-y { height: 1px; left: -4000px; width: 8000px; }
.select-box { position: absolute; border: 1.5px dashed #4f46e5; background: rgba(79, 70, 229, 0.1); pointer-events: none; z-index: 30; }
.flow-node {
  position: absolute; top: 0; left: 0; box-sizing: border-box; padding: 8px 12px;
  border-radius: 10px; border: 1px solid #cbd5e1; border-left-width: 4px; background: #fff;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08); cursor: grab; user-select: none;
  display: flex; flex-direction: column; justify-content: center; contain: layout style; z-index: 5;
}
.flow-node.kind-group {
  background: rgba(79, 70, 229, 0.05); border-style: dashed; border-color: #6366f1;
  border-left-width: 1.5px; box-shadow: none; justify-content: flex-start; z-index: 1;
}
.flow-node.kind-note {
  background: #fef9c3; border-color: #eab308; border-left-width: 3px; color: #713f12;
  justify-content: flex-start; z-index: 3;
}
.flow-node.is-dragging { cursor: grabbing; will-change: transform; z-index: 25; box-shadow: 0 12px 24px rgba(15, 23, 42, 0.18); }
.flow-node.selected { border-color: #4f46e5; box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.3); z-index: 12; }
.flow-node.is-locked { border-style: double; cursor: default; }
.flow-node.search-hit { box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.55); }
.flow-node.run-running, .flow-node.run-paused { border-color: #4f46e5; box-shadow: 0 0 0 4px rgba(79, 70, 229, 0.35); }
.flow-node.run-success { border-color: #10b981; box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.3); }
.flow-node.run-error { border-color: #ef4444; box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.3); }
.flow-node.run-skipped { opacity: 0.48; }
.group-head { display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 6px; }
.mini-toggle { border: none; background: rgba(99, 102, 241, 0.14); color: #4338ca; border-radius: 4px; cursor: pointer; font-size: 10px; font-weight: 700; padding: 1px 5px; }
.badge-strip { position: absolute; top: -9px; right: 6px; display: flex; gap: 3px; align-items: center; }
.exec-badge, .issue-dot, .bp-dot, .lock-dot, .comment-dot {
  min-width: 17px; height: 17px; padding: 0 3px; border-radius: 999px;
  display: grid; place-items: center; font-size: 9px; font-weight: 800; color: #fff;
}
.exec-badge[data-status='running'], .exec-badge[data-status='paused'] { background: #4f46e5; }
.exec-badge[data-status='success'] { background: #10b981; }
.exec-badge[data-status='error'], .bp-dot { background: #ef4444; }
.exec-badge[data-status='skipped'] { background: #94a3b8; }
.issue-dot { background: #f59e0b; }
.lock-dot { background: #475569; }
.comment-dot { background: #0284c7; border: none; cursor: pointer; }
.node-header { display: flex; align-items: center; gap: 4px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; }
.node-title { font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.node-desc { font-size: 11px; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.kind-note .node-desc { white-space: pre-wrap; color: #854d0e; margin-top: 3px; }
.flow-port { position: absolute; width: 13px; height: 13px; border-radius: 50%; border: 2px solid #4f46e5; background: #fff; cursor: crosshair; padding: 0; touch-action: none; }
.flow-viewport:not(.dir-tb) .port-in { top: 50%; left: -7px; transform: translateY(-50%); }
.flow-viewport:not(.dir-tb) .port-out { right: -7px; transform: translateY(-50%); }
.flow-viewport.dir-tb .port-in { top: -7px; left: 50%; transform: translateX(-50%); }
.flow-viewport.dir-tb .port-out { bottom: -7px; transform: translateX(-50%); }
.flow-port.active, .flow-port.connecting, .flow-port:hover { background: #4f46e5; }
.port-tag {
  position: absolute; left: 14px; top: 50%; transform: translateY(-50%); font-size: 9px; font-weight: 700;
  color: #475569; background: rgba(248, 250, 252, 0.92); padding: 0 3px; border-radius: 3px; pointer-events: none;
}
.flow-viewport.dir-tb .port-tag { left: 50%; top: 14px; transform: translateX(-50%); }
.remote-cursor { position: absolute; top: 0; left: 0; pointer-events: none; z-index: 40; display: flex; align-items: flex-start; gap: 2px; transition: transform 0.25s linear; }
.cursor-tag { padding: 1px 6px; border-radius: 999px; color: #fff; font-size: 10px; font-weight: 700; white-space: nowrap; }
.align-bar {
  position: absolute; top: 10px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 4px;
  padding: 5px 8px; border-radius: 10px; border: 1px solid #cbd5e1; background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12); z-index: 26;
}
.align-count { font-size: 11px; font-weight: 700; color: #4f46e5; padding-right: 4px; }
.flow-hud-left { position: absolute; bottom: 10px; left: 12px; display: flex; flex-wrap: wrap; align-items: center; gap: 5px; max-width: calc(100% - 190px); z-index: 22; }
.hud-pill, .connect-hint, .notice-pill, .issue-pill { padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 600; }
.hud-pill { background: rgba(255, 255, 255, 0.92); border: 1px solid #cbd5e1; color: #475569; }
.connect-hint { background: #4f46e5; color: #fff; }
.notice-pill, .issue-pill { background: #fef3c7; border: 1px solid #f59e0b; color: #92400e; cursor: pointer; font-family: inherit; }
.issue-pill.is-error { background: #fee2e2; border-color: #ef4444; color: #991b1b; }
.issues-popover {
  position: absolute; bottom: 42px; left: 12px; width: 260px; max-height: 180px; overflow-y: auto;
  padding: 8px; border-radius: 10px; border: 1px solid #cbd5e1; background: #fff;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.16); display: flex; flex-direction: column; gap: 4px; z-index: 30; font-size: 11px;
}
.issue-row { display: flex; gap: 6px; text-align: left; padding: 4px 6px; border-radius: 6px; border: none; background: transparent; color: inherit; font: inherit; cursor: pointer; }
.issue-row:hover { background: #f1f5f9; }
.err-txt { color: #dc2626; }
.flow-minimap {
  position: absolute; right: 12px; bottom: 12px; width: 150px; height: 88px; border-radius: 8px;
  border: 1px solid #cbd5e1; background: rgba(255, 255, 255, 0.92); padding: 4px; cursor: pointer; z-index: 22;
}
.flow-minimap svg { width: 100%; height: 100%; display: block; }
.mm-edge { fill: none; stroke: #94a3b8; stroke-width: 6; }
.mm-viewport { fill: rgba(79, 70, 229, 0.12); stroke: #4f46e5; stroke-width: 8; }
.flow-inspector {
  width: 268px; flex-shrink: 0; padding: 12px; background: #fff; border-left: 1px solid #e2e8f0;
  display: flex; flex-direction: column; gap: 8px; font-size: 12px; overflow-y: auto;
}
.insp-tabs { display: flex; gap: 4px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
.insp-head, .run-log-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.insp-head-actions, .modal-actions, .swatch-row, .var-chips { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.var-chip { padding: 2px 6px; border-radius: 4px; border: 1px solid #c7d2fe; background: #eef2ff; color: #4338ca; font-size: 10px; font-family: monospace; cursor: pointer; }
.swatch-btn { width: 17px; height: 17px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; padding: 0; }
.swatch-btn.active { border-color: #0f172a; transform: scale(1.12); }
.insp-field { display: flex; flex-direction: column; gap: 3px; font-weight: 600; color: #475569; }
.insp-check { display: inline-flex; align-items: center; gap: 5px; font-weight: 600; color: #475569; cursor: pointer; }
.insp-input { padding: 5px 7px; border-radius: 6px; border: 1px solid #cbd5e1; font: inherit; font-size: 12px; background: #fff; color: #0f172a; }
.insp-textarea { font-family: 'Cascadia Code', Consolas, monospace; font-size: 11px; resize: vertical; }
.insp-error { font-size: 11px; color: #dc2626; font-weight: 600; }
.insp-coords { font-size: 10px; color: #64748b; font-family: monospace; }
.comment-card { padding: 6px 8px; border-radius: 7px; background: #f8fafc; border: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 2px; }
.comment-meta { display: flex; justify-content: space-between; font-size: 10px; color: #64748b; }
.run-log { border-top: 1px solid #e2e8f0; background: #fff; padding: 6px 12px; display: flex; flex-direction: column; gap: 5px; font-size: 11px; }
.run-log-items { display: flex; flex-wrap: wrap; gap: 5px; }
.log-chip { padding: 2px 8px; border-radius: 999px; border: none; background: #ecfdf5; color: #047857; font: inherit; font-weight: 600; cursor: pointer; }
.log-chip[data-status='running'], .log-chip[data-status='paused'] { background: #eef2ff; color: #4f46e5; }
.log-chip[data-status='skipped'] { background: #f1f5f9; color: #64748b; }
.log-payload { margin: 0; padding: 6px 8px; border-radius: 6px; background: #0f172a; color: #e2e8f0; font-size: 11px; overflow-x: auto; max-height: 110px; }
.flow-modal-backdrop { position: absolute; inset: 0; background: rgba(15, 23, 42, 0.48); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 50; }
.flow-modal { width: min(560px, 100%); background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.ngx-flow.dark { background: #0f172a; border-color: #334155; color: #f8fafc; }
.ngx-flow.dark .flow-toolbar, .ngx-flow.dark .flow-inspector, .ngx-flow.dark .flow-palette,
.ngx-flow.dark .flow-node:not(.kind-note):not(.kind-group), .ngx-flow.dark .flow-modal,
.ngx-flow.dark .run-log, .ngx-flow.dark .issues-popover, .ngx-flow.dark .align-bar { background: #1e293b; border-color: #334155; color: #f8fafc; }
.ngx-flow.dark .flow-viewport { background-color: #0f172a; }
.ngx-flow.dark .flow-viewport.snap-grid.bg-dots { background-image: radial-gradient(#334155 1px, transparent 1px); }
.ngx-flow.dark .flow-viewport.bg-lines {
  background-image: linear-gradient(to right, rgba(71, 85, 105, 0.35) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(71, 85, 105, 0.35) 1px, transparent 1px);
}
.ngx-flow.dark .flow-viewport.bg-cross {
  background-image: radial-gradient(#475569 1.2px, transparent 1.2px),
    linear-gradient(to right, rgba(71, 85, 105, 0.22) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(71, 85, 105, 0.22) 1px, transparent 1px);
}
.ngx-flow.dark .edge-label { fill: #cbd5e1; stroke: #0f172a; }
.ngx-flow.dark .port-tag, .ngx-flow.dark .lane-title { background: rgba(15, 23, 42, 0.9); color: #cbd5e1; }
.ngx-flow.dark .tb-btn:not(.active):not(.run-btn), .ngx-flow.dark .insp-input, .ngx-flow.dark .tb-search, .ngx-flow.dark .pal-item, .ngx-flow.dark .comment-card { background: #0f172a; border-color: #475569; color: #f8fafc; }
.ngx-flow.dark .hud-pill, .ngx-flow.dark .flow-minimap { background: rgba(15, 23, 42, 0.92); border-color: #334155; color: #cbd5e1; }
@media (max-width: 768px) {
  .flow-toolbar { flex-wrap: nowrap; overflow-x: auto; }
  .tb-group, .tb-seg { flex-wrap: nowrap; }
  .tb-text { display: none; }
  .flow-body { flex-direction: column; }
  .flow-palette { width: 100%; max-height: 110px; flex-direction: row; flex-wrap: nowrap; overflow-x: auto; border-right: none; border-bottom: 1px solid #e2e8f0; }
  .flow-inspector { width: 100%; max-height: 44%; box-sizing: border-box; border-left: none; border-top: 1px solid #e2e8f0; }
  .flow-minimap { width: 112px; height: 66px; }
}
`;

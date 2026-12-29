<template>
  <aside class="editor-sidebar" aria-label="Панель інструментів">
    <!-- SVG Icon Definitions -->
    <svg style="display: none;" aria-hidden="true">
      <!-- Mode icons -->
      <symbol id="mode-original-plan-icon" viewBox="0 0 24 24">
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
        <path d="M9.5 21v-6h5v6" />
      </symbol>
      <symbol id="mode-power-sockets-icon" viewBox="0 0 24 24">
        <path d="M12 22v-5" />
        <path d="M9 8V2" />
        <path d="M15 8V2" />
        <path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />
      </symbol>
      <symbol id="mode-light-icon" viewBox="0 0 24 24">
        <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
        <path d="M9 18h6" />
        <path d="M10 22h4" />
      </symbol>
      <symbol id="mode-switches-icon" viewBox="0 0 24 24">
        <rect x="2" y="6" width="20" height="12" rx="6" />
        <circle cx="8" cy="12" r="2.2" />
        <path d="M14 12h4" />
      </symbol>
      <symbol id="mode-auto-routing-icon" viewBox="0 0 24 24">
        <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
        <path d="M5 3v4" />
        <path d="M19 17v4" />
        <path d="M3 5h4" />
        <path d="M17 19h4" />
      </symbol>

      <!-- Tool icons -->
      <symbol id="wall-icon" viewBox="0 0 24 24">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18" />
        <path d="M3 15h18" />
        <path d="M9 3v6" />
        <path d="M15 9v6" />
        <path d="M9 15v6" />
      </symbol>
      <symbol id="door-icon" viewBox="0 0 24 24">
        <path d="M18 20V6a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v14" />
        <path d="M2 20h20" />
        <path d="M14 12h.01" />
      </symbol>
      <symbol id="window-icon" viewBox="0 0 24 24">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 12h18" />
        <path d="M12 3v18" />
      </symbol>
      <symbol id="socket-icon" viewBox="0 0 24 24">
        <rect x="4" y="4" width="16" height="16" rx="4" />
        <circle cx="9.5" cy="12" r="1.3" fill="currentColor" stroke="none" />
        <circle cx="14.5" cy="12" r="1.3" fill="currentColor" stroke="none" />
      </symbol>
      <symbol id="panel-icon" viewBox="0 0 24 24">
        <rect x="5" y="2" width="14" height="20" rx="2" />
        <path d="M9 6h6" />
        <path d="M9 10h6" />
        <path d="M9 14h6" />
        <path d="M9 18h6" />
      </symbol>
      <symbol id="single-switch-icon" viewBox="0 0 24 24">
        <rect x="2" y="6" width="20" height="12" rx="6" />
        <circle cx="8" cy="12" r="2.2" />
        <path d="M14 12h4" />
      </symbol>
      <symbol id="double-switch-icon" viewBox="0 0 24 24">
        <rect x="2" y="6" width="20" height="12" rx="6" />
        <circle cx="8" cy="12" r="2" />
        <circle cx="16" cy="12" r="2" />
      </symbol>
      <symbol id="ceiling-light-icon" viewBox="0 0 24 24">
        <path d="M12 2v5" />
        <path d="M6 14a6 6 0 0 1 12 0Z" />
        <path d="M12 14v6" />
        <path d="M9 20h6" />
      </symbol>
      <symbol id="wall-light-icon" viewBox="0 0 24 24">
        <path d="M9 3h6v5H9z" />
        <path d="M12 8v3" />
        <path d="M7 11h10l2 5H5z" />
      </symbol>
    </svg>

    <nav class="sidebar-modes">
      <div
          v-for="mode in modes"
          :key="mode.key"
          class="mode-group"
          :class="{
            'active': currentMode === mode.key,
            'disabled': isModeDisabled(mode),
            'important': mode.key === 'auto-routing'
          }"
      >
        <button
            type="button"
            class="mode-header"
            :disabled="isModeDisabled(mode)"
            :title="modeTitle(mode)"
            :aria-expanded="mode.tools.length ? expandedMode === mode.key : undefined"
            @click="toggleMode(mode)"
        >
          <svg class="mode-icon">
            <use :href="'#mode-' + mode.key + '-icon'" />
          </svg>
          <span class="mode-label">{{ mode.label }}</span>
          <span v-if="mode.tools.length" class="mode-indicator" aria-hidden="true">
            {{ expandedMode === mode.key ? '−' : '+' }}
          </span>
          <span v-else class="mode-indicator auto-arrow" aria-hidden="true">→</span>
        </button>

        <div
            v-if="mode.tools.length && expandedMode === mode.key && !isModeDisabled(mode)"
            class="mode-tools"
        >
          <button
              v-for="tool in mode.tools"
              :key="tool.name"
              type="button"
              class="tool-button"
              :class="{ 'active': currentTool === tool.name }"
              @click="selectTool(tool, mode)"
          >
            <svg class="tool-icon">
              <use :href="'#' + tool.name + '-icon'" />
            </svg>
            <span>{{ tool.label }}</span>
          </button>
        </div>
      </div>
    </nav>

    <section class="sidebar-settings">
      <div class="settings-title">{{ settingsTitle }}</div>
      <div class="settings-body">
        <slot name="settings" />
      </div>
    </section>
  </aside>
</template>

<script>
import { nextTick } from 'vue';

export default {
  name: 'ToolSidebar',
  props: {
    modes: {
      type: Array,
      required: true
    },
    currentMode: {
      type: String,
      default: null
    },
    currentTool: {
      type: String,
      default: null
    },
    disabled: {
      type: Boolean,
      default: false
    },
    settingsTitle: {
      type: String,
      default: 'Налаштування'
    }
  },
  emits: ['mode-selected', 'tool-selected'],
  data() {
    return {
      expandedMode: null
    };
  },
  watch: {
    currentMode: {
      immediate: true,
      handler(mode) {
        const current = this.modes.find(item => item.key === mode);
        this.expandedMode = current && current.tools.length ? mode : null;
      }
    }
  },
  methods: {
    isModeDisabled(mode) {
      return this.disabled && mode.key !== 'original-plan';
    },
    modeTitle(mode) {
      if (this.isModeDisabled(mode)) {
        return 'Спочатку створіть план квартири та хоча б одну кімнату';
      }
      if (mode.key === 'auto-routing') {
        return 'Автоматично прокладе мережі та з’єднає прилади';
      }
      return mode.label;
    },
    toggleMode(mode) {
      if (this.isModeDisabled(mode)) return;
      if (this.currentMode !== mode.key) {
        this.expandedMode = mode.tools.length ? mode.key : null;
        this.$emit('mode-selected', mode.key);
      } else if (mode.tools.length) {
        this.expandedMode = this.expandedMode === mode.key ? null : mode.key;
      }
    },
    selectTool(tool, mode) {
      if (this.isModeDisabled(mode)) return;
      if (this.currentMode !== mode.key) {
        this.$emit('mode-selected', mode.key);
        nextTick(() => this.$emit('tool-selected', tool.name));
      } else {
        this.$emit('tool-selected', tool.name);
      }
    }
  }
};
</script>

<style scoped>
.editor-sidebar {
  width: 284px;
  min-width: 284px;
  max-width: 284px;
  flex: 0 0 284px;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #f9fafb 0%, #eef0f3 55%, #e9ebef 100%);
  color: #26272b;
  border-right: 1px solid rgba(0, 0, 0, 0.07);
  overflow: hidden;
  z-index: 100;
  font-family: inherit;
}

.sidebar-modes {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 10px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 0, 0, 0.18) transparent;
}

.sidebar-modes::-webkit-scrollbar {
  width: 5px;
}

.sidebar-modes::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.16);
  border-radius: 999px;
}

.mode-group {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.mode-group.important {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
}

.mode-header {
  width: 100%;
  min-height: 44px;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 0 14px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: #2b2c31;
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.2;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}

.mode-header:hover:not(:disabled) {
  background: rgba(0, 0, 0, 0.055);
}

.mode-header:focus-visible {
  outline: 2px solid #5b6178;
  outline-offset: 2px;
}

.mode-label {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mode-icon {
  width: 19px;
  height: 19px;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.mode-indicator {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  font-weight: 400;
  line-height: 1;
  color: #757983;
  transition: color 0.16s ease;
}

.mode-indicator.auto-arrow {
  font-size: 15px;
}

/* Active (expanded) mode: black pill like the reference */
.mode-group.active > .mode-header {
  background: #1b1c1f;
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
}

.mode-group.active > .mode-header .mode-indicator {
  color: #ffffff;
}

.mode-group.active > .mode-header:hover:not(:disabled) {
  background: #26272b;
}

/* Disabled mode */
.mode-group.disabled > .mode-header {
  color: #989ba3;
  cursor: not-allowed;
}

.mode-group.disabled > .mode-header .mode-indicator {
  color: #b0b3ba;
}

.mode-group.disabled > .mode-header:hover {
  background: transparent;
}

/* Important automatic routing button */
.mode-group.important > .mode-header {
  background: linear-gradient(135deg, #e18465 0%, #cf5f4c 100%);
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 6px 16px rgba(207, 95, 76, 0.32);
}

.mode-group.important > .mode-header .mode-indicator {
  color: #ffffff;
}

.mode-group.important > .mode-header:hover:not(:disabled) {
  background: linear-gradient(135deg, #ea9074 0%, #d96a56 100%);
  box-shadow: 0 8px 20px rgba(207, 95, 76, 0.4);
  transform: translateY(-1px);
}

.mode-group.important.active > .mode-header {
  background: linear-gradient(135deg, #d97458 0%, #bf4f3d 100%);
  box-shadow: 0 0 0 2px #f4f5f7, 0 0 0 4px #c85a47, 0 8px 20px rgba(191, 79, 61, 0.38);
}

.mode-group.important.disabled > .mode-header {
  background: linear-gradient(135deg, #e3a897 0%, #d38a7b 100%);
  color: rgba(255, 255, 255, 0.85);
  box-shadow: none;
  cursor: not-allowed;
}

.mode-group.important.disabled > .mode-header .mode-indicator {
  color: rgba(255, 255, 255, 0.85);
}

/* Nested tools with vertical guide line */
.mode-tools {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 6px 0 8px 27px;
  padding-left: 17px;
}

.mode-tools::before {
  content: '';
  position: absolute;
  left: 0;
  top: 4px;
  bottom: 4px;
  width: 1.5px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.17);
}

.tool-button {
  position: relative;
  width: 100%;
  min-height: 38px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 12px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: #3a3c42;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
}

.tool-button:hover {
  background: rgba(255, 255, 255, 0.55);
}

.tool-button:focus-visible {
  outline: 2px solid #5b6178;
  outline-offset: 2px;
}

.tool-button.active {
  background: #ffffff;
  color: #17181b;
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05), 0 4px 12px rgba(0, 0, 0, 0.08);
}

.tool-button.active::before {
  content: '';
  position: absolute;
  left: -17px;
  top: 50%;
  width: 17px;
  height: 1.5px;
  background: rgba(0, 0, 0, 0.35);
  transform: translateY(-50%);
}

.tool-icon {
  width: 17px;
  height: 17px;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.tool-button span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Settings: fixed 35% of the sidebar height at the bottom */
.sidebar-settings {
  flex: 0 0 35%;
  height: 35%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
  background: rgba(255, 255, 255, 0.35);
}

.settings-title {
  flex-shrink: 0;
  padding: 12px 20px 6px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #7c8089;
}

.settings-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 4px 12px 14px;
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 0, 0, 0.18) transparent;
}

.settings-body :deep(.settings-card) {
  position: static;
  margin: 0;
  width: 100%;
  max-height: none;
  box-shadow: none;
  border-radius: 6px;
  padding: 0;
  font-size: 11px;
  overflow: visible;
  background: transparent;
}

.settings-body :deep(.settings-section) {
  margin-bottom: 10px;
}

.settings-body :deep(.settings-section label) {
  display: block;
  margin: 0 0 5px 2px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #7c8089;
}

.settings-body :deep(.step-control) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2px;
  width: 100%;
  height: 42px;
  margin: 0 0 8px;
  padding: 4px;
  background: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-radius: 14px;
  box-shadow: 0 1px 2px rgba(16, 24, 40, 0.05), 0 4px 12px rgba(16, 24, 40, 0.07);
  transition: box-shadow 0.16s ease, border-color 0.16s ease;
}

.settings-body :deep(.step-control:focus-within) {
  border-color: rgba(213, 115, 98, 0.55);
  box-shadow: 0 0 0 3px rgba(213, 115, 98, 0.16), 0 4px 12px rgba(16, 24, 40, 0.07);
}

.settings-body :deep(.step-control button) {
  flex: 0 0 28px;
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: 9px;
  background: #f1f2f5;
  color: #3a3c42;
  font-size: 17px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, transform 0.15s ease;
}

.settings-body :deep(.step-control button:hover:not(:disabled)) {
  background: var(--highlight-color);
  color: #ffffff;
}

.settings-body :deep(.step-control button:active:not(:disabled)) {
  transform: scale(0.94);
}

.settings-body :deep(.step-control button:disabled) {
  opacity: 0.38;
  cursor: not-allowed;
}

.settings-body :deep(.editable-value) {
  flex: 1 1 auto;
  min-width: 0;
  padding: 0 2px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  line-height: 28px;
  text-align: center;
  white-space: nowrap;
  color: #1c1d21;
  outline: none;
  transition: background-color 0.15s ease;
}

.settings-body :deep(.editable-value:hover) {
  background: #f6f7f9;
}

.settings-body :deep(.editable-value:focus) {
  background: #fdf1ee;
}

.settings-body :deep(.preset-grid) {
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  margin-bottom: 10px;
}

.settings-body :deep(.preset-button) {
  height: 34px;
  padding: 0 4px;
  background: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-radius: 12px;
  color: #3a3c42;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(16, 24, 40, 0.05), 0 3px 8px rgba(16, 24, 40, 0.06);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
}

.settings-body :deep(.preset-button:hover:not(:disabled)) {
  background: #f1f2f5;
}

.settings-body :deep(.preset-button:active:not(:disabled)) {
  transform: scale(0.96);
}

.settings-body :deep(.preset-button.active) {
  background: var(--highlight-color);
  border-color: var(--highlight-color);
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(213, 115, 98, 0.3);
}

.settings-body :deep(.preset-button:disabled) {
  opacity: 0.38;
  cursor: not-allowed;
}

.settings-body :deep(.direction-button) {
  padding: 4px 0;
  font-size: 12px;
  border-radius: 5px;
}

.settings-body :deep(.direction-controls) {
  gap: 3px;
}

.settings-body :deep(.label-with-info) {
  gap: 4px;
  font-size: 12px;
}

.settings-body :deep(.tooltip) {
  left: 0;
  transform: none;
  max-width: 170px;
  font-size: 11px;
  padding: 6px;
}

.settings-body :deep(.settings-card hr) {
  margin: 6px 0;
}

.settings-body :deep(.group-header) {
  font-size: 12px;
  margin: 4px 0 2px;
}

.settings-body :deep(.lamp-item),
.settings-body :deep(.switch-item) {
  padding: 4px;
}

.settings-body :deep(.lamp-info),
.settings-body :deep(.switch-info) {
  font-size: 12px;
}

/* Dark theme adaptation */
:global(.dark) .editor-sidebar {
  background: linear-gradient(180deg, #454859 0%, #393c4b 100%);
  color: #e7e2e6;
  border-right-color: rgba(255, 255, 255, 0.08);
}

:global(.dark) .mode-header {
  color: #e7e2e6;
}

:global(.dark) .mode-header:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.08);
}

:global(.dark) .mode-indicator {
  color: #b9bdc9;
}

:global(.dark) .mode-group.disabled > .mode-header {
  color: #8e93a3;
}

:global(.dark) .mode-tools::before {
  background: rgba(255, 255, 255, 0.18);
}

:global(.dark) .tool-button {
  color: #dcd6dc;
}

:global(.dark) .tool-button:hover {
  background: rgba(255, 255, 255, 0.08);
}

:global(.dark) .tool-button.active {
  background: #EDE7EA;
  color: #1b1c1f;
}

:global(.dark) .tool-button.active::before {
  background: rgba(255, 255, 255, 0.4);
}

:global(.dark) .sidebar-settings {
  border-top-color: rgba(255, 255, 255, 0.1);
  background: rgba(0, 0, 0, 0.08);
}

:global(.dark) .settings-title {
  color: #b9bdc9;
}
</style>

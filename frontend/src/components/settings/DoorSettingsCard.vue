<template>
  <transition name="fade">
    <div class="settings-card">
      <div class="door-fields">
        <!-- Width Section -->
        <div class="settings-section wall-field">
          <label>Ширина:</label>
          <div class="step-control">
            <button type="button" aria-label="Зменшити ширину" @click="decreaseWidth" :disabled="width <= 500">−</button>
            <span
                class="editable-value"
                contenteditable
                spellcheck="false"
                @blur="handleWidthBlur"
                @keydown.enter.prevent="handleEnter"
            >{{ displayWidth }}</span>
            <button type="button" aria-label="Збільшити ширину" @click="increaseWidth" :disabled="width >= 1500">+</button>
          </div>
        </div>

        <!-- Height Section -->
        <div class="settings-section wall-field">
          <label>Висота:</label>
          <div class="step-control">
            <button type="button" aria-label="Зменшити висоту" @click="decreaseHeight" :disabled="height <= 1800">−</button>
            <span
                class="editable-value"
                contenteditable
                spellcheck="false"
                @blur="handleHeightBlur"
                @keydown.enter.prevent="handleEnter"
            >{{ displayHeight }}</span>
            <button type="button" aria-label="Збільшити висоту" @click="increaseHeight" :disabled="isHeightExceedingWall">+</button>
          </div>
        </div>
      </div>

      <!-- Opening Direction -->
      <div class="settings-section direction-field">
        <label>Відкривання:</label>
        <div class="direction-switch" role="group" aria-label="Напрямок відкривання дверей">
          <button
              type="button"
              class="direction-option"
              :class="{ active: defaultOpeningDirection === 'left' }"
              @click="setOpeningDirection('left')"
          >
            Ліворуч
          </button>
          <button
              type="button"
              class="direction-option"
              :class="{ active: defaultOpeningDirection === 'right' }"
              @click="setOpeningDirection('right')"
          >
            Праворуч
          </button>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import { mapState, mapActions } from 'vuex';

export default {
  name: 'DoorSettingsCard',
  props: {
    width: {
      type: Number,
      required: true
    },
    height: {
      type: Number,
      required: true
    },
    unit: {
      type: String,
      required: true,
      validator: (value) => ['mm', 'cm', 'm'].includes(value)
    }
  },
  data() {
    return {
      stepMap: {
        mm: { width: 100, height: 100 },
        cm: { width: 10, height: 10 },
        m: { width: 0.1, height: 0.1 }
      }
    }
  },
  computed: {
    ...mapState('doors', [
      'defaultWidth',
      'defaultHeight',
      'defaultOpeningDirection'
    ]),
    ...mapState('walls', ['defaultHeight']),
    wallHeight() {
      return this.defaultHeight;
    },
    isHeightExceedingWall() {
      return this.height >= this.wallHeight;
    },
    displayWidth() {
      return `${this.convertToCurrentUnit(this.width)} ${this.unit}`
    },
    displayHeight() {
      return `${this.convertToCurrentUnit(this.height)} ${this.unit}`
    }
  },
  methods: {
    ...mapActions('doors', [
      'updateDefaultWidth',
      'updateDefaultHeight',
      'updateDefaultOpeningDirection'
    ]),
    ...mapActions('reports', ['showMessage']),
    convertToCurrentUnit(valueMM) {
      switch (this.unit) {
        case 'cm':
          return (valueMM / 10).toFixed(0)
        case 'm':
          return (valueMM / 1000).toFixed(2)
        default:
          return valueMM
      }
    },
    convertToMM(value) {
      const numberValue = parseFloat(value) || 0
      switch (this.unit) {
        case 'cm':
          return numberValue * 10
        case 'm':
          return numberValue * 1000
        default:
          return numberValue
      }
    },
    validateHeight(height) {
      if (height > this.wallHeight) {
        this.showMessage(`Error: Door height cannot exceed wall height (${this.convertToCurrentUnit(this.wallHeight)} ${this.unit})`);
        return false;
      }
      if (height < 1800) {
        this.showMessage(`Error: Door height cannot be less than ${this.convertToCurrentUnit(1800)} ${this.unit}`);
        return false;
      }
      return true;
    },
    validateWidth(width) {
      if (width < 500) {
        this.showMessage(`Error: Door width cannot be less than ${this.convertToCurrentUnit(500)} ${this.unit}`);
        return false;
      }
      if (width > 1500) {
        this.showMessage(`Error: Door width cannot exceed ${this.convertToCurrentUnit(1500)} ${this.unit}`);
        return false;
      }
      return true;
    },
    increaseWidth() {
      const step = this.stepMap[this.unit].width;
      const newValue = this.width + this.convertToMM(step);
      if (this.validateWidth(newValue)) {
        this.updateDefaultWidth(newValue);
        this.$emit('update:width', newValue);
        this.$emit('width-change', newValue);
      }
    },
    decreaseWidth() {
      const step = this.stepMap[this.unit].width;
      const newValue = Math.max(500, this.width - this.convertToMM(step));
      if (this.validateWidth(newValue)) {
        this.updateDefaultWidth(newValue);
        this.$emit('update:width', newValue);
        this.$emit('width-change', newValue);
      }
    },
    increaseHeight() {
      const step = this.stepMap[this.unit].height;
      const newValue = this.height + this.convertToMM(step);
      if (this.validateHeight(newValue)) {
        this.updateDefaultHeight(newValue);
        this.$emit('update:height', newValue);
        this.$emit('height-change', newValue);
      }
    },
    decreaseHeight() {
      const step = this.stepMap[this.unit].height;
      const newValue = Math.max(1800, this.height - this.convertToMM(step));
      if (this.validateHeight(newValue)) {
        this.updateDefaultHeight(newValue);
        this.$emit('update:height', newValue);
        this.$emit('height-change', newValue);
      }
    },
    handleWidthBlur(e) {
      const raw = e.target.innerText.replace(/[^\d.,]/g, '').replace(',', '.');
      const value = parseFloat(raw) || 0;
      const mmValue = Math.max(500, this.convertToMM(value));
      if (this.validateWidth(mmValue)) {
        this.updateDefaultWidth(mmValue);
        this.$emit('update:width', mmValue);
        this.$emit('width-change', mmValue);
      }
      e.target.innerText = this.displayWidth;
    },
    handleHeightBlur(e) {
      const raw = e.target.innerText.replace(/[^\d.,]/g, '').replace(',', '.');
      const value = parseFloat(raw) || 0;
      const mmValue = Math.max(1800, this.convertToMM(value));
      if (this.validateHeight(mmValue)) {
        this.updateDefaultHeight(mmValue);
        this.$emit('update:height', mmValue);
        this.$emit('height-change', mmValue);
      }
      e.target.innerText = this.displayHeight;
    },
    handleEnter(e) {
      e.target.blur()
    },
    setOpeningDirection(direction) {
      this.updateDefaultOpeningDirection(direction);
      this.$emit('update:opening-direction', direction);
    }
  }
}
</script>

<style scoped>
.settings-card .door-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  align-items: start;
}

.settings-card .door-fields .wall-field {
  min-width: 0;
  margin: 0;
}

.settings-card .door-fields .wall-field > label,
.settings-card .direction-field > label {
  display: block;
  margin: 0 0 5px 2px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #7c8089;
}

.settings-card .door-fields .step-control {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2px;
  width: 100%;
  height: 42px;
  margin: 0;
  padding: 4px;
  background: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-radius: 14px;
  box-shadow: 0 1px 2px rgba(16, 24, 40, 0.05), 0 4px 12px rgba(16, 24, 40, 0.07);
  transition: box-shadow 0.16s ease, border-color 0.16s ease;
}

.settings-card .door-fields .step-control:focus-within {
  border-color: rgba(213, 115, 98, 0.55);
  box-shadow: 0 0 0 3px rgba(213, 115, 98, 0.16), 0 4px 12px rgba(16, 24, 40, 0.07);
}

.settings-card .door-fields .step-control button {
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

.settings-card .door-fields .step-control button:hover:not(:disabled) {
  background: var(--highlight-color);
  color: #ffffff;
}

.settings-card .door-fields .step-control button:active:not(:disabled) {
  transform: scale(0.94);
}

.settings-card .door-fields .step-control button:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

.settings-card .door-fields .editable-value {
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

.settings-card .door-fields .editable-value:hover {
  background: #f6f7f9;
}

.settings-card .door-fields .editable-value:focus {
  background: #fdf1ee;
}

.settings-card .direction-field {
  margin: 12px 0 0;
}

.settings-card .direction-field .direction-switch {
  display: flex;
  gap: 4px;
  width: 100%;
  height: 42px;
  padding: 4px;
  background: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-radius: 14px;
  box-shadow: 0 1px 2px rgba(16, 24, 40, 0.05), 0 4px 12px rgba(16, 24, 40, 0.07);
}

.settings-card .direction-field .direction-option {
  flex: 1 1 0;
  min-width: 0;
  border: none;
  border-radius: 9px;
  background: #f1f2f5;
  color: #3a3c42;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, transform 0.15s ease;
}

.settings-card .direction-field .direction-option:hover:not(.active) {
  background: #e6e8ec;
}

.settings-card .direction-field .direction-option.active {
  background: var(--highlight-color);
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(213, 115, 98, 0.3);
}

.settings-card .direction-field .direction-option:active {
  transform: scale(0.98);
}
</style>

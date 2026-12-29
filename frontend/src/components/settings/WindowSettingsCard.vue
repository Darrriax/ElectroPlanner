<template>
  <transition name="fade">
    <div class="settings-card">
      <div class="window-fields">
        <!-- Width Section -->
        <div class="settings-section wall-field">
          <label>Ширина:</label>
          <div class="step-control">
            <button type="button" aria-label="Зменшити ширину" @click="decreaseWidth" :disabled="width <= 300">−</button>
            <span
                class="editable-value"
                contenteditable
                spellcheck="false"
                @blur="handleWidthBlur"
                @keydown.enter.prevent="handleEnter"
            >{{ displayWidth }}</span>
            <button type="button" aria-label="Збільшити ширину" @click="increaseWidth" :disabled="width >= 2100">+</button>
          </div>
        </div>

        <!-- Height Section -->
        <div class="settings-section wall-field">
          <label>Висота:</label>
          <div class="step-control">
            <button type="button" aria-label="Зменшити висоту" @click="decreaseHeight" :disabled="height <= 300">−</button>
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

        <!-- Floor Height Section -->
        <div class="settings-section wall-field field-full">
          <label>Висота від підлоги:</label>
          <div class="step-control">
            <button type="button" aria-label="Зменшити висоту від підлоги" @click="decreaseFloorHeight" :disabled="floorHeight <= 0">−</button>
            <span
                class="editable-value"
                contenteditable
                spellcheck="false"
                @blur="handleFloorHeightBlur"
                @keydown.enter.prevent="handleEnter"
            >{{ displayFloorHeight }}</span>
            <button type="button" aria-label="Збільшити висоту від підлоги" @click="increaseFloorHeight" :disabled="isFloorHeightExceedingLimit">+</button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import { mapState, mapActions } from 'vuex';

export default {
  name: 'WindowSettingsCard',
  props: {
    width: {
      type: Number,
      required: true
    },
    height: {
      type: Number,
      required: true
    },
    floorHeight: {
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
        mm: { width: 100, height: 100, floorHeight: 100 },
        cm: { width: 10, height: 10, floorHeight: 10 },
        m: { width: 0.1, height: 0.1, floorHeight: 0.1 }
      }
    }
  },
  computed: {
    ...mapState('walls', ['defaultHeight']),
    wallHeight() {
      return this.defaultHeight;
    },
    isHeightExceedingWall() {
      return this.height + this.floorHeight + this.stepInMM('height') > this.wallHeight;
    },
    isFloorHeightExceedingLimit() {
      return this.height + this.floorHeight + this.stepInMM('floorHeight') > this.wallHeight;
    },
    displayWidth() {
      return `${this.convertToCurrentUnit(this.width)} ${this.unit}`
    },
    displayHeight() {
      return `${this.convertToCurrentUnit(this.height)} ${this.unit}`
    },
    displayFloorHeight() {
      return `${this.convertToCurrentUnit(this.floorHeight)} ${this.unit}`
    }
  },
  methods: {
    ...mapActions('windows', [
      'setDefaultWidth',
      'setDefaultHeight',
      'setDefaultFloorHeight'
    ]),
    ...mapActions('reports', ['showMessage']),
    stepInMM(kind) {
      return this.convertToMM(this.stepMap[this.unit][kind]);
    },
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
    validateTotalHeight(height, floorHeight = this.floorHeight) {
      const totalHeight = height + floorHeight;
      if (totalHeight > this.wallHeight) {
        this.showMessage(`Error: Total window height (${this.convertToCurrentUnit(totalHeight)} ${this.unit}) cannot exceed wall height (${this.convertToCurrentUnit(this.wallHeight)} ${this.unit})`);
        return false;
      }
      return true;
    },
    validateHeight(height) {
      if (height < 300) {
        this.showMessage(`Error: Window height cannot be less than ${this.convertToCurrentUnit(300)} ${this.unit}`);
        return false;
      }
      return this.validateTotalHeight(height);
    },
    validateWidth(width) {
      if (width < 300) {
        this.showMessage(`Error: Window width cannot be less than ${this.convertToCurrentUnit(300)} ${this.unit}`);
        return false;
      }
      if (width > 2100) {
        this.showMessage(`Error: Window width cannot exceed ${this.convertToCurrentUnit(2100)} ${this.unit}`);
        return false;
      }
      return true;
    },
    validateFloorHeight(floorHeight) {
      if (floorHeight < 0) {
        this.showMessage(`Error: Height from floor cannot be less than ${this.convertToCurrentUnit(0)} ${this.unit}`);
        return false;
      }
      return this.validateTotalHeight(this.height, floorHeight);
    },
    increaseWidth() {
      const step = this.stepMap[this.unit].width;
      const newValue = this.width + this.convertToMM(step);
      if (this.validateWidth(newValue)) {
        this.setDefaultWidth(newValue);
        this.$emit('update:width', newValue);
      }
    },
    decreaseWidth() {
      const step = this.stepMap[this.unit].width;
      const newValue = Math.max(300, this.width - this.convertToMM(step));
      if (this.validateWidth(newValue)) {
        this.setDefaultWidth(newValue);
        this.$emit('update:width', newValue);
      }
    },
    increaseHeight() {
      const step = this.stepMap[this.unit].height;
      const newValue = this.height + this.convertToMM(step);
      if (this.validateHeight(newValue)) {
        this.setDefaultHeight(newValue);
        this.$emit('update:height', newValue);
      }
    },
    decreaseHeight() {
      const step = this.stepMap[this.unit].height;
      const newValue = Math.max(300, this.height - this.convertToMM(step));
      if (this.validateHeight(newValue)) {
        this.setDefaultHeight(newValue);
        this.$emit('update:height', newValue);
      }
    },
    increaseFloorHeight() {
      const step = this.stepMap[this.unit].floorHeight;
      const newValue = this.floorHeight + this.convertToMM(step);
      if (this.validateFloorHeight(newValue)) {
        this.setDefaultFloorHeight(newValue);
        this.$emit('update:floor-height', newValue);
      }
    },
    decreaseFloorHeight() {
      const step = this.stepMap[this.unit].floorHeight;
      const newValue = Math.max(0, this.floorHeight - this.convertToMM(step));
      if (this.validateFloorHeight(newValue)) {
        this.setDefaultFloorHeight(newValue);
        this.$emit('update:floor-height', newValue);
      }
    },
    handleWidthBlur(e) {
      const raw = e.target.innerText.replace(/[^\d.,]/g, '').replace(',', '.');
      const value = parseFloat(raw) || 0;
      const mmValue = Math.max(300, this.convertToMM(value));
      if (this.validateWidth(mmValue)) {
        this.setDefaultWidth(mmValue);
        this.$emit('update:width', mmValue);
      }
      e.target.innerText = this.displayWidth;
    },
    handleHeightBlur(e) {
      const raw = e.target.innerText.replace(/[^\d.,]/g, '').replace(',', '.');
      const value = parseFloat(raw) || 0;
      const mmValue = Math.max(300, this.convertToMM(value));
      if (this.validateHeight(mmValue)) {
        this.setDefaultHeight(mmValue);
        this.$emit('update:height', mmValue);
      }
      e.target.innerText = this.displayHeight;
    },
    handleFloorHeightBlur(e) {
      const raw = e.target.innerText.replace(/[^\d.,]/g, '').replace(',', '.');
      const value = parseFloat(raw) || 0;
      const mmValue = Math.max(0, this.convertToMM(value));
      if (this.validateFloorHeight(mmValue)) {
        this.setDefaultFloorHeight(mmValue);
        this.$emit('update:floor-height', mmValue);
      }
      e.target.innerText = this.displayFloorHeight;
    },
    handleEnter(e) {
      e.target.blur()
    }
  }
}
</script>

<style scoped>
.settings-card .window-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  align-items: start;
}

.settings-card .window-fields .wall-field {
  min-width: 0;
  margin: 0;
}

.settings-card .window-fields .wall-field.field-full {
  grid-column: 1 / -1;
}

.settings-card .window-fields .wall-field > label {
  display: block;
  margin: 0 0 5px 2px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #7c8089;
}

.settings-card .window-fields .step-control {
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

.settings-card .window-fields .step-control:focus-within {
  border-color: rgba(213, 115, 98, 0.55);
  box-shadow: 0 0 0 3px rgba(213, 115, 98, 0.16), 0 4px 12px rgba(16, 24, 40, 0.07);
}

.settings-card .window-fields .step-control button {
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

.settings-card .window-fields .step-control button:hover:not(:disabled) {
  background: var(--highlight-color);
  color: #ffffff;
}

.settings-card .window-fields .step-control button:active:not(:disabled) {
  transform: scale(0.94);
}

.settings-card .window-fields .step-control button:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

.settings-card .window-fields .editable-value {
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

.settings-card .window-fields .editable-value:hover {
  background: #f6f7f9;
}

.settings-card .window-fields .editable-value:focus {
  background: #fdf1ee;
}
</style>

<template>
  <transition name="fade">
    <div class="settings-card">
      <div class="wall-fields">
        <!-- Thickness Section -->
        <div class="settings-section wall-field">
          <label>Товщина:</label>
          <div class="step-control">
            <button type="button" :aria-label="'Зменшити товщину'" @click="decreaseThickness" :disabled="thickness <= 50">−</button>
            <span
                class="editable-value"
                contenteditable
                spellcheck="false"
                @blur="handleThicknessBlur"
                @keydown.enter.prevent="handleEnter"
            >{{ displayThickness }}</span>
            <button type="button" :aria-label="'Збільшити товщину'" @click="increaseThickness" :disabled="thickness >= 500">+</button>
          </div>
        </div>

        <!-- Height Section -->
        <div class="settings-section wall-field">
          <label>Висота:</label>
          <div class="step-control">
            <button type="button" :aria-label="'Зменшити висоту'" @click="decreaseHeight">−</button>
            <span
                class="editable-value"
                contenteditable
                spellcheck="false"
                @blur="handleHeightBlur"
                @keydown.enter.prevent="handleEnter"
            >{{ displayHeight }}</span>
            <button type="button" :aria-label="'Збільшити висоту'" @click="increaseHeight">+</button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import { mapState, mapActions } from 'vuex';

export default {
  name: 'WallSettingsCard',
  props: {
    thickness: {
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
        mm: { thickness: 10, height: 100 },
        cm: { thickness: 1, height: 10 },
        m: { thickness: 0.01, height: 0.1 }
      }
    }
  },
  computed: {
    ...mapState('walls', ['defaultHeight']),
    displayThickness() {
      return `${this.convertToCurrentUnit(this.thickness)} ${this.unit}`
    },
    displayHeight() {
      return `${this.convertToCurrentUnit(this.defaultHeight)} ${this.unit}`
    }
  },
  methods: {
    ...mapActions('walls', ['updateDefaultHeight']),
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
    increaseThickness() {
      const step = this.stepMap[this.unit].thickness
      const newValue = this.thickness + this.convertToMM(step)
      this.$emit('update:thickness', newValue)
    },
    decreaseThickness() {
      const step = this.stepMap[this.unit].thickness
      const newValue = Math.max(10, this.thickness - this.convertToMM(step))
      this.$emit('update:thickness', newValue)
    },
    increaseHeight() {
      const step = this.stepMap[this.unit].height
      const newValue = this.defaultHeight + this.convertToMM(step)
      this.updateDefaultHeight(newValue)
    },
    decreaseHeight() {
      const step = this.stepMap[this.unit].height
      const newValue = Math.max(1000, this.defaultHeight - this.convertToMM(step))
      this.updateDefaultHeight(newValue)
    },
    handleThicknessBlur(e) {
      const raw = e.target.innerText.replace(/[^\d.,]/g, '').replace(',', '.')
      const value = parseFloat(raw) || 0
      const mmValue = Math.max(10, this.convertToMM(value))
      this.$emit('update:thickness', mmValue)
    },
    handleHeightBlur(e) {
      const raw = e.target.innerText.replace(/[^\d.,]/g, '').replace(',', '.')
      const value = parseFloat(raw) || 0
      const mmValue = Math.max(1000, this.convertToMM(value))
      this.updateDefaultHeight(mmValue)
    },
    handleEnter(e) {
      e.target.blur()
    }
  }
}
</script>

<style scoped>
.settings-card .wall-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  align-items: start;
}

.settings-card .wall-fields .wall-field {
  min-width: 0;
  margin: 0;
}

.settings-card .wall-fields .wall-field > label {
  display: block;
  margin: 0 0 5px 2px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #7c8089;
}

.settings-card .wall-fields .step-control {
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

.settings-card .wall-fields .step-control:focus-within {
  border-color: rgba(213, 115, 98, 0.55);
  box-shadow: 0 0 0 3px rgba(213, 115, 98, 0.16), 0 4px 12px rgba(16, 24, 40, 0.07);
}

.settings-card .wall-fields .step-control button {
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

.settings-card .wall-fields .step-control button:hover:not(:disabled) {
  background: var(--highlight-color);
  color: #ffffff;
}

.settings-card .wall-fields .step-control button:active:not(:disabled) {
  transform: scale(0.94);
}

.settings-card .wall-fields .step-control button:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

.settings-card .wall-fields .editable-value {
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

.settings-card .wall-fields .editable-value:hover {
  background: #f6f7f9;
}

.settings-card .wall-fields .editable-value:focus {
  background: #fdf1ee;
}
</style>
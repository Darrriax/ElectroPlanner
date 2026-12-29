<template>
  <transition name="fade">
    <div class="settings-card">
      <div class="panel-fields">
        <!-- Width Section -->
        <div class="settings-section wall-field">
          <label>Ширина:</label>
          <div class="step-control">
            <button type="button" aria-label="Зменшити ширину" @click="decreaseWidth" :disabled="width <= 200">−</button>
            <span
                class="editable-value"
                contenteditable
                spellcheck="false"
                @blur="handleWidthBlur"
                @keydown.enter.prevent="handleEnter"
            >{{ displayWidth }}</span>
            <button type="button" aria-label="Збільшити ширину" @click="increaseWidth" :disabled="width >= 500">+</button>
          </div>
        </div>

        <!-- Height Section -->
        <div class="settings-section wall-field">
          <label>Висота:</label>
          <div class="step-control">
            <button type="button" aria-label="Зменшити висоту" @click="decreaseHeight" :disabled="height <= 200">−</button>
            <span
                class="editable-value"
                contenteditable
                spellcheck="false"
                @blur="handleHeightBlur"
                @keydown.enter.prevent="handleEnter"
            >{{ displayHeight }}</span>
            <button type="button" aria-label="Збільшити висоту" @click="increaseHeight" :disabled="height >= 500">+</button>
          </div>
        </div>

        <!-- Floor Height Section -->
        <div class="settings-section wall-field field-full">
          <label>Висота від підлоги:</label>
          <div class="step-control">
            <button type="button" aria-label="Зменшити висоту від підлоги" @click="decreaseFloorHeight" :disabled="floorHeight <= 500">−</button>
            <span
                class="editable-value"
                contenteditable
                spellcheck="false"
                @blur="handleFloorHeightBlur"
                @keydown.enter.prevent="handleEnter"
            >{{ displayFloorHeight }}</span>
            <button type="button" aria-label="Збільшити висоту від підлоги" @click="increaseFloorHeight">+</button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import { mapState, mapActions } from 'vuex';

export default {
  name: 'PanelSettingsCard',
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
        mm: { width: 50, height: 50, floorHeight: 50 },
        cm: { width: 5, height: 5, floorHeight: 5 },
        m: { width: 0.05, height: 0.05, floorHeight: 0.05 }
      }
    }
  },
  computed: {
    ...mapState('panels', ['defaultWidth', 'defaultHeight', 'defaultFloorHeight']),
    ...mapState('project', ['unit']),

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
    ...mapActions('panels', ['setDefaultWidth', 'setDefaultHeight', 'setDefaultFloorHeight']),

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
    increaseWidth() {
      const step = this.stepMap[this.unit].width
      const newValue = this.width + this.convertToMM(step)
      this.setDefaultWidth(newValue)
      this.$emit('update:width', newValue)
    },
    decreaseWidth() {
      const step = this.stepMap[this.unit].width
      const newValue = Math.max(200, this.width - this.convertToMM(step))
      this.setDefaultWidth(newValue)
      this.$emit('update:width', newValue)
    },
    increaseHeight() {
      const step = this.stepMap[this.unit].height
      const newValue = this.height + this.convertToMM(step)
      this.setDefaultHeight(newValue)
      this.$emit('update:height', newValue)
    },
    decreaseHeight() {
      const step = this.stepMap[this.unit].height
      const newValue = Math.max(200, this.height - this.convertToMM(step))
      this.setDefaultHeight(newValue)
      this.$emit('update:height', newValue)
    },
    increaseFloorHeight() {
      const step = this.stepMap[this.unit].floorHeight
      const newValue = this.floorHeight + this.convertToMM(step)
      this.setDefaultFloorHeight(newValue)
      this.$emit('update:floor-height', newValue)
    },
    decreaseFloorHeight() {
      const step = this.stepMap[this.unit].floorHeight
      const newValue = Math.max(0, this.floorHeight - this.convertToMM(step))
      this.setDefaultFloorHeight(newValue)
      this.$emit('update:floor-height', newValue)
    },
    handleWidthBlur(e) {
      const raw = e.target.innerText.replace(/[^\d.,]/g, '').replace(',', '.')
      const value = parseFloat(raw) || 0
      const mmValue = Math.max(200, this.convertToMM(value))
      this.setDefaultWidth(mmValue)
      this.$emit('update:width', mmValue)
      e.target.innerText = this.displayWidth
    },
    handleHeightBlur(e) {
      const raw = e.target.innerText.replace(/[^\d.,]/g, '').replace(',', '.')
      const value = parseFloat(raw) || 0
      const mmValue = Math.max(200, this.convertToMM(value))
      this.setDefaultHeight(mmValue)
      this.$emit('update:height', mmValue)
      e.target.innerText = this.displayHeight
    },
    handleFloorHeightBlur(e) {
      const raw = e.target.innerText.replace(/[^\d.,]/g, '').replace(',', '.')
      const value = parseFloat(raw) || 0
      const mmValue = Math.max(0, this.convertToMM(value))
      this.setDefaultFloorHeight(mmValue)
      this.$emit('update:floor-height', mmValue)
      e.target.innerText = this.displayFloorHeight
    },
    handleEnter(e) {
      e.target.blur()
    }
  }
}
</script>

<style scoped>
.settings-card .panel-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  align-items: start;
}

.settings-card .panel-fields .wall-field {
  min-width: 0;
  margin: 0;
}

.settings-card .panel-fields .wall-field.field-full {
  grid-column: 1 / -1;
}
</style>

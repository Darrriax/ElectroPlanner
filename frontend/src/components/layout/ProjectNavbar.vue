<template>
  <div>
    <div class="floating-actions" role="toolbar" aria-label="Дії з проектом">
      <button
        type="button"
        class="floating-action-btn"
        aria-label="Зберегти"
        data-tooltip="Зберегти"
        @click="handleSaveClick"
      >
        <font-awesome-icon icon="fa-solid fa-floppy-disk"/>
      </button>

      <button
        type="button"
        class="floating-action-btn"
        aria-label="Відмінити"
        data-tooltip="Відмінити (Ctrl+Z)"
        :disabled="!canUndo"
        @click="undoAction"
      >
        <font-awesome-icon icon="fa-solid fa-rotate-left"/>
      </button>
      <button
        type="button"
        class="floating-action-btn"
        aria-label="Повторити"
        data-tooltip="Повторити (Ctrl+Y або Ctrl+Shift+Z)"
        :disabled="!canRedo"
        @click="redoAction"
      >
        <font-awesome-icon icon="fa-solid fa-rotate-right"/>
      </button>
      <button
        type="button"
        class="floating-action-btn"
        aria-label="Центрувати"
        data-tooltip="Центрувати"
        @click="centerPlan"
      >
        <svg class="center-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3v6M12 15v6M3 12h6M15 12h6" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </button>
    </div>

    <!-- Project Data Modal -->
    <project-data-modal
      :show="showProjectDataModal"
      :initial-project-name="projectName"
      :initial-customer-name="customerName"
      @save="handleProjectDataSave"
      @close="showProjectDataModal = false"
    />

    <!-- Project Info Modal -->
    <project-info-modal
      :show="showProjectInfoModal"
      @close="showProjectInfoModal = false"
    />
  </div>
</template>

<script>
import ProjectDataModal from "../modals/ProjectDataModal.vue"
import ProjectInfoModal from "../modals/ProjectInfoModal.vue"
import { mapActions, mapGetters, mapState } from "vuex"

export default {
  name: "ProjectNavbar",
  components: {
    ProjectDataModal,
    ProjectInfoModal
  },
  data() {
    return {
      showProjectDataModal: false,
      showProjectInfoModal: false
    }
  },
  computed: {
    ...mapState('project', [
      'projectName',
      'customer'
    ]),
    ...mapGetters('history', ['canUndo', 'canRedo']),
    customerName() {
      return this.customer
    }
  },
  methods: {
    ...mapActions({
      saveProject: 'project/saveProject'
    }),
    centerPlan() {},
    async handleSaveClick() {
      // Check if we have project name and customer
      if (!this.projectName || !this.customer) {
        this.showProjectDataModal = true;
      } else {
        await this.saveProjectToBackend();
      }
    },
    async handleProjectDataSave({ projectName, customerName }) {
      // Initialize empty project structure first
      this.$store.commit('project/initializeProjectData', {
        name: projectName,
        customer: customerName,
        data: {
          walls: [],
          doors: [],
          windows: [],
          rooms: [],
          panels: [],
          sockets: [],
          switches: { switches: [] },
          lights: {
            ceilingLights: [],
            wallLights: [],
            lightGroups: []
          },
          scale: 1,
          unit: this.$store.state.project.unit || 'cm'
        }
      });
      
      // Then sync with all modules to gather any existing data
      await this.$store.dispatch('project/initializeProjectData');
      
      this.showProjectDataModal = false;
      await this.saveProjectToBackend();
    },
    async     saveProjectToBackend() {
      try {
        await this.saveProject();
        this.$store.dispatch('reports/showMessage', 'Проект успішно збережено');
      } catch (error) {
        this.$store.dispatch('reports/showMessage', 'Помилка: Не вдалося зберегти проект: ' + (error.message || 'Невідома помилка'));
      }
    },
    undoAction() {
      this.$emit('undo');
    },
    redoAction() {
      this.$emit('redo');
    }
  }
}
</script>

<style scoped>
.floating-actions {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 10000;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.floating-action-btn {
  position: relative;
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--card-bg-color);
  color: var(--button-bg-primary);
  border: 1px solid rgba(0, 0, 0, 0.08);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  font-size: 18px;
  transition: transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.center-icon {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.floating-action-btn:hover:not(:disabled),
.floating-action-btn:focus-visible:not(:disabled) {
  background: var(--button-bg-primary);
  color: var(--button-text-color);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
  outline: none;
}

.floating-action-btn:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

.floating-action-btn::after {
  content: attr(data-tooltip);
  position: absolute;
  right: calc(100% + 10px);
  top: 50%;
  transform: translateY(-50%) translateX(4px);
  background: var(--button-bg-secondary);
  color: var(--button-text-color);
  padding: 5px 10px;
  border-radius: 6px;
  font-size: 13px;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.floating-action-btn:hover:not(:disabled)::after,
.floating-action-btn:focus-visible:not(:disabled)::after {
  opacity: 1;
  transform: translateY(-50%) translateX(0);
}

</style>

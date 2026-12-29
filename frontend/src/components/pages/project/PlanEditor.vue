<template>
  <project-layout @undo="undoAction" @redo="redoAction">
    <div class="plan-editor">
      <div v-if="loading" class="loading-overlay">
        <div class="loading-spinner"></div>
        <div class="loading-text">Завантаження проекту...</div>
      </div>

      <ToolSidebar
          :modes="editorModes"
          :current-mode="currentMode"
          :current-tool="currentTool"
          :disabled="!canUseModes"
          :settings-title="settingsTitle"
          @mode-selected="selectMode"
          @tool-selected="setCurrentTool"
      >
        <template #settings>
          <WallSettingsCard
              v-if="showWallSettingsCard"
              :thickness="wallThickness"
              :unit="unit"
              @update:thickness="updateWallThickness"
          />
          <DoorSettingsCard
              v-if="showDoorSettingsCard"
              :width="doorWidth"
              :height="doorHeight"
              :unit="unit"
              @update:width="updateDoorWidth"
              @update:height="updateDoorHeight"
              @update:opening-direction="updateDoorOpeningDirection"
          />
          <WindowSettingsCard
              v-if="showWindowSettingsCard"
              :width="windowWidth"
              :height="windowHeight"
              :floor-height="windowFloorHeight"
              :unit="unit"
              @update:width="updateWindowWidth"
              @update:height="updateWindowHeight"
              @update:floor-height="updateWindowFloorHeight"
          />
          <PanelSettingsCard
              v-if="showPanelSettingsCard"
              :width="panelWidth"
              :height="panelHeight"
              :floor-height="panelFloorHeight"
              :unit="unit"
              @update:width="updatePanelWidth"
              @update:height="updatePanelHeight"
              @update:floor-height="updatePanelFloorHeight"
          />
          <SocketSettingsCard
              v-if="showSocketSettingsCard"
              :floor-height="socketFloorHeight"
              :device-type="socketDeviceType"
              :unit="unit"
              @update:floor-height="updateSocketFloorHeight"
              @update:device-type="updateSocketDeviceType"
          />
          <LightPanelCard
              v-if="showLightSettingsCard"
              :floor-height="lightFloorHeight"
              :unit="unit"
              :is-wall-light="isWallLightToolActive"
              @update:floor-height="updateLightFloorHeight"
              @hover-change="redraw"
          />
          <SwitchSettingsCard
              v-if="showSwitchSettingsCard"
              :floor-height="switchFloorHeight"
              :unit="unit"
              @update:floor-height="updateSwitchFloorHeight"
              @hover-change="redraw"
          />
          <div v-if="!hasSettingsCard" class="settings-placeholder">
            Оберіть категорію, щоб побачити налаштування.
          </div>
        </template>
      </ToolSidebar>
      <div class="editor-content">
        <div class="view-controls">
          <div class="view-toggle" role="group" aria-label="Режим перегляду плану">
            <button
                type="button"
                class="view-toggle-btn"
                :class="{ active: !is3DView }"
                title="2D план"
                @click="set3DView(false)"
            >2D</button>
            <button
                type="button"
                class="view-toggle-btn"
                :class="{ active: is3DView }"
                title="3D план"
                @click="set3DView(true)"
            >3D</button>
          </div>
          <button
              type="button"
              class="unit-toggle-btn"
              :aria-label="`Одиниці виміру: ${displayUnit}`"
              :title="`Одиниці виміру: ${displayUnit} (натисніть, щоб змінити)`"
              @click="toggleUnit"
          >{{ displayUnit }}</button>
        </div>
        <div class="editor-canvas-container">
          <canvas v-show="!is3DView" ref="canvas" class="editor-canvas" @contextmenu="onContextMenu" @wheel="onWheel"></canvas>
          <canvas v-show="is3DView" ref="canvas3d" class="editor-canvas view-3d-canvas"></canvas>
        </div>
      </div>
    </div>
    <message :label="message" />
  </project-layout>
</template>

<script>
import ProjectLayout from '../../layout/ProjectLayout.vue';
import WallDrawingManager from '../../../planner/canvas/WallDrawingManager.js';
import ObjectManagerFactory from '../../../planner/elements/ObjectManagerFactory';
import DistributionBoxManager from '../../../planner/electrical/AutoElectricalRouter';
import { mapState, mapGetters, mapActions } from 'vuex';
import ToolSidebar from "../../layout/ToolSidebar.vue";
import WallSettingsCard from "../../settings/WallSettingsCard.vue";
import DoorSettingsCard from "../../settings/DoorSettingsCard.vue";
import WindowSettingsCard from "../../settings/WindowSettingsCard.vue";
import PanelSettingsCard from "../../settings/PanelSettingsCard.vue";
import SocketSettingsCard from "../../settings/SocketSettingsCard.vue";
import LightPanelCard from "../../settings/LightPanelCard.vue";
import SwitchSettingsCard from "../../settings/SwitchSettingsCard.vue";
import ObjectCanvasRenderer from '../../../planner/canvas/ObjectCanvasRenderer';
import Plan3DRenderer from '../../../planner/canvas/Plan3DRenderer';
import WallEdgeObject from '../../../planner/elements/WallEdgeObject';
import WallEdgeObjectRenderer from '../../../planner/canvas/WallEdgeObjectRenderer';
import CeilingObject from '../../../planner/elements/CeilingObject';
import CeilingObjectRenderer from '../../../planner/canvas/CeilingObjectRenderer';
import NotificationToast from '../../feedback/NotificationToast.vue';
import Message from "../../feedback/Message.vue";
import { ProjectApi } from '../../../api/project.api';

export default {
  name: 'PlanEditor',
  props: {
    id: {
      type: String,
      required: false,
      default: null
    }
  },
  components: {
    ProjectLayout,
    ToolSidebar,
    WallSettingsCard,
    DoorSettingsCard,
    WindowSettingsCard,
    PanelSettingsCard,
    SocketSettingsCard,
    LightPanelCard,
    SwitchSettingsCard,
    NotificationToast,
    Message,
  },
  data() {
    return {
      wallManager: null,
      objectManager: null,
      canvas: null,
      ctx: null,
      mousePosition: { x: 0, y: 0 },
      canvasWidth: 0,
      canvasHeight: 0,
      resizeObserver: null,
      doorWidth: 800,
      doorHeight: 2100,
      windowWidth: 1200,
      windowHeight: 1200,
      windowFloorHeight: 900,
      panelWidth: 300,
      panelHeight: 210,
      panelFloorHeight: 1200,
      socketFloorHeight: 300,
      lightFloorHeight: 2200,
      switchFloorHeight: 900,
      objectRenderer: null,
      wallEdgeObjectManager: null,
      wallEdgeObjectRenderer: null,
      ceilingObjectManager: null,
      ceilingObjectRenderer: null,
      projectData: null,
      loading: true,
      isCanvasInitialized: false,
      socketDeviceType: 'default',
      distributionBoxManager: null,
      currentSettingsPanel: null,
      is3DView: false,
      view3DRenderer: null,
    };
  },
  computed: {
    ...mapState('project', ['unit', 'isRoutingActive']),
    ...mapState('canvas', ['transform']),
    ...mapState({
      walls: state => state.walls.walls,
      rooms: state => state.rooms.rooms
    }),
    ...mapGetters({
      currentTool: 'project/getCurrentTool',
      currentMode: 'project/getCurrentMode',
      editorTools: 'project/getCurrentModeTools',
      wallThickness: 'walls/defaultThickness',
      wallHeight: 'walls/defaultHeight'
    }),
    ...mapGetters('reports', {
      message: 'getMessage',
    }),
    ...mapGetters('history', ['canUndo', 'canRedo']),
    canUseModes() {
      return this.walls.length > 0 && this.rooms.length > 0;
    },
    displayUnit() {
      return this.unit === 'cm' ? 'см' : 'мм';
    },
    settingsTitle() {
      const titles = {
        wall: 'Налаштування стін',
        door: 'Налаштування дверей',
        window: 'Налаштування вікна',
        panel: 'Налаштування електричного щита',
        socket: 'Налаштування розетки',
        'ceiling-light': 'Налаштування світильника',
        'wall-light': 'Налаштування світильника',
        'single-switch': 'Налаштування вимикача',
        'double-switch': 'Налаштування вимикача'
      };
      return titles[this.currentSettingsPanel] || 'Налаштування';
    },
    editorModes() {
      const labels = {
        'original-plan': 'План квартири',
        'power-sockets': 'Розетки',
        'light': 'Освітлення',
        'switches': 'Вимикачі'
      };
      const storeModes = this.$store.state.project.modes;
      const modes = Object.keys(storeModes).map(key => ({
        key,
        label: labels[key] || storeModes[key].name,
        tools: storeModes[key].tools || []
      }));
      modes.push({
        key: 'auto-routing',
        label: 'Автоматичне планування',
        tools: []
      });
      return modes;
    },
    hasSettingsCard() {
      return this.showWallSettingsCard ||
          this.showDoorSettingsCard ||
          this.showWindowSettingsCard ||
          this.showPanelSettingsCard ||
          this.showSocketSettingsCard ||
          this.showLightSettingsCard ||
          this.showSwitchSettingsCard;
    },
    isWallToolActive() {
      return this.currentTool === 'wall';
    },
    isDoorToolActive() {
      return this.currentTool === 'door';
    },
    isWindowToolActive() {
      return this.currentTool === 'window';
    },
    isPanelToolActive() {
      return this.currentTool === 'panel';
    },
    isSocketToolActive() {
      return this.currentTool === 'socket';
    },
    isCeilingLightToolActive() {
      return this.currentTool === 'ceiling-light';
    },
    isWallLightToolActive() {
      return this.currentTool === 'wall-light';
    },
    isSwitchToolActive() {
      return this.currentTool === 'single-switch' || this.currentTool === 'double-switch';
    },
    showWallSettingsCard() {
      return this.isWallToolActive && this.currentSettingsPanel === 'wall' && !this.isRoutingActive;
    },
    showDoorSettingsCard() {
      return this.isDoorToolActive && this.currentSettingsPanel === 'door' && !this.isRoutingActive;
    },
    showWindowSettingsCard() {
      return this.isWindowToolActive && this.currentSettingsPanel === 'window' && !this.isRoutingActive;
    },
    showPanelSettingsCard() {
      return this.isPanelToolActive && this.currentSettingsPanel === 'panel' && !this.isRoutingActive;
    },
    showSocketSettingsCard() {
      return this.isSocketToolActive && this.currentSettingsPanel === 'socket' && !this.isRoutingActive;
    },
    showLightSettingsCard() {
      return (this.isCeilingLightToolActive || this.isWallLightToolActive) && 
             (this.currentSettingsPanel === 'ceiling-light' || this.currentSettingsPanel === 'wall-light') && 
             !this.isRoutingActive;
    },
    showSwitchSettingsCard() {
      return this.isSwitchToolActive && 
             (this.currentSettingsPanel === 'single-switch' || this.currentSettingsPanel === 'double-switch') && 
             !this.isRoutingActive;
    }
  },
  watch: {
    canUseModes(isAvailable) {
      if (!isAvailable && this.currentMode !== 'original-plan') {
        this.$store.dispatch('project/setMode', 'original-plan');
      }
    },
    currentTool(newTool) {
      if (this.objectManager) {
        this.objectManager.setTool(newTool);
        this.redraw();
      }
    },
    transform: {
      handler(newTransform) {
        if (this.objectRenderer) {
          this.objectRenderer.updateTransform(
            newTransform.panOffset,
            newTransform.zoom
          );
          this.redraw();
        }
      },
      deep: true
    },
    // Watch for changes in walls
    '$store.state.walls.walls': {
      handler(newWalls) {
        // Ensure walls are synced with project module
        this.$store.dispatch('walls/notifyProjectModule');
        if (this.objectRenderer) {
          this.objectRenderer.redrawAll(this.$store.state);
          this.redraw();
        }
      },
      deep: true,
      immediate: true
    },
    // Watch for changes in windows
    '$store.state.windows.windows': {
      handler(newWindows) {
        // Ensure windows are synced with project module
        this.$store.dispatch('windows/notifyProjectModule');
        if (this.objectRenderer) {
          this.objectRenderer.redrawAll(this.$store.state);
          this.redraw();
        }
      },
      deep: true,
      immediate: true
    },
    // Watch for changes in doors
    '$store.state.doors.doors': {
      handler(newDoors) {
        // Ensure doors are synced with project module
        this.$store.dispatch('doors/notifyProjectModule');
        if (this.objectRenderer) {
          this.objectRenderer.redrawAll(this.$store.state);
          this.redraw();
        }
      },
      deep: true,
      immediate: true
    },
    // Watch for changes in rooms
    '$store.state.rooms.rooms': {
      handler(newRooms) {
        // Ensure rooms are synced with project module
        this.$store.dispatch('rooms/notifyProjectModule');
        if (this.objectRenderer) {
          this.objectRenderer.redrawAll(this.$store.state);
          this.redraw();
        }
      },
      deep: true,
      immediate: true
    },
    // Watch for changes in sockets
    '$store.state.sockets.sockets': {
      handler(newSockets) {
        // Ensure sockets are synced with project module
        this.$store.dispatch('sockets/notifyProjectModule');
        if (this.objectRenderer) {
          this.objectRenderer.redrawAll(this.$store.state);
          this.redraw();
        }
      },
      deep: true,
      immediate: true
    },
    // Watch for changes in panels
    '$store.state.panels.panels': {
      handler(newPanels) {
        // Ensure panels are synced with project module
        this.$store.dispatch('panels/notifyProjectModule');
        if (this.objectRenderer) {
          this.objectRenderer.redrawAll(this.$store.state);
          this.redraw();
        }
      },
      deep: true,
      immediate: true
    },
    // Watch for changes in lights (both ceiling and wall)
    '$store.state.lights.ceilingLights': {
      handler() {
        // Ensure lights are synced with project module
        this.$store.dispatch('lights/notifyProjectModule');
        if (this.objectRenderer) {
          this.objectRenderer.redrawAll(this.$store.state);
          this.redraw();
        }
      },
      deep: true,
      immediate: true
    },
    '$store.state.lights.wallLights': {
      handler() {
        // Ensure lights are synced with project module
        this.$store.dispatch('lights/notifyProjectModule');
        if (this.objectRenderer) {
          this.objectRenderer.redrawAll(this.$store.state);
          this.redraw();
        }
      },
      deep: true,
      immediate: true
    },
    // Watch for changes in switches
    '$store.state.switches.switches': {
      handler(newSwitches) {
        // Ensure switches are synced with project module
        this.$store.dispatch('switches/notifyProjectModule');
        
        // Update distribution boxes and connections if routing is active
        if (this.distributionBoxManager && this.isRoutingActive) {
          const boxes = this.distributionBoxManager.createDistributionBoxes();
          // Update the store with the new boxes
          this.$store.dispatch('project/updateDistributionBoxes', boxes);
        }
        
        if (this.objectRenderer) {
          this.objectRenderer.redrawAll(this.$store.state);
          this.redraw();
        }
      },
      deep: true,
      immediate: true
    },
    isCanvasInitialized: {
      immediate: true,
      handler(isInitialized) {
        if (isInitialized && this.objectRenderer) {
          this.$nextTick(() => {
            this.objectRenderer.redrawAll(this.$store.state);
            this.redraw();
          });
        }
      }
    },
    isRoutingActive: {
      handler(newValue) {
        if (!this.distributionBoxManager) {
          this.distributionBoxManager = new DistributionBoxManager(this.$store);
        }
        
        if (this.ctx) {
          this.distributionBoxManager.setContext(this.ctx);
        }
        
        if (newValue) {
          // Create and draw distribution boxes when routing is activated
          const boxes = this.distributionBoxManager.createDistributionBoxes();
          // Update the store with the new boxes
          this.$store.dispatch('project/updateDistributionBoxes', boxes);
          this.redraw();
        } else {
          // Clear distribution boxes when routing is deactivated
          this.distributionBoxManager.distributionBoxes = [];
          this.$store.dispatch('project/updateDistributionBoxes', []);
          this.redraw();
        }
      },
      immediate: true
    },
    '$store.state.project.labelVisibility': {
      handler(newVal, oldVal) {
        if (oldVal) {  // Skip the first run
          // Always redraw when label visibility changes
          if (this.wallEdgeObjectRenderer) {
            this.redraw();
          }
        }
      },
      deep: true,
      immediate: true
    },
    '$store.state.project.currentMode': {
      handler() {
        if (this.wallEdgeObjectRenderer) {
          this.redraw();
        }
      },
      immediate: true
    },
    '$store.state.project.canvasNeedsRedraw'() {
      if (this.wallEdgeObjectRenderer) {
        this.redraw();
      }
    },
    currentMode: {
      immediate: true,
      handler(newMode, oldMode) {
        // Clear any open settings panel when switching modes
        this.clearSettingsPanel();

        // Update label visibility based on mode
        if (newMode !== 'auto-routing') {
          // Set label visibility based on current mode
          const labelVisibility = {
            sockets: false,
            switches: false,
            wallLights: false
          };

          // Set visibility based on mode
          switch (newMode) {
            case 'power-sockets':
              labelVisibility.sockets = true;
              break;
            case 'light':
              labelVisibility.wallLights = true;
              break;
            case 'switches':
              labelVisibility.switches = true;
              labelVisibility.sockets = true; // Also show socket labels in switches mode
              break;
          }

          // Update store with mode-specific visibility
          Object.entries(labelVisibility).forEach(([type, visible]) => {
            this.$store.dispatch('project/updateLabelVisibility', {
              type,
              visible
            });
          });

          // Select the first tool for the current mode
          const currentModeTools = this.editorTools;
          if (currentModeTools && currentModeTools.length > 0) {
            this.setCurrentTool(currentModeTools[0].name);
          }
        }
      }
    }
  },
  async created() {
    try {
      if (!this.id) {
        // Reset all modules before initializing new project
        await this.$store.dispatch('project/resetAll');
        // Initialize new project
        await this.$store.dispatch('project/initializeProjectData', {
          name: 'Untitled Project',
          customer: '',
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
            unit: 'cm'
          }
        });
      }
      // For existing projects, data is already loaded by the router
    } catch (error) {
      console.error('Failed to initialize project:', error);
      this.$store.dispatch('reports/setMessage', 'Не вдалося ініціалізувати проект');
    }

    // Select the first tool (Стіни) for new and empty projects
    if (!this.currentTool) {
      this.setCurrentTool('wall');
    }

    // Start a clean history after the project is initialized or loaded
    this.$store.dispatch('history/reset');
  },
  mounted() {
    this.$nextTick(() => {
      this.initializeCanvas();
      this.loading = false;
    });
  },
  activated() {
    // When returning to this component, reload walls from store
    if (this.wallManager) {
      this.wallManager.loadFromStore();
      this.redraw();
    }
  },
  methods: {
    ...mapActions({
      setToolAction: 'project/setTool',
      updateThickness: 'walls/updateDefaultThickness',
      updateHeight: 'walls/updateDefaultHeight'
    }),
    initializeCanvas() {
      this.canvas = this.$refs.canvas;
      if (!this.canvas) return;

      // Set canvas size
      const container = this.canvas.parentElement;
      this.canvasWidth = container.clientWidth;
      this.canvasHeight = container.clientHeight;
      
      // Set canvas dimensions
      this.canvas.width = this.canvasWidth;
      this.canvas.height = this.canvasHeight;

      // Get context
      this.ctx = this.canvas.getContext('2d');
      
      // Initialize managers with both canvas and store
      this.wallManager = new WallDrawingManager(this.canvas, this.$store);
      this.objectManager = new ObjectManagerFactory(this.$store);
      
      // Initialize renderers
      this.objectRenderer = new ObjectCanvasRenderer(this.$store, this.ctx);
      this.wallEdgeObjectManager = new WallEdgeObject(this.$store);
      this.wallEdgeObjectRenderer = new WallEdgeObjectRenderer(this.$store);
      this.ceilingObjectManager = new CeilingObject(this.$store);
      this.ceilingObjectRenderer = new CeilingObjectRenderer(this.$store);
      
      // Set up event listeners
      this.canvas.addEventListener('mousemove', this.onMouseMove);
      this.canvas.addEventListener('click', this.handleCanvasClick);
      
      // Set up resize observer
      this.resizeObserver = new ResizeObserver(entries => {
        for (let entry of entries) {
          if (entry.target === this.canvas.parentElement) {
            this.resizeCanvas();
          }
        }
      });
      
      this.resizeObserver.observe(this.canvas.parentElement);

      // Add keyboard shortcuts
      window.addEventListener('keydown', this.handleKeyboard);

      // Set initial tool if none selected
      if (!this.currentTool) {
        this.setCurrentTool('wall');
      }

      // Load existing walls from store and force a complete redraw
      this.wallManager.loadFromStore();
      
      // Force a complete redraw of all elements
      this.$nextTick(() => {
        if (this.objectRenderer) {
          this.objectRenderer.redrawAll(this.$store.state);
          this.redraw();
        }
      });

      // Initialize distribution box manager
      this.distributionBoxManager = new DistributionBoxManager(this.$store);

      // Initialize 3D preview canvas
      const canvas3d = this.$refs.canvas3d;
      if (canvas3d) {
        canvas3d.width = this.canvasWidth;
        canvas3d.height = this.canvasHeight;
        this.view3DRenderer = new Plan3DRenderer(canvas3d, this.$store);
      }
    },
    resizeCanvas() {
      if (!this.canvas) return;

      const container = this.canvas.parentElement;
      this.canvasWidth = container.clientWidth;
      this.canvasHeight = container.clientHeight;
      
      this.canvas.width = this.canvasWidth;
      this.canvas.height = this.canvasHeight;

      // Update wall manager canvas size
      if (this.wallManager) {
        this.wallManager.canvas = this.canvas;
        this.wallManager.ctx = this.canvas.getContext('2d');
      }

      // Update object renderer transform and redraw objects
      if (this.objectRenderer) {
        this.objectRenderer.updateTransform(this.wallManager.panOffset, this.wallManager.zoom);
        this.objectRenderer.redrawAll(this.$store.state);
      }

      if (this.view3DRenderer) {
        this.view3DRenderer.setSize(this.canvasWidth, this.canvasHeight);
      }

      this.redraw();
    },
    setCurrentTool(tool) {
      this.setToolAction(tool);
      // Update current settings panel based on tool
      this.currentSettingsPanel = tool;
    },
    selectMode(mode) {
      if (mode !== 'original-plan' && !this.canUseModes) return;
      if (mode !== this.currentMode) {
        this.$store.dispatch('project/setMode', mode);
      }
    },
    updateWallThickness(thickness) {
      this.updateThickness(thickness);
    },
    updateWallHeight(height) {
      this.updateHeight(height);
    },
    toggleUnit() {
      const newUnit = this.unit === 'cm' ? 'mm' : 'cm';
      this.$store.commit('project/setUnit', newUnit);
      this.redraw();
    },
    onMouseMove(e) {
      if (!this.canvas) return;

      const rect = this.canvas.getBoundingClientRect();
      this.mousePosition = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };

      // Update preview based on current tool
      if (this.currentTool === 'wall' && this.wallManager) {
        this.wallManager.onMouseMove(e); // Pass the entire event
      } else if (this.objectManager) {
        // Update object manager transform state
        this.objectManager.updateTransform(
          this.wallManager.panOffset,
          this.wallManager.zoom
        );
        this.objectManager.updatePreview(this.mousePosition);
      }
      
      this.redraw();
    },
    handleCanvasClick(event) {
        if (!this.currentTool) return;

        const rect = this.canvas.getBoundingClientRect();
        const screenPoint = {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top
        };

        // Convert screen coordinates to world coordinates
        const mousePoint = {
            x: (screenPoint.x - this.wallManager.panOffset.x) / this.wallManager.zoom,
            y: (screenPoint.y - this.wallManager.panOffset.y) / this.wallManager.zoom
        };

        switch (this.currentTool) {
            case 'wall':
                this.wallManager.onClick(event);
                break;
            case 'door':
            case 'window':
                if (this.objectManager && this.objectManager.isValidPlacement()) {
                    const newObject = this.objectManager.createObject();
                    if (newObject) {
                        if (newObject.type === 'door') {
                            this.$store.dispatch('doors/addDoor', newObject);
                        } else if (newObject.type === 'window') {
                            this.$store.dispatch('windows/addWindow', newObject);
                        }
                        // Reinitialize the preview for continuous placement
                        this.objectManager.setTool(newObject.type);
                    }
                }
                break;
            case 'socket':
                this.handleSocketCreation(mousePoint);
                break;
            case 'panel':
                this.handlePanelCreation(mousePoint);
                break;
            case 'ceiling-light':
                this.handleCeilingLightCreation(mousePoint);
                break;
            case 'wall-light':
                this.handleWallLightCreation(mousePoint);
                break;
            case 'single-switch':
            case 'double-switch':
                this.handleSwitchCreation(mousePoint);
                break;
        }
    },
    redraw() {
      if (!this.ctx || !this.canvas) return;

      // Clear canvas
      this.ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
      
      // Let wall manager handle its own drawing
      if (this.wallManager) {
        this.wallManager.draw();
      }

      // Update object renderer with current transform and redraw all objects
      if (this.objectRenderer && this.wallManager) {
        this.objectRenderer.updateTransform(
          this.wallManager.panOffset,
          this.wallManager.zoom
        );
        
        // Force a complete redraw of all objects
        this.objectRenderer.redrawAll(this.$store.state);

        // Explicitly redraw doors and windows
        const doors = this.$store.state.doors.doors || [];
        const windows = this.$store.state.windows.windows || [];
        const walls = this.$store.state.walls.walls || [];

        // Redraw doors
        doors.forEach(door => {
          const wall = walls.find(w => w.id === door.wallId);
          if (wall) {
            this.objectRenderer.drawDoor(this.ctx, door, wall);
          }
        });

        // Redraw windows
        windows.forEach(window => {
          const wall = walls.find(w => w.id === window.wallId);
          if (wall) {
            this.objectRenderer.drawWindow(this.ctx, window, wall);
          }
        });
      }
      
      // Draw object preview if not in wall mode
      if (this.currentTool !== 'wall' && this.objectManager) {
        // Update object manager transform state before drawing
        this.objectManager.updateTransform(
          this.wallManager.panOffset,
          this.wallManager.zoom
        );
        this.objectManager.drawPreview(this.ctx);
      }

      // Draw wall edge objects
      if (this.wallEdgeObjectRenderer) {
        this.wallEdgeObjectRenderer.updateTransform(this.wallManager.panOffset, this.wallManager.zoom);
        this.wallEdgeObjectRenderer.drawObjects(this.ctx);
      }

      // Draw ceiling objects
      if (this.ceilingObjectRenderer) {
        this.ceilingObjectRenderer.updateTransform(this.wallManager.panOffset, this.wallManager.zoom);
        this.ceilingObjectRenderer.drawObjects(this.ctx);
      }

      // Draw wall edge object preview
      if (this.wallEdgeObjectManager?.preview) {
        this.wallEdgeObjectManager.updateTransform(this.wallManager.panOffset, this.wallManager.zoom);
        this.wallEdgeObjectManager.drawPreview(this.ctx, this.wallEdgeObjectManager.preview);
      }

      // Draw ceiling object preview
      if (this.ceilingObjectManager?.preview) {
        this.ceilingObjectManager.updateTransform(this.wallManager.panOffset, this.wallManager.zoom);
        this.ceilingObjectManager.drawPreview(this.ctx, this.ceilingObjectManager.preview);
      }

      // Draw distribution boxes and connections
      if (this.distributionBoxManager) {
        const transform = {
          panOffset: this.wallManager.panOffset,
          zoom: this.wallManager.zoom
        };
        this.distributionBoxManager.draw(this.ctx, transform);
      }

      if (this.is3DView) {
        this.render3D();
      }
    },
    handleKeyboard(event) {
      const target = event.target;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) {
        return;
      }

      // Flip door opening direction with R while the door tool is active
      if (!event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && event.code === 'KeyR') {
        if (this.isDoorToolActive) {
          event.preventDefault();
          this.toggleDoorOpeningDirection();
        }
        return;
      }

      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;

      const key = (event.key || '').toLowerCase();
      const isZ = event.code === 'KeyZ' || key === 'z';
      const isY = event.code === 'KeyY' || key === 'y';

      // Undo: Ctrl/Cmd + Z
      if (isZ && !event.shiftKey) {
        event.preventDefault();
        this.undoAction();
        return;
      }

      // Redo: Ctrl/Cmd + Y or Ctrl/Cmd + Shift + Z
      if ((isY && !event.shiftKey) || (isZ && event.shiftKey)) {
        event.preventDefault();
        this.redoAction();
      }
    },
    async undoAction() {
      if (!this.canUndo) return;
      const restored = await this.$store.dispatch('history/undo');
      if (restored) this.syncAfterHistory();
    },
    async redoAction() {
      if (!this.canRedo) return;
      const restored = await this.$store.dispatch('history/redo');
      if (restored) this.syncAfterHistory();
    },
    syncAfterHistory() {
      if (this.wallManager) {
        this.wallManager.selectedWall = null;
        this.wallManager.loadFromStore();
      }
      this.redraw();
      this.$nextTick(() => this.redraw());
    },
    onContextMenu(event) {
      event.preventDefault(); // Prevent the default context menu
      this.setCurrentTool(null); // Deselect the current tool
    },
    onWheel(event) {
      event.preventDefault();
      if (this.wallManager) {
        // Let the wall manager handle the zoom
        this.wallManager.onWheel(event);
        
        // Update object manager transform state after zoom change
        if (this.objectManager) {
          this.objectManager.updateTransform(
            this.wallManager.panOffset,
            this.wallManager.zoom
          );
        }
        
        // Update object renderer with new transform
        if (this.objectRenderer) {
          this.objectRenderer.updateTransform(
            this.wallManager.panOffset,
            this.wallManager.zoom
          );
          this.objectRenderer.redrawAll(this.$store.state);
        }
        
        this.redraw();
      }
    },
    updateDoorWidth(width) {
      this.doorWidth = width;
      if (this.objectManager && this.isDoorToolActive) {
        // Update the object manager with new width
        this.objectManager.setTool('door'); // Reinitialize the preview
        this.objectManager.updateTransform(this.wallManager.panOffset, this.wallManager.zoom);
        this.objectManager.updatePreview(this.mousePosition);
        this.redraw();
      }
    },
    updateDoorHeight(height) {
      this.doorHeight = height;
      if (this.objectManager && this.isDoorToolActive) {
        // Update the object manager with new height
        this.objectManager.setTool('door'); // Reinitialize the preview
        this.objectManager.updateTransform(this.wallManager.panOffset, this.wallManager.zoom);
        this.objectManager.updatePreview(this.mousePosition);
        this.redraw();
      }
    },
    updateDoorOpeningDirection() {
      if (this.objectManager && this.isDoorToolActive) {
        // Update the object manager with new direction
        this.objectManager.setTool('door'); // Reinitialize the preview
        this.objectManager.updateTransform(this.wallManager.panOffset, this.wallManager.zoom);
        this.objectManager.updatePreview(this.mousePosition);
        this.redraw();
      }
    },
    toggleDoorOpeningDirection() {
      if (!this.isDoorToolActive) return;
      const current = this.$store.state.doors.defaultOpeningDirection;
      const next = current === 'left' ? 'right' : 'left';
      this.$store.dispatch('doors/updateDefaultOpeningDirection', next);
      this.updateDoorOpeningDirection();
    },
    updateWindowWidth(width) {
      // Store the width in component state (in mm)
      this.windowWidth = width;
      // Update the Vuex store
      this.$store.dispatch('windows/updateDefaultWidth', width);
      
      if (this.objectManager && this.isWindowToolActive) {
        // Update the object manager with new width
        this.objectManager.setTool('window'); // Reinitialize the preview
        this.objectManager.updateTransform(this.wallManager.panOffset, this.wallManager.zoom);
        this.objectManager.updateDimensions({ length: width }); // Use length instead of width for WallCenteredObject
        this.objectManager.updatePreview(this.mousePosition);
        this.redraw();
      }
    },
    updateWindowHeight(height) {
      // Store the height in component state (in mm)
      this.windowHeight = height;
      // Update the Vuex store
      this.$store.dispatch('windows/updateDefaultHeight', height);
      
      if (this.objectManager && this.isWindowToolActive) {
        // Update the object manager with new height
        this.objectManager.setTool('window'); // Reinitialize the preview
        this.objectManager.updateTransform(this.wallManager.panOffset, this.wallManager.zoom);
        this.objectManager.updateDimensions({ height });
        this.objectManager.updatePreview(this.mousePosition);
        this.redraw();
      }
    },
    updateWindowFloorHeight(height) {
      // Store the floor height in component state (in mm)
      this.windowFloorHeight = height;
      // Update the Vuex store
      this.$store.dispatch('windows/updateDefaultFloorHeight', height);
      
      if (this.objectManager && this.isWindowToolActive) {
        // Update the object manager with new floor height
        this.objectManager.setTool('window'); // Reinitialize the preview
        this.objectManager.updateTransform(this.wallManager.panOffset, this.wallManager.zoom);
        this.objectManager.updateDimensions({ floorHeight: height });
        this.objectManager.updatePreview(this.mousePosition);
        this.redraw();
      }
    },
    updatePanelWidth(width) {
      this.panelWidth = width;
      if (this.objectManager) {
        this.objectManager.updateDimensions({ width });
        this.objectManager.updatePreview(this.mousePosition);
        this.redraw();
      }
    },
    updatePanelHeight(height) {
      this.panelHeight = height;
      if (this.objectManager) {
        this.objectManager.updateDimensions({ height });
        this.objectManager.updatePreview(this.mousePosition);
        this.redraw();
      }
    },
    updatePanelFloorHeight(height) {
      this.panelFloorHeight = height;
      if (this.objectManager) {
        this.objectManager.updateDimensions({ floorHeight: height });
        this.objectManager.updatePreview(this.mousePosition);
        this.redraw();
      }
    },
    updateSocketFloorHeight(height) {
      this.socketFloorHeight = height;
      if (this.objectManager && this.isSocketToolActive) {
        this.objectManager.updateDimensions({ floorHeight: height });
        this.objectManager.updatePreview(this.mousePosition);
        this.redraw();
      }
    },
    updateSocketDeviceType(deviceType) {
      this.socketDeviceType = deviceType;
      if (this.objectManager && this.isSocketToolActive) {
        this.objectManager.updateDimensions({ deviceType });
        this.objectManager.updatePreview(this.mousePosition);
        this.redraw();
      }
    },
    updateLightFloorHeight(height) {
      this.lightFloorHeight = height;
      if (this.objectManager && this.isWallLightToolActive) {
        this.objectManager.updateDimensions({ floorHeight: height });
        this.objectManager.updatePreview(this.mousePosition);
        this.redraw();
      }
    },
    updateSwitchFloorHeight(height) {
      this.switchFloorHeight = height;
      if (this.objectManager && this.isSwitchToolActive) {
        this.objectManager.updateDimensions({ floorHeight: height });
        this.objectManager.updatePreview(this.mousePosition);
        this.redraw();
      }
    },
    handleSocketCreation(mousePoint) {
        if (!this.wallEdgeObjectManager.preview) {
            this.wallEdgeObjectManager.preview = this.wallEdgeObjectManager.initializePreview('socket');
            // Set floor height from store
            this.wallEdgeObjectManager.preview.dimensions.floorHeight = this.socketFloorHeight;
        }

        const distance = this.wallEdgeObjectManager.updatePreview(mousePoint);

        if (distance < Infinity) {
            // Check if placement is valid
            const validationResult = this.wallEdgeObjectManager.isValidPlacement();
            
            if (validationResult.valid) {
                const socket = this.wallEdgeObjectManager.createObject(this.wallEdgeObjectManager.preview);
                if (socket) {
                    // Ensure floor height and device type are included
                    socket.dimensions.floorHeight = this.socketFloorHeight;
                    socket.deviceType = this.socketDeviceType;
                    this.$store.dispatch('sockets/addSocket', socket);
                    this.wallEdgeObjectManager.preview = null;
                }
            } else {
                // Show error message
                this.$store.dispatch('reports/showMessage', 'Помилка: ' + validationResult.error);
            }
        }
    },
    handlePanelCreation(mousePoint) {
        if (!this.wallEdgeObjectManager.preview) {
            this.wallEdgeObjectManager.preview = this.wallEdgeObjectManager.initializePreview('panel');
            // Set floor height from store
            this.wallEdgeObjectManager.preview.dimensions.floorHeight = this.panelFloorHeight;
        }

        const distance = this.wallEdgeObjectManager.updatePreview(mousePoint);

        if (distance < Infinity) {
            // Check if placement is valid
            const validationResult = this.wallEdgeObjectManager.isValidPlacement();
            
            if (validationResult.valid) {
                const panel = this.wallEdgeObjectManager.createObject(this.wallEdgeObjectManager.preview);
                if (panel) {
                    // Ensure floor height is included
                    panel.dimensions.floorHeight = this.panelFloorHeight;
                    this.$store.dispatch('panels/addPanel', panel);
                    this.wallEdgeObjectManager.preview = null;
                }
            } else {
                // Show error message
                this.$store.dispatch('reports/showMessage', 'Помилка: ' + validationResult.error);
            }
        }
    },

    handleCeilingLightCreation(mousePoint) {
        if (!this.ceilingObjectManager.preview) {
            this.ceilingObjectManager.preview = this.ceilingObjectManager.initializePreview('ceiling-light');
        }

        const distance = this.ceilingObjectManager.updatePreview(mousePoint);

        if (distance < Infinity) {
            const light = this.ceilingObjectManager.createObject(this.ceilingObjectManager.preview);
            if (light) {
                this.$store.dispatch('lights/addCeilingLight', light);
                this.ceilingObjectManager.preview = null;
            }
        }
    },

    handleWallLightCreation(mousePoint) {
        if (!this.wallEdgeObjectManager.preview) {
            this.wallEdgeObjectManager.preview = this.wallEdgeObjectManager.initializePreview('wall-light');
            // Set floor height from store
            this.wallEdgeObjectManager.preview.dimensions.floorHeight = this.lightFloorHeight;
        }

        const distance = this.wallEdgeObjectManager.updatePreview(mousePoint);

        if (distance < Infinity) {
            const light = this.wallEdgeObjectManager.createObject(this.wallEdgeObjectManager.preview);
            if (light) {
                // Ensure floor height is included
                light.dimensions.floorHeight = this.lightFloorHeight;
                this.$store.dispatch('lights/addWallLight', light);
                this.wallEdgeObjectManager.preview = null;
            }
        }
    },

    handleSwitchCreation(mousePoint) {
        if (!this.wallEdgeObjectManager.preview) {
            this.wallEdgeObjectManager.preview = this.wallEdgeObjectManager.initializePreview(this.currentTool);
            // Set floor height from store
            this.wallEdgeObjectManager.preview.dimensions.floorHeight = this.switchFloorHeight;
        }

        const distance = this.wallEdgeObjectManager.updatePreview(mousePoint);

        if (distance < Infinity) {
            // Check if placement is valid
            const validationResult = this.wallEdgeObjectManager.isValidPlacement();
            
            if (validationResult.valid) {
                const switchObj = this.wallEdgeObjectManager.createObject(this.wallEdgeObjectManager.preview);
                if (switchObj) {
                    // Ensure floor height is included
                    switchObj.dimensions.floorHeight = this.switchFloorHeight;
                    this.$store.dispatch('switches/addSwitch', switchObj);
                    this.wallEdgeObjectManager.preview = null;
                }
            } else {
                // Show error message
                this.$store.dispatch('reports/showMessage', 'Помилка: ' + validationResult.error);
            }
        }
    },
    beforeUnmount() {
      // Clean up event listeners
      window.removeEventListener('keydown', this.handleKeyboard);
      
      if (this.canvas) {
        this.canvas.removeEventListener('mousemove', this.onMouseMove);
        this.canvas.removeEventListener('click', this.handleCanvasClick);
      }

      // Clean up resize observer
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
      }
    },
    handleMouseMove(event) {
        const rect = this.canvas.getBoundingClientRect();
        const screenPoint = {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top
        };

        // Convert screen coordinates to world coordinates
        const mousePoint = {
            x: (screenPoint.x - this.wallManager.panOffset.x) / this.wallManager.zoom,
            y: (screenPoint.y - this.wallManager.panOffset.y) / this.wallManager.zoom
        };

        switch (this.currentTool) {
            case 'wall':
                this.wallManager.handleMouseMove(mousePoint);
                break;
            case 'door':
            case 'window':
                this.objectManager.handleMouseMove(mousePoint);
                break;
            case 'socket':
            case 'panel':
            case 'wall-light':
            case 'single-switch':
            case 'double-switch':
                if (this.wallEdgeObjectManager) {
                    this.wallEdgeObjectManager.updateTransform(this.wallManager.panOffset, this.wallManager.zoom);
                    this.wallEdgeObjectManager.updatePreview(mousePoint);
                }
                break;
            case 'ceiling-light':
                if (this.ceilingObjectManager) {
                    this.ceilingObjectManager.updateTransform(this.wallManager.panOffset, this.wallManager.zoom);
                    this.ceilingObjectManager.updatePreview(mousePoint);
                }
                break;
        }

        this.redraw();
    },
    set3DView(is3D) {
      this.is3DView = is3D;
      if (is3D) {
        this.$nextTick(() => this.render3D());
      } else {
        this.$nextTick(() => this.redraw());
      }
    },
    render3D() {
      if (!this.view3DRenderer) return;
      this.view3DRenderer.setSize(this.canvasWidth, this.canvasHeight);
      this.view3DRenderer.render(this.$store.state);
    },
    async saveProject() {
      try {
        const savedProject = await this.$store.dispatch('project/saveProject');
        // After successful save, redirect to the project's edit page with its ID
        if (!this.id) {
          this.$router.replace(`/plan-editor/${savedProject.id}`);
        }
      } catch (error) {
        this.$store.dispatch('reports/setMessage', 'Неможливо зберегти проєкт');
      }
    },
    clearSettingsPanel() {
      this.currentSettingsPanel = null;
      // Reset all settings-related data
      this.doorWidth = 800;
      this.doorHeight = 2100;
      this.windowWidth = 1200;
      this.windowHeight = 1200;
      this.windowFloorHeight = 900;
      this.panelWidth = 300;
      this.panelHeight = 210;
      this.panelFloorHeight = 1200;
      this.socketFloorHeight = 300;
      this.lightFloorHeight = 2200;
      this.switchFloorHeight = 900;
    }
  }
}
</script>

<style scoped>
.plan-editor {
  display: flex;
  height: calc(100vh - 58px);
  width: 100%;
  position: relative;
  overflow: hidden;
}

.editor-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  position: relative;
  height: 100%;
}

.view-controls {
  position: absolute;
  left: 20px;
  bottom: 20px;
  z-index: 60;
  display: flex;
  align-items: center;
  gap: 8px;
}

.view-toggle {
  display: flex;
  gap: 2px;
  padding: 4px;
  background: var(--card-bg-color);
  border-radius: 999px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
}

.unit-toggle-btn {
  min-width: 44px;
  height: 37px;
  padding: 0 14px;
  border: none;
  border-radius: 999px;
  background: var(--card-bg-color);
  color: var(--text-color-primary);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
  transition: background-color 0.15s ease, color 0.15s ease;
}

.unit-toggle-btn:hover,
.unit-toggle-btn:focus-visible {
  background: var(--second-color);
  outline: none;
}

.view-toggle-btn {
  min-width: 44px;
  padding: 8px 12px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--text-color-primary);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.view-toggle-btn:hover {
  background: var(--second-color);
}

.view-toggle-btn.active {
  background: var(--button-bg-primary);
  color: var(--button-text-color);
}

.editor-canvas-container {
  flex: 1;
  position: relative;
  overflow: hidden;
  background-color: #f8f8f8;
  height: 100%;
}

.editor-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: crosshair;
}

.view-3d-canvas {
  cursor: default;
}

.settings-placeholder {
  font-size: 11px;
  color: var(--text-color-secondary);
  line-height: 1.35;
  padding: 4px 2px;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.9);
  z-index: 1000;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.loading-text {
  margin-top: 1rem;
  font-size: 1.2rem;
  color: #333;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

</style>
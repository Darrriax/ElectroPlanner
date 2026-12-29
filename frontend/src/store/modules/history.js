const HISTORY_LIMIT = 50;

const clone = (value) => JSON.parse(JSON.stringify(value === undefined ? null : value));

export function captureSnapshot(rootState) {
    return {
        walls: clone(rootState.walls?.walls || []),
        rooms: clone(rootState.rooms?.rooms || []),
        doors: clone(rootState.doors?.doors || []),
        windows: clone(rootState.windows?.windows || []),
        panels: clone(rootState.panels?.panels || []),
        sockets: clone(rootState.sockets?.sockets || []),
        switches: clone(rootState.switches?.switches || []),
        lights: {
            ceilingLights: clone(rootState.lights?.ceilingLights || []),
            wallLights: clone(rootState.lights?.wallLights || []),
            lightGroups: clone(rootState.lights?.lightGroups || [])
        }
    };
}

function applySnapshot({ commit, dispatch }, snapshot) {
    if (!snapshot) return;

    commit('setRestoring', true);
    try {
        commit('walls/setWalls', clone(snapshot.walls), { root: true });
        commit('rooms/setRooms', clone(snapshot.rooms), { root: true });
        commit('doors/setDoors', clone(snapshot.doors), { root: true });
        commit('windows/setWindows', clone(snapshot.windows), { root: true });
        commit('panels/setPanels', clone(snapshot.panels), { root: true });
        commit('sockets/setSockets', clone(snapshot.sockets), { root: true });
        commit('switches/setSwitches', clone(snapshot.switches), { root: true });
        commit('lights/setLights', {
            ceilingLights: clone(snapshot.lights?.ceilingLights || []),
            wallLights: clone(snapshot.lights?.wallLights || []),
            lightGroups: clone(snapshot.lights?.lightGroups || [])
        }, { root: true });
        dispatch('project/initializeProjectData', null, { root: true });
    } finally {
        commit('setRestoring', false);
    }
}

export const history = {
    namespaced: true,
    state: {
        past: [],
        future: [],
        present: null,
        isRestoring: false
    },
    mutations: {
        reset(state, snapshot) {
            state.past = [];
            state.future = [];
            state.present = snapshot;
            state.isRestoring = false;
        },
        remember(state, snapshot) {
            if (state.present) {
                state.past.push(state.present);
                if (state.past.length > HISTORY_LIMIT) {
                    state.past.shift();
                }
            }
            state.present = snapshot;
            state.future = [];
        },
        undoStep(state) {
            if (!state.past.length) return;
            state.future.push(state.present);
            state.present = state.past.pop();
        },
        redoStep(state) {
            if (!state.future.length) return;
            state.past.push(state.present);
            state.present = state.future.pop();
        },
        setRestoring(state, value) {
            state.isRestoring = value;
        }
    },
    actions: {
        reset({ commit, rootState }) {
            commit('reset', captureSnapshot(rootState));
        },
        record({ state, commit, rootState }) {
            const snapshot = captureSnapshot(rootState);
            if (state.present && JSON.stringify(snapshot) === JSON.stringify(state.present)) {
                return;
            }
            commit('remember', snapshot);
        },
        undo({ state, commit, dispatch }) {
            if (!state.past.length) return false;
            commit('undoStep');
            applySnapshot({ commit, dispatch }, state.present);
            return true;
        },
        redo({ state, commit, dispatch }) {
            if (!state.future.length) return false;
            commit('redoStep');
            applySnapshot({ commit, dispatch }, state.present);
            return true;
        }
    },
    getters: {
        canUndo: state => state.past.length > 0,
        canRedo: state => state.future.length > 0
    }
};

import {createStore} from "vuex";
import {auth} from "./modules/auth.js";
import {loading} from "./modules/loading.js";
import {reports} from "./modules/reports.js";
import {user} from "./modules/user.js";
import {project} from "./modules/project.js";
import {walls} from "./modules/walls.js";
import {rooms} from "./modules/rooms.js";
import {history} from "./modules/history.js";
import {doors} from "./modules/doors.js";
import {windows} from './modules/windows';
import panels from './modules/panels';
import sockets from './modules/sockets';
import switches from './modules/switches';
import lights from './modules/lights';
import canvas from './modules/canvas';
import {notifications} from './modules/notifications';

const store = createStore({
    modules: {
        loading,
        auth,
        reports,
        user,
        project,
        walls,
        rooms,
        history,
        doors,
        windows,
        panels,
        sockets,
        switches,
        lights,
        canvas,
        notifications
    },
});

const TRACKED_MUTATIONS = new Set([
    'walls/setWalls',
    'walls/addWall',
    'walls/updateWall',
    'walls/removeWall',
    'rooms/setRooms',
    'rooms/addRoom',
    'rooms/updateRoom',
    'doors/addDoor',
    'doors/setDoors',
    'windows/addWindow',
    'windows/setWindows',
    'windows/updateWindow',
    'panels/addPanel',
    'panels/removePanel',
    'panels/setPanels',
    'sockets/addSocket',
    'sockets/removeSocket',
    'sockets/setSockets',
    'switches/addSwitch',
    'switches/removeSwitch',
    'switches/updateSwitch',
    'switches/setSwitches',
    'switches/connectGroupToSwitch',
    'switches/disconnectGroupFromSwitch',
    'lights/addCeilingLight',
    'lights/addWallLight',
    'lights/removeCeilingLight',
    'lights/removeWallLight',
    'lights/setLights',
    'lights/createLightGroup',
    'lights/addLightToGroup',
    'lights/removeLightFromGroup',
    'lights/addLightGroup'
]);

let historyTimer = null;

store.subscribe((mutation, state) => {
    if (!TRACKED_MUTATIONS.has(mutation.type)) return;
    if (state.history.isRestoring) return;

    if (historyTimer) clearTimeout(historyTimer);
    historyTimer = setTimeout(() => {
        historyTimer = null;
        store.dispatch('history/record');
    }, 0);
});

store.dispatch('history/reset');

export default store;

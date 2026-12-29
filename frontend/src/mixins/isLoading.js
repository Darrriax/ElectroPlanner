import {mapGetters} from "vuex";
import AppLoader from "../components/base/loaders/AppLoader.vue";

const isLoading = {
    components: {
        AppLoader
    },
    computed: {
        ...mapGetters('loading', {
            loadingStatus: "isLoading"
        }),
    },
};

export default isLoading;
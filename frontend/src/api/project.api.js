import {DefaultApiInstance} from "./http.js";

export const ProjectApi = {
    // Get project by ID
    getProject(id) {
        return DefaultApiInstance.get(`projects/${id}`);
    },

    // Save new project or update existing one
    saveProject(projectData) {
        if (projectData.id) {
            // Update existing project
            return DefaultApiInstance.put(`projects/${projectData.id}`, projectData);
        }
        // Create new project
        return DefaultApiInstance.post('projects', projectData);
    },

    // Get all projects for current user
    getAllProjects() {
        return DefaultApiInstance.get('projects');
    },

    // Delete project
    deleteProject(id) {
        return DefaultApiInstance.delete(`projects/${id}`);
    }
};

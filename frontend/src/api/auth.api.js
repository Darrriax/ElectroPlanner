import {DefaultApiInstance} from "./http.js";

export const AuthApi = {
    // Register with all required information to access the system
    register(name, surname, phoneNumber, email, password, passwordConfirmation) {
        const data = {name, surname, phoneNumber, email, password, passwordConfirmation};
        return DefaultApiInstance.post('auth/register', data);
    },
    // Login with email and password after registration
    login(email, password) {
        const data = {email, password};
        return DefaultApiInstance.post('auth/login', data);
    },
    // Logout from the system
    logout() {
        return DefaultApiInstance.post('auth/logout');
    },
};

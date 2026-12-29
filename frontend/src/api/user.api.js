import {DefaultApiInstance} from "./http.js";

export const AccountApi = {
    getAccountData() {
        return DefaultApiInstance.get('users/profile');
    },
    updateData(name, surname, phoneNumber, email) {
        const data = {name, surname, phoneNumber, email};
        return DefaultApiInstance.put('users/profile', data);
    },
    updatePassword(oldPassword, password, passwordConfirmation) {
        const data = {oldPassword, password, passwordConfirmation};
        return DefaultApiInstance.put('users/change-password', data);
    },
};

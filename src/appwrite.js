import { Client, Account, ID } from 'appwrite';
import { CONFIG } from './config.js';

let account;

export async function initAppwrite() {
    console.log("Initializing Appwrite...");
    try {
        const client = new Client()
            .setEndpoint(CONFIG.APPWRITE_ENDPOINT)
            .setProject(CONFIG.APPWRITE_PROJECT_ID);

        account = new Account(client);
        console.log("Appwrite initialized");
        return true;
    } catch (e) {
        console.error("Appwrite Initialization failed. Using mock.", e);
        return false;
    }
}

export async function loginGuest(username) {
    // If Appwrite is not configured, we'll return a mock session
    if (CONFIG.APPWRITE_PROJECT_ID === 'YOUR_APPWRITE_PROJECT_ID') {
        console.warn("Appwrite not configured, returning mock generic login.");
        return {
            $id: `guest_${Math.floor(Math.random() * 10000)}`,
            name: username || "Guest",
        };
    }

    try {
        await account.createAnonymousSession();
        // Since it's anonymous, we just simulate updating name locally or we could use Appwrite user updates if allowed.
        const user = await account.get();
        return {
            $id: user.$id,
            name: username || "Guest"
        };
    } catch (err) {
        console.error("Guest login error:", err);
        throw err;
    }
}

export async function loginEmail(email, password) {
    if (CONFIG.APPWRITE_PROJECT_ID === 'YOUR_APPWRITE_PROJECT_ID') {
        throw new Error("Appwrite not configured. Please enter project ID.");
    }

    try {
        await account.createEmailSession(email, password);
        const user = await account.get();
        return {
            $id: user.$id,
            name: user.name || email.split('@')[0]
        };
    } catch (err) {
        console.error("Email login error:", err);
        throw err;
    }
}

export async function checkSession() {
    if (CONFIG.APPWRITE_PROJECT_ID === 'YOUR_APPWRITE_PROJECT_ID') {
        return null;
    }

    try {
        const user = await account.get();
        return {
            $id: user.$id,
            name: user.name || "User"
        };
    } catch (err) {
        return null;
    }
}

export async function logout() {
    if (CONFIG.APPWRITE_PROJECT_ID === 'YOUR_APPWRITE_PROJECT_ID') return;
    try {
        await account.deleteSession("current");
    } catch (err) {
        console.error(err);
    }
}

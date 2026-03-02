import { initAppwrite, loginGuest, loginEmail, checkSession } from './appwrite.js';
import { initGame, handleChatInput } from './game.js';

let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
    const authStatus = document.getElementById('auth-status');
    const loginPanel = document.getElementById('login-panel');
    const lobbyPanel = document.getElementById('lobby-panel');
    const lobbyName = document.getElementById('lobby-username');

    // Attempt init
    await initAppwrite();

    // Check existing session
    currentUser = await checkSession();
    if (currentUser) {
        showLobby(currentUser.name);
    }

    // Bind Auth Events
    document.getElementById('btn-guest').addEventListener('click', async () => {
        authStatus.innerText = "Logging in as guest...";
        const username = document.getElementById('username').value || 'Guest_' + Math.floor(Math.random() * 1000);
        try {
            currentUser = await loginGuest(username);
            showLobby(currentUser.name);
        } catch (e) {
            authStatus.innerText = "Error logging in as guest.";
        }
    });

    document.getElementById('btn-login').addEventListener('click', async () => {
        authStatus.innerText = "Logging in...";
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        try {
            currentUser = await loginEmail(email, password);
            showLobby(currentUser.name);
        } catch (e) {
            authStatus.innerText = e.message || "Error logging in.";
        }
    });

    // Submitting in Lobby
    document.getElementById('btn-join-room').addEventListener('click', () => {
        const color = document.getElementById('avatar-color').value;

        // Hide Lobby
        lobbyPanel.style.display = 'none';

        // Show Canvas & Game UI
        document.getElementById('application-canvas').style.display = 'block';
        document.getElementById('game-ui').style.display = 'flex';

        // Init PlayCanvas & Photon
        initGame(document.getElementById('application-canvas'), currentUser.name, color);
    });

    // Chat
    document.getElementById('btn-send-chat').addEventListener('click', () => {
        const input = document.getElementById('chat-input');
        if (input.value.trim() !== "") {
            handleChatInput(input.value);
            input.value = "";
        }
    });
    document.getElementById('chat-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('btn-send-chat').click();
        }
    });

    function showLobby(name) {
        loginPanel.style.display = 'none';
        lobbyPanel.style.display = 'flex';
        lobbyName.innerText = name;
    }
});

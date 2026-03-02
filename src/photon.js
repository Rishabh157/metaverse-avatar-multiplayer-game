import { CONFIG } from './config.js';

class Multiplayer {
    constructor() {
        this.client = null;
        this.inRoom = false;

        // Callbacks from Game
        this.onPlayerJoined = null;
        this.onPlayerLeft = null;
        this.onPlayerMoved = null;
        this.onPlayerChat = null;
        this.onRoomJoined = null;
        this.onPlayerInteracted = null;
        this.myActorId = -1;
    }

    init(username, avatarColor) {
        if (!window.Photon) {
            console.error("Photon SDK not loaded");
            return;
        }

        const appId = CONFIG.PHOTON_APP_ID !== 'YOUR_PHOTON_APP_ID' ? CONFIG.PHOTON_APP_ID : "00000000-0000-0000-0000-000000000000";
        this.client = new Photon.LoadBalancing.LoadBalancingClient(
            Photon.ConnectionProtocol.Wss,
            appId,
            CONFIG.PHOTON_APP_VERSION
        );

        this.client.myActor().setName(username);
        this.client.myActor().setCustomProperty("color", avatarColor);

        this.setupCallbacks();
        this.client.connectToRegionMaster("us"); // Connect to a region
    }

    setupCallbacks() {
        this.client.onStateChange = (state) => {
            console.log("Photon State:", state);
            if (state === Photon.LoadBalancing.LoadBalancingClient.State.JoinedLobby) {
                // Auto join or create room
                this.client.joinRandomOrCreateRoom({ maxPlayers: 10 });
            }
        };

        this.client.onJoinRoom = () => {
            this.inRoom = true;
            this.myActorId = this.client.myActor().actorNr;
            console.log("Joined Room:", this.client.myRoom().name);
            if (this.onRoomJoined) this.onRoomJoined(this.client.myRoom().name);

            // Setup other players already in room
            for (let id in this.client.myRoomActors()) {
                const actor = this.client.myRoomActors()[id];
                if (actor.actorNr !== this.myActorId) {
                    this.triggerPlayerJoined(actor);
                }
            }
        };

        this.client.onActorJoin = (actor) => {
            if (actor.actorNr !== this.myActorId) {
                this.triggerPlayerJoined(actor);
            }
        };

        this.client.onActorLeave = (actor) => {
            if (this.onPlayerLeft) this.onPlayerLeft(actor.actorNr);
        };

        this.client.onEvent = (code, content, actorNr) => {
            // Event Codes:
            // 1: Move (Position, Rotation)
            // 2: Chat
            // 3: Interaction
            if (actorNr === this.myActorId) return;

            switch (code) {
                case 1:
                    if (this.onPlayerMoved) this.onPlayerMoved(actorNr, content.x, content.y, content.z, content.rotY);
                    break;
                case 2:
                    if (this.onPlayerChat) this.onPlayerChat(actorNr, content.msg);
                    break;
                case 3:
                    if (this.onPlayerInteracted) this.onPlayerInteracted(actorNr, content.type);
                    break;
            }
        };
    }

    triggerPlayerJoined(actor) {
        if (this.onPlayerJoined) {
            const name = actor.getName() || "Unknown";
            const color = actor.getCustomProperty("color") || "#ffffff";
            this.onPlayerJoined(actor.actorNr, name, color);
        }
    }

    sendMove(x, y, z, rotY) {
        if (!this.inRoom) return;
        this.client.raiseEvent(1, { x, y, z, rotY }, { receivers: Photon.LoadBalancing.Constants.ReceiverGroup.Others });
    }

    sendChat(msg) {
        if (!this.inRoom) return;
        this.client.raiseEvent(2, { msg }, { receivers: Photon.LoadBalancing.Constants.ReceiverGroup.All });
    }

    sendInteraction(type) {
        if (!this.inRoom) return;
        this.client.raiseEvent(3, { type }, { receivers: Photon.LoadBalancing.Constants.ReceiverGroup.All });
    }
}

export const multiplayer = new Multiplayer();

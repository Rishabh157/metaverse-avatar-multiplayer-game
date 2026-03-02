import * as pc from 'playcanvas';
import { multiplayer } from './photon.js';

let app;
let localPlayer;
let cameraEntity;
const remotePlayers = {};
const interactionDistance = 5;
let interactiveObj;
let nameTags = []; // Store DOM elements

export function initGame(canvas, username, avatarColor) {
    app = new pc.Application(canvas, {
        mouse: new pc.Mouse(document.body),
        keyboard: new pc.Keyboard(window)
    });

    app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
    app.setCanvasResolution(pc.RESOLUTION_AUTO);

    window.addEventListener('resize', () => app.resizeCanvas());

    // Basic lighting
    const light = new pc.Entity('light');
    light.addComponent('light', {
        type: 'directional',
        color: new pc.Color(1, 1, 1),
        castShadows: true,
        intensity: 1.5,
        shadowBias: 0.2,
        normalOffsetBias: 0.05
    });
    light.setEulerAngles(45, 30, 0);
    app.root.addChild(light);

    // Environment - Ground
    const ground = new pc.Entity('ground');
    ground.addComponent('render', {
        type: 'box'
    });
    ground.setLocalScale(50, 1, 50);
    ground.setPosition(0, -0.5, 0);

    const groundMaterial = new pc.StandardMaterial();
    groundMaterial.diffuse = new pc.Color(0.2, 0.4, 0.2);
    groundMaterial.update();
    ground.render.material = groundMaterial;
    app.root.addChild(ground);

    // Interactive Object
    spawnInteractiveObject();

    // Local Player
    localPlayer = spawnPlayer(null, username, avatarColor, true);

    // Setup Camera
    cameraEntity = new pc.Entity('Camera');
    cameraEntity.addComponent('camera', {
        clearColor: new pc.Color(0.4, 0.6, 0.9)
    });
    app.root.addChild(cameraEntity);

    // Setup Game Loop
    app.on('update', dt => updateGame(dt));
    app.start();

    // Setup Multiplayer Callbacks
    multiplayer.onRoomJoined = (room) => {
        document.getElementById('current-room').innerText = room;
    };

    multiplayer.onPlayerJoined = (id, name, color) => {
        remotePlayers[id] = spawnPlayer(id, name, color, false);
        updatePlayerCount();
    };

    multiplayer.onPlayerLeft = (id) => {
        if (remotePlayers[id]) {
            // Remove DOM nametag
            if (remotePlayers[id].nameTagDOM) remotePlayers[id].nameTagDOM.remove();
            remotePlayers[id].destroy();
            delete remotePlayers[id];
            updatePlayerCount();
        }
    };

    multiplayer.onPlayerMoved = (id, x, y, z, rotY) => {
        if (remotePlayers[id]) {
            remotePlayers[id].targetPos = new pc.Vec3(x, y, z);
            remotePlayers[id].targetRot = new pc.Vec3(0, rotY, 0);
        }
    };

    multiplayer.onPlayerInteracted = (id, type) => {
        if (type === 'wave') {
            displayChat('System', `${remotePlayers[id]?.username || 'Someone'} waved!`);
        } else if (type === 'button') {
            triggerInteractiveObject();
        }
    };

    multiplayer.onPlayerChat = (id, msg) => {
        const name = remotePlayers[id] ? remotePlayers[id].username : "Unknown";
        displayChat(name, msg);
    };

    multiplayer.init(username, avatarColor);
    updatePlayerCount();
}

function updatePlayerCount() {
    document.getElementById('player-count').innerText = Object.keys(remotePlayers).length + 1;
}

function spawnPlayer(id, username, colorHex, isLocal) {
    const player = new pc.Entity(isLocal ? 'LocalPlayer' : 'RemotePlayer_' + id);

    // Create Capsule Body
    player.addComponent('render', { type: 'capsule' });

    // Material based on color
    const mat = new pc.StandardMaterial();
    mat.diffuse = new pc.Color().fromString(colorHex);
    mat.update();
    player.render.material = mat;

    player.setPosition(0, 1, 0);

    // Head / Eye indicator so we know which way they face
    const eye = new pc.Entity('eye');
    eye.addComponent('render', { type: 'box' });
    eye.setLocalScale(0.5, 0.2, 0.5);
    eye.setLocalPosition(0, 0.5, 0.3);
    const eyeMat = new pc.StandardMaterial();
    eyeMat.diffuse = new pc.Color(0, 0, 0);
    eyeMat.update();
    eye.render.material = eyeMat;
    player.addChild(eye);

    // Name Tag (HTML/CSS)
    const nameTag = document.createElement('div');
    nameTag.style.position = 'absolute';
    nameTag.style.color = 'white';
    nameTag.style.textShadow = '1px 1px 2px black, -1px -1px 2px black, 1px -1px 2px black, -1px 1px 2px black';
    nameTag.style.fontWeight = 'bold';
    nameTag.style.pointerEvents = 'none';
    nameTag.innerText = username;
    document.getElementById('ui-layer').appendChild(nameTag);
    player.nameTagDOM = nameTag;
    nameTags.push(player);

    if (isLocal) {
        player.username = username;
        player.lastSendTime = 0;
        player.velocity = new pc.Vec3();
    } else {
        player.targetPos = player.getPosition().clone();
        player.targetRot = player.getEulerAngles().clone();
        player.username = username;
    }

    app.root.addChild(player);
    return player;
}

function spawnInteractiveObject() {
    interactiveObj = new pc.Entity('InteractiveCube');
    interactiveObj.addComponent('render', { type: 'box' });
    const mat = new pc.StandardMaterial();
    mat.diffuse = new pc.Color(1, 0, 0); // Red by default
    mat.update();
    interactiveObj.render.material = mat;
    interactiveObj.setLocalScale(2, 2, 2);
    interactiveObj.setPosition(5, 1, 5);
    app.root.addChild(interactiveObj);

    // Outline / Name
    const label = document.createElement('div');
    label.style.position = 'absolute';
    label.style.color = 'yellow';
    label.style.fontWeight = 'bold';
    label.style.pointerEvents = 'none';
    label.innerText = 'Press E to Interact';
    document.getElementById('ui-layer').appendChild(label);
    interactiveObj.nameTagDOM = label;
    nameTags.push(interactiveObj);
}

function triggerInteractiveObject() {
    if (!interactiveObj) return;
    const mat = interactiveObj.render.material;
    mat.diffuse = new pc.Color(Math.random(), Math.random(), Math.random());
    mat.update();

    // Jump animation for the box
    let time = 0;
    const origY = 1;
    const jumpFn = () => {
        time += 0.05;
        interactiveObj.setPosition(5, origY + Math.sin(time * Math.PI) * 2, 5);
        if (time < 1) requestAnimationFrame(jumpFn);
        else interactiveObj.setPosition(5, origY, 5);
    };
    jumpFn();
}

function updateGame(dt) {
    if (!localPlayer) return;

    handleLocalInput(dt);
    updateCamera();
    interpolateRemotePlayers(dt);
    networkSync(dt);
    updateNameTags();
}

function handleLocalInput(dt) {
    const speed = 10;
    const speedX = app.keyboard.isPressed(pc.KEY_A) ? -1 : app.keyboard.isPressed(pc.KEY_D) ? 1 : 0;
    const speedZ = app.keyboard.isPressed(pc.KEY_W) ? -1 : app.keyboard.isPressed(pc.KEY_S) ? 1 : 0;

    let dir = new pc.Vec3(speedX, 0, speedZ);
    if (dir.length() > 0) {
        dir.normalize();

        // Rotate direction based on camera angle
        const camRot = cameraEntity.getEulerAngles().y;
        const rotQuat = new pc.Quat().setFromEulerAngles(0, camRot, 0);
        rotQuat.transformVector(dir, dir);

        const pos = localPlayer.getPosition();
        pos.x += dir.x * speed * dt;
        pos.z += dir.z * speed * dt;
        localPlayer.setPosition(pos);

        // Face movement direction
        const targetRotY = Math.atan2(dir.x, dir.z) * pc.math.RAD_TO_DEG;
        localPlayer.setEulerAngles(0, targetRotY, 0);
    }

    // Interact with object
    if (app.keyboard.wasPressed(pc.KEY_E)) {
        multiplayer.sendInteraction('wave');
        displayChat('System', `You waved!`);

        // Check distance to interactive obj
        const dist = localPlayer.getPosition().distance(interactiveObj.getPosition());
        if (dist < interactionDistance) {
            triggerInteractiveObject();
            multiplayer.sendInteraction('button');
        }
    }
}

function updateCamera() {
    const pos = localPlayer.getPosition();
    cameraEntity.setPosition(pos.x, pos.y + 5, pos.z + 10);
    cameraEntity.lookAt(pos.x, pos.y, pos.z);
}

function interpolateRemotePlayers(dt) {
    const lerpSpeed = 15 * dt;
    for (const id in remotePlayers) {
        const rp = remotePlayers[id];
        const pos = rp.getPosition();
        rp.setPosition(
            pc.math.lerp(pos.x, rp.targetPos.x, lerpSpeed),
            pc.math.lerp(pos.y, rp.targetPos.y, lerpSpeed),
            pc.math.lerp(pos.z, rp.targetPos.z, lerpSpeed)
        );

        // simple rotation snap for now
        rp.setEulerAngles(0, rp.targetRot.y, 0);
    }
}

function updateNameTags() {
    nameTags.forEach(entity => {
        if (!entity.nameTagDOM) return;

        // Get entity position + offset
        const pos = entity.getPosition().clone();
        pos.y += 1.5; // above head

        const screenPos = new pc.Vec3();
        cameraEntity.camera.worldToScreen(pos, screenPos);

        if (screenPos.z > 0) { // In front of camera
            entity.nameTagDOM.style.display = 'block';
            entity.nameTagDOM.style.left = screenPos.x + 'px';
            entity.nameTagDOM.style.top = screenPos.y + 'px';
            entity.nameTagDOM.style.transform = 'translate(-50%, -50%)';
        } else {
            entity.nameTagDOM.style.display = 'none';
        }
    });
}

function networkSync(dt) {
    localPlayer.lastSendTime += dt;
    if (localPlayer.lastSendTime > 0.1) { // 10 ticks per second
        localPlayer.lastSendTime = 0;
        const pos = localPlayer.getPosition();
        const rotY = localPlayer.getEulerAngles().y;
        multiplayer.sendMove(pos.x, pos.y, pos.z, rotY);
    }
}

export function handleChatInput(msg) {
    displayChat(localPlayer.username, msg);
    multiplayer.sendChat(msg);
}

export function displayChat(name, msg) {
    const chatbox = document.getElementById('chat-messages');
    chatbox.innerHTML += `<div><strong>${name}</strong>: ${msg}</div>`;
    chatbox.scrollTop = chatbox.scrollHeight;
}

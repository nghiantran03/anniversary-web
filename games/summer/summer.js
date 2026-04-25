const SUMMER_COMPLETED_KEY = 'anniversary_summer_completed';

const PHASE = {
    INTRO: 'INTRO',
    BADMINTON: 'BADMINTON',
    AK: 'AK',
    CYCLE: 'CYCLE',
    EPILOGUE: 'EPILOGUE'
};

const canvas = document.getElementById('summerCanvas');
const ctx = canvas.getContext('2d');
const phaseTitleEl = document.getElementById('phase-title');
const phaseMissionEl = document.getElementById('phase-mission');
const controlsEl = document.getElementById('summer-controls');
const fadeEl = document.getElementById('summer-fade');
const epilogueEl = document.getElementById('summer-epilogue');
const returnLobbyBtn = document.getElementById('return-lobby-btn');

const dialogueUI = document.getElementById('dialogue-ui');
const speakerEl = document.getElementById('speaker-name');
const textEl = document.getElementById('dialogue-text');

const state = {
    phase: PHASE.INTRO,
    lastTimestamp: 0,
    input: { left: false, right: false },
    currentStory: [],
    storyIndex: 0,
    dialogueActive: false,
    onDialogueComplete: null,
    completionLock: { badminton: false, ak: false, cycle: false },
    debugKeys: { o: false, p: false },
    badminton: {
        score: 0,
        target: 3,
        pairX: 260,
        pairMinX: 120,
        pairMaxX: 520,
        swingUntil: 0,
        shuttle: { x: 950, y: 250, vx: -6, vy: 0.8, active: false, wasHit: false },
        nextServeAt: 0,
        baskets: [
            { x: 980, y: 250, w: 170, h: 130 },
            { x: 980, y: 430, w: 170, h: 130 }
        ],
        hitFlashAt: 0
    },
    ak: {
        score: 0,
        target: 500,
        crosshair: { x: 860, y: 360 },
        objects: [],
        shotFlashAt: 0,
        shotText: ''
    },
    cycle: {
        speed: 0.8,
        distance: 0,
        targetDistance: 2000,
        balance: 0,
        maxBalance: 34,
        tiltDir: 1,
        visualTilt: 0,
        roadScroll: 0,
        lastTiltFlipAt: 0,
        lastPedalAt: 0,
        lastPedalAcceptAt: 0,
        lastPedalKey: null,
        failLock: false
    }
};

const introDialogue = [
    { speaker: 'Máy Trạm Hạ', text: 'Chào mừng hai bạn đến Trạm Mùa Hạ - nơi mọi thứ rực rỡ, ồn ào và đầy năng lượng.' },
    { speaker: 'Nghĩa', text: 'Nghe thôi đã thấy nóng máy rồi đó.' },
    { speaker: 'Thank Phngg', text: 'Mình cùng nhau vượt thử thách nhé. Cứ như hồi đi chơi thật vậy.' }
];

function playDialogue(lines, onComplete) {
    state.currentStory = lines;
    state.storyIndex = 0;
    state.dialogueActive = true;
    state.onDialogueComplete = onComplete || null;
    dialogueUI.classList.remove('hidden');
    renderDialogueLine();
}

function renderDialogueLine() {
    const line = state.currentStory[state.storyIndex];
    speakerEl.innerText = line.speaker;
    textEl.innerText = line.text;
}

dialogueUI.addEventListener('click', () => {
    if (!state.dialogueActive) return;
    state.storyIndex++;
    if (state.storyIndex >= state.currentStory.length) {
        state.dialogueActive = false;
        dialogueUI.classList.add('hidden');
        if (state.onDialogueComplete) {
            const done = state.onDialogueComplete;
            state.onDialogueComplete = null;
            done();
        }
        return;
    }
    renderDialogueLine();
});

function setHud(title, mission, controls) {
    phaseTitleEl.textContent = title;
    phaseMissionEl.textContent = mission;
    controlsEl.textContent = controls;
}

function transitionScene(onMid) {
    fadeEl.classList.add('active');
    setTimeout(() => {
        if (onMid) onMid();
        setTimeout(() => fadeEl.classList.remove('active'), 50);
    }, 220);
}

function rand(min, max) {
    return Math.random() * (max - min) + min;
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function rectContains(rect, x, y) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function rectOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function startBadminton() {
    state.phase = PHASE.BADMINTON;
    state.badminton.score = 0;
    state.badminton.pairX = 260;
    state.badminton.swingUntil = 0;
    state.badminton.shuttle.active = false;
    state.badminton.nextServeAt = Date.now() + 800;
    state.completionLock.badminton = false;

    epilogueEl.classList.add('hidden');
    setHud(
        'Mini-game 1: Cầu Lông Đôi',
        'Đưa cầu vào rổ 3 lần để vượt qua.',
        'Di chuyển: A / D | Đánh cầu: SPACE'
    );
}

function serveBadmintonShuttle() {
    const shuttle = state.badminton.shuttle;
    shuttle.active = true;
    shuttle.wasHit = false;
    shuttle.x = 940;
    shuttle.y = rand(180, 330);
    shuttle.vx = rand(-7.4, -6.1);
    shuttle.vy = rand(-0.2, 1.1);
}

function updateBadminton(now) {
    const g = state.badminton;
    const shuttle = g.shuttle;

    if (state.input.left) g.pairX -= 4.6;
    if (state.input.right) g.pairX += 4.6;
    g.pairX = clamp(g.pairX, g.pairMinX, g.pairMaxX);

    if (!shuttle.active && now >= g.nextServeAt) {
        serveBadmintonShuttle();
    }

    if (!shuttle.active) return;

    shuttle.x += shuttle.vx;
    shuttle.y += shuttle.vy;
    shuttle.vy += 0.07;

    const racketX = g.pairX + 120;
    const racketY = 372;
    const swingActive = now <= g.swingUntil;
    const dist = Math.hypot(shuttle.x - racketX, shuttle.y - racketY);

    if (swingActive && shuttle.vx < 0 && dist < 90) {
        shuttle.vx = rand(7.2, 8.4);
        shuttle.vy = rand(-5.8, -3.1);
        shuttle.wasHit = true;
        g.hitFlashAt = now + 140;
    }

    if (shuttle.wasHit) {
        for (const basket of g.baskets) {
            if (rectContains(basket, shuttle.x, shuttle.y)) {
                g.score++;
                shuttle.active = false;
                g.nextServeAt = now + 780;
                if (g.score >= g.target && !state.completionLock.badminton) {
                    state.completionLock.badminton = true;
                    completeBadminton();
                }
                return;
            }
        }
    }

    if (shuttle.x < -60 || shuttle.x > 1300 || shuttle.y > 760 || shuttle.y < -40) {
        shuttle.active = false;
        g.nextServeAt = now + 700;
    }
}

function drawRacket(x, y, color, accent, swinging) {
    ctx.save();
    ctx.translate(x, y);
    if (swinging) ctx.rotate(-0.45);
    ctx.fillStyle = '#4e342e';
    ctx.fillRect(-4, 0, 8, 70);
    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(0, -18, 24, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    for (let i = -14; i <= 14; i += 7) {
        ctx.beginPath();
        ctx.moveTo(i, -45);
        ctx.lineTo(i, 10);
        ctx.stroke();
    }
    ctx.restore();
}

function drawCoupleForBadminton(now) {
    const g = state.badminton;
    const swing = now <= g.swingUntil;
    const maleX = g.pairX + 40;
    const femaleX = g.pairX + 8;

    // Male (back)
    ctx.fillStyle = '#90caf9';
    ctx.fillRect(maleX, 410, 78, 142);
    ctx.fillStyle = '#ffe0b2';
    ctx.fillRect(maleX + 7, 360, 60, 65);
    drawRacket(maleX + 80, 410, '#42a5f5', '#bbdefb', swing);

    // Female (front)
    ctx.fillStyle = '#f48fb1';
    ctx.fillRect(femaleX, 430, 78, 122);
    ctx.fillStyle = '#ffe0b2';
    ctx.fillRect(femaleX + 7, 382, 60, 55);
    drawRacket(femaleX + 82, 430, '#ec407a', '#f8bbd0', swing);
}

function drawBadminton(now) {
    const g = state.badminton;
    const shuttle = g.shuttle;

    // Sky + hall
    const bg = ctx.createLinearGradient(0, 0, 0, 750);
    bg.addColorStop(0, '#fff3e0');
    bg.addColorStop(0.55, '#ffe0b2');
    bg.addColorStop(1, '#bcaaa4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 750);

    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(0, 580, 1200, 170);
    ctx.fillStyle = '#ffecb3';
    ctx.fillRect(0, 560, 1200, 20);

    // Court lines
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.strokeRect(80, 210, 1040, 360);
    ctx.beginPath();
    ctx.moveTo(600, 210);
    ctx.lineTo(600, 570);
    ctx.stroke();

    // Net and launcher
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(598, 250, 4, 320);
    ctx.strokeStyle = '#f5f5f5';
    ctx.lineWidth = 2;
    for (let y = 250; y <= 560; y += 18) {
        ctx.beginPath();
        ctx.moveTo(580, y);
        ctx.lineTo(620, y);
        ctx.stroke();
    }
    ctx.fillStyle = '#757575';
    ctx.fillRect(780, 360, 120, 90);
    ctx.fillStyle = '#424242';
    ctx.fillRect(790, 348, 80, 20);
    ctx.fillStyle = '#fffde7';
    ctx.font = '24px VT323';
    ctx.fillText('MÁY BẮN', 805, 404);

    // Baskets
    for (const basket of g.baskets) {
        ctx.fillStyle = '#ef6c00';
        ctx.fillRect(basket.x, basket.y, basket.w, basket.h);
        ctx.fillStyle = '#ffe0b2';
        ctx.fillRect(basket.x + 10, basket.y + 16, basket.w - 20, basket.h - 26);
        ctx.strokeStyle = '#ff9800';
        ctx.lineWidth = 3;
        ctx.strokeRect(basket.x + 10, basket.y + 16, basket.w - 20, basket.h - 26);
    }

    drawCoupleForBadminton(now);

    if (shuttle.active) {
        ctx.fillStyle = '#fafafa';
        ctx.beginPath();
        ctx.arc(shuttle.x, shuttle.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#cfd8dc';
        ctx.beginPath();
        ctx.moveTo(shuttle.x - 10, shuttle.y);
        ctx.lineTo(shuttle.x - 22, shuttle.y - 8);
        ctx.moveTo(shuttle.x - 10, shuttle.y);
        ctx.lineTo(shuttle.x - 22, shuttle.y + 8);
        ctx.stroke();
    }

    if (now < g.hitFlashAt) {
        ctx.fillStyle = 'rgba(255, 235, 59, 0.25)';
        ctx.fillRect(0, 0, 1200, 750);
    }

    ctx.fillStyle = '#3e2723';
    ctx.font = '34px VT323';
    ctx.fillText(`Điểm: ${g.score}/${g.target}`, 460, 80);
}

function completeBadminton() {
    playDialogue([
        { speaker: 'Hệ thống', text: 'Tuyệt vời! Hai bạn đã phối hợp như một cặp đôi hoàn hảo trên sân.' },
        { speaker: 'Thank Phngg', text: 'Em thấy rồi, đúng là đánh cùng nhau vui gấp đôi.' }
    ], () => {
        transitionScene(() => startAK());
    });
}

function initAKObjects() {
    state.ak.objects = [];
    for (let i = 0; i < 4; i++) {
        state.ak.objects.push({
            kind: 'target',
            x: rand(700, 1120),
            y: rand(120, 520),
            r: 35,
            vx: rand(-2.4, 2.4),
            vy: rand(-1.4, 1.4),
            visible: true,
            toggleAt: Date.now() + rand(450, 850),
            respawnAt: 0
        });
    }
    for (let i = 0; i < 3; i++) {
        state.ak.objects.push({
            kind: 'noise',
            x: rand(650, 1120),
            y: rand(120, 560),
            r: 30,
            vx: rand(-2.8, 2.8),
            vy: rand(-1.6, 1.6),
            visible: true,
            toggleAt: 0,
            respawnAt: 0
        });
    }
}

function startAK() {
    state.phase = PHASE.AK;
    state.ak.score = 0;
    state.ak.crosshair.x = 860;
    state.ak.crosshair.y = 360;
    state.ak.shotText = '';
    state.completionLock.ak = false;
    initAKObjects();
    setHud(
        'Mini-game 2: AK Lego',
        'Bắn bia đạt từ 500 điểm trở lên. Trúng nhiễu sẽ bị trừ điểm.',
        'Ngắm: Di chuyển chuột | Bắn: Click chuột'
    );
}

function updateAK(now) {
    for (const obj of state.ak.objects) {
        if (obj.respawnAt && now < obj.respawnAt) continue;
        if (obj.respawnAt && now >= obj.respawnAt) {
            obj.respawnAt = 0;
            obj.x = rand(700, 1110);
            obj.y = rand(120, 560);
            obj.vx = rand(-2.8, 2.8);
            obj.vy = rand(-1.5, 1.5);
            obj.visible = true;
            obj.toggleAt = now + rand(450, 850);
        }

        obj.x += obj.vx;
        obj.y += obj.vy;
        if (obj.x < 600 || obj.x > 1160) obj.vx *= -1;
        if (obj.y < 90 || obj.y > 600) obj.vy *= -1;

        if (obj.kind === 'target' && now >= obj.toggleAt) {
            obj.visible = !obj.visible;
            obj.toggleAt = now + rand(380, 760);
        }
    }
}

function drawAKShooter(now) {
    const isFiring = now < state.ak.shotFlashAt;

    // Character pose
    ctx.fillStyle = '#f48fb1';
    ctx.fillRect(132, 375, 112, 184);
    ctx.fillStyle = '#ffe0b2';
    ctx.fillRect(150, 314, 74, 70);
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(154, 296, 66, 24);

    // Shoulder and arm
    ctx.fillStyle = '#f8bbd0';
    ctx.fillRect(232, 392, 48, 26);
    ctx.fillRect(258, 392, 48, 18);

    // AK body
    ctx.fillStyle = '#5d4037'; // wooden stock
    ctx.fillRect(272, 398, 44, 20);
    ctx.fillStyle = '#37474f'; // receiver
    ctx.fillRect(304, 393, 94, 24);
    ctx.fillRect(374, 399, 115, 10); // barrel
    ctx.fillStyle = '#263238';
    ctx.fillRect(307, 381, 54, 10); // rear sight
    ctx.fillRect(405, 392, 14, 22); // front sight
    ctx.fillStyle = '#607d8b';
    ctx.fillRect(322, 417, 26, 8); // trigger guard
    ctx.fillStyle = '#212121';
    ctx.beginPath(); // magazine
    ctx.moveTo(333, 418);
    ctx.lineTo(364, 418);
    ctx.lineTo(354, 460);
    ctx.lineTo(328, 454);
    ctx.closePath();
    ctx.fill();

    if (isFiring) {
        ctx.fillStyle = '#ffeb3b';
        ctx.beginPath();
        ctx.moveTo(491, 403);
        ctx.lineTo(516, 392);
        ctx.lineTo(510, 404);
        ctx.lineTo(524, 413);
        ctx.lineTo(508, 415);
        ctx.lineTo(514, 428);
        ctx.lineTo(493, 420);
        ctx.closePath();
        ctx.fill();
    }
}

function drawAK() {
    const now = Date.now();

    const bg = ctx.createLinearGradient(0, 0, 0, 750);
    bg.addColorStop(0, '#cfd8dc');
    bg.addColorStop(0.52, '#b0bec5');
    bg.addColorStop(1, '#8d6e63');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 750);

    // Shooting booth and lane
    ctx.fillStyle = '#3e2723';
    ctx.fillRect(0, 560, 1200, 190);
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(70, 70, 500, 500);
    ctx.fillStyle = '#4e342e';
    ctx.fillRect(540, 70, 650, 500);
    for (let i = 0; i < 7; i++) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.strokeRect(560 + i * 92, 90, 74, 460);
    }
    ctx.fillStyle = '#fff8e1';
    ctx.font = '26px VT323';
    ctx.fillText('TRƯỜNG BẮN KỶ NIỆM', 760, 100);

    drawAKShooter(now);

    // Aim line
    ctx.strokeStyle = 'rgba(255, 87, 34, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(495, 403);
    ctx.lineTo(state.ak.crosshair.x, state.ak.crosshair.y);
    ctx.stroke();

    // Targets and noise
    for (const obj of state.ak.objects) {
        if (obj.respawnAt && now < obj.respawnAt) continue;
        if (!obj.visible) continue;

        if (obj.kind === 'target') {
            ctx.fillStyle = '#f44336';
            ctx.beginPath();
            ctx.arc(obj.x, obj.y, obj.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#b71c1c';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(obj.x, obj.y, obj.r * 0.65, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#d32f2f';
            ctx.beginPath();
            ctx.arc(obj.x, obj.y, obj.r * 0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffcdd2';
            ctx.font = '18px VT323';
            ctx.textAlign = 'center';
            ctx.fillText('100', obj.x, obj.y - obj.r - 10);
            ctx.textAlign = 'left';
        } else {
            // Nhiễu kiểu "lon/canh giả"
            ctx.fillStyle = '#6a1b9a';
            ctx.fillRect(obj.x - obj.r, obj.y - obj.r, obj.r * 2, obj.r * 2);
            ctx.fillStyle = '#ede7f6';
            ctx.font = '20px VT323';
            ctx.textAlign = 'center';
            ctx.fillText('NHIỄU', obj.x, obj.y + 7);
            ctx.textAlign = 'left';
        }
    }

    // Crosshair
    ctx.strokeStyle = '#ffccbc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(state.ak.crosshair.x, state.ak.crosshair.y, 18, 0, Math.PI * 2);
    ctx.moveTo(state.ak.crosshair.x - 30, state.ak.crosshair.y);
    ctx.lineTo(state.ak.crosshair.x + 30, state.ak.crosshair.y);
    ctx.moveTo(state.ak.crosshair.x, state.ak.crosshair.y - 30);
    ctx.lineTo(state.ak.crosshair.x, state.ak.crosshair.y + 30);
    ctx.stroke();

    if (now < state.ak.shotFlashAt) {
        ctx.fillStyle = 'rgba(255, 245, 157, 0.18)';
        ctx.fillRect(0, 0, 1200, 750);
    }

    ctx.fillStyle = '#fffde7';
    ctx.font = '32px VT323';
    ctx.fillText(`Score: ${state.ak.score}/${state.ak.target}`, 530, 46);
    if (state.ak.shotText) {
        ctx.font = '26px VT323';
        ctx.fillText(state.ak.shotText, 860, 46);
    }
}

function shootAK() {
    if (state.phase !== PHASE.AK || state.dialogueActive) return;

    const now = Date.now();
    let hitObject = null;

    for (const obj of state.ak.objects) {
        if ((obj.respawnAt && now < obj.respawnAt) || !obj.visible) continue;
        const dist = Math.hypot(state.ak.crosshair.x - obj.x, state.ak.crosshair.y - obj.y);
        if (dist <= obj.r) {
            hitObject = obj;
            break;
        }
    }

    if (!hitObject) {
        state.ak.shotText = 'Miss';
        state.ak.shotFlashAt = now + 90;
        return;
    }

    if (hitObject.kind === 'target') {
        state.ak.score += 100;
        state.ak.shotText = '+100';
    } else {
        state.ak.score -= 50;
        state.ak.shotText = '-50';
    }

    hitObject.respawnAt = now + rand(500, 900);
    hitObject.visible = false;
    state.ak.shotFlashAt = now + 120;

    if (state.ak.score >= state.ak.target && !state.completionLock.ak) {
        state.completionLock.ak = true;
        completeAK();
    }
}

function completeAK() {
    playDialogue([
        { speaker: 'Hệ thống', text: 'Chuẩn xác! Bạn đã vượt mốc điểm yêu cầu ở trường bắn.' },
        { speaker: 'Nghĩa', text: 'Khẩu AK Lego này đúng là món quà làm anh nhớ mãi.' }
    ], () => {
        transitionScene(() => startCycle());
    });
}

function startCycle() {
    state.phase = PHASE.CYCLE;
    state.completionLock.cycle = false;
    resetCycleStage();
    setHud(
        'Mini-game 3: Đạp Xe Cùng Nhau',
        'Nhấn A/D liên tục để tiến và giữ thăng bằng. Dừng nhịp là xe đổ.',
        'Đạp nhịp: A / D xen kẽ'
    );
}

function resetCycleStage() {
    const c = state.cycle;
    c.speed = 0.8;
    c.distance = 0;
    c.balance = 0;
    c.visualTilt = 0;
    c.roadScroll = 0;
    c.tiltDir = Math.random() > 0.5 ? 1 : -1;
    c.lastTiltFlipAt = Date.now() + rand(500, 900);
    c.lastPedalAt = Date.now();
    c.lastPedalAcceptAt = 0;
    c.lastPedalKey = null;
    c.failLock = false;
}

function pedalCycle(key) {
    if (state.phase !== PHASE.CYCLE || state.dialogueActive) return;
    const c = state.cycle;
    const now = Date.now();
    // Chặn auto-repeat quá dày để tránh cảm giác giật khi spam phím.
    if (now - c.lastPedalAcceptAt < 65) return;
    c.lastPedalAcceptAt = now;

    const alternated = c.lastPedalKey !== key;
    if (alternated) {
        c.speed += 0.72;
        c.balance *= 0.72;
    } else {
        c.speed += 0.16;
        c.balance += key === 'A' ? -1.4 : 1.4;
    }
    c.speed = clamp(c.speed, 0.4, 8.4);
    c.lastPedalAt = now;
    c.lastPedalKey = key;
}

function updateCycle(now) {
    const c = state.cycle;
    const idleMs = now - c.lastPedalAt;

    c.speed *= idleMs > 550 ? 0.989 : 0.996;
    c.speed = clamp(c.speed, 0.25, 8.4);
    c.distance += c.speed * 0.52;
    c.roadScroll = (c.roadScroll + c.speed * 2.35) % 120;

    if (now >= c.lastTiltFlipAt) {
        c.tiltDir *= -1;
        c.lastTiltFlipAt = now + rand(620, 1050);
    }

    const driftBase = idleMs > 600 ? 0.24 : 0.08;
    const drift = c.tiltDir * (driftBase + c.speed * 0.018);
    c.balance += drift;
    if (idleMs > 1000) c.balance += c.tiltDir * 0.32;
    c.balance = clamp(c.balance, -80, 80);

    const targetTilt = c.balance * 0.0145;
    c.visualTilt += (targetTilt - c.visualTilt) * 0.14;

    if (Math.abs(c.balance) > c.maxBalance && !c.failLock) {
        c.failLock = true;
        playDialogue([
            { speaker: 'Hệ thống', text: 'Mất thăng bằng rồi! Hãy giữ nhịp A/D đều hơn để xe không đổ.' }
        ], () => {
            transitionScene(() => resetCycleStage());
        });
        return;
    }

    if (c.distance >= c.targetDistance && !state.completionLock.cycle) {
        state.completionLock.cycle = true;
        completeCycle();
    }
}

function drawCycle() {
    const c = state.cycle;
    const roadOffset = c.roadScroll;

    const sky = ctx.createLinearGradient(0, 0, 0, 750);
    sky.addColorStop(0, '#b3e5fc');
    sky.addColorStop(0.6, '#ffd54f');
    sky.addColorStop(1, '#ffcc80');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1200, 750);

    // distant buildings
    ctx.fillStyle = 'rgba(121, 85, 72, 0.32)';
    for (let i = 0; i < 9; i++) {
        const x = ((i * 180) - (roadOffset * 0.4) + 1200) % 1400 - 100;
        ctx.fillRect(x, 260 + (i % 3) * 16, 120, 200);
    }

    ctx.fillStyle = '#455a64';
    ctx.fillRect(0, 560, 1200, 190);
    ctx.fillStyle = '#fffde7';
    for (let i = -1; i < 12; i++) {
        ctx.fillRect(i * 120 - roadOffset, 645, 70, 8);
    }

    // Tandem bike
    const bikeX = 300;
    const bikeY = 592;
    ctx.save();
    ctx.translate(bikeX, bikeY);
    ctx.rotate(c.visualTilt);
    ctx.strokeStyle = '#212121';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-44, 0, 24, 0, Math.PI * 2);
    ctx.arc(50, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-44, 0);
    ctx.lineTo(0, -46);
    ctx.lineTo(50, 0);
    ctx.lineTo(20, 0);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-44, 0);
    ctx.stroke();

    // riders (smaller)
    ctx.fillStyle = '#90caf9';
    ctx.fillRect(-16, -94, 34, 48);
    ctx.fillStyle = '#ffe0b2';
    ctx.fillRect(-11, -121, 24, 26);

    ctx.fillStyle = '#f48fb1';
    ctx.fillRect(26, -94, 34, 48);
    ctx.fillStyle = '#ffe0b2';
    ctx.fillRect(31, -121, 24, 26);
    ctx.restore();

    // Balance gauge
    const gaugeX = 760;
    const gaugeY = 84;
    const gaugeW = 320;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(gaugeX, gaugeY, gaugeW, 20);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(gaugeX, gaugeY, gaugeW, 20);
    ctx.fillStyle = '#ef5350';
    ctx.fillRect(gaugeX + gaugeW * 0.5 - (c.maxBalance / 80) * gaugeW * 0.5, gaugeY, (c.maxBalance / 80) * gaugeW, 20);
    const needleX = gaugeX + gaugeW * 0.5 + (c.balance / 80) * gaugeW * 0.5;
    ctx.fillStyle = '#ffee58';
    ctx.fillRect(needleX - 3, gaugeY - 6, 6, 32);

    if (Math.abs(c.balance) > c.maxBalance * 0.72) {
        ctx.fillStyle = '#ffeb3b';
        ctx.font = '24px VT323';
        ctx.fillText('GIU THANG BANG!', 820, 128);
    }

    ctx.fillStyle = '#fffde7';
    ctx.font = '28px VT323';
    ctx.fillText(`Quãng đường: ${Math.floor(c.distance)}/${c.targetDistance}m`, 430, 50);
    ctx.fillText(`Tốc độ: ${c.speed.toFixed(1)}`, 430, 80);
    ctx.fillText(`Nhịp đạp: ${Math.max(0, 1.4 - (Date.now() - c.lastPedalAt) / 1000).toFixed(2)}s`, 430, 110);
}

function completeCycle() {
    playDialogue([
        { speaker: 'Hệ thống', text: 'Hoàn thành! Những vòng xe của hai bạn đã để lại vệt sáng ký ức mùa hạ.' },
        { speaker: 'Nghĩa', text: 'Đi cùng nhau quả thật đi đâu cũng thành kỷ niệm.' }
    ], () => {
        transitionScene(() => showSummerEpilogue());
    });
}

function markSummerCompleted() {
    try {
        localStorage.setItem(SUMMER_COMPLETED_KEY, '1');
    } catch (err) {
        console.warn('Cannot write summer progress to localStorage', err);
    }
}

function showSummerEpilogue() {
    state.phase = PHASE.EPILOGUE;
    markSummerCompleted();
    epilogueEl.classList.remove('hidden');
    setHud(
        'Trạm Mùa Hạ Hoàn Thành',
        'Nhận gợi ý mảnh mật mã thứ hai.',
        'Nhấn nút quay về Lobby để tiếp tục hành trình.'
    );
}

function updateGame(now) {
    if (state.dialogueActive) return;
    if (state.phase === PHASE.BADMINTON) updateBadminton(now);
    if (state.phase === PHASE.AK) updateAK(now);
    if (state.phase === PHASE.CYCLE) updateCycle(now);
}

function drawGame(now) {
    if (state.phase === PHASE.BADMINTON) drawBadminton(now);
    else if (state.phase === PHASE.AK) drawAK();
    else if (state.phase === PHASE.CYCLE) drawCycle();
    else {
        const bg = ctx.createLinearGradient(0, 0, 0, 750);
        bg.addColorStop(0, '#ffe0b2');
        bg.addColorStop(1, '#ffcc80');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 1200, 750);
    }
}

function handleDebugSkip() {
    if (state.dialogueActive) {
        state.storyIndex = state.currentStory.length - 1;
        dialogueUI.click();
        return;
    }

    if (state.phase === PHASE.BADMINTON) {
        state.badminton.score = state.badminton.target;
        state.completionLock.badminton = true;
        completeBadminton();
    } else if (state.phase === PHASE.AK) {
        state.ak.score = state.ak.target;
        state.completionLock.ak = true;
        completeAK();
    } else if (state.phase === PHASE.CYCLE) {
        state.cycle.distance = state.cycle.targetDistance;
        state.cycle.balance = 0;
        state.completionLock.cycle = true;
        completeCycle();
    } else if (state.phase === PHASE.EPILOGUE) {
        markSummerCompleted();
        window.location.href = '../../lobby.html';
    }
}

function gameLoop(ts) {
    state.lastTimestamp = ts;
    const now = Date.now();
    updateGame(now);
    drawGame(now);
    requestAnimationFrame(gameLoop);
}

window.addEventListener('keydown', (e) => {
    if (e.key === 'o' || e.key === 'p') {
        state.debugKeys[e.key] = true;
        if (state.debugKeys.o && state.debugKeys.p) handleDebugSkip();
    }

    if (state.phase === PHASE.BADMINTON) {
        if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') state.input.left = true;
        if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') state.input.right = true;
        if (e.code === 'Space') {
            e.preventDefault();
            state.badminton.swingUntil = Date.now() + 180;
        }
    }

    if (state.phase === PHASE.CYCLE) {
        if (e.key === 'a' || e.key === 'A') {
            e.preventDefault();
            if (!e.repeat) pedalCycle('A');
        }
        if (e.key === 'd' || e.key === 'D') {
            e.preventDefault();
            if (!e.repeat) pedalCycle('D');
        }
    }
});

window.addEventListener('keyup', (e) => {
    if (e.key === 'o' || e.key === 'p') {
        state.debugKeys[e.key] = false;
    }
    if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') state.input.left = false;
    if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') state.input.right = false;
});

canvas.addEventListener('mousemove', (e) => {
    if (state.phase !== PHASE.AK) return;
    const rect = canvas.getBoundingClientRect();
    state.ak.crosshair.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    state.ak.crosshair.y = (e.clientY - rect.top) * (canvas.height / rect.height);
});

canvas.addEventListener('mousedown', () => {
    shootAK();
});

returnLobbyBtn.addEventListener('click', () => {
    markSummerCompleted();
    window.location.href = '../../lobby.html';
});

window.addEventListener('load', () => {
    playDialogue(introDialogue, () => {
        transitionScene(() => startBadminton());
    });
    requestAnimationFrame(gameLoop);
});

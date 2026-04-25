// js/lobby.js

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const SPRING_COMPLETED_KEY = 'anniversary_spring_completed';
const SUMMER_COMPLETED_KEY = 'anniversary_summer_completed';
const AUTUMN_COMPLETED_KEY = 'anniversary_autumn_completed';
const WINTER_COMPLETED_KEY = 'anniversary_winter_completed';
const RUN_SESSION_KEY = 'anniversary_run_active';

const keys = { w: false, a: false, s: false, d: false, ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false, Space: false };

// --- THẾ GIỚI MỞ RỘNG & CAMERA ---
const WORLD_WIDTH = 3800; // Chiều dài của toàn bộ hành lang lâu đài
let cameraX = 0; // Vị trí góc nhìn

// --- KHỞI TẠO ẢNH NHÂN VẬT ---
const imgPhngg = new Image(); imgPhngg.src = 'assets/images/phngg.png';
const imgNghia = new Image(); imgNghia.src = 'assets/images/nghia.png';
const imgNPC = new Image(); imgNPC.src = 'assets/images/npc.png';

// --- KHỞI TẠO ẢNH KỶ NIỆM (Cho lên tường) ---
// Thay đường dẫn src bằng ảnh thật của bạn sau này nhé!
const imgMemory1 = new Image(); imgMemory1.src = 'assets/images/memory1.jpg';
const imgMemory2 = new Image(); imgMemory2.src = 'assets/images/memory2.jpg';
const imgMemory3 = new Image(); imgMemory3.src = 'assets/images/memory3.jpg';

const frames = [
    { x: 400, y: 150, width: 240, height: 180, img: imgMemory1, title: "Ngày đầu tiên" },
    { x: 900, y: 150, width: 240, height: 180, img: imgMemory2, title: "Chuyến đi xa" },
    { x: 1400, y: 150, width: 240, height: 180, img: imgMemory3, title: "Kỷ niệm vui" }
];

// --- ĐỊNH NGHĨA NHÂN VẬT ---
// Xuất phát từ góc trái bản đồ (x: 100)
const player = { x: 100, y: 500, width: 140, height: 200, speed: 5, isMoving: false };
const follower = { x: -50, y: 500, width: 140, height: 200 }; 
const positionHistory = []; 
const historyDelay = 12;

// NPC đứng cách xa khu vực ảnh, x = 2000
const npc = { x: 2200, y: 460, width: 160, height: 220, interactionRadius: 180 };

// --- ĐỊNH NGHĨA CỬA ---
// Các cửa nằm tít phía bên phải, cách xa NPC để không bấm nhầm (x từ 2700 trở đi)
const doors = [
    { id: 'spring', x: 2700, y: 350, width: 140, height: 180, color: '#f48fb1', glow: '#fce4ec', label: 'Xuân' },
    { id: 'summer', x: 3000, y: 350, width: 140, height: 180, color: '#ffb300', glow: '#fff8e1', label: 'Hạ' },
    { id: 'autumn', x: 3300, y: 350, width: 140, height: 180, color: '#e64a19', glow: '#fbe9e7', label: 'Thu' },
    { id: 'winter', x: 3600, y: 350, width: 140, height: 180, color: '#90caf9', glow: '#e3f2fd', label: 'Đông' }
];

// --- HỆ THỐNG DIALOGUE ---
let canInteract = false;
let currentInteractionTarget = null;
let dialogueState = { active: false, currentLine: 0 };
let springCompleted = false;
let summerCompleted = false;
let autumnCompleted = false;
let winterCompleted = false;
try {
    // Nếu vào Lobby mà chưa có phiên chơi hiện tại (tab/session mới),
    // xóa tiến độ cũ để tránh bị "dính" trạng thái hoàn thành từ lần test trước.
    const hasActiveRun = sessionStorage.getItem(RUN_SESSION_KEY) === '1';
    if (!hasActiveRun) {
        localStorage.removeItem(SPRING_COMPLETED_KEY);
        localStorage.removeItem(SUMMER_COMPLETED_KEY);
        localStorage.removeItem(AUTUMN_COMPLETED_KEY);
        localStorage.removeItem(WINTER_COMPLETED_KEY);
        sessionStorage.setItem(RUN_SESSION_KEY, '1');
    }

    springCompleted = localStorage.getItem(SPRING_COMPLETED_KEY) === '1';
    summerCompleted = localStorage.getItem(SUMMER_COMPLETED_KEY) === '1';
    autumnCompleted = localStorage.getItem(AUTUMN_COMPLETED_KEY) === '1';
    winterCompleted = localStorage.getItem(WINTER_COMPLETED_KEY) === '1';
} catch (err) {
    console.warn('Cannot read progress from localStorage', err);
}

const npcDialogueSpring = [
    "Xin chào những kẻ lang thang qua Hành lang Ký ức...",
    "Những bức tranh ngoài kia đẹp chứ? Đó mới chỉ là một phần nhỏ thôi.",
    "Rương báu thực sự của hai bạn đang nằm phía sau 4 cánh cổng Không - Thời gian.",
    "NPC ta đứng đây mỏi chân lắm rồi...",
    "Hai đứa mau nắm tay nhau đi tiếp sang phải, bước vào Cổng MÙA XUÂN (Màu Hồng) đi!"
];
const npcDialogueAfterSpring = [
    "Ồ, hai bạn đã quay lại với ánh mắt khác hẳn lúc ban đầu.",
    "Ta cảm nhận được năng lượng từ Mảnh Mật Mã đầu tiên rồi đấy.",
    "Cổng MÙA XUÂN đã hoàn thành nhiệm vụ của nó.",
    "Giờ hãy đi tiếp tới Cổng MÙA HẠ (Màu Vàng), thử thách nóng hơn đang chờ phía trước!"
];
const npcDialogueAfterSummer = [
    "Năng lượng mùa hạ bừng cháy rồi lắng lại thành một mảnh gợi ý tuyệt đẹp.",
    "Hai bạn phối hợp rất tốt, đúng kiểu 'làm cùng nhau thì chuyện gì cũng thành ký ức đẹp'.",
    "Cổng MÙA THU (Màu Cam) đã phản hồi. Đã đến lúc đi tiếp."
];
const npcDialogueAfterAutumn = [
    "Mùa Thu đã trao cho hai bạn thêm một mảnh gợi ý thật tinh tế.",
    "Giờ chỉ còn cánh cổng cuối cùng - MÙA ĐÔNG (Màu Xanh Băng).",
    "Đi thôi, đoạn kết của hành trình đang đợi hai bạn."
];
const npcDialogueAfterWinter = [
    "Hai bạn đã hoàn thành cả bốn mùa rồi.",
    "Rương Kỷ Vật đã mở, và hành trình này đã trở thành một câu chuyện thật đẹp.",
    "Khi muốn, hai bạn vẫn có thể bước lại qua từng cánh cổng để ngắm lại ký ức."
];
let npcDialogue = npcDialogueSpring;
if (winterCompleted) npcDialogue = npcDialogueAfterWinter;
else if (autumnCompleted) npcDialogue = npcDialogueAfterAutumn;
else if (summerCompleted) npcDialogue = npcDialogueAfterSummer;
else if (springCompleted) npcDialogue = npcDialogueAfterSpring;
let activeDialogueLines = npcDialogue;

window.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.key) || e.code === 'Space') {
        if (e.code === 'Space') handleInteraction();
        else keys[e.key] = true;
    }
});
window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key)) keys[e.key] = false;
});

function handleInteraction() {
    if (dialogueState.active) {
        dialogueState.currentLine++;
        if (dialogueState.currentLine >= activeDialogueLines.length) closeDialogue();
        else updateDialogueUI();
    } else if (currentInteractionTarget === 'npc') {
        openDialogue(npcDialogue);
    } else if (currentInteractionTarget === 'spring') {
        if (springCompleted) {
            openDialogue([
                "Cổng MÙA XUÂN đã ổn định rồi.",
                winterCompleted
                    ? "Bốn mùa đều hoàn thành rồi, mình có thể dạo lại để ngắm ký ức bất cứ lúc nào."
                    : autumnCompleted
                    ? "Chặng cuối là cổng MÙA ĐÔNG rồi, đi tiếp thôi."
                    : summerCompleted
                        ? "Mảnh tiếp theo nằm ở cổng MÙA THU. Mình đi tiếp thôi."
                        : "Hai bạn nên tiến tới Cổng MÙA HẠ để tiếp tục hành trình."
            ]);
        } else {
            window.location.href = "games/spring/spring.html";
        }
    } else if (currentInteractionTarget === 'summer') {
        if (!springCompleted) {
            openDialogue([
                "Dấu ấn thời gian vẫn còn khóa cổng này.",
                "Hãy hoàn thành Trạm Mùa Xuân trước đã nhé."
            ]);
        } else if (summerCompleted) {
            openDialogue([
                "Mùa Hạ đã hoàn thành rồi.",
                winterCompleted
                    ? "Đến đây thì bốn mùa đã đủ đầy rồi."
                    : autumnCompleted
                    ? "Giờ chỉ còn cổng MÙA ĐÔNG thôi."
                    : "Cổng MÙA THU đang chờ hai bạn đó."
            ]);
        } else {
            window.location.href = "games/summer/summer.html";
        }
    } else if (currentInteractionTarget === 'autumn') {
        if (!summerCompleted) {
            openDialogue([
                "Cổng MÙA THU chưa mở đâu.",
                "Hãy hoàn thành Trạm Mùa Hạ trước đã nhé."
            ]);
        } else if (autumnCompleted) {
            openDialogue([
                "Mùa Thu cũng xong rồi.",
                winterCompleted
                    ? "Mùa Đông cũng đã hoàn tất, hành trình trọn vẹn rồi."
                    : "Mình chuẩn bị tiến vào MÙA ĐÔNG nhé."
            ]);
        } else {
            window.location.href = "games/autumn/autumn.html";
        }
    } else if (currentInteractionTarget === 'winter') {
        if (!autumnCompleted) {
            openDialogue([
                "Cổng MÙA ĐÔNG vẫn đang khóa.",
                "Hãy hoàn thành Trạm Mùa Thu trước đã nhé."
            ]);
        } else if (winterCompleted) {
            openDialogue([
                "Mùa Đông đã hoàn thành rồi.",
                "Muốn xem lại đoạn kết thì mình vẫn có thể vào lại bất cứ lúc nào."
            ]);
        } else {
            window.location.href = "games/winter/winter.html";
        }
    }
}

function openDialogue(lines = npcDialogue) {
    activeDialogueLines = lines;
    dialogueState.active = true; dialogueState.currentLine = 0;
    document.getElementById('dialogue-ui').classList.remove('hidden');
    updateDialogueUI();
}
function updateDialogueUI() { document.getElementById('dialogue-text').innerText = activeDialogueLines[dialogueState.currentLine]; }
function closeDialogue() { dialogueState.active = false; document.getElementById('dialogue-ui').classList.add('hidden'); }

// --- GAME LOOP & LOGIC ---
function update() {
    if (dialogueState.active) return;
    player.isMoving = false;
    let dx = 0; let dy = 0;

    if (keys.w || keys.ArrowUp) { dy -= player.speed; player.isMoving = true; }
    if (keys.s || keys.ArrowDown) { dy += player.speed; player.isMoving = true; }
    if (keys.a || keys.ArrowLeft) { dx -= player.speed; player.isMoving = true; }
    if (keys.d || keys.ArrowRight) { dx += player.speed; player.isMoving = true; }

    // Ranh giới bản đồ (Sử dụng WORLD_WIDTH thay vì canvas.width)
    let nextX = player.x + dx;
    let nextY = player.y + dy;

    if (nextX > 0 && nextX + player.width < WORLD_WIDTH) player.x = nextX;
    
    // Ranh giới khu vực đi lại (Trên thảm đỏ)
    if (nextY > 400 && nextY + player.height < canvas.height) player.y = nextY;

    // --- LOGIC CAMERA: Bám theo người chơi ---
    cameraX = player.x - canvas.width / 2 + player.width / 2;
    
    // Không cho camera cuộn ra ngoài rìa bản đồ (Đã sửa lỗi gõ nhầm tại đây)
    if (cameraX < 0) cameraX = 0; 
    
    if (cameraX > WORLD_WIDTH - canvas.width) cameraX = WORLD_WIDTH - canvas.width;

    // Logic Dắt Tay
    if (player.isMoving) {
        positionHistory.push({ x: player.x, y: player.y });
        if (positionHistory.length > historyDelay) {
            let pastPos = positionHistory.shift();
            follower.x = pastPos.x; follower.y = pastPos.y;
        }
    } else {
        // Nghĩa đứng dịch sang trái Thank Phngg khi dừng lại
        follower.x += (player.x - 120 - follower.x) * 0.1;
        follower.y += (player.y - follower.y) * 0.1;
        positionHistory.length = 0;
    }

    checkInteractions();
}

function checkInteractions() {
    canInteract = false; currentInteractionTarget = null;
    
    let pCenterX = player.x + player.width / 2;
    let pCenterY = player.y + player.height / 2;
    let npcCenterX = npc.x + npc.width / 2;
    let npcCenterY = npc.y + npc.height / 2;

    if (Math.hypot(pCenterX - npcCenterX, pCenterY - npcCenterY) < npc.interactionRadius) {
        canInteract = true; currentInteractionTarget = 'npc'; return;
    }
    
    for (let door of doors) {
        if (pCenterX > door.x - 30 && pCenterX < door.x + door.width + 30 && pCenterY < door.y + door.height + 150) {
            canInteract = true; currentInteractionTarget = door.id; break;
        }
    }
}

function drawImageContain(ctxRef, img, x, y, w, h) {
    if (!img || !img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) return false;
    const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const drawX = x + (w - drawW) / 2;
    const drawY = y + (h - drawH) / 2;
    ctxRef.drawImage(img, drawX, drawY, drawW, drawH);
    return true;
}

// --- VẼ MÔI TRƯỜNG LÂU ĐÀI ---
function drawEnvironment() {
    // Sàn đá
    ctx.fillStyle = '#2c2c34';
    ctx.fillRect(0, 480, WORLD_WIDTH, canvas.height - 480);
    
    // Thảm đỏ viền vàng
    ctx.fillStyle = '#ffb300'; // Viền vàng
    ctx.fillRect(0, 520, WORLD_WIDTH, 200);
    ctx.fillStyle = '#8b0000'; // Thảm đỏ đô
    ctx.fillRect(0, 530, WORLD_WIDTH, 180);

    // Vẽ các khung tranh trên tường
    frames.forEach(frame => {
        // Khung viền vàng
        ctx.fillStyle = '#ffb300';
        ctx.fillRect(frame.x - 10, frame.y - 10, frame.width + 20, frame.height + 20);
        ctx.fillStyle = '#5c4000'; // Viền trong
        ctx.fillRect(frame.x - 5, frame.y - 5, frame.width + 10, frame.height + 10);
        
        // Ảnh bên trong
        if (drawImageContain(ctx, frame.img, frame.x, frame.y, frame.width, frame.height)) {
        } else {
            // Nền trống chờ ảnh
            ctx.fillStyle = '#111';
            ctx.fillRect(frame.x, frame.y, frame.width, frame.height);
            ctx.fillStyle = '#fff'; ctx.font = '20px VT323'; ctx.textAlign = 'center';
            ctx.fillText("Đang chờ ảnh...", frame.x + frame.width/2, frame.y + frame.height/2);
            ctx.textAlign = 'left';
        }

        // Tên bức ảnh (Biển nhỏ ở dưới)
        ctx.fillStyle = '#d7ccc8';
        ctx.fillRect(frame.x + frame.width/2 - 60, frame.y + frame.height + 15, 120, 30);
        ctx.fillStyle = '#000'; ctx.font = '22px VT323'; ctx.textAlign = 'center';
        ctx.fillText(frame.title, frame.x + frame.width/2, frame.y + frame.height + 38);
        ctx.textAlign = 'left';
    });
}

function drawPortal(door) {
    ctx.shadowBlur = 25; ctx.shadowColor = door.color;
    ctx.fillStyle = door.color;
    ctx.beginPath(); ctx.arc(door.x + door.width/2, door.y + 30, door.width/2, Math.PI, 0);
    ctx.lineTo(door.x + door.width, door.y + door.height); ctx.lineTo(door.x, door.y + door.height); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = door.glow;
    ctx.beginPath(); ctx.arc(door.x + door.width/2, door.y + 30, door.width/2 - 10, Math.PI, 0);
    ctx.lineTo(door.x + door.width - 10, door.y + door.height); ctx.lineTo(door.x + 10, door.y + door.height); ctx.fill();
    
    ctx.fillStyle = 'white'; ctx.font = '32px VT323'; ctx.textAlign = "center";
    ctx.fillText(door.label, door.x + door.width/2, door.y - 15);
    ctx.textAlign = "left"; 
}

function drawEntity(entity, imageObj, fallbackColor) {
    let bounce = (entity === player && player.isMoving && Math.floor(Date.now() / 150) % 2 === 0) ? -6 : 0;
    if (drawImageContain(ctx, imageObj, entity.x, entity.y + bounce, entity.width, entity.height)) {
    } else {
        ctx.fillStyle = fallbackColor;
        ctx.fillRect(entity.x, entity.y + bounce, entity.width, entity.height);
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // BẮT ĐẦU VẼ CÁC YẾU TỐ BỊ CUỘN THEO CAMERA
    ctx.save();
    ctx.translate(-cameraX, 0); // Trượt tọa độ thế giới theo Camera

    drawEnvironment();
    doors.forEach(door => drawPortal(door));
    drawEntity(npc, imgNPC, '#757575');

    if (player.y < follower.y) {
        drawEntity(player, imgPhngg, '#e0e0e0');
        drawEntity(follower, imgNghia, '#64b5f6');
    } else {
        drawEntity(follower, imgNghia, '#64b5f6');
        drawEntity(player, imgPhngg, '#e0e0e0');
    }

    // Nút tương tác vẽ ngay trên đầu nhân vật, cũng cuộn theo camera
    if (canInteract && !dialogueState.active) {
        ctx.fillStyle = '#fff'; ctx.font = '28px VT323'; ctx.textAlign = "center";
        let promptText = "Cửa đang khóa!";
        if (currentInteractionTarget === 'npc') promptText = "[SPACE] Nói chuyện";
        if (currentInteractionTarget === 'spring') promptText = springCompleted ? "Mùa Xuân đã hoàn thành" : "[SPACE] Vào Mùa Xuân";
        if (currentInteractionTarget === 'summer') {
            if (!springCompleted) promptText = "Cửa đang khóa!";
            else promptText = summerCompleted ? "Mùa Hạ đã hoàn thành" : "[SPACE] Vào Mùa Hạ";
        }
        if (currentInteractionTarget === 'autumn') {
            if (!summerCompleted) promptText = "Cửa đang khóa!";
            else promptText = autumnCompleted ? "Mùa Thu đã hoàn thành" : "[SPACE] Vào Mùa Thu";
        }
        if (currentInteractionTarget === 'winter') {
            if (!autumnCompleted) promptText = "Cửa đang khóa!";
            else promptText = winterCompleted ? "Mùa Đông đã hoàn thành" : "[SPACE] Vào Mùa Đông";
        }
        ctx.fillText(promptText, player.x + player.width/2, player.y - 25);
        ctx.textAlign = "left";
    }

    ctx.restore(); // KẾT THÚC KHU VỰC CUỘN CAMERA
}

function gameLoop() { update(); draw(); requestAnimationFrame(gameLoop); }
gameLoop();

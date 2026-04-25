// games/spring/spring.js

// --- QUẢN LÝ TRẠNG THÁI & TÚI ĐỒ ---
let gameState = {
    current: 'INTRO', // 'INTRO', 'GAME1', 'GAME2', ...
    bus_backpackOpened: false,
    bus_flashlightOn: false,
    // --- Game 2 States --- (Đã được chi tiết hóa)
    game2_step: 'RICE', // RICE, CHOPPING, FRYING, STIRFRY, PLATING
    rice: { step: 'GET_RICE', potHasRice: false, potInCooker: false, buttonPressed: false, isCooked: false, cookStartTime: null, rawRiceDialogueShown: false },
    mashing: { clicks: 0, requiredClicks: 25, timer: 7, startTime: null, isDone: false }, // NEW: Mashing minigame
    frying: { panX: 550, egg: {x: 600, y: 500, vx: 0, vy: 0, state: 'in_pan'}, catches: 0, requiredCatches: 2, isDone: false },
    stirfry: { successes: 0, requiredSuccesses: 5, bar: { needleX: 200, speed: 7, dir: 1 }, successZone: {x: 535, w: 130}, isDone: false },
    plating: { rice: false, veg: false, egg: false, meat: false, isDone: false },
    // --- Game 2 Delivery States ---
    delivery: { playerY: 550, scrollX: 0, speed: 6, worldWidth: 12000, obstacles: [], storefronts: [], isDone: false, crashed: false },
    // --- Game 3 Photobooth States ---
    game3: {
        phase: 'SETUP', // SETUP, CAPTURE, PREVIEW, FINAL
        totalShots: 6,
        currentShot: 0,
        timerSec: 20,
        timerStartMs: 0,
        photos: [],
        activeCharacter: 'female',
        moveLeft: false,
        moveRight: false,
        female: { x: 360, poseIndex: 0 },
        male: { x: 620, poseIndex: 0 },
        selectedAccessories: { outfit: 0, hat: 0, jewelry: 0 },
        frameStyle: 'classic',
        frameColor: '#ff7a95'
    },
    // --- Turn-in states ---
    turnin: { isDone: false }
};
const inventory = {
    slippers: false, capybara: false, tulip: false,
    necklace: false, scarf: false, wallet: false
};

function addItemToInventory(itemId, imgSrc) {
    inventory[itemId] = true;
    const slot = document.getElementById(`slot-${itemId}`);
    slot.innerHTML = `<img src="${imgSrc}" alt="${itemId}">`;
    slot.style.border = "2px solid #fff176";
    slot.style.background = "rgba(255, 241, 118, 0.2)";
}

// --- HỆ THỐNG HỘI THOẠI ---
const dialogueUI = document.getElementById('dialogue-ui');
const speakerEl = document.getElementById('speaker-name');
const textEl = document.getElementById('dialogue-text');
let currentStory = [];
let storyIndex = 0;
let isDialogueActive = false;
let onDialogueComplete = null;

function playDialogue(lines, onComplete) {
    currentStory = lines; storyIndex = 0;
    isDialogueActive = true; onDialogueComplete = onComplete;
    dialogueUI.classList.remove('hidden');
    showLine();
}

function showLine() {
    speakerEl.innerText = currentStory[storyIndex].speaker;
    textEl.innerText = currentStory[storyIndex].text;
}

dialogueUI.addEventListener('click', () => {
    if (!isDialogueActive) return;
    storyIndex++;
    if (storyIndex >= currentStory.length) {
        dialogueUI.classList.add('hidden');
        isDialogueActive = false;
        if (onDialogueComplete) onDialogueComplete();
    } else { showLine(); }
});

// --- KỊCH BẢN MỞ ĐẦU ---
const introDialogue = [
    { speaker: "Thỏ Quản Lý", text: "Chào Nghĩa và Thank Phngg! Rất vui được gặp hai bạn tại Trạm Mùa Xuân." },
    { speaker: "Thỏ Quản Lý", text: "Nhiệm vụ của Trạm này là gom nhặt những món đồ kỷ niệm bé nhỏ nhưng đầy ý nghĩa." },
    { speaker: "Thỏ Quản Lý", text: "Khi tìm đủ đồ, hãy mang về đây cho tôi. Tôi sẽ trao cho hai bạn một Mảnh Mật Mã." },
    { speaker: "Thỏ Quản Lý", text: "Thử thách đầu tiên nằm ở chuyến xe bus quen thuộc kia. Hãy lên xe đi!" }
];
const game2IntroDialogue = [
    { speaker: "Hippo", text: "A, hai bạn trẻ tới rồi! Tôi đang đói meo đây." },
    { speaker: "Hippo", text: "Nghe danh tài nấu ăn của Thank Phngg đã lâu, hôm nay hãy trổ tài làm cho tôi một hộp cơm bento nhé!" },
    { speaker: "Hippo", text: "Nguyên liệu tôi đã chuẩn bị sẵn trong bếp. Nấu xong thì mang đến tiệm cho tôi. Tôi sẽ hậu tạ xứng đáng!" },
    { speaker: "Thank Phngg", text: "Chuyện nhỏ! Để em lo. Anh Nghĩa đợi em một lát nhé." }
];
const game3IntroDialogue = [
    { speaker: "Máy Photobooth", text: "Ting ting! Chào mừng hai bạn đến buồng chụp mùa xuân." },
    { speaker: "Máy Photobooth", text: "Hãy chọn phụ kiện thật xinh, sau đó chụp đủ 6 tấm ảnh trong khung thời gian." },
    { speaker: "Nghĩa", text: "Anh đứng nghiêm chỉnh thôi hay tạo dáng hơi cool nhỉ?" },
    { speaker: "Thank Phngg", text: "Anh cứ tự tin đi, để em căn khung cho đẹp!" }
];
const game3RewardDialogue = [
    { speaker: "Máy Photobooth", text: "Ảnh đã rửa xong rồi! Hai bạn phối hợp siêu ăn ý." },
    { speaker: "Máy Photobooth", text: "Xin trao quà lưu niệm: một chiếc khăn choàng cổ và một chiếc ví." },
    { speaker: "Thank Phngg", text: "Đẹp quá trời! Mình mang về bệ kết tinh thôi." }
];
const turninDoneDialogue = [
    { speaker: "Hệ thống", text: "Năng lượng kỷ vật đang cộng hưởng..." },
    { speaker: "Hệ thống", text: "Một mảnh mật mã đã xuất hiện. Hình bàn tay chữ HI - gợi ý cho con số đầu tiên." },
    { speaker: "Nghĩa", text: "Mình quay lại Lobby báo tin cho Người dẫn đường nhé!" }
];



window.onload = () => {
    // Khởi tạo Canvas Xe Bus
    const canvas = document.getElementById('busCanvas');
    if (canvas) {
        window.busCtx = canvas.getContext('2d');
    }
    playDialogue(introDialogue, () => { gameState.current = 'GAME1'; startGame1(); });
};

function activateScreen(screenId) {
    const screens = document.querySelectorAll('#game-area .screen');
    screens.forEach((screen) => screen.classList.remove('active'));
    const target = document.getElementById(screenId);
    if (target) target.classList.add('active');
}

function transitionToScreen(screenId, onDone) {
    const fade = document.getElementById('screen-fade');
    if (!fade) {
        activateScreen(screenId);
        if (onDone) onDone();
        return;
    }
    fade.classList.add('active');
    setTimeout(() => {
        activateScreen(screenId);
        if (onDone) onDone();
        setTimeout(() => fade.classList.remove('active'), 40);
    }, 230);
}

function teardownGame2Controls() {
    const kitchenCanvas = document.getElementById('kitchenCanvas');
    if (kitchenCanvas) {
        kitchenCanvas.removeEventListener('mousedown', handleGame2MouseDown);
    }
    window.removeEventListener('keydown', handleGame2KeyDown);
    window.removeEventListener('keyup', handleGame2KeyUp);
    if (game2LoopId) {
        cancelAnimationFrame(game2LoopId);
        game2LoopId = null;
    }
}

// --- DEBUG HELPER (Bỏ qua màn chơi) ---
const debugSkipKeys = { o: false, p: false };

function handleDebugSkip() {
    console.log("DEBUG: Skip combo activated.");

    // Nếu một hộp thoại đang mở, bỏ qua nó. Rất hữu ích cho các đoạn hội thoại giới thiệu.
    if (isDialogueActive) {
        console.log("DEBUG: Skipping active dialogue.");
        storyIndex = currentStory.length - 1; // Chuyển đến dòng cuối
        dialogueUI.click(); // Mô phỏng một cú click để kết thúc hộp thoại
        return;
    }

    // Nếu không có hộp thoại, bỏ qua trạng thái game hiện tại.
    if (gameState.current === 'GAME1') {
        console.log("DEBUG: Skipping Game 1.");
        itemsFoundInBus = 3;
        endGame1();
    } else if (gameState.current === 'GAME2') {
        console.log(`DEBUG: Skipping Game 2 step: ${gameState.game2_step}`);
        switch(gameState.game2_step) {
            case 'RICE':
                gameState.rice.potInCooker = true;
                gameState.rice.buttonPressed = true; // Bấm nút luôn cho chắc
                gameState.rice.isCooked = true;
                gameState.game2_step = 'MASHING';
                break;
            case 'MASHING':
                gameState.mashing.isDone = true;
                playDialogue([{speaker: "DEBUG", text: "Skipped Mashing."}], () => { gameState.game2_step = 'FRYING'; });
                break;
            case 'FRYING':
                gameState.frying.isDone = true;
                playDialogue([{speaker: "DEBUG", text: "Skipped Frying."}], () => {
                    gameState.game2_step = 'STIRFRY';
                    initStirfry();
                });
                break;
            case 'STIRFRY':
                gameState.stirfry.isDone = true;
                playDialogue([{speaker: "DEBUG", text: "Skipped Stir-fry."}], () => { gameState.game2_step = 'PLATING'; });
                break;
            case 'PLATING':
                gameState.plating.rice = true;
                gameState.plating.veg = true;
                gameState.plating.egg = true;
                gameState.plating.meat = true;
                endCookingPhase(); // This will trigger the transition to delivery
                break;
            case 'DELIVERY':
                gameState.delivery.isDone = true;
                endDelivery();
                break;
        }
    } else if (gameState.current === 'GAME3') {
        debugSkipGame3();
    } else if (gameState.current === 'TURNIN') {
        debugSkipTurnIn();
    }
}

window.addEventListener('keydown', (e) => {
    if (e.key === 'o' || e.key === 'p') {
        debugSkipKeys[e.key] = true;
        if (debugSkipKeys.o && debugSkipKeys.p) handleDebugSkip();
    }
});
window.addEventListener('keyup', (e) => {
    if (e.key === 'o' || e.key === 'p') {
        debugSkipKeys[e.key] = false;
    }
});

// ==========================================
// GAME 1: HIDDEN OBJECT (CHUYẾN XE BUS)
// ==========================================

let busArea = 1; // 1: Đầu xe, 2: Giữa xe, 3: Cuối xe
let itemsFoundInBus = 0;

// Load ảnh nền sinh động (Cần bạn chèn ảnh vào asset)
const imgDriver = new Image(); imgDriver.src = '../../assets/images/driver.png';
const imgDashboard = new Image(); imgDashboard.src = '../../assets/images/dashboard.png';
const imgPassengerSeated = new Image(); imgPassengerSeated.src = '../../assets/images/passenger_seated.png';
const imgPassengerStanding = new Image(); imgPassengerStanding.src = '../../assets/images/passenger_standing.png';
const imgHippo = new Image(); imgHippo.src = '../../assets/images/hippo.jfif';
const imgNecklace = new Image(); imgNecklace.src = '../../assets/images/necklace.png';
// Ảnh cho các bước nấu ăn (bạn cần chuẩn bị các ảnh này)
const imgRiceBag = new Image(); imgRiceBag.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIj48cmVjdCB4PSIxMCIgeT0iMTAiIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiByeD0iMTAiIGZpbGw9IiNmNWY1ZGMiLz48cmVjdCB4PSIxMCIgeT0iMCIgd2lkdGg9IjEwMCIgaGVpZ2h0PSIyMCIgZmlsbD0iI2RlYjg4NyIvPjxjaXJjbGUgY3g9IjYwIiBjeT0iNjAiIHI9IjIwIiBmaWxsPSIjZmY2MzQ3Ii8+PHRleHQgeD0iNjAiIHk9IjY1IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMiIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiPlJJQ0U8L3RleHQ+PC9zdmc+';
// --- ASSETS MỚI CHO GAME 2 (SINH BỞI GEMINI) ---
const imgPhnggCook = new Image(); imgPhnggCook.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMjAwIj48cmVjdCB4PSIyMCIgeT0iMTQwIiB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIGZpbGw9IiM4ZDZlNjMiLz48cmVjdCB4PSIzMCIgeT0iNzAiIHdpZHRoPSI0MCIgaGVpZ2h0PSI4MCIgZmlsbD0iI2ZjYzBjNyIvPjxyZWN0IHg9IjI1IiB5PSIyMCIgd2lkdGg9IjUwIiBoZWlnaHQ9IjUwIiBmaWxsPSIjZmZjYzgwIi8+PGNpcmNsZSBjeD0iNjAiIGN5PSI0MCIgcj0iNSIgZmlsbD0iYmxhY2siLz48L3N2Zz4=';
const imgRicePot = new Image(); imgRicePot.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgODAiPjxwYXRoIGQ9Ik0gNSA4MCBIIDk1IFYgMjAgQSA0NSAzMCAwIDAgMCA1IDIwIFoiIGZpbGw9IiNjMGMwYzAiLz48cmVjdCB4PSIwIiB5PSIxNSIgd2lkdGg9IjEwMCIgaGVpZ2h0PSIxMCIgcng9IjUiIGZpbGw9IiNhMGExYTEiLz48L3N2Zz4=';
const imgRiceCooker = new Image(); imgRiceCooker.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNTAgMTIwIj48cmVjdCB4PSIwIiB5PSIyMCIgd2lkdGg9IjE1MCIgaGVpZ2h0PSIxMDAiIHJ4PSIxNSIgZmlsbD0iI2YxZjFmMSIvPjxyZWN0IHg9IjEwIiB5PSIwIiB3aWR0aD0iMTMwIiBoZWlnaHQ9IjQwIiByeD0iMTAiIGZpbGw9IiNlMmUyZTIiLz48Y2lyY2xlIGN4PSI3NSIgY3k9IjgwIiByPSIxMiIgZmlsbD0iI2JkYmRiZCIvPjwvc3ZnPg==';
const imgMortar = new Image(); imgMortar.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMTUwIj48cGF0aCBkPSJNIDAgMTUwIEwgMjUgNzAgQyAyNSAyMCAxNzUgMjAgMTc1IDcwIEwgMjAwIDE1MCBaIiBmaWxsPSIjODg4ODg4Ii8+PHBhdGggZD0iTSAyNSAyMCBDIDI1IDAgMTc1IDAgMTc1IDIwIEwgMjUgMjAgWiIgZmlsbD0iIzY2NjY2NiIvPjwvc3ZnPg==';
const imgGarlic = new Image(); imgGarlic.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgODAiPjxlbGxpcHNlIGN4PSI0MCIgY3k9IjUwIiByeD0iMjAiIHJ5PSIzMCIgZmlsbD0iI2Y4ZjRmMiIgdHJhbnNmb3JtPSJyb3RhdGUoLTE1IDQwIDUwKSIvPjxlbGxpcHNlIGN4PSI2MCIgY3k9IjQ1IiByeD0iMjIiIHJ5PSIzNSIgZmlsbD0iI2YwZWRlNiIgdHJhbnNmb3JtPSJyb3RhdGUoMTUgNjAgNDUpIi8+PGVsbGlwc2UIGN4PSI1MCIgY3k9IjQwIiByeD0iMTgiIHJ5PSIyOCIgZmlsbD0iI2Y5ZjdmNCIvPjwvc3ZnPg==';
const imgPan = new Image(); imgPan.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgNjAiPjxwYXRoIGQ9Ik0gMCAyMCBBIDEwMCAzMCAwIDAgMSA0MCAyMCBIIDE2MCBBIDEwMCAzMCAwIDAgMSAyMDAgMjAgViA1MCBIIDAgWiIgZmlsbD0iIzQyNDI0MiIvPjxyZWN0IHg9IjE4MCIgeT0iMzAiIHdpZHRoPSI4MCIgaGVpZ2h0PSIyMCIgcng9IjUiIGZpbGw9IiMyMTIxMjEiIHRyYW5zZm9ybT0icm90YXRlKDE1IDgwIDQwKSIvPjwvc3ZnPg==';
const imgEggRaw = new Image(); imgEggRaw.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA4MCA4MCI+PGNpcmNsZSBjeD0iNDAiIGN5PSI0MCIgcj0iMzAiIGZpbGw9IiNmZmZmZmYiLz48Y2lyY2xlIGN4PSI0MCIgY3k9IjQwIiByPSIxNSIgZmlsbD0iI2ZmZWIzYiIvPjwvc3ZnPg==';
const imgWok = new Image(); imgWok.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMTAwIj48cGF0aCBkPSJNIDEwIDEwMCBIIDE5MCBBIDkwIDkwIDAgMCAwIDEwIDEwMCBaIiBmaWxsPSIjNjE2MTYxIi8+PC9zdmc+';
const imgMeat = new Image(); imgMeat.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgNTAiPjxyZWN0IHg9IjEwIiB5PSIxMCIgd2lkdGg9IjIwIiBoZWlnaHQ9IjIwIiByeD0iNSIgZmlsbD0iI2ExODgzNyIvPjxyZWN0IHg9IjQwIiB5PSIyMCIgd2lkdGg9IjIwIiBoZWlnaHQ9IjIwIiByeD0iNSIgZmlsbD0iI2QzMmYyZiIvPjxyZWN0IHg9IjcwIiB5PSIxNSIgd2lkdGg9IjIwIiBoZWlnaHQ9IjIwIiByeD0iNSIgZmlsbD0iI2FhN2IzNyIvPjwvc3ZnPg==';
const imgBentoBox = new Image(); imgBentoBox.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMTIwIj48cmVjdCB4PSIwIiB5PSIwIiB3aWR0aD0iMjAwIiBoZWlnaHQ9IjEyMCIgcng9IjEwIiBmaWxsPSIjYzYyODJkIi8+PHJlY3QgeD0iMTAiIHk9IjEwIiB3aWR0aD0iMTgwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2ZmZWIzYiIvPjxyZWN0IHg9IjEwIiB5PSIxMCIgd2lkdGg9IjkwIiBoZWlnaHQ9IjUwIiBmaWxsPSIjZmZmIi8+PC9zdmc+';
const imgNghiaDelivery = new Image(); imgNghiaDelivery.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMTgwIj48cGF0aCBkPSJNIDUwIDgwIEwgNzAgMTUwIEwgMTMwIDE1MCBMIDE1MCAxMjAgQyAxNzAgODAgMTQwIDYwIDEyMCA2MCBMIDkwIDYwIEwgODAgODAgWiIgZmlsbD0iI2Y0NDMzNiIvPjxjaXJjbGUgY3g9IjEwMCIgY3k9IjE1MCIgcj0iMjUiIGZpbGw9IiMyMTIxMjEiLz48Y2lyY2xlIGN4PSI3MCIgY3k9IjE1MCIgcj0iMjUiIGZpbGw9IiMyMTIxMjEiLz48cmVjdCB4PSI4MCIgeT0iNDAiIHdpZHRoPSI0MCIgaGVpZ2h0PSI4MCIgZmlsbD0iIzQyYTVmNSIvPjxyZWN0IHg9IjcwIiB5PSIyMCIgd2lkdGg9IjYwIiBoZWlnaHQ9IjYwIiBmaWxsPSIjZmZjYzgwIi8+PC9zdmc+';
const imgObstacle = new Image(); imgObstacle.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA4MCA0MCI+PHBhdGggZD0iTSAwIDIwIEEgNDAgMjAgMCAwIDEgODAgMjAgViA0MCBIIDAgWiIgZmlsbD0iI2Y5YTgyOCIvPjxwYXRoIGQ9Ik0gMCAyMCBBIDQwIDIwIDAgMCAxIDgwIDIwIiBmaWxsPSJub25lIiBzdHJva2U9IiNmZmU1ODciIHN0cm9rZS13aWR0aD0iNCIvPjwvc3ZnPg==';
const imgStore1 = new Image(); imgStore1.src = '../../assets/images/store1.png'; // Bạn có thể thay thế
const imgStore2 = new Image(); imgStore2.src = '../../assets/images/store2.png'; // Bạn có thể thay thế

function createSpriteCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function createOutfitSprite(variant) {
    const canvas = createSpriteCanvas(140, 170);
    const ctx = canvas.getContext('2d');
    const themes = [
        { main: '#f06292', trim: '#fce4ec', shadow: '#ad1457' },
        { main: '#42a5f5', trim: '#e3f2fd', shadow: '#1565c0' },
        { main: '#66bb6a', trim: '#e8f5e9', shadow: '#2e7d32' }
    ];
    const t = themes[variant % themes.length];

    // body
    ctx.fillStyle = t.shadow;
    roundedRect(ctx, 32, 46, 76, 102, 18);
    ctx.fill();
    ctx.fillStyle = t.main;
    roundedRect(ctx, 28, 40, 84, 102, 18);
    ctx.fill();

    // neck and collar
    ctx.fillStyle = '#ffe0b2';
    ctx.fillRect(60, 28, 20, 20);
    ctx.fillStyle = t.trim;
    ctx.beginPath();
    ctx.moveTo(48, 54);
    ctx.lineTo(70, 84);
    ctx.lineTo(92, 54);
    ctx.closePath();
    ctx.fill();

    // sleeves
    ctx.fillStyle = t.main;
    roundedRect(ctx, 10, 56, 26, 58, 12);
    ctx.fill();
    roundedRect(ctx, 104, 56, 26, 58, 12);
    ctx.fill();

    // center details
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 4; i++) {
        ctx.fillRect(66, 58 + i * 18, 8, 8);
    }

    return canvas.toDataURL('image/png');
}

function createHatSprite(variant) {
    const canvas = createSpriteCanvas(140, 100);
    const ctx = canvas.getContext('2d');

    if (variant === 0) {
        // beret
        ctx.fillStyle = '#ab47bc';
        ctx.beginPath();
        ctx.ellipse(70, 54, 46, 24, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ce93d8';
        ctx.beginPath();
        ctx.arc(56, 45, 12, 0, Math.PI * 2);
        ctx.fill();
    } else if (variant === 1) {
        // beanie
        ctx.fillStyle = '#4fc3f7';
        roundedRect(ctx, 32, 26, 76, 48, 20);
        ctx.fill();
        ctx.fillStyle = '#0288d1';
        ctx.fillRect(30, 58, 80, 18);
        ctx.fillStyle = '#e1f5fe';
        ctx.beginPath();
        ctx.arc(70, 18, 10, 0, Math.PI * 2);
        ctx.fill();
    } else {
        // crown headband
        ctx.fillStyle = '#fbc02d';
        ctx.fillRect(26, 58, 88, 14);
        ctx.fillStyle = '#ffe082';
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.moveTo(30 + i * 18, 58);
            ctx.lineTo(38 + i * 18, 34 + (i % 2 === 0 ? 0 : 6));
            ctx.lineTo(46 + i * 18, 58);
            ctx.closePath();
            ctx.fill();
        }
    }

    return canvas.toDataURL('image/png');
}

function createJewelrySprite(variant) {
    const canvas = createSpriteCanvas(140, 100);
    const ctx = canvas.getContext('2d');

    ctx.strokeStyle = '#cfd8dc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(70, 38, 30, 0.22 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();

    if (variant === 0) {
        // heart pendant
        ctx.fillStyle = '#ef5350';
        ctx.beginPath();
        ctx.moveTo(70, 78);
        ctx.bezierCurveTo(52, 58, 46, 47, 56, 40);
        ctx.bezierCurveTo(63, 35, 69, 39, 70, 45);
        ctx.bezierCurveTo(71, 39, 77, 35, 84, 40);
        ctx.bezierCurveTo(94, 47, 88, 58, 70, 78);
        ctx.fill();
    } else if (variant === 1) {
        // moon pendant
        ctx.fillStyle = '#9575cd';
        ctx.beginPath();
        ctx.arc(70, 66, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f3e5f5';
        ctx.beginPath();
        ctx.arc(76, 62, 12, 0, Math.PI * 2);
        ctx.fill();
    } else {
        // star pendant
        ctx.fillStyle = '#ffca28';
        ctx.beginPath();
        ctx.moveTo(70, 48);
        for (let i = 1; i < 10; i++) {
            const angle = -Math.PI / 2 + i * Math.PI / 5;
            const radius = i % 2 === 0 ? 14 : 6.5;
            ctx.lineTo(70 + Math.cos(angle) * radius, 64 + Math.sin(angle) * radius);
        }
        ctx.closePath();
        ctx.fill();
    }

    return canvas.toDataURL('image/png');
}

function createPoseSprite(gender, poseIndex) {
    const canvas = createSpriteCanvas(180, 260);
    const ctx = canvas.getContext('2d');
    const isFemale = gender === 'female';

    const skin = '#ffe0b2';
    const outfitPalette = isFemale
        ? ['#f06292', '#ba68c8', '#ef9a9a']
        : ['#42a5f5', '#26c6da', '#66bb6a'];
    const shirt = outfitPalette[poseIndex % outfitPalette.length];
    const pant = '#37474f';

    // legs
    ctx.fillStyle = pant;
    ctx.fillRect(66, 186, 18, 66);
    ctx.fillRect(96, 186, 18, 66);
    ctx.fillStyle = '#263238';
    ctx.fillRect(62, 248, 24, 10);
    ctx.fillRect(94, 248, 24, 10);

    // torso
    ctx.fillStyle = shirt;
    roundedRect(ctx, 54, 98, 72, 96, 16);
    ctx.fill();

    if (isFemale) {
        // Hair back layer for female (đặt sau đầu để không che mặt).
        ctx.fillStyle = '#4e342e';
        ctx.beginPath();
        ctx.ellipse(90, 88, 34, 44, 0, 0, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
    }

    // neck + head
    ctx.fillStyle = skin;
    ctx.fillRect(82, 84, 16, 16);
    ctx.beginPath();
    ctx.arc(90, 62, 26, 0, Math.PI * 2);
    ctx.fill();

    // hair front layer
    ctx.fillStyle = isFemale ? '#4e342e' : '#263238';
    if (isFemale) {
        // Tóc mái ngắn hơn để không che mặt.
        ctx.beginPath();
        ctx.arc(90, 52, 25, Math.PI, 2 * Math.PI);
        ctx.lineTo(112, 66);
        ctx.quadraticCurveTo(90, 74, 68, 66);
        ctx.closePath();
        ctx.fill();
    } else {
        ctx.beginPath();
        ctx.arc(90, 54, 24, Math.PI, 2 * Math.PI);
        ctx.lineTo(114, 66);
        ctx.lineTo(66, 66);
        ctx.closePath();
        ctx.fill();
    }

    // face
    ctx.fillStyle = '#212121';
    ctx.beginPath(); ctx.arc(82, 62, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(98, 62, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(90, 70, 7, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();

    // arms by pose
    ctx.strokeStyle = skin;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (poseIndex === 0) {
        ctx.moveTo(58, 122); ctx.lineTo(30, 152);
        ctx.moveTo(122, 122); ctx.lineTo(150, 152);
    } else if (poseIndex === 1) {
        ctx.moveTo(58, 118); ctx.lineTo(38, 84);
        ctx.moveTo(122, 124); ctx.lineTo(156, 126);
    } else {
        ctx.moveTo(58, 120); ctx.lineTo(78, 88);
        ctx.moveTo(122, 120); ctx.lineTo(102, 88);
    }
    ctx.stroke();

    // accessory touch
    if (poseIndex === 2) {
        ctx.fillStyle = '#ffee58';
        ctx.beginPath();
        ctx.moveTo(90, 83);
        ctx.lineTo(86, 89);
        ctx.lineTo(93, 89);
        ctx.closePath();
        ctx.fill();
    }

    return canvas.toDataURL('image/png');
}

const photoboothOutfits = [
    { id: 'outfit1', label: 'Áo 1', src: createOutfitSprite(0), color: '#ffd1dc' },
    { id: 'outfit2', label: 'Áo 2', src: createOutfitSprite(1), color: '#bbdefb' },
    { id: 'outfit3', label: 'Áo 3', src: createOutfitSprite(2), color: '#dcedc8' },
];
const photoboothHats = [
    { id: 'hat1', label: 'Mũ 1', src: createHatSprite(0), color: '#ffe082' },
    { id: 'hat2', label: 'Mũ 2', src: createHatSprite(1), color: '#ce93d8' },
    { id: 'hat3', label: 'Mũ 3', src: createHatSprite(2), color: '#80cbc4' },
];
const photoboothJewelry = [
    { id: 'jewelry1', label: 'Trang sức 1', src: createJewelrySprite(0), color: '#ffab91' },
    { id: 'jewelry2', label: 'Trang sức 2', src: createJewelrySprite(1), color: '#b39ddb' },
    { id: 'jewelry3', label: 'Trang sức 3', src: createJewelrySprite(2), color: '#fff59d' },
];
const femalePoses = [
    { id: 'f1', label: 'Nữ 1', src: createPoseSprite('female', 0), color: '#f48fb1' },
    { id: 'f2', label: 'Nữ 2', src: createPoseSprite('female', 1), color: '#ce93d8' },
    { id: 'f3', label: 'Nữ 3', src: createPoseSprite('female', 2), color: '#ef9a9a' },
];
const malePoses = [
    { id: 'm1', label: 'Nam 1', src: createPoseSprite('male', 0), color: '#90caf9' },
    { id: 'm2', label: 'Nam 2', src: createPoseSprite('male', 1), color: '#80deea' },
    { id: 'm3', label: 'Nam 3', src: createPoseSprite('male', 2), color: '#a5d6a7' },
];
let game3LoopId = null;
let game3InputAttached = false;
let game3UIBound = false;
const SPRING_COMPLETED_KEY = 'anniversary_spring_completed';

function startGame1() {
    activateScreen('game1-bus');
    playDialogue([
        { speaker: "Nghĩa", text: "Xe bus quen thuộc quá. Hình như mình đã làm rơi vài món đồ ở đây..." },
        { speaker: "Thank Phngg", text: "Để em phụ tìm nhé. Mình cần tìm Đôi dép, Bé Capybara và Bông Tulip!" }
    ], renderBusArea);
}

function moveBus(direction) {
    if (direction === 'left' && busArea > 1) busArea--;
    if (direction === 'right' && busArea < 3) busArea++;
    renderBusArea();
}

// Hàm vẽ helper để kiểm tra ảnh đã load chưa, nếu chưa vẽ khối placeholder
function drawImageOrFallback(ctx, img, x, y, w, h, fallbackColor) {
    if (img.complete && img.naturalWidth !== 0) {
        const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
        const drawW = img.naturalWidth * scale;
        const drawH = img.naturalHeight * scale;
        const drawX = x + (w - drawW) / 2;
        const drawY = y + (h - drawH) / 2;
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
    } else {
        ctx.fillStyle = fallbackColor;
        ctx.fillRect(x, y, w, h);
    }
}

// --- TÁI CẤU TRÚC GAME 1: CẤU HÌNH CÁC KHU VỰC TRÊN XE BUS ---

// Hàm vẽ cho khu vực đầu xe
function drawBusArea1(ctx) {
    // Vô lăng và bảng điều khiển
    drawImageOrFallback(ctx, imgDashboard, 150, 450, 150, 150, '#546e7a');
    
    // Ghế bác tài (Vẽ sinh động hơn và VẼ TRƯỚC)
    const driverSeatX = 230, driverSeatY = 400;
    const dSeatColor = '#5d4037', darkDSeatColor = '#4e342e';
    // Backrest
    ctx.fillStyle = dSeatColor; ctx.fillRect(driverSeatX + 90, driverSeatY + 20, 50, 180);
    // Seat base
    ctx.fillStyle = darkDSeatColor; ctx.fillRect(driverSeatX, driverSeatY + 120, 100, 80);
    // Headrest
    ctx.fillStyle = dSeatColor; ctx.fillRect(driverSeatX + 80, driverSeatY, 70, 50);

    // Bác tài xế (Quay trái)
    drawImageOrFallback(ctx, imgDriver, 250, 380, 130, 220, '#ffcc80');
    
    // Hàng ghế hành khách đầu
    const pSeatColor = '#8d6e63', darkPSeatColor = '#6d4c41', pSeatHighlight = '#a1887f';
    [600, 800].forEach(seatX => {
        const seatY = 450;
        ctx.fillStyle = pSeatColor; ctx.fillRect(seatX + 80, seatY, 40, 150); // Backrest (phải)
        ctx.fillStyle = darkPSeatColor; ctx.fillRect(seatX, seatY + 80, 90, 70); // Seat base (trái)
        ctx.fillStyle = pSeatHighlight; ctx.fillRect(seatX + 80, seatY, 40, 10); // Highlight
    });
}

// Hàm đặt vật phẩm cho khu vực đầu xe
function placeItemsArea1(areaDiv) {
    // --- ĐẶT ĐỒ VẬT ẨN: TULIP ---
    if (!inventory.tulip) {
        areaDiv.innerHTML += `
            <div class="hidden-item" style="bottom: 200px; left: 210px; width: 60px; height: 100px; z-index: 8;" onclick="collectItem('tulip', '../../assets/images/tulip.png', this)">
                <img src="../../assets/images/tulip.png" alt="Tulip" title="Tìm thấy Bông Tulip!">
            </div>
        `;
    }
}

// Hàm vẽ cho khu vực giữa xe
function drawBusArea2(ctx) {
    // Vẽ hàng ghế và người ngồi
    const pSeatColor = '#8d6e63', darkPSeatColor = '#6d4c41', pSeatHighlight = '#a1887f';
    for (let i = 0; i < 3; i++) {
        let x = 200 + i * 350;
        const y = 450;
        // Ghế (Vẽ sinh động hơn)
        ctx.fillStyle = pSeatColor; ctx.fillRect(x + 80, y, 40, 150); // Backrest (phải)
        ctx.fillStyle = darkPSeatColor; ctx.fillRect(x, y + 80, 90, 70); // Seat base (trái)
        ctx.fillStyle = pSeatHighlight; ctx.fillRect(x + 80, y, 40, 10); // Highlight
        // Người ngồi (Quay trái)
        drawImageOrFallback(ctx, imgPassengerSeated, x + 10, 380, 100, 180, '#90caf9');
    }

    // Vẽ người đứng và tay nắm
    for (let i = 0; i < 2; i++) {
        let x = 450 + i * 400;
        // Tay nắm đứng
        ctx.fillStyle = '#bdbdbd'; ctx.fillRect(x + 40, 50, 20, 350);
        ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.arc(x+50, 400, 30, 0, Math.PI*2); ctx.fill();
        // Người đứng bám tay (Quay trái)
        drawImageOrFallback(ctx, imgPassengerStanding, x, 350, 120, 250, '#a5d6a7');
    }

    // Balo của hành khách (Để giấu Capybara)
    ctx.fillStyle = '#e64a19'; ctx.fillRect(560, 480, 90, 110); 
}

// Hàm đặt vật phẩm cho khu vực giữa xe
function placeItemsArea2(areaDiv) {
    if (inventory.capybara) return; // Nếu đã nhặt rồi thì thôi

    if (!gameState.bus_backpackOpened) {
        // Đặt một vùng click vô hình lên cái balo
        areaDiv.innerHTML += `
            <div class="interactive-zone" style="top: 480px; left: 560px; width: 90px; height: 110px; z-index: 11; cursor: pointer;" title="Mở balo ra xem?" onclick="openBackpack()"></div>
        `;
    } else {
        // Balo đã mở, hiện Capybara
        areaDiv.innerHTML += `
            <div class="hidden-item" style="top: 490px; left: 575px; width: 70px; height: 70px; z-index: 12;" onclick="collectItem('capybara', '../../assets/images/capybara.png', this)">
                <img src="../../assets/images/capybara.png" alt="Capybara" title="Tìm thấy Bé Capybara!">
            </div>
        `;
    }
}

// Hàm vẽ cho khu vực cuối xe
function drawBusArea3(ctx) {
    // Vẽ cảnh đuôi xe (Vát chéo một chút)
    ctx.fillStyle = '#78909c'; ctx.beginPath(); ctx.moveTo(1000, 0); ctx.lineTo(1200, 150); ctx.lineTo(1200, 750); ctx.lineTo(1000, 750); ctx.fill();
    
    // Hàng ghế cuối dài
    const benchX = 150, benchY = 400, benchWidth = 850, benchHeight = 200;
    const seatColor = '#5d4037', darkSeatColor = '#4e342e', darkerSeatColor = '#3e2723';
    // Backrest của ghế
    ctx.fillStyle = darkSeatColor; ctx.fillRect(benchX, benchY, benchWidth, 60);
    // Phần đệm ngồi
    ctx.fillStyle = seatColor; ctx.fillRect(benchX, benchY + 50, benchWidth, benchHeight - 50);
    // Các đường kẻ dọc chia ghế
    ctx.fillStyle = darkerSeatColor;
    for (let i = 1; i < 5; i++) { ctx.fillRect(benchX + (benchWidth / 5) * i - 5, benchY, 10, benchHeight); }

    // Vẽ vài hành khách ngồi ghế cuối
    drawImageOrFallback(ctx, imgPassengerSeated, 300, 330, 100, 180, '#90caf9');
    drawImageOrFallback(ctx, imgPassengerSeated, 600, 330, 100, 180, '#a5d6a7');

    // Vùng tối dưới gầm ghế
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(150, 600, 850, 150);

    // Nếu bật đèn pin, vẽ vầng sáng
    if (gameState.bus_flashlightOn) {
        const gradient = ctx.createRadialGradient(550, 675, 20, 550, 675, 150);
        gradient.addColorStop(0, 'rgba(255, 255, 200, 0.4)');
        gradient.addColorStop(0.8, 'rgba(255, 255, 200, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(550, 675, 150, 0, 2 * Math.PI);
        ctx.fill();
    }
}

// Hàm đặt vật phẩm cho khu vực cuối xe
function placeItemsArea3(areaDiv) {
    if (inventory.slippers) return; // Nếu đã nhặt rồi thì thôi

    if (!gameState.bus_flashlightOn) {
        // Đặt vùng click để "Soi đèn"
        areaDiv.innerHTML += `
            <div class="interactive-zone" style="top: 600px; left: 150px; width: 850px; height: 150px; z-index: 14; cursor: pointer;" title="Soi đèn vào gầm ghế" onclick="useFlashlight()"></div>
        `;
    } else {
        // Đèn đã bật, hiện đôi dép
        areaDiv.innerHTML += `
            <div class="hidden-item" style="bottom: 100px; left: 500px; width: 100px; height: 60px; z-index: 15;" onclick="collectItem('slippers', '../../assets/images/slippers.png', this)">
                <img src="../../assets/images/slippers.png" alt="Dép" title="Tìm thấy Đôi Dép!">
            </div>
        `;
    }
}

const busAreaConfig = {
    1: { draw: drawBusArea1, placeItems: placeItemsArea1 },
    2: { draw: drawBusArea2, placeItems: placeItemsArea2 },
    3: { draw: drawBusArea3, placeItems: placeItemsArea3 },
};

function renderBusArea() {
    const areaDiv = document.getElementById('bus-interactive-area');
    const ctx = window.busCtx;
    if (!ctx) return;
    areaDiv.innerHTML = ''; // Xóa đồ vật tương tác cũ
    ctx.clearRect(0, 0, 1200, 750); // Xóa nền canvas cũ

    // --- VẼ NỀN XE BUS CHUNG ---
    ctx.fillStyle = '#90a4ae'; // Màu tường xe xám
    ctx.fillRect(0, 0, 1200, 750);
    
    // Cửa kính xe (Xanh lá lướt qua)
    ctx.fillStyle = '#a5d6a7';
    ctx.fillRect(100, 100, 1000, 300);
    ctx.lineWidth = 10; ctx.strokeStyle = '#263238'; ctx.strokeRect(100, 100, 1000, 300);

    // Sàn xe tối
    ctx.fillStyle = '#37474f';
    ctx.fillRect(0, 600, 1200, 150);

    // --- VẼ NỘI THẤT CHI TIẾT VÀ ĐẶT ĐỒ VẬT THEO KHU VỰC ---
    const currentArea = busAreaConfig[busArea];
    if (currentArea) {
        currentArea.draw(ctx);
        currentArea.placeItems(areaDiv);
    }
}

// --- CÁC HÀM TƯƠNG TÁC PHỤ ---

function openBackpack() {
    if (isDialogueActive) return;
    gameState.bus_backpackOpened = true;
    // Thêm một câu thoại nhỏ cho sinh động
    playDialogue([{ speaker: "Nghĩa", text: "Để xem trong này có gì nào..." }], renderBusArea);
}

function useFlashlight() {
    if (isDialogueActive) return;
    gameState.bus_flashlightOn = true;
    playDialogue([{ speaker: "Thank Phngg", text: "Tối quá, để em bật đèn pin soi thử." }], renderBusArea);
}


function collectItem(id, imgSrc, element) {
    element.style.transform = "scale(0)";
    setTimeout(() => element.remove(), 300);
    addItemToInventory(id, imgSrc);
    itemsFoundInBus++;
    const praises = [ "A, tìm thấy một món rồi!", "Tuyệt vời, còn đồ nữa không nhỉ?", "Xong! Đã đủ đồ trên xe bus!" ];
    playDialogue([{ speaker: "Thank Phngg", text: praises[itemsFoundInBus - 1] }], () => {
        if (itemsFoundInBus === 3) { endGame1(); }
    });
}

function endGame1() {
    playDialogue([
        { speaker: "Nghĩa", text: "Giỏi quá, mình đã gom đủ đồ rồi." },
        { speaker: "Thank Phngg", text: "Giờ mình đi nấu cơm hộp mang cho Hippo nhé!" }
    ], () => {
        startGame2();
    });
}

// ==========================================
// GAME 2: COOKING & DELIVERY
// ==========================================

let game2LoopId = null;
const game2Keys = { w: false, s: false, a: false, d: false, Space: false, ArrowUp: false, ArrowDown: false };

// --- Các đối tượng trong bếp ---
const kitchenObjects = {
    riceBag: { x: 100, y: 480, w: 120, h: 120 },
    ricePot: { x: 350, y: 500, w: 100, h: 80 },
    sink: { x: 300, y: 450, w: 200, h: 150 },
    riceCooker: { x: 550, y: 480, w: 150, h: 120 },
    cookerButton: { x: 613, y: 560, w: 24, h: 24 },
};

function startGame2() {
    activateScreen('game2-kitchen');
    gameState.current = 'GAME2';

    const canvas = document.getElementById('kitchenCanvas');
    if (canvas) window.kitchenCtx = canvas.getContext('2d');

    playDialogue(game2IntroDialogue, () => {
        // Thêm event listeners cho game 2
        window.addEventListener('keydown', handleGame2KeyDown);
        window.addEventListener('keyup', handleGame2KeyUp);
        canvas.addEventListener('mousedown', handleGame2MouseDown);

        if (game2LoopId) cancelAnimationFrame(game2LoopId);
        game2LoopId = requestAnimationFrame(game2Loop);
    });
}

function handleGame2KeyDown(e) {
    if (e.code === 'Space') game2Keys.Space = true;
    if (e.key === 'a' || e.key === 'A') game2Keys.a = true;
    if (e.key === 'd' || e.key === 'D') game2Keys.d = true;
    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') { game2Keys.w = true; game2Keys.ArrowUp = true; }
    if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') { game2Keys.s = true; game2Keys.ArrowDown = true; }


    // Chặn hành vi mặc định của Space (cuộn trang)
    if (e.code === 'Space' && gameState.current === 'GAME2') {
        e.preventDefault();
    }

    // Xử lý input cho từng game
    if (gameState.game2_step === 'CHOPPING' && e.code === 'Space') handleChoppingCut();
    if (gameState.game2_step === 'MASHING' && e.code === 'Space') e.preventDefault(); // Chặn Space ở màn giã tỏi
    if (gameState.game2_step === 'DELIVERY' && (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp' || e.key === 's' || e.key === 'S' || e.key === 'ArrowDown')) e.preventDefault();
    if (gameState.game2_step === 'FRYING' && e.code === 'Space') handleFryingFlip();
    if (gameState.game2_step === 'STIRFRY' && e.code === 'Space') handleStirfryStir();
}
function handleGame2KeyUp(e) {
    if (e.code === 'Space') game2Keys.Space = false;
    if (e.key === 'a' || e.key === 'A') game2Keys.a = false;
    if (e.key === 'd' || e.key === 'D') game2Keys.d = false;
    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') { game2Keys.w = false; game2Keys.ArrowUp = false; }
    if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') { game2Keys.s = false; game2Keys.ArrowDown = false; }
}

function handleGame2MouseDown(e) {
    if (isDialogueActive) return;

    const rect = e.target.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (gameState.game2_step === 'RICE') {
        // Logic click cho màn vo gạo.
        if (isMouseOver(mouseX, mouseY, kitchenObjects.riceBag) && gameState.rice.step === 'GET_RICE') {
            gameState.rice.step = 'WASH_RICE';
            playDialogue([{speaker: "Hệ thống", text: "Đã lấy gạo. Giờ hãy click vào lõi nồi cơm để cho vào bếp."}]);
        } else if (isMouseOver(mouseX, mouseY, kitchenObjects.ricePot) && gameState.rice.step === 'WASH_RICE') {
            gameState.rice.potInCooker = true;
            playDialogue([{speaker: "Hệ thống", text: "Đã cho nồi vào bếp."}], () => { gameState.game2_step = 'MASHING'; gameState.mashing.startTime = Date.now(); });
        } else if (isMouseOver(mouseX, mouseY, kitchenObjects.cookerButton) && gameState.rice.potInCooker) { // Bấm nút nồi cơm
            if (!gameState.rice.buttonPressed) {
                gameState.rice.buttonPressed = true;
                gameState.rice.isCooked = true; // Giả định cơm sẽ chín đúng giờ
                playDialogue([{speaker: "Hệ thống", text: "Đã bấm nút nấu cơm. Cơm sẽ chín trong lúc bạn làm việc khác."}]);
            }
        }
    }
    if (gameState.game2_step === 'MASHING') {
        const mortarObj = { x: 500, y: 480, w: 200, h: 150 };
        if (isMouseOver(mouseX, mouseY, mortarObj)) gameState.mashing.clicks++;
    }
    if (gameState.game2_step === 'PLATING') {
        // Logic bấm nút nồi cơm
        const cookerOnTable = { x: 100, y: 480, w: 150, h: 120 };
        const buttonOnTable = { x: cookerOnTable.x + 63, y: cookerOnTable.y + 80, w: 24, h: 24 };
        if (isMouseOver(mouseX, mouseY, buttonOnTable)) {
            if (!gameState.rice.buttonPressed) {
                gameState.rice.buttonPressed = true;
                // Nếu cơm chưa chín, bắt đầu nấu
                if (gameState.rice.rawRiceDialogueShown) {
                    gameState.rice.cookStartTime = Date.now();
                    playDialogue([{speaker: "Hệ thống", text: "Bắt đầu nấu lại... Sẽ mất 30 giây."}]);
                }
            }
        }
        // Logic lấy đồ ăn
        handlePlatingClick(mouseX, mouseY);
    }
}


function game2Loop() {
    updateGame2();
    drawGame2();
    game2LoopId = requestAnimationFrame(game2Loop);
}

function updateGame2() {
    switch(gameState.game2_step) {
        // case 'RICE': // Logic chủ yếu nằm trong event handlers
        case 'DELIVERY': updateDelivery(); break;
        case 'MASHING': updateMashing(); break;
        case 'FRYING': updateFrying(); break;
        case 'STIRFRY': updateStirfry(); break;
        case 'PLATING': updatePlating(); break;
    }
}

function drawGame2() {
    let ctx;
    const isDelivery = gameState.game2_step === 'DELIVERY';

    if (isDelivery) {
        ctx = window.deliveryCtx;
    } else {
        ctx = window.kitchenCtx;
    }

    if (!ctx) return;
    ctx.clearRect(0, 0, 1200, 750);

    // Chỉ vẽ nền bếp nếu không phải màn giao hàng
    if (!isDelivery) {
        ctx.fillStyle = '#a1887f'; ctx.fillRect(0, 0, 1200, 750); // Tường bếp
        ctx.fillStyle = '#795548'; ctx.fillRect(0, 600, 1200, 150); // Sàn bếp
        ctx.fillStyle = '#d7ccc8'; ctx.fillRect(0, 450, 1200, 150); // Bàn bếp
        drawImageOrFallback(ctx, imgPhnggCook, 1000, 400, 100, 200, '#f48fb1');
    }

    // Vẽ UI nhiệm vụ
    const taskUI = document.getElementById('cooking-task');
    taskUI.innerText = `Nhiệm vụ: ${getTaskText()}`;

    // Vẽ cảnh cho từng mini-game
    switch(gameState.game2_step) {
        case 'RICE': drawRiceScene(ctx); break;
        case 'MASHING': drawMashingScene(ctx); break;
        case 'DELIVERY': drawDelivery(ctx); break;
        case 'FRYING': drawFryingScene(ctx); break;
        case 'STIRFRY': drawStirfryScene(ctx); break;
        case 'PLATING': drawPlatingScene(ctx); break;
    }
}

function getTaskText() {
    switch(gameState.game2_step) {
        case 'RICE': return gameState.rice.step === 'GET_RICE' ? "Click vào túi gạo để vo" : "Click vào lõi nồi cơm để cho vào bếp";
        case 'MASHING': return "Giã tỏi (Click thật nhanh vào cối!)";
        case 'FRYING': return `Lật trứng: ${gameState.frying.catches}/${gameState.frying.requiredCatches} lần (Space & A/D)`;
        case 'DELIVERY': return "Giao hàng (Dùng W/S hoặc ↑/↓ để né)";
        case 'STIRFRY': return `Xào thịt: ${gameState.stirfry.successes}/${gameState.stirfry.requiredSuccesses} lần (Bấm Space)`;
        case 'PLATING': return "Xếp đồ ăn vào hộp";
        default: return "";
    }
}

// --- HELPER FUNCTIONS ---
function isMouseOver(mx, my, obj) { return mx > obj.x && mx < obj.x + obj.w && my > obj.y && my < obj.y + obj.h; }
function isRectOverlap(rect1, rect2) { return rect1.x < rect2.x + rect2.w && rect1.x + rect1.w > rect2.x && rect1.y < rect2.y + rect2.h && rect1.y + rect1.h > rect2.y; }

// --- MINIGAME IMPLEMENTATIONS ---

function drawRiceScene(ctx) {
    const { riceBag, ricePot, sink, riceCooker, cookerButton } = kitchenObjects;
    // Vẽ bồn rửa
    ctx.fillStyle = '#b0bec5'; ctx.fillRect(sink.x, sink.y, sink.w, sink.h);
    // Vẽ nồi cơm điện
    drawImageOrFallback(ctx, imgRiceCooker, riceCooker.x, riceCooker.y, riceCooker.w, riceCooker.h, '#f1f1f1');
    // Vẽ nút bấm nếu nồi đã ở trong
    if (gameState.rice.potInCooker) {
        ctx.fillStyle = gameState.rice.buttonPressed ? '#f44336' : '#757575';
        ctx.beginPath();
        ctx.arc(cookerButton.x + cookerButton.w/2, cookerButton.y + cookerButton.h/2, cookerButton.w/2, 0, 2*Math.PI);
        ctx.fill();
    }
    // Vẽ nồi và gạo
    if (gameState.rice.step === 'GET_RICE') {
        drawImageOrFallback(ctx, imgRiceBag, riceBag.x, riceBag.y, riceBag.w, riceBag.h, '#fff');
    }
    if (gameState.rice.step === 'WASH_RICE') {
        drawImageOrFallback(ctx, imgRicePot, ricePot.x, ricePot.y, ricePot.w, ricePot.h, '#ccc');
    }
}

function updateMashing() {
    const { mashing } = gameState;
    if (mashing.isDone) return;

    const elapsedTime = (Date.now() - mashing.startTime) / 1000;
    if (mashing.clicks >= mashing.requiredClicks) {
        mashing.isDone = true;
        playDialogue([{speaker: "Hệ thống", text: "Đã giã tỏi xong!"}], () => { gameState.game2_step = 'FRYING'; });
    } else if (elapsedTime >= mashing.timer) {
        mashing.clicks = 0;
        playDialogue(
            [{speaker: "Thank Phngg", text: "Chậm quá, phải làm lại nhanh hơn!"}],
            () => {
                // Reset the timer when the player acknowledges the failure.
                gameState.mashing.startTime = Date.now();
            }
        );
    }
}
function drawMashingScene(ctx) {
    const { mashing } = gameState;
    const mortarObj = { x: 500, y: 480, w: 200, h: 150 };
    drawImageOrFallback(ctx, imgMortar, mortarObj.x, mortarObj.y, mortarObj.w, mortarObj.h, '#888');
    if (!mashing.isDone) {
        drawImageOrFallback(ctx, imgGarlic, mortarObj.x + 50, mortarObj.y + 20, 100, 80, '#f0ede6');
    }
    // Vẽ thanh tiến trình
    const progress = mashing.clicks / mashing.requiredClicks;
    ctx.fillStyle = '#555'; ctx.fillRect(450, 400, 300, 30);
    ctx.fillStyle = '#4caf50'; ctx.fillRect(450, 400, 300 * progress, 30);
    // Vẽ thanh thời gian
    const timeProgress = ((Date.now() - mashing.startTime) / 1000) / mashing.timer;
    ctx.fillStyle = '#777'; ctx.fillRect(450, 435, 300, 10);
    ctx.fillStyle = '#f44336'; ctx.fillRect(450, 435, 300 * (1 - timeProgress), 10);
}

function updateFrying() {
    const { frying } = gameState;
    // Di chuyển chảo
    if (game2Keys.a && frying.panX > 0) frying.panX -= 10;
    if (game2Keys.d && frying.panX < 1200 - 200) frying.panX += 10;

    // Logic trứng
    if (frying.egg.state === 'in_air') {
        frying.egg.vy += 0.5; // Gravity
        frying.egg.y += frying.egg.vy;
        frying.egg.x += frying.egg.vx;

        // Kiểm tra hứng trúng
        if (frying.egg.vy > 0 && frying.egg.y > 480 && frying.egg.y < 520 && frying.egg.x > frying.panX - 20 && frying.egg.x < frying.panX + 140) {
            frying.catches++;
            frying.egg.state = 'in_pan';
            frying.egg.y = 500;
            if (frying.catches >= frying.requiredCatches) {
                frying.isDone = true;
                playDialogue([{speaker: "Hệ thống", text: "Chiên trứng hoàn hảo!"}], () => {
                    gameState.game2_step = 'STIRFRY';
                    initStirfry();
                });
            } else {
                playDialogue([{speaker: "Hệ thống", text: `Bắt được rồi! Cần lật thêm ${frying.requiredCatches - frying.catches} lần nữa.`}]);
            }
        }
        // Kiểm tra rơi
        if (frying.egg.y > 750) {
            frying.catches = 0;
            frying.egg.state = 'in_pan';
            frying.egg.y = 500;
            playDialogue([{speaker: "Thank Phngg", text: "Á! Rơi mất rồi, phải làm lại thôi."}]);
        }
    }
    if (frying.egg.state === 'in_pan') frying.egg.x = frying.panX + 60;
}
function drawFryingScene(ctx) {
    const { panX, egg } = gameState.frying;
    drawImageOrFallback(ctx, imgPan, panX, 500, 200, 60, '#424242');
    drawImageOrFallback(ctx, imgEggRaw, egg.x, egg.y, 80, 80, '#fff');
}
function handleFryingFlip() {
    const { frying } = gameState.frying;
    if (isDialogueActive || gameState.frying.egg.state !== 'in_pan') return;
    gameState.frying.egg.state = 'in_air';
    gameState.frying.egg.vy = -15;
    gameState.frying.egg.vx = (Math.random() - 0.5) * 10;
}

function initStirfry() {
    const { stirfry } = gameState;
    stirfry.successes = 0;
    stirfry.bar.speed = 7; // Tốc độ ban đầu chậm hơn
    stirfry.successZone.w = 130; // Vùng đỏ ban đầu to hơn
    // Vị trí ngẫu nhiên
    stirfry.successZone.x = 200 + Math.random() * (800 - stirfry.successZone.w);
}

function updateStirfry() {
    const { stirfry } = gameState;
    stirfry.bar.needleX += stirfry.bar.speed * stirfry.bar.dir;
    if (stirfry.bar.needleX > 1000 || stirfry.bar.needleX < 200) {
        stirfry.bar.dir *= -1;
    }
}
function drawStirfryScene(ctx) {
    const { bar, successZone } = gameState.stirfry;
    drawImageOrFallback(ctx, imgWok, 450, 400, 200, 100, '#616161');
    drawImageOrFallback(ctx, imgMeat, 500, 420, 100, 50, '#a1887f');
    // Vẽ thanh timing
    ctx.fillStyle = '#333'; ctx.fillRect(200, 200, 800, 50);
    ctx.fillStyle = '#f44336'; ctx.fillRect(successZone.x, 200, successZone.w, 50);
    ctx.fillStyle = '#fff'; ctx.fillRect(bar.needleX, 190, 10, 70);
}
function handleStirfryStir() {
    const { stirfry } = gameState;
    if (isDialogueActive) return;

    if (stirfry.bar.needleX >= stirfry.successZone.x && stirfry.bar.needleX <= stirfry.successZone.x + stirfry.successZone.w) {
        stirfry.successes++;
        if (stirfry.successes >= stirfry.requiredSuccesses) {
            stirfry.isDone = true;
            playDialogue([{speaker: "Hệ thống", text: "Thịt đã xào xong, thơm nức mũi!"}], () => { gameState.game2_step = 'PLATING'; });
        } else {
            // Tăng độ khó cho lần tiếp theo
            stirfry.bar.speed = 7 + stirfry.successes;
            stirfry.successZone.w = 130 - (stirfry.successes * 15);
            stirfry.successZone.x = 200 + Math.random() * (800 - stirfry.successZone.w);
             playDialogue([{speaker: "Hệ thống", text: `Thành công! ${stirfry.successes}/${stirfry.requiredSuccesses}`}]);
        }
    } else {
        // Thất bại, reset lại từ đầu
        playDialogue([{speaker: "Thank Phngg", text: "Cháy mất rồi! Phải tập trung xào lại từ đầu."}], initStirfry);
    }
}

function updatePlating() {
    // Check "cú lừa" nồi cơm
    if (gameState.rice.cookStartTime && Date.now() - gameState.rice.cookStartTime > 30000) {
        gameState.rice.isCooked = true;
        gameState.rice.cookStartTime = null; // Dừng timer
        playDialogue([{speaker: "Hệ thống", text: "Ting! Cơm đã chín!"}]);
    }

    const { rice, veg, egg, meat } = gameState.plating;
    if (rice && veg && egg && meat) {
        endCookingPhase();
    }
}
function drawPlatingScene(ctx) {
    const { plating, mashing, frying, stirfry } = gameState;
    drawImageOrFallback(ctx, imgBentoBox, 400, 350, 250, 150, '#c6282d');

    // Vẽ các nguyên liệu đã hoàn thành
    const cookerOnTable = { x: 100, y: 480, w: 150, h: 120 };
    const buttonOnTable = { x: cookerOnTable.x + 63, y: cookerOnTable.y + 80, w: 24, h: 24 };
    drawImageOrFallback(ctx, imgRiceCooker, cookerOnTable.x, cookerOnTable.y, cookerOnTable.w, cookerOnTable.h, '#f1f1f1');
    ctx.fillStyle = gameState.rice.buttonPressed ? '#f44336' : '#757575';
    ctx.beginPath(); ctx.arc(buttonOnTable.x + 12, buttonOnTable.y + 12, 12, 0, 2*Math.PI); ctx.fill();

    if(mashing.isDone && !plating.veg) drawImageOrFallback(ctx, imgGarlic, 700, 500, 100, 80, '#f0ede6');
    if(frying.isDone && !plating.egg) drawImageOrFallback(ctx, imgEggRaw, 750, 400, 80, 80, '#fff');
    if(stirfry.isDone && !plating.meat) drawImageOrFallback(ctx, imgMeat, 850, 500, 100, 50, '#a1887f');

    // Vẽ đồ ăn đã cho vào hộp
    if (plating.rice) { ctx.fillStyle = '#fff'; ctx.fillRect(410, 430, 110, 60); }
    if (plating.veg) { ctx.fillStyle = '#f0ede6'; ctx.fillRect(530, 360, 50, 50); }
    if (plating.egg) { ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.arc(460, 390, 30, 0, 2*Math.PI); ctx.fill(); }
    if (plating.meat) { ctx.fillStyle = '#a1887f'; ctx.fillRect(530, 430, 50, 50); }
}
function handlePlatingClick(mouseX, mouseY) {
    if (isDialogueActive) return;
    const { plating, rice, mashing, frying, stirfry } = gameState;

    // Click nồi cơm
    if (isMouseOver(mouseX, mouseY, {x: 100, y: 480, w: 150, h: 120}) && !plating.rice) {
        if (rice.buttonPressed) {
            if (rice.isCooked) {
                plating.rice = true;
                playDialogue([{speaker: "Hệ thống", text: "Đã lấy cơm chín."}]);
            } else if (rice.cookStartTime) {
                playDialogue([{speaker: "Hệ thống", text: "Cơm đang nấu, xin chờ..."}]);
            }
        } else {
            // Cú lừa!
            rice.rawRiceDialogueShown = true;
            playDialogue([{speaker: "Thank Phngg", text: "Ôi không! Em quên bấm nút, cơm còn sống nguyên!"}, {speaker: "Hệ thống", text: "Hãy bấm nút trên nồi cơm và chờ 30 giây."}]);
        }
    }
    // Click rau
    if (mashing.isDone && isMouseOver(mouseX, mouseY, {x: 700, y: 500, w: 100, h: 80}) && !plating.veg) {
        plating.veg = true;
    }
    // Click trứng
    if (frying.isDone && isMouseOver(mouseX, mouseY, {x: 750, y: 400, w: 80, h: 80}) && !plating.egg) {
        plating.egg = true;
    }
    // Click thịt
    if (stirfry.isDone && isMouseOver(mouseX, mouseY, {x: 850, y: 500, w: 100, h: 50}) && !plating.meat) {
        plating.meat = true;
    }
}


function endCookingPhase() {
    if (gameState.plating.isDone) return; // Tránh gọi nhiều lần
    gameState.plating.isDone = true;

    playDialogue([
        { speaker: "Thank Phngg", text: "Xong rồi! Cơm hộp tình yêu đây. Anh Nghĩa mang đi giao giúp em nhé!" },
        { speaker: "Nghĩa", text: "Tuân lệnh! Anh đi ngay đây." }
    ], () => {
        startDelivery();
    });
}

function startDelivery() {
    activateScreen('game2-delivery');
    gameState.game2_step = 'DELIVERY';

    const canvas = document.getElementById('deliveryCanvas');
    if (canvas) window.deliveryCtx = canvas.getContext('2d');

    generateDeliveryLevel();
}

function generateDeliveryLevel() {
    const { delivery } = gameState;
    delivery.obstacles = [];
    delivery.storefronts = [];
    // Bắt đầu có vật cản sau khoảng 5-6 giây (tốc độ 6 * 60fps * 5.5s ≈ 2000px) - Đã sửa
    for (let i = 2000; i < delivery.worldWidth - 1000; i += Math.random() * 400 + 300) {
        delivery.obstacles.push({
            x: i,
            y: 450 + Math.random() * (300 - 40), // Xuất hiện trên làn đường rộng hơn
            w: 80, h: 40
        });
    }
    for (let i = 500; i < delivery.worldWidth - 500; i += Math.random() * 800 + 600) {
        delivery.storefronts.push({
            x: i,
            y: 150, w: 400, h: 300,
            img: Math.random() > 0.5 ? imgStore1 : imgStore2 // Chọn ảnh cửa hàng ngẫu nhiên
        });
    }
}

function updateDelivery() {
    const { delivery } = gameState;
    if (delivery.isDone || delivery.crashed) return;

    // Di chuyển nhân vật
    if ((game2Keys.w || game2Keys.ArrowUp) && delivery.playerY > 310) delivery.playerY -= 5;
    if ((game2Keys.s || game2Keys.ArrowDown) && delivery.playerY < 750 - 180) delivery.playerY += 5;

    // Cuộn cảnh
    delivery.scrollX += delivery.speed;

    // Kiểm tra va chạm
    // Hộp va chạm được tinh chỉnh chỉ còn ở phần bánh xe để công bằng hơn
    const playerHitbox = { x: 200 + 20, y: delivery.playerY + 140, w: 160, h: 40 };
    for (const obstacle of delivery.obstacles) {
        // Hộp va chạm của vật cản cũng được thu nhỏ
        const obstacleHitbox = {
            x: (obstacle.x - delivery.scrollX) + 10,
            y: obstacle.y + 10,
            w: obstacle.w - 20,
            h: obstacle.h - 20
        };

        if (isRectOverlap(playerHitbox, obstacleHitbox)) {
            delivery.crashed = true;
            // Dừng update và hiển thị màn hình thất bại
            playDialogue(
                [{ speaker: "Nghĩa", text: "Á! Suýt làm đổ hộp cơm rồi. Phải cẩn thận hơn mới được." },
                 { speaker: "Hệ thống", text: "Hãy thử lại từ đầu nhé!" }],
                resetDelivery // Gọi hàm reset sau khi đóng hội thoại
            );
            return; // Dừng việc update ngay lập tức
        }
    }

    // Kiểm tra về đích
    if (delivery.scrollX >= delivery.worldWidth + 200) {
        delivery.isDone = true;
        endDelivery();
    }
}

function drawDelivery(ctx) {
    const { delivery } = gameState;
    ctx.clearRect(0, 0, 1200, 750);

    // Vẽ đường đi (rộng hơn)
    ctx.fillStyle = '#616161'; ctx.fillRect(0, 450, 1200, 300);
    // Vẽ vạch kẻ đường
    ctx.fillStyle = '#fffde7';
    for (let i = 0; i < 20; i++) {
        ctx.fillRect((i * 150 - (delivery.scrollX % 150)), 595, 80, 10);
    }

    // Vẽ các cửa hàng và chướng ngại vật
    delivery.storefronts.forEach(s => drawImageOrFallback(ctx, s.img, s.x - delivery.scrollX, s.y, s.w, s.h, '#a1887f'));
    delivery.obstacles.forEach(o => drawImageOrFallback(ctx, imgObstacle, o.x - delivery.scrollX, o.y, o.w, o.h, '#f9a825'));

    // Vẽ cửa hàng của Hippo ở cuối
    const hippoStoreX = delivery.worldWidth + 200; // Vị trí cửa hàng
    const hippoStoreOnScreenX = hippoStoreX - delivery.scrollX;
    // Vẽ cửa hàng
    ctx.fillStyle = '#ffc107'; ctx.fillRect(hippoStoreOnScreenX, 150, 400, 330);
    ctx.fillStyle = '#fff'; ctx.font = '48px VT323'; ctx.textAlign = 'center';
    ctx.fillText("HIPPO'S", hippoStoreOnScreenX + 200, 220);
    ctx.fillText("BENTO", hippoStoreOnScreenX + 200, 270);
    drawImageOrFallback(ctx, imgHippo, hippoStoreOnScreenX + 150, 380, 160, 220, '#78909c');

    // Vẽ nhân vật
    drawImageOrFallback(ctx, imgNghiaDelivery, 200, delivery.playerY, 200, 180, '#f44336');

    // Vẽ thanh tiến trình
    const progress = delivery.scrollX / delivery.worldWidth;
    ctx.fillStyle = '#333'; ctx.fillRect(300, 20, 600, 30);
    ctx.fillStyle = '#8bc34a'; ctx.fillRect(300, 20, 600 * progress, 30);
    ctx.fillStyle = '#fff'; ctx.font = '24px VT323'; ctx.textAlign = 'center';
    ctx.fillText("Đến tiệm Hippo", 600, 45);
}

function endDelivery() {
    playDialogue([
        { speaker: "Hippo", text: "Cảm ơn hai bạn nhiều! Cơm hộp ngon tuyệt vời!" },
        { speaker: "Hippo", text: "Đây là chút quà cảm ơn của tôi. Nó sẽ giúp ích cho hành trình của hai bạn đó." },
        { speaker: "Nghĩa", text: "Oa, một chiếc vòng cổ đẹp quá! Cảm ơn ông Hippo." }
    ], () => {
        addItemToInventory('necklace', '../../assets/images/necklace.png');
        playDialogue(game3IntroDialogue, () => {
            startGame3();
        });
    });
}

function handleChoppingCut() {
    // Placeholder cũ cho bước CHOPPING (hiện không sử dụng trong flow mới).
}

function resetDelivery() {
    const { delivery } = gameState;
    delivery.scrollX = 0;
    delivery.playerY = 550;
    delivery.isDone = false;
    delivery.crashed = false;
    generateDeliveryLevel(); // Tạo lại chướng ngại vật cho đa dạng
    // Khởi động lại vòng lặp game
    if (game2LoopId) cancelAnimationFrame(game2LoopId);
    game2LoopId = requestAnimationFrame(game2Loop);
}

// ==========================================
// GAME 3: PHOTOBOOTH
// ==========================================

function getAssetImage(asset) {
    if (!asset.image) {
        asset.image = new Image();
        asset.image.src = asset.src;
    }
    return asset.image;
}

function resetGame3State() {
    const g3 = gameState.game3;
    g3.phase = 'SETUP';
    g3.currentShot = 0;
    g3.timerSec = 20;
    g3.timerStartMs = 0;
    g3.photos = [];
    g3.activeCharacter = 'female';
    g3.moveLeft = false;
    g3.moveRight = false;
    g3.female.x = 360;
    g3.female.poseIndex = 0;
    g3.male.x = 620;
    g3.male.poseIndex = 0;
    g3.selectedAccessories = { outfit: 0, hat: 0, jewelry: 0 };
    g3.frameStyle = 'classic';
    g3.frameColor = '#ff7a95';
}

function markSpringCompleted() {
    try {
        localStorage.setItem(SPRING_COMPLETED_KEY, '1');
    } catch (err) {
        console.warn('Cannot write spring progress to localStorage', err);
    }
}

function renderAccessoryOptions(containerId, assets, category) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    assets.forEach((asset, index) => {
        const btn = document.createElement('button');
        btn.className = 'accessory-option';
        btn.dataset.category = category;
        btn.dataset.index = String(index);
        btn.style.background = `linear-gradient(160deg, ${asset.color} 0%, rgba(255, 255, 255, 0.18) 100%)`;

        const thumb = document.createElement('img');
        thumb.src = asset.src;
        thumb.alt = asset.label;
        thumb.style.maxWidth = '46px';
        thumb.style.maxHeight = '46px';
        thumb.style.width = 'auto';
        thumb.style.height = 'auto';
        thumb.style.objectFit = 'contain';
        thumb.style.display = 'block';
        thumb.style.margin = '0 auto 4px';

        const label = document.createElement('span');
        label.textContent = asset.label;

        btn.appendChild(thumb);
        btn.appendChild(label);
        btn.addEventListener('click', () => {
            gameState.game3.selectedAccessories[category] = index;
            updateAccessoryButtonStates();
        });
        container.appendChild(btn);
    });
}

function updateAccessoryButtonStates() {
    const selected = gameState.game3.selectedAccessories;
    const optionButtons = document.querySelectorAll('.accessory-option');
    optionButtons.forEach((btn) => {
        const category = btn.dataset.category;
        const index = Number(btn.dataset.index);
        btn.classList.toggle('active', selected[category] === index);
    });
}

function showPhotoSubscreen(subscreenId) {
    const subscreens = document.querySelectorAll('#game3-photobooth .photo-subscreen');
    subscreens.forEach((panel) => panel.classList.add('hidden'));
    const target = document.getElementById(subscreenId);
    if (target) target.classList.remove('hidden');
}

function updateCaptureHud() {
    const g3 = gameState.game3;
    const shotLabel = document.getElementById('shot-progress');
    const timerLabel = document.getElementById('shot-timer');
    if (shotLabel) shotLabel.textContent = `Ảnh ${g3.currentShot + 1}/${g3.totalShots}`;
    if (timerLabel) timerLabel.textContent = `${Math.ceil(g3.timerSec)}s`;
}

function updateActiveCharacterLabel() {
    const btn = document.getElementById('active-character-btn');
    if (!btn) return;
    const g3 = gameState.game3;
    const isFemale = g3.activeCharacter === 'female';
    const current = isFemale ? 'Nữ' : 'Nam';
    const poseLabel = isFemale ? femalePoses[g3.female.poseIndex].label : malePoses[g3.male.poseIndex].label;
    btn.textContent = `Đang điều khiển: ${current} (N) | Dáng: ${poseLabel}`;
}

function startGame3Loop() {
    if (game3LoopId) cancelAnimationFrame(game3LoopId);
    game3LoopId = requestAnimationFrame(game3Loop);
}

function game3Loop() {
    if (gameState.current !== 'GAME3') {
        game3LoopId = null;
        return;
    }

    if (gameState.game3.phase === 'CAPTURE') {
        updatePhotoCapture();
    }
    drawPhotoCaptureScene();
    game3LoopId = requestAnimationFrame(game3Loop);
}

function updatePhotoCapture() {
    const g3 = gameState.game3;
    const actor = g3[g3.activeCharacter];
    const moveSpeed = 4.8;

    if (g3.moveLeft) actor.x -= moveSpeed;
    if (g3.moveRight) actor.x += moveSpeed;

    actor.x = Math.max(130, Math.min(870, actor.x));

    const elapsed = (Date.now() - g3.timerStartMs) / 1000;
    g3.timerSec = Math.max(0, 20 - elapsed);
    updateCaptureHud();

    if (g3.timerSec <= 0) {
        captureCurrentShot();
    }
}

function drawCharacterBase(ctx, x, pose, accentColor, label, poseIndex, isActive) {
    const poseImage = getAssetImage(pose);
    const yOffsets = [0, -12, 6];
    const scales = [1, 1.05, 0.95];
    const currentYOffset = yOffsets[poseIndex] || 0;
    const currentScale = scales[poseIndex] || 1;
    const baseY = 350;

    // Vòng nhấn quanh nhân vật được chọn, đồng thời giúp phân biệt pose.
    ctx.save();
    ctx.strokeStyle = isActive ? '#ffee58' : 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = isActive ? 4 : 2;
    ctx.beginPath();
    ctx.ellipse(x, 452, 62 + poseIndex * 6, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (poseImage.complete && poseImage.naturalWidth !== 0) {
        ctx.save();
        ctx.translate(x, baseY + currentYOffset);
        ctx.scale(currentScale, currentScale);
        ctx.drawImage(poseImage, -72, -110, 144, 220);
        ctx.restore();
    } else {
        // Fallback vẫn thể hiện pose rõ ràng ngay cả khi chưa có ảnh.
        const bodyY = 278 + currentYOffset;
        ctx.fillStyle = accentColor;
        ctx.fillRect(x - 45, bodyY, 90, 140);
        ctx.fillStyle = '#ffe0b2';
        ctx.fillRect(x - 35, 228 + currentYOffset, 70, 70);
        ctx.strokeStyle = '#212121';
        ctx.lineWidth = 5;

        // Vẽ tay theo pose index.
        ctx.beginPath();
        if (poseIndex === 0) {
            ctx.moveTo(x - 35, bodyY + 35); ctx.lineTo(x - 75, bodyY + 55);
            ctx.moveTo(x + 35, bodyY + 35); ctx.lineTo(x + 75, bodyY + 55);
        } else if (poseIndex === 1) {
            ctx.moveTo(x - 35, bodyY + 30); ctx.lineTo(x - 60, bodyY - 10);
            ctx.moveTo(x + 35, bodyY + 35); ctx.lineTo(x + 72, bodyY + 35);
        } else {
            ctx.moveTo(x - 35, bodyY + 35); ctx.lineTo(x - 10, bodyY - 20);
            ctx.moveTo(x + 35, bodyY + 35); ctx.lineTo(x + 10, bodyY - 20);
        }
        ctx.stroke();
    }

    ctx.fillStyle = '#fff';
    ctx.font = '20px VT323';
    ctx.textAlign = 'center';
    ctx.fillText(`${label} (P${poseIndex + 1})`, x, 216 + currentYOffset);
    ctx.textAlign = 'left';
}

function drawAccessoryLayer(ctx, x, yBase, selected, collection, offsetY, sizeW, sizeH) {
    const accessory = collection[selected];
    if (!accessory) return;
    const img = getAssetImage(accessory);
    if (img.complete && img.naturalWidth !== 0) {
        ctx.drawImage(img, x - sizeW / 2, yBase + offsetY, sizeW, sizeH);
    } else {
        ctx.fillStyle = accessory.color;
        ctx.fillRect(x - sizeW / 2, yBase + offsetY, sizeW, sizeH);
    }
}

function drawPhotoCaptureScene() {
    const canvas = document.getElementById('photoboothCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const g3 = gameState.game3;
    const accessories = g3.selectedAccessories;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Nền photobooth
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#2e1b47');
    gradient.addColorStop(1, '#140d23');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#40225f';
    ctx.fillRect(0, 350, canvas.width, 170);
    ctx.fillStyle = '#5c3b79';
    ctx.fillRect(0, 324, canvas.width, 28);

    // Khung camera
    ctx.strokeStyle = '#fff8e1';
    ctx.lineWidth = 6;
    ctx.strokeRect(80, 40, 840, 430);

    // Hai nhân vật
    drawCharacterBase(
        ctx,
        g3.female.x,
        femalePoses[g3.female.poseIndex],
        '#f48fb1',
        femalePoses[g3.female.poseIndex].label,
        g3.female.poseIndex,
        g3.activeCharacter === 'female'
    );
    drawCharacterBase(
        ctx,
        g3.male.x,
        malePoses[g3.male.poseIndex],
        '#90caf9',
        malePoses[g3.male.poseIndex].label,
        g3.male.poseIndex,
        g3.activeCharacter === 'male'
    );

    // Overlay phụ kiện
    [g3.female.x, g3.male.x].forEach((x) => {
        // Căn lại để mũ bám sát đầu, outfit và dây chuyền đúng vị trí cơ thể.
        drawAccessoryLayer(ctx, x, 246, accessories.hat, photoboothHats, 0, 74, 44);
        drawAccessoryLayer(ctx, x, 286, accessories.outfit, photoboothOutfits, 0, 104, 120);
        drawAccessoryLayer(ctx, x, 346, accessories.jewelry, photoboothJewelry, 0, 66, 34);
    });

    // Marker nhân vật đang điều khiển
    const markerX = g3[g3.activeCharacter].x;
    ctx.fillStyle = '#ffeb3b';
    ctx.font = '24px VT323';
    ctx.textAlign = 'center';
    ctx.fillText('▲', markerX, 188);
    ctx.textAlign = 'left';
}

function triggerShutterFlash() {
    const fade = document.getElementById('screen-fade');
    if (!fade) return;
    fade.classList.add('active');
    setTimeout(() => fade.classList.remove('active'), 120);
}

function updatePreviewPanel() {
    const g3 = gameState.game3;
    const previewImg = document.getElementById('photo-preview-image');
    const downloadBtn = document.getElementById('download-photo-btn');
    const nextBtn = document.getElementById('next-photo-btn');
    const currentUrl = g3.photos[g3.currentShot];

    if (previewImg && currentUrl) previewImg.src = currentUrl;
    if (downloadBtn && currentUrl) {
        downloadBtn.href = currentUrl;
        downloadBtn.download = `photobooth-shot-${g3.currentShot + 1}.png`;
    }
    if (nextBtn) {
        nextBtn.textContent = g3.currentShot === g3.totalShots - 1 ? 'Xem Bộ Ảnh' : 'Chụp Tấm Tiếp';
    }
}

function captureCurrentShot() {
    if (gameState.current !== 'GAME3' || gameState.game3.phase !== 'CAPTURE') return;
    const canvas = document.getElementById('photoboothCanvas');
    if (!canvas) return;

    triggerShutterFlash();
    const g3 = gameState.game3;
    g3.photos[g3.currentShot] = canvas.toDataURL('image/png');
    g3.phase = 'PREVIEW';
    showPhotoSubscreen('photo-preview');
    updatePreviewPanel();
}

function startCaptureRound() {
    const g3 = gameState.game3;
    g3.phase = 'CAPTURE';
    g3.timerSec = 20;
    g3.timerStartMs = Date.now();
    showPhotoSubscreen('photo-capture');
    updateCaptureHud();
    updateActiveCharacterLabel();
}

function toggleGame3Character() {
    const g3 = gameState.game3;
    g3.activeCharacter = g3.activeCharacter === 'female' ? 'male' : 'female';
    updateActiveCharacterLabel();
}

function cycleCurrentPose(delta) {
    const g3 = gameState.game3;
    const isFemale = g3.activeCharacter === 'female';
    const poseCollection = isFemale ? femalePoses : malePoses;
    const key = isFemale ? 'female' : 'male';
    const current = g3[key].poseIndex;
    const next = (current + delta + poseCollection.length) % poseCollection.length;
    g3[key].poseIndex = next;
    updateActiveCharacterLabel();
}

function setupGame3InputHandlers() {
    if (game3InputAttached) return;

    window.addEventListener('keydown', handleGame3KeyDown);
    window.addEventListener('keyup', handleGame3KeyUp);
    game3InputAttached = true;
}

function handleGame3KeyDown(e) {
    if (gameState.current !== 'GAME3') return;
    const g3 = gameState.game3;

    if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        g3.moveLeft = true;
        e.preventDefault();
    }
    if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        g3.moveRight = true;
        e.preventDefault();
    }
    if (e.key === 'n' || e.key === 'N') {
        toggleGame3Character();
    }
    if (e.code === 'Space' && g3.phase === 'CAPTURE') {
        e.preventDefault();
        captureCurrentShot();
    }
}

function handleGame3KeyUp(e) {
    if (gameState.current !== 'GAME3') return;
    const g3 = gameState.game3;
    if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') g3.moveLeft = false;
    if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') g3.moveRight = false;
}

function applyStripFrameStyle(ctx, width, height, frameStyle, frameColor) {
    ctx.shadowBlur = 0;
    ctx.lineWidth = 12;
    ctx.strokeStyle = frameColor;
    ctx.strokeRect(6, 6, width - 12, height - 12);

    if (frameStyle === 'neon') {
        ctx.shadowColor = frameColor;
        ctx.shadowBlur = 18;
        ctx.lineWidth = 8;
        ctx.strokeRect(16, 16, width - 32, height - 32);
        ctx.shadowBlur = 0;
    } else if (frameStyle === 'floral') {
        ctx.fillStyle = frameColor;
        const dots = [
            [26, 26], [width - 26, 26], [26, height - 26], [width - 26, height - 26]
        ];
        dots.forEach((dot) => {
            ctx.beginPath();
            ctx.arc(dot[0], dot[1], 10, 0, Math.PI * 2);
            ctx.fill();
        });
    } else {
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fff';
        ctx.strokeRect(22, 22, width - 44, height - 44);
    }
}

function renderSingleStrip(canvas, photoIndexes) {
    if (!canvas) return;
    const g3 = gameState.game3;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const slotWidth = 236;
    const slotHeight = 176;
    const startX = (width - slotWidth) / 2;
    const startY = 38;
    const gap = 16;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < photoIndexes.length; i++) {
        const photoIndex = photoIndexes[i];
        const y = startY + i * (slotHeight + gap);
        ctx.fillStyle = '#efe7dd';
        ctx.fillRect(startX, y, slotWidth, slotHeight);
        ctx.strokeStyle = '#bdbdbd';
        ctx.lineWidth = 2;
        ctx.strokeRect(startX, y, slotWidth, slotHeight);

        const url = g3.photos[photoIndex];
        if (url) {
            const img = new Image();
            img.onload = () => {
                ctx.drawImage(img, startX + 4, y + 4, slotWidth - 8, slotHeight - 8);
                applyStripFrameStyle(ctx, width, height, g3.frameStyle, g3.frameColor);
            };
            img.src = url;
        }
    }

    applyStripFrameStyle(ctx, width, height, g3.frameStyle, g3.frameColor);
}

function renderFinalStrips() {
    const strip1 = document.getElementById('strip-canvas-1');
    const strip2 = document.getElementById('strip-canvas-2');
    renderSingleStrip(strip1, [0, 1, 2]);
    renderSingleStrip(strip2, [3, 4, 5]);
}

function openFinalStripEditor() {
    gameState.game3.phase = 'FINAL';
    showPhotoSubscreen('photo-final');
    renderFinalStrips();
}

function ensureInventoryItem(itemId, imgSrc) {
    if (!inventory[itemId]) addItemToInventory(itemId, imgSrc);
}

function startTurnInStage() {
    if (game3LoopId) {
        cancelAnimationFrame(game3LoopId);
        game3LoopId = null;
    }

    gameState.current = 'TURNIN';
    transitionToScreen('spring-turnin', () => {
        updateTurnInStatusUI();
        const clue = document.getElementById('clue-reveal');
        const returnBtn = document.getElementById('return-lobby-btn');
        if (clue) clue.classList.add('hidden');
        if (returnBtn) returnBtn.classList.add('hidden');
    });
}

function getRequiredSpringItems() {
    return [
        { id: 'slippers', label: 'Đôi dép' },
        { id: 'capybara', label: 'Bé Capybara' },
        { id: 'tulip', label: 'Bông tulip' },
        { id: 'necklace', label: 'Vòng cổ' },
        { id: 'scarf', label: 'Khăn choàng' },
        { id: 'wallet', label: 'Ví' },
    ];
}

function updateTurnInStatusUI() {
    const panel = document.getElementById('turnin-item-status');
    if (!panel) return;
    const items = getRequiredSpringItems();

    panel.innerHTML = items.map((item) => {
        const ready = inventory[item.id];
        const className = ready ? 'turnin-item ready' : 'turnin-item missing';
        const stateLabel = ready ? 'Đã có' : 'Thiếu';
        return `<div class="${className}">${item.label}<br>${stateLabel}</div>`;
    }).join('');
}

function completeTurnIn() {
    if (gameState.turnin.isDone) return;
    gameState.turnin.isDone = true;
    markSpringCompleted();

    playDialogue(turninDoneDialogue, () => {
        const clue = document.getElementById('clue-reveal');
        const returnBtn = document.getElementById('return-lobby-btn');
        if (clue) clue.classList.remove('hidden');
        if (returnBtn) returnBtn.classList.remove('hidden');
    });
}

function handleTurnInSubmit() {
    const missing = getRequiredSpringItems().filter((item) => !inventory[item.id]);
    if (missing.length > 0) {
        playDialogue([{ speaker: "Hệ thống", text: `Bạn vẫn còn thiếu: ${missing.map((x) => x.label).join(', ')}.` }]);
        return;
    }
    completeTurnIn();
}

function finishGame3() {
    playDialogue(game3RewardDialogue, () => {
        ensureInventoryItem('scarf', '../../assets/images/scarf.png');
        ensureInventoryItem('wallet', '../../assets/images/wallet.png');
        startTurnInStage();
    });
}

function buildPlaceholderDebugPhoto(index) {
    const canvas = document.createElement('canvas');
    canvas.width = 1000;
    canvas.height = 520;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.fillStyle = '#201233';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#6a1b9a';
    ctx.fillRect(80, 40, 840, 430);
    ctx.fillStyle = '#fff';
    ctx.font = '64px VT323';
    ctx.textAlign = 'center';
    ctx.fillText(`PHOTO ${index + 1}`, 500, 260);
    ctx.font = '36px VT323';
    ctx.fillText('DEBUG SNAPSHOT', 500, 320);
    return canvas.toDataURL('image/png');
}

function debugSkipGame3() {
    const g3 = gameState.game3;
    g3.photos = Array.from({ length: g3.totalShots }, (_, idx) => buildPlaceholderDebugPhoto(idx));
    ensureInventoryItem('scarf', '../../assets/images/scarf.png');
    ensureInventoryItem('wallet', '../../assets/images/wallet.png');
    playDialogue([{ speaker: "DEBUG", text: "Đã skip Mini-game Photobooth." }], () => {
        startTurnInStage();
    });
}

function debugSkipTurnIn() {
    ensureInventoryItem('slippers', '../../assets/images/slippers.png');
    ensureInventoryItem('capybara', '../../assets/images/capybara.png');
    ensureInventoryItem('tulip', '../../assets/images/tulip.png');
    ensureInventoryItem('necklace', '../../assets/images/necklace.png');
    ensureInventoryItem('scarf', '../../assets/images/scarf.png');
    ensureInventoryItem('wallet', '../../assets/images/wallet.png');
    updateTurnInStatusUI();
    completeTurnIn();
}

function setupGame3UIBindings() {
    if (game3UIBound) return;

    const startSessionBtn = document.getElementById('start-photo-session-btn');
    const activeCharacterBtn = document.getElementById('active-character-btn');
    const prevPoseBtn = document.getElementById('prev-pose-btn');
    const nextPoseBtn = document.getElementById('next-pose-btn');
    const captureBtn = document.getElementById('capture-photo-btn');
    const nextPhotoBtn = document.getElementById('next-photo-btn');
    const frameStyleSelect = document.getElementById('frame-style-select');
    const frameColorInput = document.getElementById('frame-color-input');
    const confirmStripsBtn = document.getElementById('confirm-strips-btn');
    const submitTurnInBtn = document.getElementById('submit-turnin-btn');
    const returnLobbyBtn = document.getElementById('return-lobby-btn');

    if (startSessionBtn) {
        startSessionBtn.addEventListener('click', () => {
            const g3 = gameState.game3;
            g3.currentShot = 0;
            g3.photos = [];
            startCaptureRound();
        });
    }

    if (activeCharacterBtn) activeCharacterBtn.addEventListener('click', toggleGame3Character);
    if (prevPoseBtn) prevPoseBtn.addEventListener('click', () => cycleCurrentPose(-1));
    if (nextPoseBtn) nextPoseBtn.addEventListener('click', () => cycleCurrentPose(1));
    if (captureBtn) captureBtn.addEventListener('click', captureCurrentShot);

    if (nextPhotoBtn) {
        nextPhotoBtn.addEventListener('click', () => {
            const g3 = gameState.game3;
            if (g3.currentShot < g3.totalShots - 1) {
                g3.currentShot++;
                startCaptureRound();
            } else {
                openFinalStripEditor();
            }
        });
    }

    if (frameStyleSelect) {
        frameStyleSelect.addEventListener('change', (e) => {
            gameState.game3.frameStyle = e.target.value;
            renderFinalStrips();
        });
    }

    if (frameColorInput) {
        frameColorInput.addEventListener('input', (e) => {
            gameState.game3.frameColor = e.target.value;
            renderFinalStrips();
        });
    }

    if (confirmStripsBtn) confirmStripsBtn.addEventListener('click', finishGame3);
    if (submitTurnInBtn) submitTurnInBtn.addEventListener('click', handleTurnInSubmit);
    if (returnLobbyBtn) {
        returnLobbyBtn.addEventListener('click', () => {
            markSpringCompleted();
            window.location.href = '../../lobby.html';
        });
    }

    game3UIBound = true;
}

function startGame3() {
    teardownGame2Controls();
    gameState.current = 'GAME3';
    resetGame3State();

    renderAccessoryOptions('accessory-outfit', photoboothOutfits, 'outfit');
    renderAccessoryOptions('accessory-hat', photoboothHats, 'hat');
    renderAccessoryOptions('accessory-jewelry', photoboothJewelry, 'jewelry');
    updateAccessoryButtonStates();
    setupGame3UIBindings();
    setupGame3InputHandlers();
    showPhotoSubscreen('photo-setup');

    const frameStyleSelect = document.getElementById('frame-style-select');
    const frameColorInput = document.getElementById('frame-color-input');
    if (frameStyleSelect) frameStyleSelect.value = gameState.game3.frameStyle;
    if (frameColorInput) frameColorInput.value = gameState.game3.frameColor;

    transitionToScreen('game3-photobooth', () => {
        startGame3Loop();
    });
}

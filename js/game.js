// js/game.js

// Kịch bản cốt truyện (Đã chỉnh sửa lại câu cuối cho khớp với việc vào Lobby)
const storyLines = [
    { speaker: "Hệ thống", text: "Kết nối thành công... Định vị tọa độ: Vũ trụ Ký ức." },
    { speaker: "Người dẫn đường", text: "Chào mừng nhà lữ hành Nghĩa và Thank Phngg." },
    { speaker: "Người dẫn đường", text: "Hành trình 2 năm qua của hai bạn đã tạo ra những nguồn năng lượng tuyệt đẹp..." },
    { speaker: "Người dẫn đường", text: "...kết tinh lại thành một Chiếc Rương Kỷ Vật đang được cất giấu ở trung tâm cõi mộng này." },
    { speaker: "Người dẫn đường", text: "Tuy nhiên, chiếc rương đã bị khóa lại bởi Dấu ấn Thời gian." },
    { speaker: "Người dẫn đường", text: "Để mở được nó, hai bạn sẽ phải du hành qua 4 trạm không gian: Xuân, Hạ, Thu, Đông." },
    { speaker: "Người dẫn đường", text: "Hãy cùng nhau đối mặt thử thách, khơi gợi lại những ký ức và thu thập 4 mảnh mật mã bị đánh rơi." },
    { speaker: "Người dẫn đường", text: "Hai bạn đã sẵn sàng bước vào Sảnh Chờ (Lobby) chưa?" }
];

let currentLine = 0;
let isTyping = false;
let typeInterval;

const dialogueTextEl = document.getElementById("dialogue-text");
const speakerNameEl = document.getElementById("speaker-name");
const clickIndicatorEl = document.getElementById("click-indicator");
const dialogueBoxEl = document.getElementById("dialogue-box");

// Lấy nút Tiến vào Sảnh chờ (Lưu ý: trong game.html bạn nhớ đổi id nút thành 'enter-lobby-btn')
const enterLobbyBtn = document.getElementById("enter-lobby-btn");

function typeText(text) {
    isTyping = true;
    dialogueTextEl.innerHTML = "";
    clickIndicatorEl.style.display = "none";
    let charIndex = 0;

    typeInterval = setInterval(() => {
        if (charIndex < text.length) {
            dialogueTextEl.innerHTML += text.charAt(charIndex);
            charIndex++;
        } else {
            clearInterval(typeInterval);
            isTyping = false;
            clickIndicatorEl.style.display = "block";
            
            // Nếu là câu cuối cùng, hiện nút bắt đầu
            if (currentLine === storyLines.length - 1) {
                clickIndicatorEl.style.display = "none";
                setTimeout(() => {
                    enterLobbyBtn.classList.remove("hidden");
                }, 500);
            }
        }
    }, 40); // Tốc độ gõ chữ (ms)
}

function nextLine() {
    // Nếu đang gõ mà người chơi click -> Hiện full chữ luôn (Skip animation)
    if (isTyping) {
        clearInterval(typeInterval);
        dialogueTextEl.innerHTML = storyLines[currentLine].text;
        isTyping = false;
        clickIndicatorEl.style.display = "block";
        
        if (currentLine === storyLines.length - 1) {
            clickIndicatorEl.style.display = "none";
            enterLobbyBtn.classList.remove("hidden");
        }
        return;
    }

    // Chuyển sang câu tiếp theo
    if (currentLine < storyLines.length - 1) {
        currentLine++;
        speakerNameEl.innerHTML = storyLines[currentLine].speaker;
        typeText(storyLines[currentLine].text);
    }
}

function enterLobby() {
    // Hiệu ứng mờ dần (Fade out)
    document.body.style.transition = "opacity 1s";
    document.body.style.opacity = "0";
    
    // Đợi 1 giây cho hiệu ứng chạy xong rồi mới chuyển sang trang Lobby
    setTimeout(() => {
        window.location.href = "lobby.html"; // Chuyển đến sảnh chính
    }, 1000);
}

// Khởi chạy câu thoại đầu tiên khi load trang
window.onload = () => {
    speakerNameEl.innerHTML = storyLines[0].speaker;
    typeText(storyLines[0].text);
};
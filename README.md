# Vũ Trụ Ký Ức - Anniversary Web Game

Dự án game web tương tác theo hành trình 4 mùa (Xuân - Hạ - Thu - Đông).

## Chạy local đúng cách

Quan trọng: dự án có `fetch` JSON + phát media (`mp4`, `mp3`), nên **không mở bằng `file://`**.
Hãy chạy bằng local server:

```powershell
cd c:\nghiatd\anniversary-web
python -m http.server 5500
```

Sau đó mở:

`http://localhost:5500/index.html`

---

## Deploy để người khác dùng máy khác vẫn chơi được

Mình đã thêm workflow deploy GitHub Pages tự động tại:

`/.github/workflows/deploy-pages.yml`

### Cách dùng (khuyên dùng)

1. Tạo repo GitHub mới và push toàn bộ project này lên nhánh `main` (hoặc `master`).
2. Vào GitHub repo > `Settings` > `Pages`.
3. Ở mục `Build and deployment`, chọn `Source: GitHub Actions`.
4. Push thêm 1 commit bất kỳ (hoặc vào tab `Actions` bấm `Run workflow`).
5. Chờ workflow `Deploy static site to GitHub Pages` chạy xong.
6. Link game sẽ có dạng:
   - `https://<username>.github.io/<repo-name>/`

### Lưu ý sau khi lên host

- Các file JSON cấu hình video/nhạc vẫn giữ nguyên:
  - `games/autumn/karaoke_songs.json`
  - `games/winter/winter_videos.json`
- Nếu đổi media path, chỉ cần sửa JSON rồi push lại.
- Save tiến độ dùng `localStorage`, nên mỗi người chơi có tiến độ riêng trên trình duyệt của họ.

---

## Option nhanh (không cần Git)

Bạn có thể dùng Netlify Drop:

1. Vào `https://app.netlify.com/drop`
2. Kéo-thả thư mục dự án vào
3. Netlify trả về link public để chia sẻ ngay

---

## Checklist trước khi chia sẻ link

- Mở link bằng máy khác / 4G để test thật.
- Test đủ các màn có media:
  - Karaoke mùa Thu
  - 2 video mùa Đông
- Test mở lại từ đầu tại `index.html`.

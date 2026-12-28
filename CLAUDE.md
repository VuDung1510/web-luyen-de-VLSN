# Hướng dẫn cho mọi phiên Claude làm việc trên repo này

0. **Bước 0 — đồng bộ trước khi làm (mọi phiên, kể cả phiên mở lại).** Các phiên chạy song song; bản mã lúc phiên khởi động có thể đã cũ.
   Hook `.claude/hooks/dau-phien.sh` tự chạy đầu phiên: fetch, báo chậm/nhanh so với GitHub và `main`, PR mới gộp/đang mở,
   nhánh khác vừa có người đẩy, và in `docs/TRANG-THAI.md` mới nhất. Đọc kỹ phần đó, rồi:
   - nhánh mình chậm so với GitHub → `git pull --no-rebase origin <nhánh>`; `main` có commit mới → `git merge origin/main` (trừ khi thầy dặn khác);
   - chưa thấy phần "ĐỒNG BỘ ĐẦU PHIÊN" (hook chưa có trên nhánh này) → tự chạy `bash .claude/hooks/dau-phien.sh` nếu có, không thì `git fetch origin` và so sánh tay;
   - **không tin ghi nhớ (memory) hay tóm tắt cũ** về PR đã/chưa gộp, pha nào xong: đối chiếu `gh api repos/VuDung1510/web-luyen-de-VLSN/pulls?state=all` và `git log origin/main`;
   - **một nhánh chỉ một phiên đẩy**: nhánh đang có phiên khác giữ (xem `docs/TRANG-THAI.md`, mục "Đang làm") thì mở nhánh mới từ `main`;
   - trước mỗi lần `git push`: `git fetch` lại, gộp phần mới (nếu có) rồi mới đẩy;
   - **trước khi kết thúc phiên** (hoặc xong một bước): sửa `docs/TRANG-THAI.md` (việc, nhánh, bước hiện tại, việc chờ thầy) và đẩy lên cùng commit.
1. **Nguồn sự thật duy nhất** cho các quyết định là Google Doc
   "Quyết định đã chốt — Web luyện đề VLSN" (Drive, thư mục "WEB LUYỆN ĐỀ – TÀI LIỆU CHUNG",
   id `160yRH-KzpC_4YMsKrkrZiuZjpyrHsJduDwt5QScImHc`). Đọc file này trước khi bắt đầu một pha.
   `docs/QUYET-DINH.md` là bản sao chép lại ở đầu mỗi pha — nếu hai bản khác nhau, bản trên Drive đúng.
2. Chốt thêm quyết định nào thì ghi vào Google Doc (đúng mục, kèm ngày, thêm dòng Nhật ký) rồi cập nhật bản sao.
3. Quy trình theo pha, mỗi pha 3 vai độc lập (làm / soát code / kiểm thử) — xem mục 8 của tài liệu.
4. Kiểm thử: `node tests/chay-tat-ca.js` chạy mọi bộ song song (`--nhanh`: chỉ phần máy chủ; thêm tên để lọc, vd `pha12`). Xem đầu file để biết `LIBS_DIR`, `BIET_TRUOC`.
5. Không ghi mật khẩu, PIN học sinh hay dữ liệu cá nhân vào repo (repo có thể công khai).
6. Đổi `apps-script/Code.gs` thì tăng `APP_VERSION` và ghi vào danh sách "việc giáo viên cần làm" (dán lại Code.gs, triển khai Phiên bản mới).
7. Người mới (kể cả người cộng tác được giáo viên chia sẻ): đọc `docs/TONG-QUAN.md` và `docs/TRANG-THAI.md` để nắm chức năng chính, kiến trúc và danh sách tài liệu.
   Người cộng tác làm trên nhánh riêng, gộp `main` qua pull request; chỉ giáo viên triển khai Apps Script (QUYET-DINH mục 8).
8. **Mục tiêu dự án M1–M7** (QUYET-DINH, mục "Mục tiêu dự án"): luyện đề Vật lý là chính, game hóa là phụ. Mọi việc (đặc tả, tính năng, thay đổi) ghi rõ khớp mục tiêu nào; khớp 0 mục tiêu thì báo giáo viên trước khi làm.
9. Sau bước Kiểm thử của mỗi pha, chạy agent `khach-hang` (`.claude/agents/khach-hang.md`): đóng vai học sinh dùng thử và chấm theo M1–M7, báo cáo ở `docs/bao-cao/pha-N-khach-hang.md`, đưa vào báo cáo pha cho giáo viên.
10. **Chia phiên cho đỡ dài** (thầy yêu cầu 28/12/2026, làm giống dự án Kho đề): việc lớn hoặc việc khác hẳn việc đang làm thì mở phiên mới,
    không làm nối trong phiên đã dài. Phiên chính: cập nhật `docs/TRANG-THAI.md` và đẩy lên trước, rồi viết bản giao việc đứng riêng được
    (tình trạng, ràng buộc, các bước, thế nào là xong). Phiên mới: nhánh riêng; việc hàng loạt thì làm mẫu rồi dừng chờ thầy duyệt; xong báo lại phiên chính.
    Id file Drive chỉ ghi trong bản giao việc, không ghi vào repo.

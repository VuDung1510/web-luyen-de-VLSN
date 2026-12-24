# Pha 21 — Để dành câu cho đề kiểm tra

**Trạng thái: giáo viên duyệt 24/12/2026, chốt Q1–Q5 theo đề xuất.** Đang làm.

Nguồn: thầy hỏi "đưa hết 5369 câu vào luyện tập thì có ảnh hưởng gì đến các đề kiểm tra sau này không" (24/12/2026).
Hiện nay câu nằm trong đề chưa đóng đã tự ẩn khỏi luyện tập (QUYET-DINH mục 5), nhưng web chưa tránh được trường hợp học sinh **đã luyện câu đó từ trước** khi thầy ra đề.

## Tóm tắt cho giáo viên
- Khi bấm **"Đưa cả … câu vào luyện tập"**, thầy chọn **để dành bao nhiêu phần trăm** (đề xuất 30%). Máy đưa phần còn lại vào luyện tập và giữ lại phần để dành.
- Câu để dành là câu **chưa đưa vào luyện tập**, học sinh không gặp khi tự ôn.
- Trong Ngân hàng, câu nào đang ở luyện tập thì có nhãn. Thầy lọc riêng được các câu chưa ở luyện tập.
- **Ma trận 1 chạm** lấy câu còn mới trước. Thiếu câu mới thì mới lấy câu đã ở luyện tập, và báo rõ bao nhiêu câu.
- Học sinh không thấy gì thay đổi. Không thêm trang tính, cột hay cài đặt; không ghi vào file kho.
- Cần Code.gs **1.23.0**: thầy dán và triển khai một lần.

**Ví dụ.** Một bài có 100 câu, thầy chọn để dành 30%:

| | Phần I | Phần II | Phần III | Cộng |
|---|---|---|---|---|
| Kho có | 70 | 12 | 18 | 100 |
| Để dành | 21 | 4 | 5 | **30** |
| Đưa vào luyện tập | 49 | 8 | 13 | **70** |

Một tháng sau thầy ra đề kiểm tra bài này: máy lấy từ 30 câu để dành trước.

## Khớp mục tiêu
| Mục tiêu | Pha 21 giúp thế nào |
|---|---|
| M4 đánh giá đúng năng lực | Trực tiếp: đề kiểm tra ưu tiên câu học sinh chưa xem lời giải trên web. |
| M3 luyện đề chân thật | Đề thầy giao có câu lạ, giống lúc đi thi. |
| M1 làm đề tốt hơn | Thầy yên tâm đưa nhiều câu vào luyện tập, các em có đủ câu để ôn. |

Khớp 3/7. Không phục vụ trực tiếp M2, M5, M6, M7.

**Cái giá phải trả:** kho luyện tập ít câu hơn, nhất là Phần II (cả kho chỉ có 621 câu dùng được). Đề thi thử hằng tuần (Pha 18) lấy câu từ kho luyện tập nên cũng có ít câu để chọn hơn; khung Kỳ thi đã có sẵn cảnh báo khi thiếu.

## Các câu hỏi thầy đã chốt (theo đề xuất, 24/12/2026)
| | Câu hỏi | Đã chốt |
|---|---|---|
| Q1 | Mặc định để dành bao nhiêu? | **30%**. Mỗi lần đưa câu thầy đổi được: 0, 20, 30, 40, 50%. Máy nhớ lần chọn trước trên máy thầy. |
| Q2 | Có cần nhãn riêng "để dành" không? | **Không.** Câu chưa ở luyện tập chính là câu để dành. Thêm nhãn riêng thì thầy phải quản lý thêm một danh sách. |
| Q3 | Câu để dành đã dùng trong một đề, đề đã đóng và cho xem lời giải, thì sao? | **Lần sau bấm "Đưa cả…" thì câu đó được đưa vào luyện tập**, vì các em đã xem lời giải rồi. |
| Q4 | Ma trận hết câu mới thì sao? | **Lấy thêm câu đã ở luyện tập và báo số câu.** Thầy muốn chỉ lấy câu mới thì bật bộ lọc "Chưa ở luyện tập". |
| Q5 | Giới hạn 3000 câu luyện tập đang bật? | **Giữ nguyên trong pha này.** Đưa cả kho 5369 câu, để dành 30%, vẫn còn khoảng 3760 câu nên vẫn vượt. Thầy đưa lớp 12 trước; muốn nâng giới hạn thì đo tốc độ rồi làm riêng. |

## Thiết kế

### 1. Hộp "Đưa câu vào luyện tập"
Mở từ nút "Đưa cả … câu vào luyện tập" (thay hộp xác nhận hiện nay):

```
Đưa câu vào luyện tập

Để dành cho đề kiểm tra:  [ 30% ▾ ]

              Phần I   Phần II   Phần III   Cộng
Đưa vào          49         8         13      70
Để dành          21         4          5      30

• 5 câu đã có trong luyện tập: bỏ qua
• 2 câu thầy đã tắt: vẫn để tắt
• 3 câu đang nằm trong đề chưa đóng: để yên

                    [ Hủy ]  [ Đưa 70 câu vào luyện tập ]
```
Các dòng gạch đầu dòng chỉ minh họa, không nằm trong 70 và 30 câu ở bảng. Dòng nào bằng 0 thì ẩn.

- Đổi phần trăm thì bảng tính lại ngay. Chọn 0% là đưa hết, như hiện nay.
- Có bài còn ít câu mới hơn phần cần để dành thì ghi "3 bài không còn đủ câu để dành", bấm xem tên bài.
- Không còn câu nào để đưa thì ghi "Đã đủ: phần còn lại đang để dành", không ghi gì.
- Lúc chạy, nút Dừng, bấm lại để làm tiếp: giữ như hiện nay.
- Vượt 3000 câu thì xét theo **số câu sẽ đưa vào cộng số câu đang bật**, không theo số câu của bộ lọc.

### 2. Cách máy chia
Chia riêng cho **từng bài và từng phần** trong bộ lọc đang chọn, để bài nào cũng còn câu Phần I, II, III.

1. **Số cần để dành** = phần trăm × số câu dùng được của **cả** bài và phần đó trong kho, làm tròn. Thầy lọc hẹp hơn (một mức độ, một nguồn) thì vẫn tính trên cả bài. Bài chỉ có 1 câu ở một phần thì câu đó đưa vào luyện tập (với mức 30%).
2. **Bỏ qua:** câu đang bật trong luyện tập; câu thầy đã tắt; câu nằm trong đề chưa đóng hoặc không cho xem lời giải.
3. **Luôn đưa vào:** câu đã dùng trong đề đã đóng và cho xem lời giải (Q3).
4. **Câu mới còn lại:** giữ đủ số cần để dành, phần dư đưa vào. Phần để dành chia cho từng mức độ theo số câu của mức đó trong cả bài; mức nào thiếu câu mới thì lấy bù ở mức khác.
5. Câu thầy đã tắt mà **chưa em nào luyện** được tính vào số để dành, vì thầy đang giữ nó.
6. Hai câu giống hệt nhau về chữ và đáp án, không có hình, thì đi cùng một phía. Không để một câu ở luyện tập còn bản giống hệt làm câu để dành.

Bấm lại nhiều lần **không ăn dần** vào phần để dành: số cần để dành tính trên tổng số câu của bài, không tính trên số câu còn lại. Kho có thêm câu thì lần bấm sau tự bù thêm theo đúng tỉ lệ.

### 3. Kho câu hỏi
- Nhãn trên từng câu: "đang ở luyện tập", hoặc "đã tắt ở luyện tập". Không nhãn là chưa đưa vào.
- Bộ lọc mới **Luyện tập**: Tất cả / Chưa ở luyện tập / Đang ở luyện tập. Câu đã tắt tính là "Chưa ở luyện tập". Bộ lọc áp dụng cho danh sách và Ma trận 1 chạm.
- Nút "Đưa cả … câu" luôn tính trên toàn bộ câu của bộ lọc, **không xét** ô Luyện tập; nếu không thì tỉ lệ để dành sẽ sai.

### 4. Ra đề
- **Ma trận 1 chạm** xếp theo số lần câu đã xuất hiện: mỗi đề đã dùng tính 1, đang ở luyện tập hoặc đã có em luyện tính 1. Số nhỏ lấy trước, bằng nhau thì ngẫu nhiên.
- Hộp kết quả ma trận và "Lấy đề gốc" thêm một dòng: "Cả 28 câu chưa có trong luyện tập", hoặc "**4 câu đã có ở luyện tập** (Phần II 3, Phần III 1): học sinh có thể đã gặp". Tính cả câu thầy đã tắt mà từng có em luyện.
- Trang soạn đề: câu lấy từ kho mà học sinh có thể đã gặp thì có nhãn "đã có ở luyện tập" cạnh mã câu, để thầy đổi nếu muốn. Không chặn lưu đề.
- Từ lúc đề được lưu, câu trong đề tự ẩn khỏi luyện tập như hiện nay.

### 5. Không làm trong pha này
- Câu gõ tay hoặc nhập từ Word không có mã kho, nên máy không biết có trùng câu luyện tập hay không.
- Hai câu gần giống nhau (đổi số, đổi vài chữ) vẫn tính là hai câu khác nhau. Danh sách nghi trùng đã có ở Soát câu.
- "Đưa vào luyện tập" từ giỏ: thầy tự chọn từng câu nên giữ nguyên, không chia tỉ lệ.
- Không tự rút câu đang ở luyện tập về để dành. Muốn vậy thầy tắt ở Pool luyện tập.

## Kỹ thuật
- `APP_VERSION` 1.23.0, thêm cờ `deDanh` vào `FEATURES`. Không đổi `SCHEMA`, không thêm khóa `CaiDat`.
- Lệnh mới `adminPracticePlan {filter, tiLe}` (chỉ giáo viên, **chỉ đọc**): trả `{ bang:{<mức %>:{dua,deDanh,thieu:[{lop,chuong,bai,phan,can,con}]}}, boQua:{daCo,daTat,trongDe}, dangBat, toiDa }`. Không gửi `tiLe`: trả đủ năm mức để hộp chọn đổi số ngay. Có `tiLe`: thêm `ma:[maKho]` cần đưa vào. Ghi vẫn qua `adminPracticeSync` theo lô 100 câu như cũ. `tiLe` ngoài 0–50 thì báo lỗi.
- Chọn câu theo mã băm của `maKho` (không ngẫu nhiên), nên số xem trước khớp số đưa thật.
- `adminBankList`, `adminBankSource` trả thêm `luyenTap: 'CO' | 'TAT' | ''` cho mỗi câu; `adminBankMatrix`, `adminBankSource` trả thêm `daLuyen: {TN,DS,TL}`; `adminBankToQuestions`, `adminGetExam` trả thêm `daLuyen: [maKho]`; `adminBankList` trả `tongDua` (số câu của bộ lọc khi không xét ô Luyện tập). Dùng `poolIndex_()` đã có đệm.
- Bộ lọc `f.luyenTap` nằm trong `bankFilter_`; `adminPracticePlan` bỏ qua khóa này.
- Lượt luyện (`practiceUsage_`) phải đọc cả cột JSON của `KetQuaLuyenTap`: chỉ đọc khi phạm vi lọc có câu đã tắt, chỉ ở ma trận và `adminPracticePlan`, không đọc ở danh sách.
- Trong đề chưa đóng: dùng `blockedBankIds_()`. Đã dùng trong đề: dùng `bankUsage_()`.
- Luyện tập đang tắt ở Cài đặt: nút, nhãn và bộ lọc vẫn chạy, vì thầy chuẩn bị kho trước khi mở cho lớp.
- Máy chủ cũ (không có cờ `deDanh`): giao diện y như hiện nay, không hiện ô phần trăm, nhãn hay bộ lọc mới.
- Đổi file trong `assets/` thì tăng `?v=`.

## Nghiệm thu
| Mã | Kiểm |
|---|---|
| TC-21.1 | Bài 70/12/18 câu, để dành 30% → đưa 49/8/13, để dành 21/4/5; số xem trước bằng số ghi thật trong `LuyenTap` |
| TC-21.2 | Bấm lại lần hai: đưa thêm 0 câu. Dừng giữa chừng rồi bấm lại: tổng cuối vẫn đúng 49/8/13 |
| TC-21.3 | Kho thêm 10 câu Phần I vào bài đó → đưa thêm 7, để dành thêm 3 |
| TC-21.4 | 0% đưa hết như bản 1.22.0; phần chỉ có 1 câu thì câu đó vào luyện tập; nhiều bài thì từng bài, từng phần đúng tỉ lệ |
| TC-21.5 | Câu thầy đã tắt không bị bật lại; tắt mà chưa ai luyện thì tính vào số để dành, tắt mà đã có em luyện thì không |
| TC-21.6 | Câu trong đề nháp, đề đang mở, đề không cho xem lời giải: để yên. Đề đã đóng và cho xem: lần bấm sau câu được đưa vào |
| TC-21.7 | Hai câu giống hệt, không hình: cùng một phía. Cùng chữ nhưng có hình: xét như hai câu khác nhau |
| TC-21.8 | Nhãn và ba mức của bộ lọc Luyện tập đúng, số câu khớp; nút "Đưa cả …" không đổi kết quả khi bật bộ lọc này |
| TC-21.9 | Ma trận: đủ câu mới thì 0 câu đang ở luyện tập; thiếu thì lấy thêm và báo đúng số từng phần; bật "Chưa ở luyện tập" thì không lấy, báo thiếu |
| TC-21.10 | Lấy đề gốc và trang soạn đề báo đúng câu đang ở luyện tập; lưu đề xong thì câu ẩn khỏi luyện tập như cũ |
| TC-21.11 | Vượt 3000 câu: xét theo số sẽ đưa cộng số đang bật; báo rõ, không ghi gì |
| TC-21.12 | Học sinh gọi `adminPracticePlan` bị chặn; dữ liệu trả cho học sinh không đổi |
| TC-21.13 | Máy chủ 1.22.0 với giao diện mới: màn Ngân hàng như cũ, không lỗi |
| TC-21.14 | Kho 15 000 câu, 3000 câu luyện tập: đo thời gian mở danh sách, tính tỉ lệ, tạo ma trận so với 1.22.0; ghi vào báo cáo |
| TC-21.15 | Hộp chọn tỉ lệ ở 390×844 và 1280×800: không kéo ngang, dùng được bằng bàn phím |
| TC-21.16 | Mọi bộ kiểm thử cũ vẫn đạt (`node tests/chay-tat-ca.js`) |

## Việc giáo viên cần làm khi xong
1. Dán Code.gs 1.23.0, triển khai **Phiên bản mới**. Không cần chạy `setup`.
2. Ngân hàng → lọc lớp 12, một chương → "Đưa cả … câu vào luyện tập" → chọn phần trăm. Làm lần lượt từng chương.

*Sửa đặc tả ngày 24/12/2026 (lúc làm): nói rõ số để dành tính trên cả bài dù lọc hẹp, cách chia theo mức độ, chữ của nhãn, dữ liệu lệnh `adminPracticePlan`. Không đổi điều thầy đã chốt.*

*Sửa đặc tả ngày 24/12/2026 (sau soát code): câu giống hệt câu trong đề chưa đóng cũng để yên; câu giống hệt nằm ở hai bài thì giữ cả hai khi bài nào còn thiếu; ma trận lọc "Chưa ở luyện tập" bỏ cả câu học sinh có thể đã gặp (bản giống hệt, câu đã tắt mà từng có em luyện); nhãn của câu giống hệt chỉ hiện lúc vừa lấy từ kho, lưu đề rồi mở lại thì chỉ câu đang hoặc từng ở luyện tập mới có nhãn.*

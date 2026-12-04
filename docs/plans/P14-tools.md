# P14: Công cụ tương tác: chọn ngày tốt, giải thích thuật ngữ, gợi ý hỏi AI, kế hoạch

## 1. Hiện trạng

- **Lịch và trang ngày** đã có:
  - can chi ngày và tháng, trực, nhị thập bát tú, hoàng đạo/hắc đạo, giờ hoàng đạo;
  - lời khuyên theo trực (chuỗi `officer_good` / `officer_avoid`, văn tự do);
  - thẻ tuổi xung với ngày (`ClashCard`).

  Nhưng người dùng không hỏi được "tháng tới ngày nào cưới được?". Muốn biết phải mở từng ngày ra xem.
- **Thuật ngữ** (Nhật chủ, Thập thần, Tàng can, Trực, Thái Tuế, Tam Tai, Nakshatra, Bhakoot…) hiện là chữ tĩnh, không chạm vào được. Người mới không hiểu nghĩa.
- **Ask AI** có 3 câu gợi ý cố định (`ai_suggestions`). Ngữ cảnh gửi cho AI (`chartContext`) chỉ có lá số gốc, không có ngày hôm nay, nên câu "hôm nay nên tránh gì" chưa trả lời đúng được.

## 2. Tham khảo

- **Lịch vạn niên Việt** (lichvannien, xemngay, ngaydep, lịch Vạn Sự): chọn ngày theo việc dựa trên:
  - hoàng đạo/hắc đạo;
  - trực tốt hoặc xấu theo việc (ví dụ Thành, Khai, Định tốt cho cưới; Phá, Nguy, Bế xấu);
  - sao của nhị thập bát tú (cát/hung, có sao riêng kỵ cưới hoặc kỵ xây dựng);
  - ngày kỵ chung: Tam Nương (âm lịch 3, 7, 13, 18, 22, 27), Nguyệt Kỵ (5, 14, 23), Dương Công Kỵ nhật;
  - ngày xung tuổi (chi ngày lục xung chi năm sinh);
  - giờ hoàng đạo trừ giờ xung tuổi.

  Nhiều trang chấm điểm theo thang 10. Ta không chấm điểm (cùng tinh thần với "không có tổng % hợp đôi"), chỉ xếp mức và nêu lý do.
- **App chiêm tinh có glossary** (Co-Star, TimePassages, Astro Gold): chạm vào thuật ngữ thì mở một tấm giải thích ngắn. TimePassages thêm câu "trong lá số của bạn…". Đó chính là ý tưởng (e).
- **Gợi ý hỏi theo ngữ cảnh** (ChatGPT, Gemini trong ứng dụng): chip câu hỏi đổi theo màn đang xem, chạm một lần là gửi.

Nội dung giải thích tự viết bằng lời của ta. Không chép văn diễn giải từ nguồn nào. Các bảng tra (trực nào tốt cho việc gì, tú nào cát hay hung, ngày kỵ) là dữ kiện truyền thống, được dùng nhưng phải đối chiếu ít nhất hai nguồn, giống cách đã làm với Ashtakoot.

## 3. (d) Chọn ngày tốt theo việc

### Việc (bản đầu)

Cưới hỏi · Khai trương · Động thổ / làm nhà · Nhập trạch (về nhà mới) · Xuất hành / đi xa · Ký hợp đồng / giao dịch · Nhậm chức / bắt đầu việc mới.

Không làm an táng và cải táng ở bản đầu: chủ đề nhạy cảm, quy tắc riêng nhiều.

### Cách xét một ngày (engine, TS thuần, giống tín hiệu của P13)

Mỗi ngày sinh ra danh sách tín hiệu `{nguồn, giá trị ±, lý do}`:

| Nguồn | Tốt | Xấu |
|---|---|---|
| Hoàng đạo / hắc đạo | ngày hoàng đạo | ngày hắc đạo |
| Trực theo việc | trực hợp việc | trực kỵ việc |
| Nhị thập bát tú theo việc | tú cát, hoặc tú hợp riêng việc này | tú hung, hoặc tú kỵ riêng việc này |
| Ngày kỵ chung | | Tam Nương, Nguyệt Kỵ, Dương Công Kỵ (loại thẳng) |
| Tuổi người xem | chi ngày tam hợp hoặc lục hợp chi năm | chi ngày lục xung chi năm (loại thẳng); hình, hại (trừ nhẹ) |
| Cưới hỏi (thêm) | | ngày xung tuổi của người kia |

Cách xếp loại:
- Ngày bị loại thẳng không hiện trong kết quả, nhưng vẫn giải thích được nếu người dùng mở ngày đó ra.
- Các ngày còn lại xếp **Rất tốt / Tốt / Dùng được** theo tổng tín hiệu. Không hiện con số.

**Giờ tốt** cho mỗi ngày: giờ hoàng đạo, trừ giờ xung tuổi người xem (và người kia nếu là cưới hỏi).

### Màn hình

- **Vào từ:** nút trên đầu tab Lịch, một thẻ ở trang Hôm nay, và dòng "Xem ngày này cho việc…" trong trang ngày.
- **Chọn:**
  - việc: chip có biểu tượng;
  - người xem: mặc định là chủ máy, có thể chọn người đã lưu;
  - cưới hỏi: chọn thêm người thứ hai;
  - khoảng thời gian: 30 ngày, 60 ngày, 90 ngày, hoặc chọn tháng.
- **Kết quả:**
  - danh sách nhóm theo tháng;
  - mỗi dòng có ngày dương, ngày âm, can chi, mức xếp loại, 2–3 lý do chính và giờ tốt;
  - chạm vào thì mở trang ngày, có thêm thẻ "Cho việc cưới hỏi: vì sao".
- **Không có ngày nào đạt:** nói rõ, gợi ý nới khoảng thời gian.
- **Lưu ý cuối trang:** đây là phong tục tham khảo, không thay quyết định của gia đình.

## 4. (e) Chạm thuật ngữ để xem giải thích

- **Danh sách thuật ngữ:** mỗi thuật ngữ có `id`, tên, giải thích chung (2–4 câu), và một hàm tuỳ chọn tạo câu "Trong lá số của bạn…" từ lá số của chủ máy. Ví dụ: "Nhật chủ của bạn là Mậu Thổ: vững, chậm mà chắc…".
- **Hiển thị:**
  - component `TermText` hiện chữ có gạch chân chấm mảnh, chạm thì mở tấm giải thích (bottom sheet);
  - có nhãn cho trình đọc màn hình;
  - tôn trọng cài đặt giảm chuyển động.
- **Đợt 1, khoảng 30 thuật ngữ** ở những chỗ người mới hay vướng:
  - Bát tự: Nhật chủ, Thập thần (một mục chung, mỗi thần một dòng), Tàng can, Trường sinh, Đại vận, Dụng thần, cân bằng ngũ hành;
  - Tử Vi: cung Mệnh, cung Thân, Cục, Đại hạn, Chính tinh;
  - lịch: Hoàng đạo/hắc đạo, Trực, Nhị thập bát tú, Tiết khí, Giờ hoàng đạo, Tuổi xung;
  - năm: Thái Tuế, Tam Tai, Kim Lâu, Cửu Diệu;
  - Vệ Đà: Lagna, Nakshatra, Dasha, Manglik, Ashtakoot (mỗi koota một dòng);
  - Tây: góc chiếu, nhà, cung mọc.
- **Đợt sau:** 14 chính tinh, 12 cung Tử Vi, từng góc chiếu.

## 5. (f) Gợi ý hỏi AI theo ngữ cảnh

- **Chip "Hỏi AI"** (2–3 câu) đặt cuối các màn:
  - Hôm nay, trang ngày;
  - thẻ năm;
  - Bát tự, Tử Vi, Tây, Vệ Đà;
  - bài luận giải chủ đề;
  - kết quả chọn ngày.
- **Khi chạm:** sang tab Hỏi AI và gửi luôn câu đó. Quota, quảng cáo thưởng và consent giữ nguyên như hiện tại.
- **Câu gợi ý theo dữ liệu thật.** Ví dụ ngày có trực Phá thì hỏi "Ngày trực Phá thì mình nên dời việc gì?", không dùng câu chung chung.
- **Ngữ cảnh mới cho AI:** khi câu hỏi đến từ trang Hôm nay hoặc trang ngày, `chartContext` thêm một đoạn "ngày đang xem":
  - gồm can chi, trực, tú, hoàng đạo hay hắc đạo, giờ tốt và quan hệ của ngày với lá số;
  - không có ngày dương lịch hay giờ cụ thể, đúng quy tắc hiện có.

  Worker không cần sửa: ngữ cảnh vẫn là văn bản trong request.
- **Hợp đôi:** chip mở thẳng 4 bài AI hợp đôi đã có (chân dung, tình cảm, mâu thuẫn, tương lai), không đưa dữ liệu người kia vào chat. Lý do: chat không có consent hợp đôi.
- **Trong tab Hỏi AI:** 3 câu cố định thay bằng câu theo thời điểm, ví dụ:
  - đầu tháng âm lịch: hỏi về tháng mới;
  - gần Tết: hỏi về năm mới;
  - đang trong Tam Tai: hỏi về Tam Tai.

## 6. Giai đoạn đề xuất

1. **P14.1, engine chọn ngày.**
   - Nghiên cứu và đối chiếu bảng trực × việc, tú × việc, ngày kỵ (subagent tra ít nhất hai nguồn).
   - `dayPicking.ts`: tín hiệu, loại thẳng, xếp loại, giờ tốt.
   - Test với ngày mẫu đối chiếu lịch vạn niên.
2. **P14.2, màn chọn ngày.** Màn chọn, kết quả, thẻ "vì sao" trong trang ngày, các lối vào. Chuỗi EN và VI.
3. **P14.3, thuật ngữ.** `TermText`, sheet, danh sách đợt 1, gắn vào các màn. Chuỗi EN và VI.
4. **P14.4, gợi ý hỏi AI.** Chip theo màn, gửi thẳng, ngữ cảnh "ngày đang xem", câu gợi ý theo thời điểm. Chuỗi EN và VI.
5. **P14.5, hoàn thiện.** Dịch 12 ngôn ngữ còn lại, hai bản review độc lập, đi một vòng trên máy ảo.

Mỗi giai đoạn: typecheck, lint, jest xanh rồi commit riêng.

## 7. Cần chốt

1. Danh sách việc bản đầu (mục 3) có đủ chưa, có thêm hoặc bớt gì không?
2. Chọn ngày cho ai: chỉ chủ máy, hay chọn được người đã lưu (cưới hỏi xét hai người)? Đề xuất: chọn được người đã lưu.
3. Khoảng tối đa: 90 ngày hay 12 tháng? Đề xuất: 90 ngày, thêm tuỳ chọn chọn tháng xa hơn.
4. Có hiện ngày "Tránh" (kèm lý do) trong kết quả không, hay chỉ hiện ngày tốt? Đề xuất: chỉ ngày tốt; ngày xấu xem được khi mở trang ngày.
5. Thứ tự làm: đề xuất d → f → e, vì f nhỏ và dùng lại ngữ cảnh ngày của d.

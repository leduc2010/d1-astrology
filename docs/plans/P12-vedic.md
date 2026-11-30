# P12: Chiêm tinh Vệ Đà (Jyotish), kế hoạch

Nguồn:
- tài liệu nội dung `VỆ ĐÀ.docx` (prompt AI, 5 trụ cột, 4 nút luận giải, prompt Nakshatra);
- khảo sát app mẫu và tài liệu tính toán (liên kết ở cuối file).

Đây là tính năng chỉ có trên bản RN, Kotlin không có nên không có ràng buộc parity.

## 1. Mục tiêu và phạm vi

Người dùng mở **Lá số → Vệ Đà** và thấy:
- lá số D1/D9 (có thêm D10) do chính app tính theo hệ Sidereal Lahiri;
- Nakshatra bản mệnh;
- đại vận Vimshottari;
- các điểm đặc biệt: AK, DK, Upapada, tối đa 3 cách cục.

Từ đó người dùng bấm 4 nút luận giải AI như trong tài liệu:
- 1 nút miễn phí;
- 3 nút Pro.

**Điểm khác các app mẫu:** AstroSage đủ dữ liệu nhưng giao diện rối và nhiều quảng cáo. Ortus làm ít mà tinh:
- không bắt người dùng lấy số liệu từ Jagannatha Hora hay astro-seek, app tự tính;
- dữ liệu thô chỉ là phần phụ;
- điểm chính là phần giải nghĩa dễ hiểu bằng tiếng Việt (và 13 ngôn ngữ khác).

**Ngoài phạm vi v1:**
- D60;
- ghép đôi Ashtakoot 36 điểm (xem mục 7);
- KP, Lal Kitab, Panchang Vệ Đà, Muhurat;
- vận hạn quá cảnh (transit) đè lên lá số.

## 2. Nền tảng tính toán (`src/engine/vedic/`, TS thuần, không I/O)

Engine hiện có đã đủ chính xác cho Vệ Đà. So với Swiss Ephemeris:
- Mặt Trời lệch ≤0,01°;
- Mặt Trăng lệch ≤0,05°;
- các hành tinh lệch ≤0,05°;
- cung Mọc lệch ≤0,01°.

| Hạng mục | Cách làm | Ghi chú |
|---|---|---|
| Ayanamsa Lahiri | Neo theo định nghĩa SE_SIDM_LAHIRI (23,245524743° tại JD 2435553,5) cộng tuế sai IAU 2006 | Không đóng gói mã Swiss Ephemeris (AGPL), chỉ dùng hằng số và công thức công khai. Kiểm tra: khoảng 24,22° năm 2026, sai số dưới 1″ |
| Rahu/Ketu | Nút trung bình (mean node) theo Meeus chương 22; Ketu = Rahu + 180° | Có thể thêm true node sau (± tới 1,5°) |
| Vị trí sidereal | Kinh độ nhiệt đới trừ ayanamsa; cung Mọc tính như hiện tại rồi trừ ayanamsa | Nhà chia theo whole sign, chuẩn của Vệ Đà |
| Nghịch hành (R), bị đốt (combust) | Vận tốc lấy từ hai mốc JD ± 0,5 ngày; khoảng cách góc tới Mặt Trời | Dùng cho Budhaditya và cách tính sức mạnh |
| Phẩm chất (dignity) | Bảng Vượng, Hãm, Miếu, Moolatrikona, quan hệ bạn/thù | Dữ liệu tĩnh |
| 27 Nakshatra, 4 pada | Mỗi chòm 13°20′, mỗi pada 3°20′, tính cho mọi hành tinh và cung Mọc | Kèm dữ liệu tĩnh: chủ tinh, biểu tượng, Gana, Yoni |
| Lá số phân chia | D1, D9 (Navamsa), D10 (Dashamsha); sau đó D7, D24 theo luật Parashara | D60 để sau vì cần giờ sinh chính xác tới từng phút |
| Chara karaka | Hệ 7 karaka, bỏ Rahu: AK có độ trong cung cao nhất, DK thấp nhất | Có luật hòa độ |
| Upapada Lagna | Đếm từ nhà 12 tới chủ tinh nhà 12, rồi đếm tiếp bằng đúng khoảng đó; nếu rơi vào chính nhà đó hoặc nhà thứ 7 tính từ nó thì lấy nhà thứ 10 tính từ đó | Thêm cung thứ 2 tính từ UL |
| Vimshottari Dasha | Tính từ Nakshatra Mặt Trăng: số dư đại vận lúc sinh, Mahadasha và Antardasha kèm ngày bắt đầu/kết thúc | Năm 365,25 ngày; có test so với astro-seek |
| Yoga và Dosha | Bộ luật cố định theo danh sách trong tài liệu (mục 2.1) | Engine tự chọn 3 cách cục mạnh nhất, AI chỉ giải nghĩa |

### 2.1 Bộ cách cục v1

Mỗi cách cục là một hàm luật trả về: tên, lý do trên lá số, độ mạnh.
- **Pancha Mahapurusha:** Ruchaka, Bhadra, Hamsa, Malavya, Sasa.
- **Raja Yoga:** Kendra–Trikona, Neecha Bhanga (luật hóa giải cơ bản), Vipareeta.
- **Tài lộc:** Dhana, Lakshmi.
- **Liên quan Mặt Trăng:** Gajakesari, Sunapha, Anapha, Durudhara, Kemadruma.
- **Khác:** Budhaditya.
- **Dosha:** Kala Sarpa, Manglik, Pitru.

**Cách chọn tối đa 3 cách cục, theo đúng tài liệu:** ưu tiên cách cục có chủ tinh cung Mọc hoặc Mặt Trăng tham gia, và cách cục lặp lại ở D9. Hai cách cục bằng điểm thì xếp theo thứ tự cố định để kết quả luôn giống nhau.

### 2.2 Kiểm thử

- 4–5 lá số bịa ra (giữ quy tắc chỉ dùng dữ liệu sinh giả).
- Đối chiếu với số liệu lấy từ astro-seek hoặc Jagannatha Hora, chỉ lưu con số, giống cách đang làm với `swissEphemerisReference.test.ts`. Các mục cần khớp:
  - ayanamsa;
  - Rahu;
  - cung và độ của 9 hành tinh;
  - Nakshatra và pada;
  - D9 và D10;
  - AK và DK;
  - UL;
  - ngày bắt đầu các Mahadasha và Antardasha.
- Test riêng cho từng luật cách cục, có cả trường hợp đúng và trường hợp sai.
- Test biên: Mặt Trăng nằm sát ranh giới Nakshatra. Khi đó UI báo "giờ sinh lệch vài phút có thể đổi chòm".

## 3. Giao diện (`src/features/charts/vedic/`)

Màn **Vệ Đà** là thẻ thứ 4 ở Lá số, cạnh Tử Vi, Bát Tự và Western. Màn gồm các phần sau, theo thứ tự từ trên xuống.

**1. Lá số.**
- Có hai kiểu: Bắc Ấn (hình thoi, nhà 1 luôn ở đỉnh) và Nam Ấn (lưới 4×4, Bạch Dương luôn ở cùng một ô).
- Nút gạt kiểu lá số đặt trong Cài đặt, mặc định Bắc Ấn.
- Có thanh chuyển D1, D9, D10.
- Vẽ bằng SVG tĩnh để nhẹ máy; chỉ có hiệu ứng mờ dần khi đổi lá số, và tôn trọng chế độ giảm chuyển động.
- Bấm vào một nhà sẽ mở tấm chi tiết của nhà đó.

**2. Bảng hành tinh** (giống mọi app mẫu): hành tinh, cung, độ, Nakshatra–pada, nhà, phẩm chất, có nghịch hành (R) hay không. Ký hiệu Vargottama là ◆.

**3. Thẻ Nakshatra bản mệnh:** biểu tượng, chủ tinh, Gana, Yoni, kèm 2–3 câu mô tả tĩnh. Bấm vào thì mở luận giải AI theo prompt Nakshatra trong tài liệu.

**4. Dòng thời gian Dasha:** Mahadasha đang chạy được làm nổi, có thể mở ra xem các Antardasha. Chỉ hiển thị năm, không hiển thị ngày sinh.

**5. Thẻ "Dấu ấn đặc biệt":** AK, DK, UL, và tối đa 3 cách cục kèm lý do hình thành.

**6. 4 nút luận giải AI** (mục 5).

**7. Ghi chú miễn trừ** cuối màn, giống các màn đọc khác.

**Thuật ngữ:** mỗi từ tiếng Phạn đi kèm nghĩa tiếng Việt, ví dụ "Lagna (Cung Mọc)". Có thêm một tấm "Thuật ngữ" để tra cứu.

## 4. Nội dung tĩnh (i18n, 14 ngôn ngữ)

Tài liệu ghi rõ là không có sẵn bài luận giải online. Quy tắc dự án cũng cấm chép văn bản luận giải. Vì vậy chia làm hai lớp:
- **Tĩnh:**
  - tên và dữ kiện của 27 Nakshatra, 12 cung, 9 hành tinh;
  - định nghĩa thuật ngữ;
  - tên và mô tả 1 câu của từng cách cục;
  - mô tả 2–3 câu cho mỗi Nakshatra.
  - Tất cả viết mới, bản tiếng Anh và tiếng Việt trước, rồi dịch sang 12 ngôn ngữ còn lại.
  - Ước tính khoảng 250 chuỗi, nằm trong `rn-strings.json`.
- **Động:** phần luận giải dài do AI viết theo ngôn ngữ của người dùng.

## 5. Luận giải AI

Dùng lại proxy `server/ai-proxy`.

**Endpoint mới:** `POST /v1/vedic { kind, language, chart }`, với `kind` là một trong `overview | love | career | karma | nakshatra`.

**Prompt hệ thống** viết lại từ tài liệu và đặt trên Worker (app không chứa prompt):
- Giữ: vai trò, 5 trụ cột, định dạng đầu ra 5 phần, quy tắc tối đa 3 cách cục.
- Bỏ: câu "nhắc người dùng dùng Jagannatha Hora", vì app tự tính.
- Bỏ D60 khỏi v1.
- Giữ nguyên câu chữ truyền thống của tài liệu ("nợ nghiệp", "tai ương", "dosha"…), vì quy tắc nội dung đã được nới ngày 2026-11-27. Chỉ giữ lại một giới hạn: không phán ngày mất, bệnh cụ thể hay tai nạn, đúng như phần guardrail của chính tài liệu. Phần "Remedies" chỉ gợi ý tâm thức và lối sống.
- Kết quả được trả về dạng stream.

**`chart` gửi lên** do engine dựng theo đúng khung `{user_chart_data}` của tài liệu: giới tính, AK, DK, UL, D1, D9, D10, Dasha hiện tại, các cách cục đã chọn. AI chỉ giải nghĩa, không tự tính và không tự quét cách cục.
- Không gửi tên, nơi sinh, ngày giờ sinh.
- Dasha chỉ gửi năm.
- Đúng như CLAUDE.md đang cho phép với Ask AI.

**Đồng ý:** dùng lại `aiConsent`. Nếu nội dung chia sẻ khác đi thì cập nhật lại câu chữ trong màn đồng ý.

**Lưu kết quả:** mỗi bài luận giải được lưu trong máy, theo khóa gồm mã băm lá số, `kind`, ngôn ngữ và phiên bản prompt. Mở lại không tốn lượt và không gọi lại AI. Có nút "Viết lại".

**Không có proxy (bản offline):** hiện nội dung tĩnh và thông báo cần kết nối mạng.

**Mở khóa (đã chốt ngày 2026-11-27; bản này chưa có IAP, nên ưu tiên doanh thu từ quảng cáo):**
- "Tổng quan bản mệnh" và "Nakshatra": miễn phí, không cần xem quảng cáo. Đây là phần giữ chân người dùng ngay lần đầu.
- "Bạn đời", "Sự nghiệp", "Nghiệp quả": mỗi bài cần xem 1 quảng cáo có thưởng (`reward_vedic`). Bài đã mở thì mở vĩnh viễn cho lá số đó, kể cả khi bấm "Viết lại".
- Khi bật IAP: Premium mở tất cả và không có quảng cáo. Logic mở khóa nằm trong một hàm duy nhất (`vedicUnlock`), để sau này chỉ cần thêm điều kiện `isPremium`.

## 6. Quảng cáo, đo lường, cấu hình từ xa

- **Quảng cáo:**
  - `native_media_vedic` ở giữa màn;
  - `native_collap_vedic` nổi ở đáy, giống các màn lá số khác;
  - dùng lại `inter_open` khi mở màn;
  - `reward_vedic` cho bài luận giải miễn phí.
- **Sự kiện đo lường:**
  - `vedic_open`, `vedic_reading(kind)`, `vedic_chart_style`;
  - không gửi dữ liệu sinh.
- **Cấu hình từ xa:**
  - `vedic_enabled` để tắt nhanh khi cần;
  - `vedic_ai_enabled`.

## 7. Đã chốt (2026-11-27)

1. Kiểu lá số mặc định là Bắc Ấn, có nút gạt sang Nam Ấn.
2. Ghép đôi 36 Guna để sang giai đoạn sau. Nếu làm, chỉ hiện từng koota, không cộng tổng.
3. Rahu/Ketu dùng nút trung bình (mean node).
4. Lá số phân chia: v1 có D1, D9, D10; P12.6 thêm D7, D24; D60 để sau. Engine đã có sẵn hàm tính D60.
5. Tổng quan miễn phí. 3 bài còn lại mở bằng quảng cáo có thưởng cho tới khi có IAP (mục 5).

## 8. Các giai đoạn (mỗi giai đoạn: typecheck, lint, test xanh, rồi commit trên máy)

| Giai đoạn | Nội dung | Ước lượng |
|---|---|---|
| P12.1 ✅ | Engine: ayanamsa, Rahu/Ketu, vị trí sidereal, Nakshatra, phẩm chất, D9, D10, karaka, UL, Vimshottari, kèm test đối chiếu | 2–3 ngày |
| P12.2 ✅ | Engine: bộ luật cách cục và dosha, chọn top 3, kèm test từng luật | 1–2 ngày |
| P12.3 ✅ | UI: màn Vệ Đà, lá số Bắc/Nam Ấn (SVG), bảng hành tinh, Nakshatra, Dasha, thẻ dấu ấn, tấm thuật ngữ | 3–4 ngày |
| P12.4 ✅ | Nội dung tĩnh tiếng Anh và tiếng Việt, rồi dịch 12 ngôn ngữ còn lại; chạy kiểm tra i18n | 2 ngày |
| P12.5 ✅ | AI: endpoint `/v1/vedic` trên Worker kèm test, lưu kết quả, phân quyền Pro, quảng cáo, đo lường, cấu hình từ xa | 2–3 ngày |
| P12.6 | Thêm D7, D24; rà soát chéo bằng reviewer; chạy thử trên máy ảo; ghi lỗi còn lại vào BUGS.md | 1–2 ngày |

## Tham khảo

- Khảo sát app: [Whisper: Best Vedic Astrology Apps 2026](https://blog.whisper.day/reviews/best-vedic-astrology-apps-2026/), [AskSoma: Best Kundli Apps](https://asksoma.ai/compare/best/best-kundli-apps), [Whisper: Best Jyotish Apps for Nakshatra & Dasha](https://blog.whisper.day/reviews/best-jyotish-apps-nakshatra-dasha/)
- App mẫu:
  - [Vedic Chart: Kundli & Astro AI](https://apps.apple.com/us/app/vedic-chart-kundli-astro-ai/id1152207820): Bắc/Nam Ấn, D1–D60, không bán "giải hạn";
  - [Cosmic Insights](https://apps.apple.com/us/app/cosmic-insights-astrology/id1184918628): bấm một nhà để xoay lá số;
  - [Jyotish Dashboard](https://apps.apple.com/us/app/jyotish-dashboard/id600777426);
  - [Nakshatra Jio](https://play.google.com/store/apps/details?id=com.nakshatrajio.app).
- Tính toán:
  - [Ayanāṃśa (Wikipedia)](https://en.wikipedia.org/wiki/Ayan%C4%81%E1%B9%83%C5%9Ba);
  - [gvgfr/jathagam](https://github.com/gvgfr/jathagam): định nghĩa Lahiri theo Swiss Ephemeris, chạy trong trình duyệt;
  - [DesiUtils: Kundli accuracy](https://desiutils.in/blog/kundli-calculator-accuracy);
  - [RoxyAPI: mean và true node](https://roxyapi.com/blogs/kp-astrology-api-true-mean-node-support).
- Số liệu đối chiếu: [astro-seek Kundli](https://horoscopes.astro-seek.com/vedic-indian-hindu-astrology-kundli-calculator), [astro-seek Vimshottari](https://horoscopes.astro-seek.com/vimshottari-dasha-vedic-astrology-online-calculator), [astro-seek Nakshatra](https://horoscopes.astro-seek.com/nakshatra-vedic-astrology-online-calculator)

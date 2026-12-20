// English & Adventures 2 · cau-hinh.js
// Phần riêng của Season 2: tên, phiên bản, khóa lưu, logo, ghi công, các trang của lưới chọn chương.
// Nạp TRƯỚC core.js. Engine (đã áp đoạn ghi đè trong tools/ghi-de.json) đọc CTP.CAU_HINH; thiếu mục nào thì dùng giá trị Season 1.
// Tệp này nằm trong danh sách "rieng" của tools/ghi-de.json nên lệnh đồng bộ engine không bao giờ chép đè.
// Cú pháp chạy được trên Chrome 83 như mọi tệp engine (xem CONTRACT.md của Season 1).
"use strict";
var CTP = window.CTP = window.CTP || {};

CTP.CAU_HINH = {
  ten: "English & Adventures 2: The Dream's going on",   // tên hiển thị, giữ đúng từng chữ
  ten_ngan: "English & Adventures 2",
  // Phụ đề dưới logo theo ngôn ngữ menu; chuỗi rỗng thì không hiện (tên tiếng Anh đã nằm trong logo)
  phu_de: { vi: "Giấc Mơ Vẫn Tiếp Diễn", en: "" },
  ghi_cong: "For B&B",                                    // dòng ghi công cuối màn chính
  phien_ban: "0.2.19",
  // Tiền tố khóa localStorage. Season 1 dùng "ctp."; Season 2 dùng "ctp2." nên hai game không đọc bản lưu của nhau,
  // kể cả khi chạy cùng origin (cùng trình duyệt, cùng máy chủ). Không đổi chuỗi này sau khi phát hành, kẻo mất bản lưu.
  khoa_luu: "ctp2.",
  // 10/12: thoại thu sẵn tiếng Anh (edge-tts, _lam-viec/am-thanh/cong-cu/giong-en.py) là Opus trong .ogg; từ vựng vẫn mp3
  duoi_thoai: "ogg",
  // Mã nhân vật chính, xếp theo ưu tiên: ảnh người dẫn ở Túi đồ, nhân vật giơ sách khi đọc phép (Season 1: bong, bich, han)
  nv_chinh: ["lethe", "bong", "bich"],
  // Lời riêng cho trang hướng dẫn (bt = mã trang trong TRANG_HD của manhinh.js). Season 2 không có nến: chỗ tối sáng lên nhờ việc trong truyện.
  huong_dan: {
    sang: { vi: "Chùm sáng nhiều màu và đồ vật trong tranh có thể giấu mảnh chữ. Chạm vào để khám phá. Chỗ nào còn tối thì tìm cách thắp sáng lên.",
            en: "Colourful sparkles and things in the picture can hide letters. Tap to explore. If a place is dark, find a way to light it up." }
  },
  // Trang của lưới chọn chương: mỗi trang liệt kê số chương ("so" trong dữ liệu). Ô chưa có dữ liệu hiện khóa "đang viết".
  phan: [
    { id: 1, ten: { vi: "Hệ Mặt Trời · Các hành tinh đá", en: "The Solar System · Rocky planets" }, so: [1, 2, 3, 4] },
    { id: 2, ten: { vi: "Hệ Mặt Trời · Các hành tinh khổng lồ", en: "The Solar System · Giant planets" }, so: [5, 6, 7, 8] },
    { id: 3, ten: { vi: "Rìa Hệ Mặt Trời và đường về", en: "The edge of the Solar System and the way home" }, so: [9, 10] }
  ],
  // Logo: biểu tượng vẽ (img/ui/logo-s2.png, nền trong, không chữ: sao giấy, sao chổi, hành tinh, sổ phép mở)
  // + phần chữ dựng bằng HTML/CSS (css/season2.css) để chữ luôn đúng chính tả.
  // Chữ trong logo ghép lại đúng nguyên văn tên game (không dùng text-transform), dòng trên to, dòng dưới vàng.
  // logo: phần tử .logo của màn chính; U: CTP.ui (U.tt chọn chữ theo ngôn ngữ menu).
  veLogo: function (logo, U) {
    var el = CTP.el, esc = CTP.esc;
    logo.className += " logo-s2";
    logo.setAttribute("aria-label", CTP.CAU_HINH.ten);
    var bt = el("img", "s2-bieu-tuong");
    bt.alt = ""; bt.setAttribute("aria-hidden", "true");
    bt.onerror = function () { bt.style.display = "none"; };   // thiếu ảnh thì chỉ còn phần chữ
    bt.src = "img/ui/logo-s2.png";
    logo.appendChild(bt);
    var tren = el("div", "s2-tren", esc("English & Adventures ") + '<span class="s2-so">2</span>:');
    logo.appendChild(tren);
    logo.appendChild(el("div", "s2-duoi", " " + esc("The Dream's going on")));
    var pd = U.tt(CTP.CAU_HINH.phu_de.vi, CTP.CAU_HINH.phu_de.en);
    if (pd) logo.appendChild(el("span", "chu-logo3", esc(pd)));
  }
};

// Ảnh riêng của Season 2 (duyệt 6/12): vật phẩm mới và phép mới, vẽ theo bối cảnh vũ trụ, 256 px nền trong.
// Từ Điển, Sổ Phép, đèn lồng, còi và tám phép cũ KHÔNG có ở đây: giữ hình Season 1.
// Thêm vật phẩm: đặt ảnh www/img/s2-vat/<MA>.webp (tools/gan-hinh-ui.py) rồi thêm mã vào danh sách.
(function (C) {
  function bang(thu, ds) { var o = {}; ds.join(" ").split(/\s+/).forEach(function (m) { o[m] = "img/" + thu + "/" + m + ".webp"; }); return o; }
  C.hinh_vat = bang("s2-vat", [
    "C1_LETTERS C1_SUN_FILTER C1_DIPPER_LETTER FEATHER_HERMES WATCH_BACK C2_SONG_SHEET",
    "C2_FOAM_SHELL C2_PUMICE_CHIP C3_BANYAN_LEAF C3_PAPER_STRIPS PAPER_STAR HOGUOM_TALE",
    "C3_FIRST_STAR C4_PARACHUTE_SILK C4_GREY_GRAIN C4_RUST_STONE C4_RUBY_PHOTO COMPASS_RED",
    "C5_PATROL_PIN C5_SULFUR_CRYSTAL C5_SPINNING_TOP LENS_GALILEO C6_TITAN_DROP C6_GOGGLES",
    "C6_LAP_COUNTER RING_SONG C7_TILT_HAT C7_HERSCHEL_PAGE C7_SUNRISE_SONG DIAMOND_TEAR",
    "C8_SIGMA_PENCIL C8_EAGLE_BADGE C8_WHALE_SONG GOLD_RECORD HEART_ICE NAME_LETHE",
    "C9_FERRY_PEBBLE C9_KERBEROS_BELL C9_HOPE_SPROUT C10_NAME_STRIP C10_BLANKET"
  ]);
  C.hinh_phep = bang("s2-phep", ["GRAVITY ORBIT ROCKET STAR SIGNAL SHIELD MAGNET TIME MEMORY MILKY_WAY DREAM"]);
})(CTP.CAU_HINH);

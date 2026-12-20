// Journey of the Dreams · ui.js
// Tiện ích giao diện dùng chung: chữ theo bậc, lớp phủ, hộp thoại, thông báo, kéo thả, nút.
// Các màn ngoài trận nằm ở manhinh.js.
"use strict";
(function () {
  var U = CTP.ui = {};
  var el = CTP.el, esc = CTP.esc;

  // ---------- Bậc ngôn ngữ ----------
  U.bac = function () {
    var b = CTP.hoSo().cai_dat.bac;
    if (b) return b;
    return (CTP.data && CTP.data.bac) || "de";
  };
  // ---------- 5/12: Ngôn ngữ, tách khỏi bậc khó ----------
  // cai_dat.ngon_ngu = { che_do: "toan_bo" | "ket_hop", toan_bo: "vi" | "en", menu: "vi" | "en", thoai: "song_ngu" | "en" | "vi" }
  // Toàn bộ: menu, hướng dẫn, thông báo và thoại cùng một thứ tiếng. Kết hợp: chọn riêng menu và thoại.
  // Hồ sơ cũ chưa có mục này thì suy từ cài đặt cũ (bậc Khó → tiếng Anh; nút 👁 ẩn tiếng Việt; nút Dịch ở bậc Khó).
  CTP.nn = function () {
    var cd = CTP.hoSo().cai_dat || {}, n = cd.ngon_ngu;
    if (n && n.che_do === "toan_bo") { var l = n.toan_bo === "en" ? "en" : "vi"; return { che_do: "toan_bo", menu: l, thoai: l }; }
    if (n) return { che_do: "ket_hop", menu: n.menu === "en" ? "en" : "vi", thoai: ["en", "vi"].indexOf(n.thoai) >= 0 ? n.thoai : "song_ngu" };
    var kho = (cd.bac || (CTP.data && CTP.data.bac)) === "kho";
    return { che_do: "ket_hop", menu: kho ? "en" : "vi", thoai: kho ? (cd.dich_kho ? "song_ngu" : "en") : (cd.an_vi ? "en" : "song_ngu") };
  };
  // Đặt ngôn ngữ (một phần): dat({ che_do, toan_bo, menu, thoai })
  CTP.datNn = function (moi) {
    var cd = CTP.hoSo().cai_dat, cu = CTP.nn(), n = cd.ngon_ngu || { che_do: cu.che_do, toan_bo: cu.menu, menu: cu.menu, thoai: cu.thoai };
    for (var k in moi) n[k] = moi[k];
    cd.ngon_ngu = n; CTP.luuHoSo();
    if (CTP.bus) CTP.bus.emit("ngon_ngu", CTP.nn());
  };
  // Có hiện chữ tiếng Việt phụ trợ (nghĩa của từ, câu đố, nghĩa vật phẩm) không: chỉ ẩn khi người chơi chọn tiếng Anh hết
  CTP.coViet = function () { var n = CTP.nn(); return !(n.menu === "en" && n.thoai === "en"); };
  // Chữ một mục giao diện {vi, en} theo ngôn ngữ menu (thiếu bản nào thì lấy bản còn lại)
  // 10/12 bản Trung: chữ giao diện tiếng Anh viết trong mã đổi sang tiếng Trung theo bảng CTP.UI_ZH (js/ui-zh.js);
  // câu tiếng Việt nhắc tới tiếng Anh, chữ cái thì đổi theo bảng CTP.UI_ZH_VI. Chữ của dữ liệu truyện đã là tiếng Trung nên không có trong bảng.
  // Bản Trung: câu tiếng Anh chưa có trong bảng (thường là câu ghép với số, tên vật) thì trả "" để lấy câu tiếng Việt, không hiện tiếng Anh.
  // Chữ của dữ liệu truyện bản Trung không có từ Latinh nên giữ nguyên.
  function ngoai(en) {
    if (!CTP.ZH || !en) return en;
    if (CTP.UI_ZH && CTP.UI_ZH[en] !== undefined) return CTP.UI_ZH[en];
    return /[A-Za-z]{3,}/.test(en) ? "" : en;
  }
  function viet(vi) { return CTP.ZH && vi && CTP.UI_ZH_VI && CTP.UI_ZH_VI[vi] !== undefined ? CTP.UI_ZH_VI[vi] : vi; }
  U.ngoai = ngoai; U.viet = viet;
  U.t = function (o) {
    if (o === undefined || o === null) return "";
    if (typeof o === "string") return o;
    if (CTP.nn().menu === "en") return ngoai(o.en) || viet(o.vi) || "";
    return viet(o.vi) || ngoai(o.en) || "";
  };
  // Chữ song ngữ ngắn viết gọn: U.tt("Tiếng Việt", "English")
  U.tt = function (vi, en) { return CTP.nn().menu === "en" ? (ngoai(en) || viet(vi)) : viet(vi); };
  // Hai dòng chữ của một đoạn truyện {vi, en} theo ngôn ngữ thoại: { c1: dòng chính, c2: dòng dịch (song ngữ) }
  // ngoai1: dòng chính là chữ ngoại ngữ (bản Trung vẽ kèm pinyin py1); pv1, pv2: pinyin của chữ Hán nằm trong dòng tiếng Việt
  U.chuThoai = function (o) {
    var th = CTP.nn().thoai, vi = (o && o.vi) || "", en = (o && o.en) || "", py = (o && o.py) || "", pv = (o && o.pv) || "";
    if (vi && en && vi.trim() === en.trim()) vi = "";
    if (th === "vi") return vi ? { c1: vi, c2: "", pv1: pv } : { c1: en, c2: "", ngoai1: true, py1: py };
    if (th === "en") return en ? { c1: en, c2: "", ngoai1: true, py1: py } : { c1: vi, c2: "", pv1: pv };
    return en ? { c1: en, c2: vi, ngoai1: true, py1: py, pv2: pv } : { c1: vi, c2: "", pv1: pv };
  };
  // Nhãn nút đổi nhanh ngôn ngữ thoại
  U.nhanThoai = function (th) { return (CTP.ZH ? { song_ngu: "中·VI", en: "中", vi: "VI" } : { song_ngu: "EN·VI", en: "EN", vi: "VI" })[th]; };

  // ---------- 10/12 bản Trung: chữ Hán kèm pinyin ----------
  // Thanh điệu của một âm tiết pinyin có dấu: 1–4, 5 là thanh nhẹ
  function thanh(a) {
    if (/[āēīōūǖĀĒĪŌŪǕ]/.test(a)) return 1;
    if (/[áéíóúǘÁÉÍÓÚǗ]/.test(a)) return 2;
    if (/[ǎěǐǒǔǚǍĚǏǑǓǙ]/.test(a)) return 3;
    if (/[àèìòùǜÀÈÌÒÙǛ]/.test(a)) return 4;
    return 5;
  }
  U.thanh = thanh;
  U.hienPy = function () { return CTP.hoSo().cai_dat.pinyin !== false; };
  function tachAm(py) { var a = String(py || "").replace(/^\s+|\s+$/g, ""); return a ? a.split(/\s+/) : []; }
  // zh: chuỗi có chữ Hán; py: các âm tiết theo thứ tự chữ Hán. opts: { mau: tô màu theo thanh, cls, luon: hiện pinyin kể cả khi đã tắt }
  // Ký tự không phải chữ Hán (dấu câu, số, chữ Latinh) để nguyên. Thiếu âm tiết thì phần còn lại không có pinyin.
  U.han = function (zh, py, opts) {
    opts = opts || {};
    zh = String(zh === undefined || zh === null ? "" : zh);
    var am = tachAm(py), out = "", k = 0, i, c;
    // Luôn dựng pinyin khi có; tắt pinyin trong Tùy chọn thì ẩn bằng lớp an-py trên body (đổi ngay, không phải dựng lại màn)
    var hien = am.length > 0;
    for (i = 0; i < zh.length; i++) {
      c = zh.charAt(i);
      if (hien && /[\u3400-\u9fff]/.test(c) && k < am.length) {
        var a = am[k++];
        out += "<ruby>" + esc(c) + "<rt" + (opts.mau ? ' class="th' + thanh(a) + '"' : "") + ">" + esc(a) + "</rt></ruby>";
      } else out += esc(c);
    }
    return '<span class="zh' + (opts.cls ? " " + opts.cls : "") + (hien ? " co-py" : "") + (opts.luon ? " luon-py" : "") + '">' + out + "</span>";
  };
  // Bảng pinyin tra nhanh của truyện đang chơi (từ, vật phẩm, phép thuật): chữ Hán → pinyin, dựng một lần cho mỗi dữ liệu
  var bangPy = null, bangCua = null;
  function traPy(run) {
    var d = (CTP.choi && CTP.choi.data && CTP.choi.data()) || CTP.data;
    if (!d) return "";
    if (bangCua !== d) {
      bangCua = d; bangPy = {};
      ["tu", "vat_pham", "phep"].forEach(function (k) { var o = d[k] || {}; for (var m in o) if (o[m] && o[m].en && o[m].py) bangPy[o[m].en] = o[m].py; });
    }
    return bangPy[run] || "";
  }
  U.traPy = traPy;
  // Đổi vòng chế độ thoại: song ngữ → chỉ tiếng Anh → chỉ tiếng Việt (nút nhanh trong khung thoại)
  U.vongThoai = function () {
    var n = CTP.nn(), sau = { song_ngu: "en", en: "vi", vi: "song_ngu" }[n.thoai];
    if (n.che_do === "toan_bo") CTP.datNn({ che_do: "ket_hop", menu: n.menu, thoai: sau });
    else CTP.datNn({ thoai: sau });
    return sau;
  };
  // 3/12: tên đoạn kết chỉ giữ tên riêng, bỏ phần loại kết: "Kết Ấm Áp – Bữa Tiệc Ngoài Sân" → "Bữa Tiệc Ngoài Sân",
  // "Kết Chiếc Ô Hai Màu" → "Chiếc Ô Hai Màu", "Hết Chương 3 · À Ơi Dưới Hồ" → "À Ơi Dưới Hồ" (cả bản tiếng Anh)
  U.tenKet = function (k) {
    var t = String(U.t(k && k.ten) || "");
    var b = t.replace(/^(Kết|Hết)\s[^–·\-]*?\s[–·-]\s+/, "")
      .replace(/^(Happy Ending|Warm Ending|Secret Ending|See You Next Time|End of Prologue|End of Chapter \d+)\s[–·-]\s+/i, "")
      .replace(/^Kết\s+/, "");
    return b || t;
  };

  // Tô sáng từ tiếng Anh IN HOA trong câu (chạm để nghe)
  // Bản Trung: chữ Hán trong câu tiếng Việt cũng tô màu, chạm để nghe, kèm pinyin
  // (py: các âm tiết theo thứ tự chữ Hán trong câu; không có thì tra bảng từ của truyện).
  function toLatinh(t) { return esc(t).replace(/\b([A-Z][A-Z\-]{1,})\b/g, function (m) { return '<span class="tu-en" data-doc="' + m + '">' + m + "</span>"; }); }
  U.toTu = function (s, py) {
    var html;
    if (CTP.ZH && CTP.laHan(s)) {
      var am = tachAm(py), k = 0;
      html = String(s).split(/([\u3400-\u9fff]+)/).map(function (p, i) {
        if (i % 2 === 0) return toLatinh(p);
        var py1 = am.length ? am.slice(k, k + p.length).join(" ") : traPy(p);
        k += p.length;
        return '<span class="tu-en tu-zh" data-doc="' + esc(p) + '">' + U.han(p, py1) + "</span>";
      }).join("");
    } else html = toLatinh(s);
    return CTP.htmlEmoji ? CTP.htmlEmoji(html) : html;
  };
  // Dòng chữ ngoại ngữ: bản Trung vẽ chữ Hán kèm pinyin; bản Anh như U.toTu
  U.ngoaiNgu = function (s, py, opts) { return CTP.ZH && CTP.laHan(s) ? U.han(s, py, opts) : U.toTu(s); };
  // Các ký hiệu trong lời gợi ý cũng minh họa đúng dấu tương tác đang dùng trong cảnh.
  U.toGoiY = function (s) {
    return String(s === undefined || s === null ? "" : s).split(/(✦|✧|✨\ufe0f?|⭐\ufe0f?|🌟|💫)/).map(function (p) { return CTP.laDauSang(p) ? CTP.hinhGoiY(p) : U.toTu(p); }).join("");
  };

  // ---------- Lớp phủ ----------
  var lop = null, ngan = [];
  U.lop = function () { if (!lop) lop = document.getElementById("lop"); return lop; };
  // mở lớp phủ; trả về hàm đóng. opts: { dong: fn khi bấm nút quay lại (Android), trong: true (không tối nền) }
  U.phu = function (noiDung, opts) {
    opts = opts || {};
    if (CTP.choi && CTP.choi.tatSoi) CTP.choi.tatSoi();     // mở bảng mới thì tắt đèn soi hướng dẫn
    var p = el("div", "phu" + (opts.trong ? " trong" : ""));
    p.appendChild(noiDung);
    U.lop().appendChild(p);
    var muc = { p: p, dong: null, opts: opts };
    muc.dong = function () {
      if (p.parentNode) p.parentNode.removeChild(p);
      var i = ngan.indexOf(muc); if (i >= 0) ngan.splice(i, 1);
      if (opts.sau) opts.sau();
    };
    ngan.push(muc);
    if (opts.bamNgoai) p.addEventListener("click", function (e) { if (e.target === p) muc.dong(); });
    return muc.dong;
  };
  U.coPhu = function () { return ngan.length > 0; };
  U.dongTren = function () {
    var m = ngan[ngan.length - 1];
    if (!m) return false;
    if (m.opts.khongDong) return true;
    if (m.opts.dong) m.opts.dong(); else m.dong();
    return true;
  };
  U.dongHet = function () { while (ngan.length) ngan[ngan.length - 1].dong(); };

  // Hộp thoại có nút. nut: [{ chu, kieu, fn }]
  U.hop = function (tieuDe, noiHtml, nut, opts) {
    var h = el("div", "hop");
    if (tieuDe) h.appendChild(el("h3", "", esc(tieuDe)));
    if (noiHtml) { var n = el("div", "", noiHtml); h.appendChild(n); }
    var dn = el("div", "dong-nut"), dong;
    (nut || [{ chu: U.tt("Đóng", "Close") }]).forEach(function (b) {
      var x = el("button", "nut " + (b.kieu || ""), esc(b.chu));
      x.onclick = function () { CTP.audio.sfx("nut"); dong(); if (b.fn) b.fn(); };
      dn.appendChild(x);
    });
    h.appendChild(dn);
    dong = U.phu(h, opts || { bamNgoai: !nut });
    return { hop: h, dong: dong };
  };

  // ---------- Thông báo ngắn ----------
  var toastEl = null, toastHen = null;
  U.bao = function (text, ms) {
    if (!toastEl) { toastEl = el("div", "toast"); document.getElementById("app").appendChild(toastEl); }
    toastEl.innerHTML = U.toGoiY(typeof text === "string" ? text : U.t(text));
    toastEl.style.opacity = "1"; toastEl.style.display = "block"; toastEl.style.top = "";   // 11/12: về chỗ cũ (Gợi ý có thể đã dời đi)
    clearTimeout(toastHen);
    toastHen = setTimeout(function () { toastEl.style.opacity = "0"; }, ms || 2600);
  };

  // Tắt ngay thông báo đang hiện (mở Từ Điển thì lời nhắc "Mở Từ Điển để ghép" không còn cần, khỏi đè lên sổ: 10/12)
  U.tatBao = function () { if (toastEl) { clearTimeout(toastHen); toastEl.style.opacity = "0"; } };

  // ---------- Kéo thả bằng pointer ----------
  // opts: { ghost: html, du_lieu, khiTha(dichEl, du_lieu, x, y), khiCham(), nguong }
  // Đích thả: phần tử có thuộc tính data-tha="..." (tìm ngược lên cha)
  U.keo = function (nguon, opts) {
    // Trong khay cuộn ngang, WebView sẽ pointercancel nếu hiểu cú kéo đồ là thao tác cuộn.
    nguon.style.touchAction = "none";
    nguon.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      var x0 = e.clientX, y0 = e.clientY, ghost = null, dangKeo = false, id = e.pointerId;
      // nghe trên window (không phải trên nguồn) vì nguồn có thể bị vẽ lại giữa lúc kéo
      function di(ev) {
        if (ev.pointerId !== id) return;
        var dx = ev.clientX - x0, dy = ev.clientY - y0;
        if (!dangKeo && dx * dx + dy * dy > (opts.nguong || 12) * (opts.nguong || 12)) {
          dangKeo = true;
          ghost = el("div", "ghost emoji", opts.ghost || nguon.innerHTML);
          document.body.appendChild(ghost);
          document.body.classList.add("dang-keo");
          if (opts.batDau) opts.batDau();
        }
        if (ghost) { ghost.style.left = ev.clientX + "px"; ghost.style.top = ev.clientY + "px"; }
      }
      function tha(ev) {
        if (ev.pointerId !== id) return;
        window.removeEventListener("pointermove", di);
        window.removeEventListener("pointerup", tha);
        window.removeEventListener("pointercancel", tha);
        document.body.classList.remove("dang-keo");
        if (ghost) { ghost.parentNode.removeChild(ghost); ghost = null; }
        if (!dangKeo) { if (ev.type === "pointerup" && opts.khiCham) opts.khiCham(); return; }
        if (ev.type !== "pointerup") return;
        var d = document.elementFromPoint(ev.clientX, ev.clientY);
        while (d && d !== document.body && !(d.getAttribute && d.getAttribute("data-tha"))) d = d.parentNode;
        if (opts.khiTha) opts.khiTha(d && d.getAttribute ? d : null, opts.du_lieu, ev.clientX, ev.clientY);
      }
      window.addEventListener("pointermove", di);
      window.addEventListener("pointerup", tha);
      window.addEventListener("pointercancel", tha);
    });
  };

  // Gắn sự kiện chạm (click) có tiếng
  U.nut = function (chu, kieu, fn) {
    var b = el("button", "nut " + (kieu || ""), chu);
    b.onclick = function () { CTP.audio.sfx("nut"); fn(); };
    return b;
  };

  // Các màn ngoài trận (mở đầu, sảnh, chọn truyện, túi đồ, bộ sưu tập, sổ kết cục, tùy chọn, hướng dẫn): manhinh.js
})();

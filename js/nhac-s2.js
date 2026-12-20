// English & Adventures 2 · nhac-s2.js
// Nhạc nền và hiệu ứng tổng hợp riêng của Season 2 (Web Audio, không dùng tệp nào). Nạp SAU audio.js.
// Tệp này nằm trong "rieng" của tools/ghi-de.json nên lệnh đồng bộ engine không chép đè. Season 1 không nạp tệp này.
// Engine (audio.js) gọi chủ đề qua CTP.audio.dangKy: mỗi chủ đề có hàm buoc(api, o, t, nhip) soạn từng nửa phách.
// Chủ đề: s2-giac-mo (màn chính), mười chủ đề theo chương (hành tinh), s2-ho-guom (hậu kết). Xem DINH-DANG-KICH-BAN.md mục 2.1.
// Có tệp thật trong www/am-thanh/ds.json (cùng tên chủ đề, hiệu ứng) thì engine phát tệp thay cho bản tổng hợp.
// Cú pháp chạy được trên Chrome 83 (xem CONTRACT.md của Season 1).
"use strict";
(function () {
  if (!window.CTP || !CTP.audio || !CTP.audio.dangKy) return;

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // ---------- Nhạc cụ ----------
  // Một giọng: kieu sóng, to (âm lượng), len (thời gian lên tiếng), dai (độ dài), loc (lọc thấp, Hz),
  // rung (độ rung so với tần số, ví dụ 0.006), rungTre (rung bắt đầu sau bao lâu), tu (tần số bắt đầu, để luyến), tuDai
  function giong(api, bus, t, f, o) {
    var ctx = api.ctx();
    if (!ctx || !bus) return;
    o = o || {};
    var osc = ctx.createOscillator(), g = ctx.createGain(), dai = o.dai || 1, to = o.to || 0.06, len = o.len || 0.02;
    osc.type = o.kieu || "sine";
    if (o.tu) { osc.frequency.setValueAtTime(o.tu, t); osc.frequency.exponentialRampToValueAtTime(f, t + (o.tuDai || 0.12)); }
    else osc.frequency.setValueAtTime(f, t);
    if (o.rung) {
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = o.rungTanSo || 5.2;
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(f * o.rung, t + (o.rungTre || 0.3));
      lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(t); lfo.stop(t + dai + 0.1);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(to, t + len);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dai, len + 0.05));
    if (o.loc) { var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = o.loc; osc.connect(lp); lp.connect(g); }
    else osc.connect(g);
    g.connect(bus);
    osc.start(t); osc.stop(t + Math.max(dai, len + 0.05) + 0.05);
  }
  // Chuông: âm gốc và một họa âm lệch (tiếng kim loại, thủy tinh); hs: hệ số họa âm (2.76 chuông, 4.0 thủy tinh)
  function chuong(api, bus, t, m, to, dai, hs) {
    var f = mtof(m);
    giong(api, bus, t, f, { to: to || 0.05, len: 0.005, dai: dai || 1.6 });
    giong(api, bus, t, f * (hs || 2.76), { to: (to || 0.05) * 0.3, len: 0.005, dai: (dai || 1.6) * 0.35 });
  }
  // Gảy dây: tam giác qua lọc thấp, tắt nhanh
  function gay(api, bus, t, m, to, dai, loc) { giong(api, bus, t, mtof(m), { kieu: "triangle", to: to || 0.07, len: 0.006, dai: dai || 0.6, loc: loc || 1600 }); }
  // Nền êm: các nốt hợp âm lên chậm như mây
  function nen(api, bus, t, ms, dai, to, len) {
    for (var i = 0; i < ms.length; i++) giong(api, bus, t, mtof(ms[i]), { to: to || 0.035, len: len || Math.min(1.5, dai / 3), dai: dai, loc: 1100 });
  }
  // Trống mềm: sin trầm trượt xuống (nhịp tim, bước chân khổng lồ)
  function trong(api, bus, t, to, f) { giong(api, bus, t, f || 90, { to: to || 0.12, len: 0.005, dai: 0.35, tu: (f || 90) * 1.9, tuDai: 0.08 }); }
  // Tiếng tích nhẹ (bước chân người đưa thư, mõ tre)
  function tich(api, bus, t, to, f) { giong(api, bus, t, f || 2400, { kieu: "triangle", to: to || 0.03, len: 0.002, dai: 0.05 }); }

  // ---------- Khung bài nhạc ----------
  // Giai điệu viết bằng chuỗi: mỗi ô là một nửa phách; số = bậc trong thang (âm thì xuống quãng tám), "-" = ngân tiếp, "." = nghỉ
  function docGiai(s) {
    var ds = s.replace(/\|/g, " ").split(/\s+/).filter(function (x) { return x; }), out = [], cuoi = null;
    for (var i = 0; i < ds.length; i++) {
      if (ds[i] === "-") { if (cuoi) cuoi.dai++; out.push(null); continue; }
      if (ds[i] === ".") { cuoi = null; out.push(null); continue; }
      cuoi = { b: Number(ds[i]), dai: 1 };
      out.push(cuoi);
    }
    return out;
  }
  // Bậc thang → số nửa cung so với gốc
  function bac(thang, b) {
    var n = thang.length, q = Math.floor(b / n);
    return thang[((b % n) + n) % n] + 12 * q;
  }
  // cfg: bpm, goc (MIDI), thang, hop (mỗi ô nhịp một hợp âm, nửa cung so với gốc), o_nhip (số nửa phách mỗi ô nhịp),
  //      giai (chuỗi giai điệu, đúng o_nhip × số hợp âm ô), dem(c) (phần đệm mỗi nửa phách), hat(c, m, dai, to) (nhạc cụ giai điệu)
  // Bốn vòng xoay vòng: giai điệu · giai điệu kèm bè ba dưới · chỉ phần đệm · giai điệu lên quãng tám, nhỏ hơn
  function bai(cfg) {
    var giai = docGiai(cfg.giai), soO = cfg.o_nhip * cfg.hop.length;
    if (giai.length !== soO && window.console) console.warn("nhac-s2: giai điệu dài " + giai.length + " ô, cần " + soO);
    return {
      bpm: cfg.bpm, _cfg: cfg,
      buoc: function (api, o, t, nhip) {
        var bus = api.nhac(), vong = Math.floor(o / soO), i = o % soO;
        var c = { api: api, bus: bus, t: t, nhip: nhip, o: o, i: i, ob: i % cfg.o_nhip, vong: vong, goc: cfg.goc,
          hop: cfg.hop[Math.floor(i / cfg.o_nhip)], o_nhip: cfg.o_nhip, nua: nhip / 2 };
        cfg.dem(c);
        var n = giai[i], kieu = vong % 4;
        if (!n || kieu === 2) return;
        var dai = n.dai * nhip / 2 + nhip * 0.4;
        cfg.hat(c, cfg.goc + bac(cfg.thang, n.b) + (kieu === 3 ? 12 : 0), dai, kieu === 3 ? 0.65 : 1);
        if (kieu === 1) cfg.hat(c, cfg.goc + bac(cfg.thang, n.b - 2), dai, 0.4);
      }
    };
  }
  function ngau(c) { return c.api.ngauNhien(); }

  var THANG = {
    truong: [0, 2, 4, 5, 7, 9, 11], lydi: [0, 2, 4, 6, 7, 9, 11], dori: [0, 2, 3, 5, 7, 9, 10],
    ngu: [0, 2, 4, 7, 9],              // ngũ cung trưởng
    bac: [0, 2, 5, 7, 9]               // ngũ cung Việt Nam (hơi Bắc): hò – xự – xang – xê – cống
  };

  var CHU_DE = {
    // Màn chính "giấc mơ vũ trụ": Rê Lydi chậm, nền mây, chuông rải, sao lấp lánh
    "s2-giac-mo": bai({
      bpm: 66, goc: 62, thang: THANG.lydi, o_nhip: 16,
      hop: [[0, 4, 7, 11], [2, 6, 9, 14], [-3, 0, 4, 7], [5, 9, 12, 16]],
      giai: "4 - - - 5 - 6 - 7 - - - - - - - | 8 - - - 6 - - - 5 - - - - - - - | 4 - - - 2 - - - 1 - 2 - 4 - - - | 6 - - - - - 4 - 2 - - - - - - -",
      dem: function (c) {
        if (c.ob === 0) { nen(c.api, c.bus, c.t, c.hop.map(function (n) { return c.goc - 12 + n; }), c.nhip * 8.5, 0.03, 2); giong(c.api, c.bus, c.t, mtof(c.goc - 24 + c.hop[0]), { to: 0.07, len: 0.8, dai: c.nhip * 8 }); }
        if (c.ob % 2 === 0 && ngau(c) < 0.55) chuong(c.api, c.bus, c.t, c.goc + 12 + c.hop[Math.floor(ngau(c) * c.hop.length)], 0.022, 2.4);
        if (ngau(c) < 0.07) chuong(c.api, c.bus, c.t, c.goc + 31 + [0, 2, 4, 7][Math.floor(ngau(c) * 4)], 0.012, 1.2, 4.0);
      },
      hat: function (c, m, dai, to) { giong(c.api, c.bus, c.t, mtof(m), { to: 0.05 * to, len: 0.25, dai: dai + 0.8, rung: 0.004, rungTre: 0.5, loc: 2600 }); }
    }),

    // Ch.1 Sao Thủy: nhanh, nhịp đưa thư (bước chân lách cách, đệm "bùm-chát"), giai điệu nảy
    "s2-thuy": bai({
      bpm: 112, goc: 64, thang: THANG.truong, o_nhip: 16,
      hop: [[0, 4, 7], [5, 9, 12], [2, 5, 9], [7, 11, 14]],
      giai: "0 . 2 . 4 . 4 . 2 . 4 . 7 - - . | 5 . 4 . 5 . 7 . 8 - 7 . 5 - - . | 8 . 7 . 5 . 4 . 3 . 4 . 5 - - . | 4 . 6 . 8 . 6 . 4 - 3 - 1 - - .",
      dem: function (c) {
        if (c.ob % 4 === 0) gay(c.api, c.bus, c.t, c.goc - 24 + c.hop[c.ob % 8 === 0 ? 0 : 2], 0.1, 0.35, 700);
        if (c.ob % 4 === 2) for (var k = 0; k < c.hop.length; k++) gay(c.api, c.bus, c.t, c.goc - 12 + c.hop[k], 0.035, 0.18, 2200);
        tich(c.api, c.bus, c.t, c.ob % 2 === 0 ? 0.03 : 0.015, c.ob % 2 === 0 ? 2600 : 3400);
        if (c.i === 0 && c.vong % 2 === 1) { chuong(c.api, c.bus, c.t, c.goc + 24, 0.03, 0.8, 4.0); chuong(c.api, c.bus, c.t + 0.12, c.goc + 24, 0.03, 0.8, 4.0); }  // chuông xe thư
      },
      hat: function (c, m, dai, to) { giong(c.api, c.bus, c.t, mtof(m), { kieu: "triangle", to: 0.075 * to, len: 0.01, dai: Math.min(dai, 0.5), loc: 2800 }); }
    }),

    // Ch.2 Sao Kim: hát ru trên mây, nhịp ba chậm, Fa trưởng
    "s2-kim": bai({
      bpm: 60, goc: 65, thang: THANG.truong, o_nhip: 6,
      hop: [[0, 4, 7], [4, 7, 11], [5, 9, 12], [7, 11, 14], [0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]],
      giai: "4 - - 2 - 1 | 2 - - 4 - 2 | 3 - - 5 - 3 | 1 - - - - - | 4 - - 2 - 1 | 2 - - 4 - 5 | 3 - - 2 - 1 | 1 - - 0 - -",
      dem: function (c) {
        if (c.ob === 0) { giong(c.api, c.bus, c.t, mtof(c.goc - 24 + c.hop[0]), { to: 0.08, len: 0.3, dai: c.nhip * 3 }); nen(c.api, c.bus, c.t, [c.goc - 12 + c.hop[1], c.goc - 12 + c.hop[2]], c.nhip * 3.4, 0.025, 1.2); }
        if (c.ob === 2 || c.ob === 4) for (var k = 1; k < c.hop.length; k++) giong(c.api, c.bus, c.t, mtof(c.goc + c.hop[k]), { to: 0.022, len: 0.08, dai: 0.9, loc: 1500 });
        if (c.i === 0) c.api.nhieu(c.t, c.nhip * 10, 0.012, 3500, 5200, c.bus);           // gió mây rất khẽ
      },
      hat: function (c, m, dai, to) { giong(c.api, c.bus, c.t, mtof(m), { to: 0.06 * to, len: 0.18, dai: dai + 0.5, rung: 0.005, rungTre: 0.45, loc: 2200 }); }
    }),

    // Ch.3 Trái Đất và Mặt Trăng: ấm, đàn gảy rải, tiếng sóng vỗ
    "s2-trai-dat": bai({
      bpm: 72, goc: 60, thang: THANG.truong, o_nhip: 16,
      hop: [[0, 4, 7, 14], [4, 7, 11, 14], [5, 9, 12, 16], [7, 11, 14, 16]],
      giai: ". . 4 - 5 - 4 - 2 - - - 1 - 0 - | 2 - - - 1 - 2 - 4 - - - - - . . | 5 - - - 4 - 5 - 7 - - - 6 - 5 - | 4 - - - - - - - . . . . . . . .",
      dem: function (c) {
        var thu = [0, 2, 1, 3, 2, 1, 3, 2];
        gay(c.api, c.bus, c.t, c.goc - 12 + c.hop[thu[c.ob % 8]] + (c.ob >= 8 && c.ob % 8 === 3 ? 12 : 0), 0.045, 0.9, 1400);
        if (c.ob === 0) giong(c.api, c.bus, c.t, mtof(c.goc - 24 + c.hop[0]), { kieu: "triangle", to: 0.09, len: 0.02, dai: c.nhip * 4, loc: 500 });
        if (c.ob === 8) giong(c.api, c.bus, c.t, mtof(c.goc - 24 + c.hop[2] - 12), { kieu: "triangle", to: 0.07, len: 0.02, dai: c.nhip * 3, loc: 500 });
        if (c.ob === 0) c.api.nhieu(c.t, c.nhip * 6.5, 0.05, 260, 760, c.bus);              // sóng dâng
        if (c.ob === 10) c.api.nhieu(c.t, c.nhip * 4, 0.025, 700, 300, c.bus);              // sóng rút
      },
      hat: function (c, m, dai, to) { giong(c.api, c.bus, c.t, mtof(m), { kieu: "sine", to: 0.065 * to, len: 0.06, dai: dai + 0.3, rung: 0.004, loc: 2400 }); }
    }),

    // Ch.4 Sao Hỏa: La Đô-ri, hơi tò mò, nhịp xe tự hành 3+3+2, gió bụi đỏ
    "s2-hoa": bai({
      bpm: 84, goc: 57, thang: THANG.dori, o_nhip: 16,
      hop: [[0, 3, 7], [5, 9, 12], [0, 3, 7], [-2, 2, 5]],
      giai: "4 - - 3 2 - 0 - 2 - 3 - 4 - - - | 5 - - 4 3 - 2 - 3 - - - 5 - - - | 7 - - 6 4 - 3 - 4 - - - 2 - - - | 1 - - - 3 - - - 1 - -1 - - - - -",
      dem: function (c) {
        var x = c.ob % 8;
        if (x === 0 || x === 3 || x === 6) gay(c.api, c.bus, c.t, c.goc - 12 + c.hop[0] + (x === 6 ? 7 : 0), 0.08, 0.4, 900);
        if (c.ob === 4 || c.ob === 12) for (var k = 0; k < c.hop.length; k++) giong(c.api, c.bus, c.t, mtof(c.goc + c.hop[k]), { kieu: "triangle", to: 0.02, len: 0.01, dai: 0.3, loc: 1800 });
        if (c.i === 0) c.api.nhieu(c.t, c.nhip * 12, 0.03, 700, 280, c.bus);               // gió bụi
        if (c.ob === 14 && ngau(c) < 0.4) { tich(c.api, c.bus, c.t, 0.02, 1800); tich(c.api, c.bus, c.t + 0.09, 0.02, 2200); }   // xe tự hành lách cách
      },
      hat: function (c, m, dai, to) { giong(c.api, c.bus, c.t, mtof(m), { kieu: "triangle", to: 0.07 * to, len: 0.03, dai: dai + 0.2, loc: 1900, rung: 0.003 }); }
    }),

    // Ch.5 Sao Mộc: rộng, chậm, kèn trầm, trống như nhịp thở người khổng lồ, bão xa
    "s2-moc": bai({
      bpm: 63, goc: 55, thang: THANG.truong, o_nhip: 16,
      hop: [[0, 4, 7], [4, 7, 11], [5, 9, 12], [7, 11, 14]],
      giai: "4 - - - - - 2 - 4 - 7 - - - - - | 6 - - - 4 - - - 2 - - - - - - - | 5 - - - 3 - 5 - 7 - - - 8 - - - | 6 - - - - - - - 4 - - - - - - -",
      dem: function (c) {
        if (c.ob === 0) { giong(c.api, c.bus, c.t, mtof(c.goc - 24 + c.hop[0]), { to: 0.12, len: 0.6, dai: c.nhip * 8 }); nen(c.api, c.bus, c.t, c.hop.map(function (n) { return c.goc + n; }), c.nhip * 8, 0.025, 1.8); }
        if (c.ob === 0 || c.ob === 8) trong(c.api, c.bus, c.t, 0.1, 62);
        if (c.ob === 6 || c.ob === 14) trong(c.api, c.bus, c.t, 0.05, 70);
        if (c.i === 0 && c.vong % 2 === 0) c.api.nhieu(c.t, c.nhip * 14, 0.035, 180, 420, c.bus);   // bão xa
      },
      hat: function (c, m, dai, to) { giong(c.api, c.bus, c.t, mtof(m), { kieu: "square", to: 0.04 * to, len: 0.12, dai: dai + 0.4, loc: 750, rung: 0.004, rungTre: 0.4 }); }
    }),

    // Ch.6 Sao Thổ: vành đai băng biết hát, chuông thủy tinh rải vòng tròn, trượt băng
    "s2-tho": bai({
      bpm: 96, goc: 67, thang: THANG.lydi, o_nhip: 16,
      hop: [[0, 4, 7, 11], [2, 6, 9, 14], [-3, 0, 4, 7], [5, 9, 12, 16]],
      giai: "7 - - - 6 - - - 4 - - - 6 - - - | 8 - - - 7 - 6 - 5 - - - - - - - | 4 - - - 5 - 4 - 2 - - - 0 - - - | 2 - - - - - 4 - 6 - - - - - - -",
      dem: function (c) {
        var vong = [0, 1, 2, 3, 2, 1], k = vong[c.ob % 6], len = c.ob % 12 >= 6 ? 12 : 0;
        chuong(c.api, c.bus, c.t, c.goc + c.hop[k % c.hop.length] + len, 0.02, 1.1, 4.0);
        if (c.ob === 0) { nen(c.api, c.bus, c.t, c.hop.map(function (n) { return c.goc - 12 + n; }), c.nhip * 8, 0.025, 1.4); giong(c.api, c.bus, c.t, mtof(c.goc - 24 + c.hop[0]), { to: 0.08, len: 0.3, dai: c.nhip * 7 }); }
        if (c.ob === 8 && ngau(c) < 0.35) giong(c.api, c.bus, c.t, mtof(c.goc + 19), { to: 0.015, len: 0.3, dai: 1.6, tu: mtof(c.goc + 12), tuDai: 1.2 });   // vệt trượt băng
      },
      hat: function (c, m, dai, to) { giong(c.api, c.bus, c.t, mtof(m), { to: 0.055 * to, len: 0.04, dai: dai + 0.6, rung: 0.005, loc: 3200 }); }
    }),

    // Ch.7 Sao Thiên Vương: hành tinh nằm nghiêng, nhịp 5 (3+2) chênh chao, ngũ cung trong
    "s2-thien-vuong": bai({
      bpm: 84, goc: 62, thang: THANG.ngu, o_nhip: 10,
      hop: [[0, 2, 7], [5, 9, 12], [-3, 0, 4, 7], [7, 12, 14]],
      giai: "3 - 2 - 1 0 - - 1 - | 3 - - 4 - 5 - - 4 - | 3 - 2 - 0 - - - 2 - | 1 - - - - 0 - - - -",
      dem: function (c) {
        if (c.ob === 0) giong(c.api, c.bus, c.t, mtof(c.goc - 24 + c.hop[0]), { to: 0.09, len: 0.2, dai: c.nhip * 3 });
        if (c.ob === 6) giong(c.api, c.bus, c.t, mtof(c.goc - 17 + c.hop[0]), { to: 0.07, len: 0.2, dai: c.nhip * 2 });
        if (c.ob === 2 || c.ob === 4 || c.ob === 8) {                 // bập bênh: nốt thấp, nốt cao lệch nhau
          var cao = c.ob === 4;
          chuong(c.api, c.bus, c.t, c.goc + (cao ? 12 : 0) + c.hop[cao ? c.hop.length - 1 : 1], 0.022, 1.3, 3.2);
        }
        if (c.i === 0) nen(c.api, c.bus, c.t, [c.goc + 7, c.goc + 14], c.nhip * 18, 0.018, 3);
      },
      hat: function (c, m, dai, to) { giong(c.api, c.bus, c.t, mtof(m), { to: 0.06 * to, len: 0.05, dai: dai + 0.4, tu: mtof(m - 0.6), tuDai: 0.15, loc: 2600 }); }
    }),

    // Ch.8 Sao Hải Vương: xanh thẳm, gió nhanh nhất ở xa, cá voi gió gọi nhau (luyến dài)
    "s2-hai-vuong": bai({
      bpm: 56, goc: 62, thang: THANG.dori, o_nhip: 16,
      hop: [[0, 3, 7, 14], [-2, 2, 5], [-4, 0, 3, 7], [7, 10, 14]],
      giai: "4 - - - - - - - 3 - 2 - - - - - | 1 - - - - - - - 2 - - - - - - - | 3 - - - 2 - 0 - - - - - - - - - | 1 - - - - - - - 4 - - - - - - -",
      dem: function (c) {
        if (c.ob === 0) { nen(c.api, c.bus, c.t, c.hop.map(function (n) { return c.goc - 12 + n; }), c.nhip * 9, 0.03, 2.5); giong(c.api, c.bus, c.t, mtof(c.goc - 24 + c.hop[0]), { to: 0.1, len: 1, dai: c.nhip * 8 }); }
        if (c.ob === 0) c.api.nhieu(c.t, c.nhip * 7, 0.035, 220, 520, c.bus);                // gió sâu
        if (c.i === 24 && c.vong % 2 === 0)                                                  // cá voi gió
          giong(c.api, c.bus, c.t, mtof(c.goc + 7), { to: 0.03, len: 0.6, dai: c.nhip * 3, tu: mtof(c.goc + 14), tuDai: c.nhip * 1.6, rung: 0.008, rungTanSo: 3 });
        if (c.ob % 4 === 2 && ngau(c) < 0.3) chuong(c.api, c.bus, c.t, c.goc + 12 + c.hop[1], 0.012, 2.5, 4.0);
      },
      hat: function (c, m, dai, to) { giong(c.api, c.bus, c.t, mtof(m), { to: 0.05 * to, len: 0.4, dai: dai + 1, rung: 0.006, rungTre: 0.6, loc: 1800 }); }
    }),

    // Ch.9 Sao Diêm Vương: xa xăm, lạnh mà ấm lòng; hộp nhạc có tiếng vọng, mái chèo đò Charon
    "s2-diem-vuong": bai({
      bpm: 60, goc: 64, thang: THANG.ngu, o_nhip: 16,
      hop: [[0, 2, 7], [-3, 0, 4, 7], [5, 7, 12], [7, 12, 14]],
      giai: "5 - - 4 - - 3 - - - - - 1 - - - | 2 - - 3 - - 0 - - - - - - - - - | 1 - - 2 - - 3 - - 4 - - 3 - - - | 3 - - - - - 1 - - - - - - - - -",
      dem: function (c) {
        if (c.ob === 0) { giong(c.api, c.bus, c.t, mtof(c.goc - 24 + c.hop[0]), { to: 0.08, len: 1.2, dai: c.nhip * 8.5 }); nen(c.api, c.bus, c.t, [c.goc - 12 + c.hop[1], c.goc - 12 + c.hop[2]], c.nhip * 8, 0.022, 2.5); }
        if (c.ob === 0 || c.ob === 6 || c.ob === 12) {               // mái chèo khua nước
          c.api.nhieu(c.t, c.nhip * 1.4, 0.02, 500, 250, c.bus);
          giong(c.api, c.bus, c.t, mtof(c.goc - 12 + c.hop[0]), { kieu: "triangle", to: 0.03, len: 0.05, dai: 0.6, loc: 600 });
        }
      },
      hat: function (c, m, dai, to) {                                 // hộp nhạc và tiếng vọng nhỏ dần
        chuong(c.api, c.bus, c.t, m + 12, 0.04 * to, 1.8, 3.0);
        chuong(c.api, c.bus, c.t + c.nhip * 1.5, m + 12, 0.016 * to, 1.6, 3.0);
      }
    }),

    // Ch.10 Đường về, cầu sao Sông Ngân: Rê trưởng sáng dần, chuông rải đi lên như từng viên sao bắc cầu, nhịp tim về nhà
    "s2-song-ngan": bai({
      bpm: 80, goc: 62, thang: THANG.truong, o_nhip: 16,
      hop: [[0, 4, 7], [-1, 4, 7], [-3, 0, 4], [5, 9, 12]],
      giai: "2 - 3 - 4 - - - 4 - 7 - 6 - 4 - | 6 - - - 4 - - - 1 - 2 - 1 - - - | 5 - 4 - 2 - - - 4 - 5 - 7 - - - | 8 - - - 7 - - - 4 - - - - - - -",
      dem: function (c) {
        if (c.ob < 8) {                                               // cầu sao: rải lên hai quãng tám
          var k = c.ob % c.hop.length, q = Math.floor(c.ob / c.hop.length);
          chuong(c.api, c.bus, c.t, c.goc + c.hop[k] + 12 * q, 0.018 + c.ob * 0.002, 1.5, 4.0);
        }
        if (c.ob === 0) { nen(c.api, c.bus, c.t, c.hop.map(function (n) { return c.goc - 12 + n; }), c.nhip * 8, 0.028, 1.2); giong(c.api, c.bus, c.t, mtof(c.goc - 24 + (c.hop[0] < 0 ? c.hop[0] + 12 : c.hop[0])), { to: 0.1, len: 0.3, dai: c.nhip * 7.5 }); }
        if (c.ob === 0 || c.ob === 8) trong(c.api, c.bus, c.t, 0.06, 70);
        if (c.ob === 2 || c.ob === 10) trong(c.api, c.bus, c.t, 0.03, 70);
        if (ngau(c) < 0.06) chuong(c.api, c.bus, c.t, c.goc + 36 + [0, 4, 7][Math.floor(ngau(c) * 3)], 0.01, 1.0, 4.0);
      },
      hat: function (c, m, dai, to) { giong(c.api, c.bus, c.t, mtof(m), { kieu: "triangle", to: 0.07 * to, len: 0.04, dai: dai + 0.4, loc: 2600, rung: 0.004, rungTre: 0.35 }); }
    }),

    // Hậu kết Hồ Gươm: ngũ cung Việt Nam (Rê: Rê – Mi – Sol – La – Si), sáo trúc có rung hơi, đàn tranh rải có nhấn luyến, nền dây trầm
    "s2-ho-guom": bai({
      bpm: 64, goc: 62, thang: THANG.bac, o_nhip: 16,
      hop: [[0, 7], [5, 12], [0, 7], [7, 14]],
      giai: "3 - - - 4 - 3 - 2 - - - 1 - 2 - | 3 - - - - - - - 5 - 4 - 3 - - - | 4 - - - 5 - 6 - 5 - - - 4 - 3 - | 2 - - - 1 - - - 0 - - - - - - -",
      dem: function (c) {
        if (c.ob === 0) nen(c.api, c.bus, c.t, [c.goc - 24 + c.hop[0], c.goc - 12 + c.hop[1]], c.nhip * 8.5, 0.04, 1.5);
        if (c.ob % 2 === 0) {                                         // đàn tranh rải ngũ cung, nốt đầu ô nhịp có nhấn luyến lên
          var b = [0, 2, 3, 5, 3, 2, 1, 2][c.ob / 2];
          var m = c.goc - 12 + bac(THANG.bac, b) + c.hop[0], f = mtof(m);
          giong(c.api, c.bus, c.t, f, { kieu: "triangle", to: 0.045, len: 0.004, dai: 1.1, loc: 2400, tu: c.ob === 0 ? f * 0.944 : 0, tuDai: 0.14 });
        }
        if (c.i === 0) tich(c.api, c.bus, c.t, 0.025, 1100);          // mõ tre khẽ đầu câu
      },
      hat: function (c, m, dai, to) {                                 // sáo trúc: sin có tiếng hơi và rung chậm
        giong(c.api, c.bus, c.t, mtof(m + 12), { to: 0.05 * to, len: 0.09, dai: dai + 0.35, rung: 0.009, rungTre: 0.35, rungTanSo: 5, loc: 3000 });
        c.api.nhieu(c.t, 0.25, 0.008 * to, 2500, 4000, c.bus);
      }
    })
  };

  // ---------- Hiệu ứng Season 2 ----------
  // Gọi từ dữ liệu bằng {"am": "<tên>"}; engine tự dùng: nhat (nhặt mảnh chữ), phep_sang (trang phép sáng), phep_<MÃ PHÉP> (dùng phép)
  var SFX = {
    // Tiếng bíp robot Voy: ba tiếng vuông ngắn, một tiếng trượt lên kiểu "Data saved!"
    voy: function (t, api) {
      var b = api.sfx();
      [1320, 1760, 990].forEach(function (f, i) { giong(api, b, t + i * 0.09, f, { kieu: "square", to: 0.05, len: 0.004, dai: 0.07, loc: 3500 }); });
      giong(api, b, t + 0.3, 1400, { kieu: "square", to: 0.04, len: 0.01, dai: 0.22, loc: 3000, tu: 700, tuDai: 0.18 });
    },
    // Sao chổi lướt: tiếng gió cao trượt xuống, chuỗi chuông rơi
    sao_choi: function (t, api) {
      var b = api.sfx();
      api.nhieu(t, 1.3, 0.16, 6000, 900, b);
      [96, 91, 88, 84, 79].forEach(function (m, i) { chuong(api, b, t + 0.08 + i * 0.11, m, 0.05, 0.7, 4.0); });
    },
    // Tên lửa: ầm trầm lên dần, tiếng sin vút lên
    ten_lua: function (t, api) {
      var b = api.sfx();
      api.nhieu(t, 1.6, 0.25, 160, 1400, b);
      giong(api, b, t + 0.2, 1200, { kieu: "sawtooth", to: 0.035, len: 0.3, dai: 1.3, loc: 1800, tu: 160, tuDai: 1.1 });
      giong(api, b, t, 60, { to: 0.15, len: 0.05, dai: 1.0, tu: 110, tuDai: 0.6 });
    },
    // Khiên khí quyển: hợp âm phồng lên, viền sáng ngân
    khien: function (t, api) {
      var b = api.sfx();
      [60, 67, 72, 76].forEach(function (m, i) { giong(api, b, t + i * 0.03, mtof(m), { to: 0.05, len: 0.25, dai: 1.1, rung: 0.012, rungTanSo: 7, rungTre: 0.2 }); });
      api.nhieu(t, 0.5, 0.08, 700, 3200, b);
      chuong(api, b, t + 0.3, 88, 0.05, 1.2, 4.0);
    },
    // Cầu sao hiện ra: tám viên sao bắc nối nhau (chuông đi lên ngũ cung), rồi một hợp âm sáng
    cau_sao: function (t, api) {
      var b = api.sfx();
      [67, 69, 71, 74, 76, 79, 81, 83].forEach(function (m, i) { chuong(api, b, t + i * 0.1, m, 0.055, 1.1, 4.0); });
      [79, 83, 86, 91].forEach(function (m) { giong(api, b, t + 0.85, mtof(m), { to: 0.04, len: 0.08, dai: 1.6 }); });
    },
    // Nhặt mảnh chữ (thay tiếng Season 1): hai tiếng lấp lánh như bắt được một ngôi sao nhỏ
    nhat: function (t, api) {
      var b = api.sfx();
      chuong(api, b, t, 86, 0.09, 0.5, 4.0);
      chuong(api, b, t + 0.07, 93, 0.08, 0.6, 4.0);
      api.nhieu(t, 0.18, 0.04, 5000, 8000, b);
    },
    // Trang phép sáng: lướt lên lấp lánh rồi hợp âm Lydi
    phep_sang: function (t, api) {
      var b = api.sfx();
      for (var i = 0; i < 9; i++) chuong(api, b, t + i * 0.045, 74 + [0, 2, 4, 6, 7, 9, 11, 12, 14][i], 0.045, 0.6, 4.0);
      [74, 78, 81, 85].forEach(function (m) { giong(api, b, t + 0.42, mtof(m), { to: 0.045, len: 0.06, dai: 1.4, rung: 0.004 }); });
    }
  };
  // Phép riêng của Season 2 có tiếng riêng khi dùng; phép khác giữ tiếng "phep" chung
  SFX.phep_ROCKET = SFX.ten_lua;
  SFX.phep_SHIELD = SFX.khien;
  SFX.phep_MILKY_WAY = SFX.cau_sao;
  SFX.phep_STAR = function (t, api) { SFX.cau_sao(t, api); };

  // 10/12: biến tấu theo kiểu cảnh (data/am-canh.json, engine choi.js amThanhCanh): "<chủ đề>-nhanh" dồn dập, "-bi-an" bí ẩn, "-em" êm.
  // Cùng giai điệu, hợp âm, tiếng đàn của chương; chỉ đổi nhịp, độ dày đệm; "bi-an" chuyển sang giọng thứ cùng tên (nốt và hợp âm cùng đổi
  // nên không lệch nhau). Không đụng các chủ đề gốc ở trên.
  var THU = { 4: 3, 9: 8, 11: 10 };
  function thu(n) { var p = ((n % 12) + 12) % 12; return n - p + (THU[p] !== undefined ? THU[p] : p); }
  function bienTau(cfg, kieu) {
    var c = {}, k;
    for (k in cfg) c[k] = cfg[k];
    if (kieu === "nhanh") {
      c.bpm = Math.min(132, Math.round(cfg.bpm * 1.2));
      c.dem = function (x) { cfg.dem(x); if (x.ob % 2 === 0) tich(x.api, x.bus, x.t, x.ob % 4 === 0 ? 0.03 : 0.018, 3000); if (x.ob % 8 === 0) trong(x.api, x.bus, x.t, 0.07, 80); };
    } else if (kieu === "em") {
      c.bpm = Math.round(cfg.bpm * 0.82);
      c.dem = function (x) { if (x.ob % 2 === 0) cfg.dem(x); };
      c.hat = function (x, m, dai, to) { cfg.hat(x, m, dai * 1.2, to * 0.85); };
    } else {
      c.bpm = Math.round(cfg.bpm * 0.86);
      c.thang = cfg.thang.map(thu);
      c.hop = cfg.hop.map(function (h) { return h.map(thu); });
      c.dem = function (x) { cfg.dem(x); if (x.i === 0) x.api.nhieu(x.t, x.nhip * 16, 0.025, 520, 220, x.bus); };
      c.hat = function (x, m, dai, to) { cfg.hat(x, m, dai, to * 0.85); };
    }
    return c;
  }
  var DO_TO_S2 = {"s2-diem-vuong": 12.02, "s2-giac-mo": 6.53, "s2-hai-vuong": 8.32, "s2-ho-guom": 8.13, "s2-hoa": 10.35, "s2-kim": 5.96, "s2-moc": 9.02, "s2-song-ngan": 7.33, "s2-thien-vuong": 7.33, "s2-tho": 6.68, "s2-thuy": 11.35, "s2-trai-dat": 7.94};
  Object.keys(CHU_DE).forEach(function (k) {
    if (!CHU_DE[k]._cfg) return;
    ["nhanh", "bi-an", "em"].forEach(function (kieu) { CHU_DE[k + "-" + kieu] = bai(bienTau(CHU_DE[k]._cfg, kieu)); if (DO_TO_S2[k]) DO_TO_S2[k + "-" + kieu] = DO_TO_S2[k]; });
  });

  CTP.audio.dangKy({
    chu_de: CHU_DE,
    sfx: SFX,
    // Season 2 không phát nhạc Season 1: màn chính và màn kết dùng "giấc mơ vũ trụ" (chương 10 đặt nhac_ket s2-ho-guom)
    thay: { menu: "s2-giac-mo", ket: "s2-giac-mo" },
    // 9/12: hệ số độ to từng chủ đề, đo bằng ffmpeg cho nghe ngang nhạc Season 1 trên loa điện thoại (audio.js, DO_TO)
    do_to: DO_TO_S2,
    bo_chu_de_cu: true,
    // Chương N (trường "so" của dữ liệu) → chủ đề hành tinh, khi kịch bản không ghi "nhac"
    theo_so: { 1: "s2-thuy", 2: "s2-kim", 3: "s2-trai-dat", 4: "s2-hoa", 5: "s2-moc", 6: "s2-tho",
      7: "s2-thien-vuong", 8: "s2-hai-vuong", 9: "s2-diem-vuong", 10: "s2-song-ngan" }
  });
})();

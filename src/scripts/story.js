// Inline cuối <body>. Vanilla, không phụ thuộc gì. Ngân sách ≤ 5KB.
(function () {
  var d = document, main = d.querySelector('main'), ds = main.dataset;
  var api = ds.api, gid = ds.g;

  // Màn đang xem: đổi đoạn tiến trình (--i, .c = đoạn đang chạy 10s), màu (.ink), tải trước ảnh màn kế
  var h = d.documentElement.classList, hud = d.querySelector('.hud'), scr = d.querySelectorAll('.scr'), bar = hud.querySelectorAll('.bars i'), cur = -1, bk;
  var pre = function (s) { if (s) s.querySelectorAll('img[loading=lazy]').forEach(function (m) { m.loading = 'eager'; }); };
  var to = function (t) { if (t) t.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' }); };
  var at = function () {
    var x = main.scrollLeft, i = Math.round(x / main.clientWidth), s = scr[i];
    // Đã sang màn sau (bk) rồi cuộn hẳn về màn 1 → sương phủ lại (bỏ .op); vuốt dở rồi thôi thì không
    if (x < 2 && bk) bk = 0, h.remove('op');
    if (i == cur || !s) return;
    if (i) bk = 1;
    if (bar[cur]) bar[cur].className = '';
    bar[i].className = 'c';
    cur = i;
    hud.style.setProperty('--i', i);
    hud.classList.toggle('ink', s.matches('.f6,:not(.photo)'));
    if (i) pre(scr[i + 1]); // màn 1: đợi ảnh bìa (fr)
  };
  main.addEventListener('scroll', at);
  at();
  // Như story: đoạn đang xem chạy đầy 10s (CSS) rồi tự sang màn sau; không tự rời màn hồi âm (có form)
  // và màn cuối. Giữ ngón tay trên màn (:active), đang gõ, mở quà: CSS tự dừng.
  // (.hud chỉ có animation vô hạn ngoài thanh tiến trình nên animationend chỉ đến từ thanh)
  hud.addEventListener('animationend', function () { if (!scr[cur].querySelector('form')) to(scr[cur + 1]); });
  // iPhone chỉ áp :active khi có trình nghe touchstart
  d.addEventListener('touchstart', function () {}, { passive: true });

  // 0. Font viết tay + ảnh màn 2: sau ảnh bìa (tối đa 2.5s)
  var cover = d.querySelector('.bgp'), fr = function () { h.add('fr'); pre(scr[1]); };
  if (cover && !cover.complete) { cover.addEventListener('load', fr); cover.addEventListener('error', fr); setTimeout(fr, 2500); } else fr();

  // 1. Hiệu ứng nét vẽ: màn nào lộ ≥ 45% thì gắn .in (một lần)
  //    Bắt đầu theo dõi khi khách vén sương (mục 2) để hình vẽ màn bìa không chạy dưới lớp sương
  var io = window.IntersectionObserver && new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.45 });

  // 2. Chạm lớp sương → sương tan (.op), nhạc phát, thanh story chạy (về lại màn 1 thì sương phủ lại: at()). Chạm cạnh trái/phải → màn trước/sau.
  //    Chạm nút nhạc → bật/tắt; chạm chỗ khác → phát tiếp nếu đang bật (biến + hàm nhạc ở mục 6)
  d.addEventListener('click', function (e) {
    if (e.target.closest('.veil')) {
      h.add('op');
      if (io) scr.forEach(function (s) { io.observe(s); });
      return got || play(); // sương phủ lại rồi vén lần nữa: nhạc giữ nguyên (khách đã tắt thì thôi)
    }
    if (e.target.closest('[data-mu]')) return pl ? go(0) : play();
    if (on) go(1);
    var b = e.target.closest('[data-go]');
    if (!b) return;
    var s = b.closest('section');
    // Màn hồi âm chưa gửi: lần đầu bấm sang màn sau thì không đi, nháy 2 lựa chọn (chưa chọn) hoặc nút Gửi (chọn rồi mà chưa gửi, 12/12);
    // bấm nữa mới đi. Khách đổi lựa chọn thì chặn lại được 1 lần nữa (f.hey = 0 ở trình nghe input)
    if (b.dataset.go > 0 && f && s.contains(f) && !f.querySelector('.sent') && !f.hey) return f.hey = 1, f.classList.add('hey');
    to(b.dataset.go > 0 ? s.nextElementSibling : s.previousElementSibling);
  });

  // 3. Đếm ngược
  var cd = d.querySelector('[data-t]');
  if (cd) {
    var end = +cd.dataset.t, u = {};
    cd.querySelectorAll('[data-u]').forEach(function (el) { u[el.dataset.u] = el; });
    var two = function (n) { return ('0' + n).slice(-2); };
    var tick = function () {
      var x = Math.max(0, end - Date.now());
      u.d.textContent = Math.floor(x / 864e5);
      u.h.textContent = two(Math.floor(x / 36e5) % 24);
      u.m.textContent = two(Math.floor(x / 6e4) % 60);
      u.s.textContent = two(Math.floor(x / 1e3) % 60);
    };
    tick();
    setInterval(tick, 1000);
  }

  // 6. Nhạc nền: tải + phát khi khách chạm lớp sương (mục 2): trình duyệt cho phát vì khách đã chạm. Nút [data-mu] (dòng nhạc trên cùng, nút nốt nhạc góc dưới)
  // bật/tắt. Rời trang thì dừng, quay lại thì phát tiếp (nếu chưa tắt).
  // Tải cả file thành blob rồi phát bằng <audio>: host tĩnh không trả 206 cho Range nên iPhone không phát
  // thẳng từ URL (blob thì không cần Range); <audio> giải mã dần, không khựng máy như decodeAudioData.
  // Máy không phát được Opus (iOS cũ) lấy bản AAC.
  var mus = d.querySelectorAll('[data-mu]'), au = new Audio(), on, pl, got; // got: đã bắt đầu tải (đừng đặt tên f: trùng form RSVP)
  au.loop = true;
  var ui = function () {
    pl = !au.paused;
    hud.classList.toggle('on', pl);
    hud.classList.toggle('ld', on && !au.src);
    mus.forEach(function (b) { b.ariaPressed = pl; });
  };
  au.onplay = au.onpause = ui;
  var go = function (v) { on = v; if (au.src) v ? au.play().catch(ui) : au.pause(); ui(); };
  var play = function () {
    if (!got) {
      got = 1;
      var s = mus[0].dataset.s.split(' ');
      fetch(au.canPlayType('audio/webm; codecs=opus') ? s[0] : s[1]).then(function (r) { return r.blob(); })
        .then(function (b) { au.src = URL.createObjectURL(b); go(on); }, function () { got = 0; go(0); });
    }
    go(1);
  };
  if (mus.length) {
    d.addEventListener('visibilitychange', function () { d.hidden ? au.pause() : on && go(1); });
  }

  // 7. Phim cưới (#phim, popover): YouTube chỉ tải khi khách bấm ▶ (gắn src lúc mở), đóng thì gỡ src để phim dừng.
  //    Nhạc nền tạm dừng trong lúc xem, đóng phim thì phát lại nếu trước đó đang bật
  var ph = d.getElementById('phim');
  if (ph) {
    var fr = ph.querySelector('iframe'), vm;
    ph.addEventListener('toggle', function (e) {
      var o = e.newState == 'open';
      if (o) { vm = on; go(0); } else if (vm) go(1);
      fr.src = o ? fr.dataset.src : 'about:blank';
    });
  }

  // Quá 20s chưa trả lời thì coi là lỗi để khách bấm lại (Apps Script khởi động nguội + chờ khoá có lúc lâu, 4G yếu)
  var post = function (body) {
    return Promise.race([
      fetch(api, { method: 'POST', body: JSON.stringify(body) }).then(function (r) { return r.json(); }), // text/plain → không preflight
      new Promise(function (_, no) { setTimeout(no, 2e4); })
    ]).then(function (j) { if (!j.ok) throw 0; });
  };

  // 4. Xác nhận tham dự
  var f = d.getElementById('rsvp');
  if (f && api && gid) {
    var btn = f.querySelector('.send'), lb = btn.querySelector('span'), st = f.querySelector('[role=status]');
    var key = 'rsvp:' + gid, fd = f.dataset, ne = 0;
    var picked = function () { return f.querySelector('[name=a]:checked'); };
    var rs = function (state) {
      var a = picked();
      btn.classList.toggle('sent', state == 'sent');
      btn.disabled = state == 'sent' || state == 'busy';
      // nhãn theo trạng thái lấy từ data-* của form (busy, err, err2)
      lb.textContent = state == 'sent' ? (a && a.value == 'no' ? fd.no : fd.ok) : fd[state] || 'Gửi';
      if (state) st.textContent = lb.textContent;
    };
    try {
      var saved = JSON.parse(localStorage.getItem(key));
      if (saved) {
        f.querySelector('[name=a][value=' + saved.a + ']').checked = true;
        if (saved.n) f.querySelector('[name=n][value="' + saved.n + '"]').checked = true;
        f.m.value = saved.m || '';
        rs('sent');
      }
    } catch (_) {}
    f.addEventListener('input', function () { f.hey = 0; f.classList.remove('hey'); rs(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = picked();
      // chưa chọn: hiện dòng lỗi phía trên nút (CSS .need) + nháy 2 lựa chọn (14/12, thay nút khoá)
      if (!a) return f.classList.add('need', 'hey');
      var n = a.value == 'yes' ? +f.querySelector('[name=n]:checked').value : 0;
      var m = f.m.value.trim().slice(0, 300);
      rs('busy');
      post({ action: 'rsvp', guestID: gid, attending: a.value == 'yes', soNguoi: n, ghiChu: m })
        .then(function () {
          rs('sent');
          try { localStorage.setItem(key, JSON.stringify({ a: a.value, n: n, m: m })); } catch (_) {}
        }, function () { rs(++ne > 1 && fd.err2 ? 'err2' : 'err'); }); // lỗi lần 2: kèm số người hỗ trợ (nếu có)
    });
  }

  // 5. Lượt xem: beacon sau 2s, bỏ qua khi ?preview=1 hoặc localStorage.noTrack
  if (api && gid && !/[?&]preview=1/.test(location.search)) {
    setTimeout(function () {
      try { if (localStorage.getItem('noTrack')) return; } catch (_) {}
      navigator.sendBeacon(api, JSON.stringify({ action: 'view', guestID: gid }));
    }, 2000);
  }
})();

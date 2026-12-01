(function (global) {
  "use strict";

  var root = null;
  var mode = "staff";
  var route = [];
  var ui = { notice: "", errors: [], slotProblems: [], kept: false, filter: "", lookup: "", cancelled: false, create: null, edit: null, cap: null, capDialog: false, capAck: false, capStale: false, capBaseline: "", capDone: "", capOnlyHit: false, newKey: "", cancelAsk: null, resendAsk: null, returnFocus: null, focusDialog: false };
  var focusName = "";
  var demoClockTimer = null;

  function S() { return global.OasisStore; }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function sessionStaff() {
    var id = sessionStorage.getItem("oasis-staff-id") || "";
    if (!id) return null;
    var staff = S().staffById(id);
    if (!staff || staff.status !== "active") {
      sessionStorage.removeItem("oasis-staff-id");
      sessionStorage.removeItem("oasis-staff");
      return null;
    }
    S().setActor({ type: "staff", id: staff.id, name: staff.name });
    return staff;
  }
  function authed() { return !!sessionStaff(); }
  function je(error) {
    var local = {
      rangeInvalid: "期間は、開始から終了まで120日以内で指定してください。",
      capacityValue: "追加受付台数は0、1、2から選んでください。",
      dateRequired: "日付を選んでください。",
      additionalOver: "予約済み台数と追加受付台数の合計が、送迎車2台を超える枠があります。その設定は保存していません。",
      intervalBusy: "予約、待機、または別車両の手配がある期間は上書きできません。",
      intervalOverlap: "すでに設定した期間と重なっています。",
      intervalStep: "間隔は30分、40分、50分から選んでください。"
    };
    if (local[error.key]) return local[error.key];
    var side = error.side === "pickup" ? "貸出時" : error.side === "return" ? "返却時" : "";
    return global.OasisI18n.t("ja", error.key, {
      cap: error.cap, vehicles: error.vehicles, number: error.number, side: side,
      opens: error.opens ? global.OasisI18n.formatYmd("ja", error.opens) : ""
    });
  }
  function ymdText(value) { return value ? global.OasisI18n.formatYmd("ja", value) : ""; }
  function banner() {
    return '<div class="mock-banner"><span>操作確認用モック／実際の予約・メール送信は行われません</span><a href="#/contents">目次</a></div>';
  }
  function errorBox() {
    var items = ui.errors.map(je);
    if (ui.slotProblems.length) items.push(ui.kept ? "移動先の空きを確保できないため、変更前の予約をそのまま残しています。" : "空きが足りないため、保存していません。片方だけを確定することはありません。");
    if (!items.length && !ui.notice) return "";
    var html = "";
    if (ui.notice) html += '<div class="' + (/違|失敗|できません/.test(ui.notice) ? "warn-box" : "ok-box") + '">' + esc(ui.notice) + "</div>";
    if (items.length) html += '<div class="error-summary"><ul>' + items.map(function (item) { return "<li>" + esc(item) + "</li>"; }).join("") + "</ul></div>";
    return html;
  }
  function shell(active, body) {
    var links = [
      ["#/staff", "予約一覧", "list"],
      ["#/staff/wait", "待機一覧", "wait"],
      ["#/staff/capacity", "受付台数の変更", "capacity"],
      ["#/staff/interval", "時間間隔の変更", "interval"],
      ["#/staff/csv", "照合イメージ", "csv"],
      ["#/staff/mail", "メール", "mail"],
      ["#/staff/audit", "操作履歴", "audit"]
    ];
    var me = sessionStaff();
    if (me && me.role === "admin") links.push(["#/staff/accounts", "スタッフアカウント", "accounts"]);
    return banner() + '<div class="staff"><aside class="side"><a class="side-brand" href="#/staff"><span class="mark">O</span><span><strong>OASIS</strong><br><span class="muted">STAFF</span></span></a>' +
      links.map(function (link) {
        return '<a class="nav-link' + (active === link[2] ? " active" : "") + '" href="' + link[0] + '">' + link[1] + "</a>";
      }).join("") +
      '<button type="button" class="nav-link" data-action="logout">ログアウト</button><a class="side-extra" href="#/">お客さま画面</a><p class="side-foot">' + esc(me ? me.name + " / " + (me.role === "admin" ? "管理責任者" : "スタッフ") : "") + '</p><p class="side-foot">デモ用の個人アカウントです。本番の認証ではありません。</p></aside><div class="main">' + body + "</div></div>";
  }
  function paint() {
    if (!root) return;
    document.body.classList.add("mode-staff");
    document.body.classList.remove("mode-customer");
    root.innerHTML = mode === "demo" ? demoHtml() : staffHtml();
    bindDialog();
    if (focusName) {
      var next = root.querySelector('[name="' + focusName + '"]');
      if (next) next.focus();
      focusName = "";
    }
    if (demoClockTimer) { clearInterval(demoClockTimer); demoClockTimer = null; }
    if (mode === "demo" && S().clockRunning()) {
      demoClockTimer = setInterval(function () {
        var el = root && root.querySelector("[data-clock]");
        if (!el) return;
        el.textContent = S().formatJst(S().nowDate());
      }, 200);
    }
  }
  function staffDate() {
    return sessionStorage.getItem("oasis-staff-date") || S().load().sampleDate || S().earliestBookableDate();
  }
  function setStaffDate(value) {
    sessionStorage.setItem("oasis-staff-date", value);
  }

  function pdfFont() {
    return getComputedStyle(document.body).fontFamily || "sans-serif";
  }
  function wrapText(ctx, text, max) {
    var lines = [];
    var line = "";
    String(text || "").split("").forEach(function (ch) {
      var next = line + ch;
      if (line && ctx.measureText(next).width > max) {
        lines.push(line);
        line = ch;
      } else line = next;
    });
    if (line || !lines.length) lines.push(line);
    return lines;
  }
  function pdfLines(row) {
    var booking = row.booking;
    var leg = row.leg;
    var place = leg.place === "airport" ? "那覇空港" : "モノレール赤嶺駅";
    var side = row.side === "pickup" ? "貸出" : "返却";
    var status = leg.status === "cancelled" ? "取消済み" : "予約済み";
    var lines = [
      { text: leg.time + "　" + side + "　" + place + "　" + status, bold: true, size: 16 },
      { text: (booking.name || "") + "　　受付番号 " + (booking.repNo || ""), size: 14 }
    ];
    if (booking.companionNos && booking.companionNos.length) lines.push({ text: "同行 " + booking.companionNos.join("、"), size: 13, muted: true });
    lines.push({ text: "電話 " + (booking.phoneCc || "") + " " + (booking.phone || ""), size: 13, muted: true });
    lines.push({ text: "送迎車 " + leg.vehicles + "台 / " + leg.pax + "名 / 荷物 " + (leg.luggage == null ? "—" : leg.luggage) + "個", size: 13, muted: true });
    if (leg.flightNo) lines.push({ text: "到着便 " + leg.flightNo + "　" + ymdText(leg.flightDate) + " " + (leg.flightTime || ""), size: 13, muted: true });
    if (booking.note) lines.push({ text: "備考 " + booking.note, size: 13, muted: true });
    if (booking.staffMemo) lines.push({ text: "スタッフメモ " + booking.staffMemo, size: 13, muted: true });
    return lines;
  }
  function renderPdfPages(date, rows) {
    var font = pdfFont();
    var width = 794;
    var height = 1123;
    var margin = 48;
    var inner = width - margin * 2;
    var pages = [];
    var canvas;
    var ctx;
    var y;
    function fontOf(line) { return (line.bold ? "700 " : "400 ") + line.size + "px " + font; }
    function wrapped(line) {
      ctx.font = fontOf(line);
      return wrapText(ctx, line.text, inner);
    }
    function blockHeight(row) {
      var count = 0;
      pdfLines(row).forEach(function (line) { count += wrapped(line).length; });
      return 8 + count * 24 + 16;
    }
    function start(continued) {
      canvas = document.createElement("canvas");
      canvas.width = width * 2;
      canvas.height = height * 2;
      ctx = canvas.getContext("2d");
      ctx.scale(2, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#1f7f92";
      ctx.font = "700 22px " + font;
      ctx.fillText(continued ? "オアシスレンタカー 送迎予約（続き）" : "オアシスレンタカー 送迎予約", margin, margin + 22);
      y = margin + 40;
      ctx.fillStyle = "#5f7379";
      ctx.font = "400 14px " + font;
      ctx.fillText(ymdText(date) + "（" + global.OasisI18n.weekday("ja", date) + "）　" + rows.length + "件", margin, y + 14);
      y += 32;
      ctx.strokeStyle = "#d7e6ea";
      ctx.beginPath();
      ctx.moveTo(margin, y);
      ctx.lineTo(width - margin, y);
      ctx.stroke();
      y += 20;
      pages.push(canvas);
    }
    start(false);
    if (!rows.length) {
      ctx.fillStyle = "#23343a";
      ctx.font = "400 15px " + font;
      ctx.fillText("この日の予約はありません。", margin, y + 16);
      return pages;
    }
    rows.forEach(function (row) {
      pdfLines(row).forEach(function (line) {
        ctx.font = fontOf(line);
        ctx.fillStyle = line.muted ? "#5f7379" : "#23343a";
        wrapped(line).forEach(function (text) {
          if (y + 24 > height - margin) start(true);
          ctx.font = fontOf(line);
          ctx.fillStyle = line.muted ? "#5f7379" : "#23343a";
          ctx.fillText(text, margin, y + line.size);
          y += 24;
        });
      });
      y += 8;
      ctx.strokeStyle = "#e7eef0";
      ctx.beginPath();
      ctx.moveTo(margin, y);
      ctx.lineTo(width - margin, y);
      ctx.stroke();
      y += 16;
    });
    return pages;
  }
  function jpegBytes(canvas) {
    var bin = atob(canvas.toDataURL("image/jpeg", 0.92).split(",")[1]);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function concatBytes(parts) {
    var total = 0;
    parts.forEach(function (part) { total += part.length; });
    var out = new Uint8Array(total);
    var offset = 0;
    parts.forEach(function (part) { out.set(part, offset); offset += part.length; });
    return out;
  }
  function latin1(text) {
    var bytes = new Uint8Array(text.length);
    for (var i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i) & 255;
    return bytes;
  }
  function buildPdf(canvases) {
    var images = canvases.map(jpegBytes);
    var chunks = [];
    var offsets = [];
    function lengthSoFar() {
      var n = 0;
      chunks.forEach(function (chunk) { n += chunk.length; });
      return n;
    }
    function push(part) { chunks.push(typeof part === "string" ? latin1(part) : part); }
    push("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");
    var count = canvases.length;
    var nextId = 3;
    var pageIds = [];
    var contentIds = [];
    var imageIds = [];
    for (var i = 0; i < count; i++) {
      pageIds.push(nextId++);
      contentIds.push(nextId++);
      imageIds.push(nextId++);
    }
    function obj(id, parts) {
      offsets[id] = lengthSoFar();
      push(id + " 0 obj\n");
      parts.forEach(push);
      push("\nendobj\n");
    }
    obj(1, ["<< /Type /Catalog /Pages 2 0 R >>"]);
    obj(2, ["<< /Type /Pages /Count " + count + " /Kids [" + pageIds.map(function (id) { return id + " 0 R"; }).join(" ") + "] >>"]);
    for (var p = 0; p < count; p++) {
      var content = "q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n";
      obj(pageIds[p], ["<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Contents " + contentIds[p] + " 0 R /Resources << /XObject << /Im0 " + imageIds[p] + " 0 R >> >> >>"]);
      obj(contentIds[p], ["<< /Length " + content.length + " >>\nstream\n" + content + "endstream"]);
      obj(imageIds[p], [
        "<< /Type /XObject /Subtype /Image /Width " + canvases[p].width + " /Height " + canvases[p].height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + images[p].length + " >>\nstream\n",
        images[p],
        "\nendstream"
      ]);
    }
    var xrefAt = lengthSoFar();
    var xref = "xref\n0 " + nextId + "\n0000000000 65535 f \n";
    for (var id = 1; id < nextId; id++) {
      var off = String(offsets[id] || 0);
      while (off.length < 10) off = "0" + off;
      xref += off + " 00000 n \n";
    }
    xref += "trailer\n<< /Size " + nextId + " /Root 1 0 R >>\nstartxref\n" + xrefAt + "\n%%EOF";
    push(xref);
    return concatBytes(chunks);
  }
  function downloadDayPdf() {
    var date = staffDate();
    var rows = S().dayBookings(date, ui.cancelled);
    var bytes = buildPdf(renderPdfPages(date, rows));
    var blob = new Blob([bytes], { type: "application/pdf" });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "送迎予約_" + date + ".pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 1500);
  }

  function loginHtml() {
    return banner() + '<div class="login-wrap"><form class="login-card" data-form="staff" data-kind="login"><p class="eyebrow">OASIS STAFF</p><h1>スタッフログイン</h1><div class="warn-box">デモ用の個人アカウントです。実在するパスワードは使わないでください。本番の認証は未実装です。</div>' +
      errorBox() +
      '<div class="field"><div class="label-row">メールアドレス</div><input class="input" name="email" autocomplete="off"></div>' +
      '<div class="field"><div class="label-row">パスワード</div><input class="input" name="pass" type="password" autocomplete="off"></div>' +
      '<p class="hint">管理責任者 admin.demo@example.com / Demo-Admin-1<br>スタッフ staff1.demo@example.com / Demo-Staff-1<br>スタッフ staff2.demo@example.com / Demo-Staff-2</p>' +
      '<button class="btn primary" type="submit">ログイン</button></form><p><a href="#/staff/password">パスワードを再設定</a></p></div>';
  }
  function passwordHtml() {
    if (ui.passwordDone) {
      return banner() + '<div class="login-wrap"><div class="login-card"><h1>再設定を受け付けました</h1><p>デモ上のパスワードを更新しました。メールは送信していません。本番の再設定手続きではありません。</p><p><a href="#/staff">ログインへ</a></p></div></div>';
    }
    return banner() + '<div class="login-wrap"><form class="login-card" data-form="staff" data-kind="password"><h1>パスワードの再設定</h1><div class="warn-box">この画面はデモです。再設定メールは送りません。</div>' + errorBox() +
      '<div class="field"><div class="label-row">メールアドレス</div><input class="input" name="email" autocomplete="off"></div>' +
      '<div class="field"><div class="label-row">新しいパスワード</div><input class="input" name="pass" type="password" autocomplete="off"></div>' +
      '<p class="hint">8文字以上にしてください。デモ用の文字列で構いません。</p>' +
      '<button class="btn primary" type="submit">再設定する</button></form><p><a href="#/staff">ログインへ戻る</a></p></div>';
  }

  function listHtml() {
    var date = staffDate();
    var rows = S().dayBookings(date, ui.cancelled);
    var slots = S().daySlots(date);
    var filtered = rows.filter(function (row) {
      var blob = (row.booking.name + " " + row.booking.repNo + " " + row.booking.companionNos.join(" ")).toLowerCase();
      return !ui.filter || blob.indexOf(ui.filter.toLowerCase()) >= 0;
    });
    var html = '<div class="main-head"><div><p class="eyebrow">DAILY BOARD</p><h1>予約・空き</h1></div>' +
      '<div class="inline"><a class="btn primary" href="#/staff/new">予約を追加</a><div class="date-bar"><button type="button" class="btn ghost small" data-action="shift-day" data-delta="-1">前日</button><input class="input" type="date" name="staffDate" aria-label="表示日" value="' + esc(date) + '"><button type="button" class="btn ghost small" data-action="shift-day" data-delta="1">翌日</button><button type="button" class="btn ghost small" data-action="download-pdf">この日の全予約をPDF出力</button></div></div></div>';
    html += errorBox();
    html += '<section class="panel" style="padding:16px;margin-bottom:16px"><h2>受付番号で全登録を検索</h2><p class="sub">この日の送迎一覧とは別に、未予約・送迎不要の登録も探せます。</p><label class="field"><span class="label-row">受付番号</span><input class="input" name="lookup" aria-label="受付番号で全登録を検索" value="' + esc(ui.lookup) + '" placeholder="受付番号"></label>';
    if (ui.lookup) {
      var found = S().searchBookings(ui.lookup);
      if (!found.length) html += "<p>該当する登録はありません。</p>";
      found.forEach(function (booking) {
        html += '<p><a href="#/staff/booking/' + esc(booking.id) + '">' + esc(booking.name) + " / " + esc(booking.repNo) + "</a>　貸出 " + esc(booking.legs.pickup.status) + "　返却 " + esc(booking.legs.return.status) + "</p>";
      });
    }
    html += "</section>";
    html += '<div class="day-layout"><section class="panel board-panel"><h2>予約</h2><p class="sub">時刻の早い順です。予約済み、キャンセル待ち、タクシー案内済み、別車両手配済みを含みます。取消済みは下のチェックで表示します。</p><div class="filters"><input class="input" name="filter" aria-label="氏名・受付番号" placeholder="氏名・受付番号" value="' + esc(ui.filter) + '"><label class="check"><input type="checkbox" name="cancelled"' + (ui.cancelled ? " checked" : "") + "> 取消済みも表示</label></div><div class=\"table-wrap\"><table><thead><tr><th>時刻</th><th>区分</th><th>場所</th><th>氏名</th><th>台数</th><th>人数</th><th>受付番号</th><th>状態</th></tr></thead><tbody>";
    if (!filtered.length) html += '<tr><td colspan="8">この日の予約はありません。</td></tr>';
    filtered.forEach(function (row) {
      var place = row.leg.place === "airport" ? "那覇空港" : "赤嶺駅";
      var statusLabel = { booked: "予約済み", cancelled: "取消済み", waiting: "キャンセル待ち", taxi_wait: "タクシー案内済み", alphard: "別車両手配済み" }[row.leg.status] || row.leg.status;
      html += '<tr class="clickable" data-href="#/staff/booking/' + row.booking.id + '"><td>' + esc(row.leg.time) + "</td><td>" + (row.side === "pickup" ? "貸出" : "返却") + "</td><td>" + place + "</td><td>" + esc(row.booking.name) + "</td><td>" + esc(row.leg.vehicles) + "台</td><td>" + esc(row.leg.pax) + "名</td><td>" + esc(row.booking.repNo) + "</td><td>" + esc(statusLabel) + "</td></tr>";
    });
    html += '</tbody></table></div></section><section class="panel board-panel"><h2>枠ごとの空き</h2><p class="sub">予約済み台数と、これから追加で受け付ける台数です。</p><div class="slots">';
    slots.forEach(function (slot) {
      var cls = slot.hold ? "closed" : slot.open === 0 ? "full" : "";
      html += '<div class="slot ' + cls + '"><div><strong>' + slot.time + '</strong><div class="muted">予約済み' + slot.used + "台 / 追加受付" + slot.open + '台</div></div><div class="slot-free"><div class="free-num">' + slot.open + '</div><div class="muted">' + (slot.hold ? "停止" : slot.open === 0 ? "満枠" : "台まで受付") + "</div></div></div>";
    });
    html += "</div></section></div>";
    return shell("list", html);
  }

  function detailHtml(id) {
    var booking = S().findById(id);
    if (!booking) return shell("list", "<h1>予約が見つかりません。</h1>");
    var emails = S().emailsFor(id);
    var html = '<div class="main-head"><div><p class="eyebrow">BOOKING</p><h1>' + esc(booking.name) + '</h1><p class="lead">代表 ' + esc(booking.repNo) + "</p></div><div class=\"inline\"><a class=\"btn ghost\" href=\"#/staff\">一覧へ</a><a class=\"btn primary\" href=\"#/staff/booking/" + esc(id) + "/edit\">内容を変更</a></div></div>";
    html += errorBox();
    html += '<div class="detail-grid"><div class="detail-col">';
    html += '<div class="detail-block">' + sideDetail(booking, "pickup") + cancelButton(booking, "pickup") + "</div>";
    html += '<div class="detail-block">' + sideDetail(booking, "return") + cancelButton(booking, "return") + "</div>";
    html += '</div><div class="detail-col"><section class="panel staff-memo"><h2>スタッフメモ</h2><form data-form="staff" data-kind="memo" data-id="' + esc(id) + '"><textarea class="textarea" name="staffMemo" placeholder="店舗内の申し送り">' + esc(booking.staffMemo || "") + '</textarea><p class="hint">お客さま画面と案内メールには出ません。</p><button class="btn primary" type="submit">メモを保存</button></form></section>';
    html += '<section class="panel"><h2>連絡先・番号</h2><div class="panel-body">' +
      line("代表受付番号", booking.repNo) + line("同行受付番号", booking.companionNos.join("、") || "なし") +
      line("メール", booking.email) + line("電話", booking.phoneCc + " " + booking.phone) +
      line("貸出日", ymdText(booking.outDate)) + line("返却日", ymdText(booking.inDate)) +
      line("備考", booking.note || "なし") + line("記録", booking.source === "staff" ? "スタッフ登録" : (booking.consentAt ? "お客さまの同意あり" : "同意なし")) +
      '<p><a href="#/r/' + esc(booking.token) + '">お客さま向けの確認リンク</a></p></div></section>';
    html += '<section class="panel"><h2>変更・取消履歴</h2><p class="audit-jump"><a href="#/staff/booking/' + esc(id) + '/audit">この予約の操作履歴</a></p><ul class="history">' + booking.history.map(function (item) {
      return "<li><span class=\"muted\">" + esc(jstWhen(item.at)) + "</span><br>" + esc(item.message) + "</li>";
    }).join("") + "</ul></section>";
    html += '<section class="panel"><h2>メールの仮送信</h2><div class="panel-body">';
    if (!emails.length) html += "<p>まだありません。</p>";
    emails.forEach(function (mail) {
      html += '<p><a href="#/staff/mail/' + esc(mail.id) + '">' + esc(mail.subject) + "</a><br><span class=\"muted\">" + esc(mail.to) + " / " + (mail.status === "sent" ? "送信済み" : "失敗") + (mail.resendOf ? " / 再送" : "") + "</span></p>";
    });
    html += "</div></section></div></div>";
    if (ui.cancelAsk && ui.cancelAsk.id === id) html += cancelDialog(booking);
    return shell("list", html);
  }
  function cancelDialog(booking) {
    var side = ui.cancelAsk.side;
    var leg = booking.legs[side];
    var title = side === "pickup" ? "貸出" : "返却";
    ui.focusDialog = true;
    return '<div class="modal-back"><div class="modal" role="dialog" aria-modal="true"><h2>' + title + 'の取消</h2><p>' + esc(booking.name) + " の" + title + "を取り消します。</p><p>" + esc(ymdText(leg.date) + " " + (leg.time || "")) + "　" + esc(leg.vehicles) + '台</p><p>既存のもう一方の予約は残します。この操作で追加受付の停止設定は解除しません。</p><div class="modal-actions"><button type="button" class="btn ghost" data-action="cancel-back">戻る</button><button type="button" class="btn danger" data-action="staff-cancel" data-token="' + esc(booking.token) + '" data-side="' + side + '">取り消す</button></div></div></div>';
  }
  function line(label, value) { return '<div class="kv"><span>' + esc(label) + "</span><strong>" + esc(value) + "</strong></div>"; }
  function jstWhen(iso) {
    var parts = S().jstParts(new Date(iso));
    return parts.ymd + " " + parts.hour + ":" + parts.minute + "（日本時間）";
  }
  function cancelButton(booking, side) {
    var leg = booking.legs[side];
    if (!leg || leg.status !== "booked") return "";
    return '<button type="button" class="btn danger small" data-action="staff-cancel-ask" data-id="' + esc(booking.id) + '" data-token="' + esc(booking.token) + '" data-side="' + side + '">' + (side === "pickup" ? "貸出を取り消す" : "返却を取り消す") + "</button>";
  }
  function bindDialog() {
    var dialog = root.querySelector(".modal");
    root.querySelectorAll(".main, .side").forEach(function (el) { el.inert = !!dialog; });
    if (!dialog) {
      if (ui.returnFocus && ui.returnFocus.focus) {
        try { ui.returnFocus.focus(); } catch (e) { /* the opener may have been redrawn */ }
      }
      ui.returnFocus = null;
      return;
    }
    dialog.tabIndex = -1;
    dialog.onkeydown = function (event) {
      if (event.key === "Escape") {
        event.preventDefault();
        ui.capDialog = false;
        ui.cancelAsk = null;
        ui.resendAsk = null;
        paint();
        return;
      }
      if (event.key !== "Tab") return;
      var list = Array.prototype.slice.call(dialog.querySelectorAll("button, input, select, textarea, a[href]"));
      if (!list.length) return;
      var index = list.indexOf(document.activeElement);
      if (event.shiftKey && index <= 0) { event.preventDefault(); list[list.length - 1].focus(); }
      else if (!event.shiftKey && (index < 0 || index === list.length - 1)) { event.preventDefault(); list[0].focus(); }
    };
    if (ui.focusDialog) {
      ui.focusDialog = false;
      var first = dialog.querySelector("button, input, select, textarea, a[href]") || dialog;
      first.focus();
    }
  }
  function sideDetail(booking, side) {
    var leg = booking.legs[side];
    var title = side === "pickup" ? "貸出時" : "返却時";
    var place = leg.place === "airport" ? "那覇空港" : leg.place === "akamine" ? "モノレール赤嶺駅" : "—";
    var labels = { booked: "予約済み", not_needed: "送迎不要", later: "未予約", cancelled: "取消済み", waiting: "キャンセル待ち", taxi_wait: "タクシー案内済み・待機継続", alphard: "別車両送迎手配済み" };
    var html = '<article class="side-card ' + (leg.status === "booked" ? "booked" : leg.status) + '"><h2>' + title + '</h2><p><span class="tag">' + (labels[leg.status] || leg.status) + "</span></p>";
    if (leg.status === "not_needed") html += "<p>送迎不要です。枠は使っていません。</p>";
    else if (leg.status === "later") html += "<p>未予約です。枠は使っていません。</p>";
    else if (leg.details && leg.details.length) {
      leg.details.forEach(function (detail, index) {
        var where = detail.place === "airport" ? "那覇空港" : detail.place === "akamine" ? "赤嶺駅" : "—";
        html += "<h3>送迎" + (index + 1) + " / " + esc(labels[detail.status] || detail.status) + "</h3>";
        html += line("日時", ymdText(detail.date) + " " + (detail.time || ""));
        html += line(side === "pickup" ? "お迎え場所" : "送迎先", where);
        html += line("人数", (detail.pax != null ? detail.pax : "—") + "名");
        html += line("荷物", (detail.luggage != null ? detail.luggage : "—") + "個");
        if (detail.flightNo) html += line("到着便", detail.flightNo + " / " + ymdText(detail.flightDate) + " " + detail.flightTime);
        if (side === "return" && detail.time) html += '<p class="hint">出発 ' + esc(detail.time) + "。10分前までの来店を案内します。</p>";
        if (detail.status === "booked" || detail.status === "waiting" || detail.status === "taxi_wait" || detail.status === "alphard") {
          html += '<p><button type="button" class="btn danger small" data-action="staff-cancel-detail" data-token="' + esc(booking.token) + '" data-side="' + side + '" data-detail="' + esc(detail.id) + '">この1台を取り消す</button></p>';
        }
        if (detail.status === "waiting" || detail.status === "taxi_wait") {
          html += '<p class="hint">別車両は通常のハイエース枠を使いません。定員と荷物はハイエースと同じと扱わず、スタッフが確認してください。貸出車を空港へ届ける操作ではありません。</p>';
          html += '<p><button type="button" class="btn ghost small" data-action="alphard" data-id="' + esc(booking.id) + '" data-detail="' + esc(detail.id) + '">別車両送迎手配済みにする</button></p>';
        }
      });
    } else {
      html += '<div class="when-main"><span>' + esc(ymdText(leg.date)) + '</span><span class="clock">' + esc(leg.time) + "</span></div>";
      html += line(side === "pickup" ? "お迎え場所" : "送迎先", place);
      html += line("送迎車", (leg.vehicles || "—") + "台");
      html += line("人数", (leg.pax != null ? leg.pax : "—") + "名");
      html += line("荷物", (leg.luggage != null ? leg.luggage : "—") + "個");
      if (leg.flightNo) html += line("到着便", leg.flightNo + " / " + ymdText(leg.flightDate) + " " + leg.flightTime);
      if (side === "return") html += '<p class="hint">時刻の表示は、手続き後の送迎車の出発時刻です。</p>';
    }
    return html + "</article>";
  }

  function waitHtml() {
    var rows = [];
    S().load().bookings.forEach(function (booking) {
      ["pickup", "return"].forEach(function (side) {
        (booking.legs[side].details || []).forEach(function (detail) {
          if (detail.status !== "waiting" && detail.status !== "taxi_wait" && detail.status !== "alphard") return;
          rows.push({ booking: booking, side: side, detail: detail });
        });
      });
    });
    rows.sort(function (a, b) {
      if (a.detail.date !== b.detail.date) return a.detail.date < b.detail.date ? -1 : 1;
      if (a.detail.time !== b.detail.time) return a.detail.time < b.detail.time ? -1 : 1;
      return a.booking.createdAt < b.booking.createdAt ? -1 : 1;
    });
    var html = '<div class="main-head"><div><p class="eyebrow">WAITLIST</p><h1>待機一覧</h1><p class="lead">希望日時が同じ申込は、受け付けた順が基本です。2台は必要な枠が両方空いたときだけまとめて繰り上げます。</p></div></div>';
    html += '<div class="table-wrap panel"><table><thead><tr><th>希望日時</th><th>順序</th><th>区分</th><th>氏名</th><th>人数</th><th>荷物</th><th>状態</th></tr></thead><tbody>';
    if (!rows.length) html += '<tr><td colspan="7">待機はありません。</td></tr>';
    rows.forEach(function (row, index) {
      var label = { waiting: "キャンセル待ち", taxi_wait: "タクシー案内済み・待機継続", alphard: "別車両手配済み" }[row.detail.status];
      html += '<tr class="clickable" data-href="#/staff/booking/' + esc(row.booking.id) + '"><td>' + esc(row.detail.date + " " + row.detail.time) + "</td><td>" + (index + 1) + "</td><td>" + (row.side === "pickup" ? "貸出" : "返却") + "</td><td>" + esc(row.booking.name) + "</td><td>" + esc(row.detail.pax) + "名</td><td>" + esc(row.detail.luggage) + "個</td><td>" + label + "</td></tr>";
    });
    html += "</tbody></table></div>";
    return shell("wait", html);
  }

  function intervalHtml() {
    var plans = S().intervals();
    var preview = ui.intervalPreview || null;
    var html = '<div class="main-head"><div><p class="eyebrow">INTERVAL</p><h1>時間間隔</h1><p class="lead">初期値は9:00開始、40分間隔、最終19:40です。将来の期間だけを変更できます。予約・待機・別車両手配がある日は上書きしません。</p></div></div>' + errorBox();
    html += '<form class="panel" style="padding:16px" data-form="staff" data-kind="interval"><div class="grid-2"><div class="field"><div class="label-row">開始日</div><input class="input" type="date" name="from" value="' + esc(preview ? preview.from : "") + '"></div><div class="field"><div class="label-row">終了日</div><input class="input" type="date" name="to" value="' + esc(preview ? preview.to : "") + '"></div></div>';
    html += '<div class="field"><div class="label-row">間隔</div><select class="select" name="step"><option value="30">30分（最終20:00）</option><option value="40" selected>40分（最終19:40）</option><option value="50">50分（最終19:50）</option></select></div>';
    html += '<div class="actions row"><button class="btn ghost" type="submit" name="intent" value="preview">時刻をプレビュー</button><button class="btn primary" type="submit" name="intent" value="save">この期間で保存</button></div></form>';
    if (preview && preview.times) html += "<p>生成時刻：" + esc(preview.times.join("、")) + "</p>";
    html += "<h2>保存済みの期間</h2>";
    if (!plans.length) html += "<p>未設定です。全部の日が40分間隔です。</p>";
    plans.forEach(function (plan) {
      html += "<p>" + esc(plan.from) + " 〜 " + esc(plan.to) + " / " + esc(plan.step) + "分 / 最終 " + esc((S().buildTimes(plan.step).slice(-1)[0])) + "</p>";
    });
    return shell("interval", html);
  }

  function timeOptions(selected) {
    return '<option value="">選択してください</option>' + S().TIMES.map(function (time) {
      return '<option value="' + time + '"' + (selected === time ? " selected" : "") + ">" + time + "</option>";
    }).join("");
  }
  function statusOptions(selected) {
    return [["booked", "送迎を予約する"], ["not_needed", "送迎不要"], ["later", "後で予約する"], ["cancelled", "取消済み"]].map(function (item) {
      return '<option value="' + item[0] + '"' + (selected === item[0] ? " selected" : "") + ">" + item[1] + "</option>";
    }).join("");
  }
  function editHtml(id) {
    var booking = S().findById(id);
    if (!booking) return shell("list", "<h1>予約が見つかりません。</h1>");
    if (!ui.edit || ui.edit.id !== id) ui.edit = fromBooking(booking);
    var data = ui.edit;
    var html = '<div class="main-head"><div><p class="eyebrow">EDIT</p><h1>予約の変更</h1><p class="lead">空きを確保できない変更は保存せず、元の予約を残します。減車や受付停止で既存の予約が消えることはありません。</p></div></div>' + errorBox();
    html += '<form class="panel" style="padding:16px" data-form="staff" data-kind="edit">' + contactFields(data) + legEditor("pickup", "貸出時", data, booking.outDate) + legEditor("return", "返却時", data, booking.inDate);
    html += '<p class="hint">保存時に、貸出と返却を合わせた台数が収まるかを確認します。</p><div class="actions row"><a class="btn ghost" href="#/staff/booking/' + esc(id) + '">戻る</a><button class="btn primary" type="submit">変更を保存</button></div></form>';
    return shell("list", html);
  }
  function fromBooking(booking) {
    function leg(side) {
      var item = booking.legs[side];
      return {
        status: item.status, place: item.place || "airport", vehicles: String(item.vehicles || 1),
        pax: item.pax == null ? "" : String(item.pax), luggage: item.luggage == null ? "0" : String(item.luggage),
        time: item.time || ""
      };
    }
    var pickup = leg("pickup");
    var back = leg("return");
    return {
      id: booking.id, repNo: booking.repNo, companions: (booking.companionNos || []).join("\n"),
      personName: booking.name, email: booking.email, phoneCc: booking.phoneCc, phone: booking.phone,
      outDate: booking.outDate, inDate: booking.inDate, note: booking.note, lang: booking.lang || "ja",
      pickupStatus: pickup.status, pickupPlace: pickup.place, pickupVehicles: pickup.vehicles, pickupPax: pickup.pax, pickupLuggage: pickup.luggage, pickupTime: pickup.time,
      returnStatus: back.status, returnPlace: back.place, returnVehicles: back.vehicles, returnPax: back.pax, returnLuggage: back.luggage, returnTime: back.time,
      flightNo: booking.legs.pickup.flightNo || "", flightDate: booking.legs.pickup.flightDate || "", flightTime: booking.legs.pickup.flightTime || ""
    };
  }
  function contactFields(data) {
    return '<div class="detail-grid"><div class="field"><div class="label-row">代表受付番号</div><input class="input" name="repNo" value="' + esc(data.repNo) + '"></div>' +
      '<div class="field"><div class="label-row">同行する方の受付番号</div><textarea class="textarea" name="companions" placeholder="1行に1件">' + esc(data.companions || "") + "</textarea></div>" +
      '<div class="field"><div class="label-row">予約者氏名</div><input class="input" name="personName" value="' + esc(data.personName || "") + '"></div>' +
      '<div class="field"><div class="label-row">メールアドレス</div><input class="input" name="email" value="' + esc(data.email || "") + '"></div>' +
      '<div class="field"><div class="label-row">電話番号</div><div class="phone-row"><input class="input" name="phoneCc" value="' + esc(data.phoneCc || "+81") + '"><input class="input" name="phone" value="' + esc(data.phone || "") + '"></div></div>' +
      '<div class="field"><div class="label-row">備考</div><textarea class="textarea" name="note">' + esc(data.note || "") + "</textarea></div>" +
      '<div class="field"><div class="label-row">レンタカー貸出日</div><input class="input" type="date" name="outDate" value="' + esc(data.outDate || "") + '"></div>' +
      '<div class="field"><div class="label-row">レンタカー返却日</div><input class="input" type="date" name="inDate" value="' + esc(data.inDate || "") + '"></div></div>';
  }
  function legEditor(side, title, data, fallbackDate, withStatus) {
    var date = side === "pickup" ? (data.outDate || fallbackDate) : (data.inDate || fallbackDate);
    var status = data[side + "Status"] || "booked";
    var html = '<section class="section-card"><h2>' + title + "</h2>";
    if (withStatus !== false) html += '<div class="field"><div class="label-row">送迎の状態</div><select class="select" name="' + side + 'Status">' + statusOptions(status) + "</select></div>";
    html += '<div class="field"><div class="label-row">' + (side === "pickup" ? "お迎え場所" : "送迎先") + '</div><select class="select" name="' + side + 'Place"><option value="airport"' + (data[side + "Place"] === "airport" ? " selected" : "") + '>那覇空港</option><option value="akamine"' + (data[side + "Place"] === "akamine" ? " selected" : "") + ">モノレール赤嶺駅</option></select></div>";
    html += '<div class="field"><div class="label-row">送迎車の利用台数</div><select class="select" name="' + side + 'Vehicles"><option value="1"' + (String(data[side + "Vehicles"]) === "1" ? " selected" : "") + '>1台</option><option value="2"' + (String(data[side + "Vehicles"]) === "2" ? " selected" : "") + ">2台</option></select><p class=\"hint\">レンタカーの予約台数ではありません。</p></div>";
    html += '<div class="split"><div class="field"><div class="label-row">利用人数</div><input class="input" type="number" min="1" name="' + side + 'Pax" value="' + esc(data[side + "Pax"] || "") + '"></div><div class="field"><div class="label-row">大きな荷物</div><input class="input" type="number" min="0" name="' + side + 'Luggage" value="' + esc(data[side + "Luggage"] == null ? "0" : data[side + "Luggage"]) + '"></div></div>';
    html += '<div class="field"><div class="label-row">' + (side === "return" ? "返却送迎の予約時刻" : "お迎え時刻") + '</div><select class="select" name="' + side + 'Time">' + timeOptions(data[side + "Time"]) + "</select>";
    if (date && data[side + "Time"]) {
      var info = S().slotInfo(date, data[side + "Time"], data.id ? { id: data.id } : null);
      html += '<p class="hint">この予約を除いた空き：受付' + info.capacity + "台 / 使用" + info.used + "台 / 空き" + info.available + "台</p>";
    }
    html += "</div>";
    if (side === "pickup") {
      html += '<div class="field"><div class="label-row">到着便名</div><input class="input" name="flightNo" value="' + esc(data.flightNo || "") + '"></div>';
      html += '<div class="split"><div class="field"><div class="label-row">到着予定日</div><input class="input" type="date" name="flightDate" value="' + esc(data.flightDate || "") + '"></div><div class="field"><div class="label-row">到着予定時刻</div><input class="input" type="time" name="flightTime" value="' + esc(data.flightTime || "") + '"></div></div>';
    }
    return html + "</section>";
  }
  function newHtml() {
    if (!ui.newKey) ui.newKey = "staff-" + Date.now().toString(36) + Math.random().toString(36).slice(2);
    var data = ui.create || { phoneCc: "+81", pickupChoice: "book", returnChoice: "book", pickupPlace: "airport", returnPlace: "airport", pickupVehicles: "1", returnVehicles: "1", pickupLuggage: "0", returnLuggage: "0" };
    var html = '<div class="main-head"><div><p class="eyebrow">NEW</p><h1>手動登録</h1><p class="lead">電話受付などで使います。空きと受付番号の重複を確認してから保存します。</p></div></div>' + errorBox();
    html += '<form class="panel" style="padding:16px" data-form="staff" data-kind="new">' + contactFields(data);
    html += choiceBlock("pickup", "貸出時の送迎", data.pickupChoice) + legEditor("pickup", "貸出時の内容", aliasNew(data, "pickup"), data.outDate, false);
    html += choiceBlock("return", "返却時の送迎", data.returnChoice) + legEditor("return", "返却時の内容", aliasNew(data, "return"), data.inDate, false);
    html += '<button class="btn primary" type="submit">登録する</button></form>';
    return shell("new", html);
  }
  function choiceBlock(side, title, selected) {
    return '<div class="field"><div class="label-row">' + title + "</div><select class=\"select\" name=\"" + side + 'Choice">' +
      [["book", "送迎を予約する"], ["none", "送迎不要"], ["later", "後で予約する"]].map(function (item) {
        return '<option value="' + item[0] + '"' + ((selected || "book") === item[0] ? " selected" : "") + ">" + item[1] + "</option>";
      }).join("") + "</select></div>";
  }
  function aliasNew(data, side) {
    var copy = Object.assign({}, data);
    copy[side + "Status"] = "booked";
    return copy;
  }

  function capacityDefaults() {
    return { mode: "slot", date: staffDate(), time: "", from: staffDate(), to: staffDate(), capacity: "" };
  }
  function shortMd(value) {
    if (!value) return "";
    var parts = value.split("-");
    return Number(parts[1]) + "/" + Number(parts[2]);
  }
  function capacityDates(data) {
    if (data.mode === "range") {
      if (!data.from || !data.to || data.from > data.to) return { ok: false, reason: data.from && data.to ? "range" : "empty", dates: [] };
      var dates = [];
      var cursor = data.from;
      var guard = 0;
      while (cursor <= data.to && guard < 121) {
        dates.push(cursor);
        cursor = S().addDays(cursor, 1);
        guard += 1;
      }
      if (dates.length > 120) return { ok: false, reason: "range", dates: [] };
      return { ok: true, dates: dates };
    }
    if (!data.date) return { ok: false, reason: "empty", dates: [] };
    return { ok: true, dates: [data.date] };
  }
  function capacityReady(data) {
    if (data.capacity !== 0 && data.capacity !== 1 && data.capacity !== 2 && data.capacity !== "0" && data.capacity !== "1" && data.capacity !== "2") return { ok: false, reason: "empty" };
    var capacity = Number(data.capacity);
    if (data.mode === "slot" && S().TIMES.indexOf(data.time) < 0) return { ok: false, reason: "empty" };
    var span = capacityDates(data);
    if (!span.ok) return span;
    if (!span.dates.length) return { ok: false, reason: "empty" };
    return { ok: true, dates: span.dates, capacity: capacity };
  }
  function freeLabel(capacity, used) {
    return "空き" + Math.max(0, capacity - used) + "台";
  }
  function afterLabel(next, used) {
    if (next > 2) return "満枠になると送迎車2台を" + (next - 2) + "台超えます・要対応";
    if (used > next) return "空き0台・予約済み" + used + "台はそのまま";
    return freeLabel(next, used);
  }
  function slotLegs(date, time) {
    return S().dayBookings(date, false).filter(function (row) {
      return row.leg.status === "booked" && row.leg.time === time;
    });
  }
  function buildCapacityPreview(data) {
    var ready = capacityReady(data);
    if (!ready.ok) return ready;
    var times = data.mode === "slot" ? [data.time] : S().TIMES.slice();
    var rows = [];
    ready.dates.forEach(function (date) {
      times.forEach(function (time) {
        var info = S().slotInfo(date, time);
        var used = info.used;
        var blocked = used + ready.capacity > 2;
        rows.push({
          date: date,
          time: time,
          open: info.open,
          used: used,
          next: ready.capacity,
          blocked: blocked,
          changed: info.open !== ready.capacity || blocked,
          legs: used ? slotLegs(date, time) : []
        });
      });
    });
    return {
      ok: true,
      rows: rows,
      capacity: ready.capacity,
      slots: rows.length,
      bookedSlots: rows.filter(function (row) { return row.used > 0; }).length,
      overCount: rows.filter(function (row) { return row.blocked; }).length
    };
  }
  function capPrint(preview) {
    return preview.rows.map(function (row) {
      return row.date + "|" + row.time + "|" + row.open + "|" + row.used;
    }).join(",");
  }
  function clearCapacityConfirm() {
    ui.capDialog = false;
    ui.capAck = false;
    ui.capStale = false;
    ui.capBaseline = "";
    ui.capDone = "";
  }
  function openCapacityDialog() {
    var data = ui.cap || capacityDefaults();
    var preview = buildCapacityPreview(data);
    ui.errors = [];
    if (!preview.ok) {
      ui.errors = [{ key: preview.reason === "range" ? "rangeInvalid" : "dateRequired" }];
      ui.capDialog = false;
      paint();
      return true;
    }
    if (preview.overCount) {
      ui.errors = [{ key: "additionalOver" }];
      ui.capDialog = false;
      paint();
      return true;
    }
    ui.returnFocus = document.activeElement;
    ui.focusDialog = true;
    ui.capDialog = true;
    ui.capAck = false;
    ui.capStale = false;
    ui.capBaseline = capPrint(preview);
    paint();
    return true;
  }
  function applyCapacity() {
    var data = ui.cap || capacityDefaults();
    var preview = buildCapacityPreview(data);
    if (!preview.ok) { ui.capDialog = false; paint(); return true; }
    var now = capPrint(preview);
    if (now !== ui.capBaseline) {
      ui.capBaseline = now;
      ui.capStale = true;
      ui.capAck = false;
      paint();
      return true;
    }
    if (preview.overCount) { ui.capDialog = false; ui.errors = [{ key: "additionalOver" }]; paint(); return true; }
    var applied = S().setCapacity(data);
    ui.capDialog = false;
    ui.capAck = false;
    ui.capStale = false;
    ui.capBaseline = "";
    if (!applied.ok) { ui.errors = applied.errors || [{ key: "rangeInvalid" }]; ui.capDone = ""; paint(); return true; }
    ui.errors = [];
    ui.capDone = applied.slots + "枠を更新しました";
    paint();
    return true;
  }
  function capacityHtml() {
    var data = ui.cap || capacityDefaults();
    var preview = buildCapacityPreview(data);
    var html = '<div class="main-head"><div><p class="eyebrow">CAPACITY</p><h1>受付枠の停止・再開</h1><p class="lead">日時・日・期間ごとに、これから新規に受け付ける台数を0・1・2台から選べます。予約済みの送迎は自動では取り消しません。</p></div></div>';
    html += '<div class="cap-layout"><section class="panel cap-card"><h2>変更する範囲と台数</h2>';
    if (ui.errors.length) html += '<div class="cap-fields" style="padding-bottom:0"><div class="error-summary"><ul>' + ui.errors.map(function (item) { return "<li>" + esc(je(item)) + "</li>"; }).join("") + "</ul></div></div>";
    var modeHint = data.mode === "range"
      ? "開始日から終了日まで、9:00から19:40のすべての時刻を変えます。120日以内です。"
      : data.mode === "day"
        ? "選んだ日の、9:00から19:40のすべての時刻を変えます。"
        : "選んだ日付と時刻の1枠だけを変えます。";
    html += '<form class="cap-fields" data-form="staff" data-kind="capacity">';
    html += '<div class="field"><div class="label-row">単位</div><select class="select" name="mode"><option value="slot"' + (data.mode === "slot" ? " selected" : "") + '>日時</option><option value="day"' + (data.mode === "day" ? " selected" : "") + '>日</option><option value="range"' + (data.mode === "range" ? " selected" : "") + ">期間</option></select><p class=\"hint\">" + modeHint + "</p></div>";
    if (data.mode === "range") {
      html += '<div class="pair"><div class="field"><div class="label-row">期間の開始</div><input class="input" type="date" name="from" value="' + esc(data.from || "") + '"></div><div class="field"><div class="label-row">期間の終了</div><input class="input" type="date" name="to" value="' + esc(data.to || "") + '"></div></div>';
      html += '<input type="hidden" name="date" value="' + esc(data.date || "") + '"><input type="hidden" name="time" value="' + esc(data.time || "") + '">';
    } else {
      html += '<div class="' + (data.mode === "slot" ? "pair" : "") + '"><div class="field"><div class="label-row">日付</div><input class="input" type="date" name="date" value="' + esc(data.date || "") + '"></div>';
      if (data.mode === "slot") html += '<div class="field"><div class="label-row">時刻</div><select class="select" name="time">' + timeOptions(data.time) + "</select></div>";
      html += "</div>";
      if (data.mode !== "slot") html += '<input type="hidden" name="time" value="' + esc(data.time || "") + '">';
      html += '<input type="hidden" name="from" value="' + esc(data.from || "") + '"><input type="hidden" name="to" value="' + esc(data.to || "") + '">';
    }
    html += '<label class="field" for="cap-open"><span class="label-row">変更後の追加受付台数</span><select class="select" id="cap-open" name="capacity"><option value=""' + (data.capacity === "" ? " selected" : "") + '>選択してください</option><option value="2"' + (String(data.capacity) === "2" ? " selected" : "") + '>2台</option><option value="1"' + (String(data.capacity) === "1" ? " selected" : "") + '>1台</option><option value="0"' + (String(data.capacity) === "0" ? " selected" : "") + ">0台（新規受付を停止）</option></select><p class=\"hint\">いま予約済みの台数に、これから新規に受け付ける台数を足します。合計が送迎車2台を超える設定は保存できません。</p></label>";
    html += "</form></section>";
    html += capacityPreviewHtml(data, preview);
    html += "</div>";
    if (ui.capDialog && preview.ok) html += capacityDialogHtml(preview);
    return shell("capacity", html);
  }
  function capacityPreviewHtml(data, preview) {
    var html = '<section class="panel cap-card"><h2>対象枠の現在の状況・変更プレビュー</h2><div class="cap-body">';
    if (ui.capDone) html += '<div class="ok-box">' + esc(ui.capDone) + "</div>";
    if (!preview.ok) {
      html += '<p class="cap-empty">左側で対象を選択すると、現在の状況を確認できます</p>';
      if (preview.reason === "range") html += '<p class="hint">期間は、開始から終了まで120日以内で指定してください。</p>';
    } else {
      var when = data.mode === "range" ? shortMd(data.from) + "〜" + shortMd(data.to) : shortMd(data.date);
      var hours = data.mode === "slot" ? data.time : "09:00〜19:40";
      html += '<div class="cap-stats"><div>対象' + (data.mode === "range" ? "期間" : "日") + "<b>" + esc(when) + '</b></div><div>対象の時間帯<b>' + esc(hours) + "</b></div>";
      html += "<div>対象枠数<b>" + preview.slots + "枠</b></div><div>予約の入っている枠数<b>" + preview.bookedSlots + "枠</b></div>";
      html += '<div class="wide">予約済みと追加受付の合計が2台を超える枠数<b>' + preview.overCount + "枠</b></div></div>";
      html += '<label class="check cap-filter"><input type="checkbox" data-action="capacity-filter"' + (ui.capOnlyHit ? " checked" : "") + "> 影響のある枠だけ表示</label>";
      var shown = preview.rows.filter(function (row) { return !ui.capOnlyHit || row.changed; });
      html += '<div class="cap-list">';
      if (!shown.length) html += '<p class="hint">影響のある枠はありません。</p>';
      shown.forEach(function (row) {
        var verdict = row.blocked
          ? "設定エラー。合計" + (row.used + row.next) + "台になるため適用できません"
          : (row.next === 0 && row.used > 0 ? "新規受付を停止します。既存予約への影響はありません" : "適用可能");
        html += '<article class="cap-slot' + (row.blocked ? " hit" : "") + '"><p class="cap-when"><b>' + esc(shortMd(row.date) + " " + row.time) + "</b></p>";
        html += "<p>予約済み：" + row.used + "台</p>";
        html += "<p>現在の追加受付：" + row.open + "台</p>";
        html += "<p>変更後の追加受付：" + row.next + "台</p>";
        html += "<p>判定：" + esc(verdict) + "</p>";
        if (row.legs.length) {
          html += '<ul class="cap-people">';
          row.legs.forEach(function (item) {
            html += '<li><a href="#/staff/booking/' + esc(item.booking.id) + '">' + esc(item.booking.name) + "</a><span>" + (item.side === "pickup" ? "貸出" : "返却") + " " + esc(item.leg.vehicles) + "台 / " + esc(item.booking.repNo) + "</span></li>";
          });
          html += "</ul>";
        }
        html += "</article>";
      });
      html += "</div>";
    }
    html += '</div><div class="cap-apply"><button type="button" class="btn primary" data-action="capacity-open"' + (preview.ok && !preview.overCount ? "" : " disabled") + ">この内容で変更</button></div></section>";
    return html;
  }
  function capacityDialogHtml(preview) {
    var html = '<div class="modal-back"><div class="modal" role="dialog" aria-modal="true"><h2>変更の確認</h2>';
    html += "<p>対象の" + preview.slots + "枠の追加受付を、" + preview.capacity + "台に変更します。</p>";
    if (preview.rows.some(function (row) { return row.next === 0 && row.used > 0; })) html += "<p>追加受付を0台にする枠では、新規受付を停止します。既存予約への影響はありません。</p>";
    if (ui.capStale) html += '<div class="warn-box"><p>プレビューのあとで予約状況が変わりました。最新の内容を確認してから、もう一度適用してください。</p></div>';
    html += '<div class="modal-actions"><button type="button" class="btn ghost" data-action="capacity-back">戻る</button><button type="button" class="btn primary" data-action="capacity-apply">変更を適用</button></div></div></div>';
    return html;
  }

  function csvHtml() {
    var image = S().csvImage();
    var labels = { match: "一致", check: "要確認", missing: "未確認", unimported: "未確認" };
    var html = '<div class="main-head"><div><p class="eyebrow">CSV IMAGE</p><h1>自動照合の画面イメージ</h1></div></div>';
    html += '<div class="warn-box">' + esc(image.note || "") + " 不一致でも送迎は自動で取り消しません。再取込は表示時刻だけを更新し、予約・待機順・別車両の手配は変えません。</div>";
    html += '<p><button type="button" class="btn ghost" data-action="csv-reload">サンプル照合を再表示</button></p>';
    html += '<form class="panel" style="padding:16px" onsubmit="return false"><div class="field"><div class="label-row">CSVファイル</div><input class="input" type="file" disabled><p class="hint">このモックではファイルを読み込みません。下の表は架空データです。</p></div></form>';
    html += '<p>画面イメージ上の確認時刻：' + esc(image.takenAt.ymd + " " + image.takenAt.hour + ":" + image.takenAt.minute) + "（日本時間） / 予約件数 " + image.bookingCount + " 件。この画面を開いても件数は変わりません。</p>";
    html += '<div class="table-wrap panel"><table><thead><tr><th>貸渡No</th><th>種別</th><th>貸渡状況</th><th>照合の貸出日</th><th>予約の貸出日</th><th>照合の返却日</th><th>予約の返却日</th><th>出発/返却時刻</th><th>結果</th><th>理由</th></tr></thead><tbody>';
    image.rows.forEach(function (row) {
      var outDiff = row.csvOut && row.bookingOut && row.csvOut !== row.bookingOut;
      var inDiff = row.csvIn && row.bookingIn && row.csvIn !== row.bookingIn;
      var who = row.bookingId ? '<a href="#/staff/booking/' + esc(row.bookingId) + '">' + esc(row.no) + "</a>" : esc(row.no);
      html += "<tr><td>" + who + "</td><td>" + esc(row.rentalType || row.role || "") + "</td><td>" + esc(row.rentalStatus || "") + '</td><td class="' + (outDiff ? "diff" : "") + '">' + esc(ymdText(row.csvOut)) + '</td><td class="' + (outDiff ? "diff" : "") + '">' + esc(ymdText(row.bookingOut)) + '</td><td class="' + (inDiff ? "diff" : "") + '">' + esc(ymdText(row.csvIn)) + '</td><td class="' + (inDiff ? "diff" : "") + '">' + esc(ymdText(row.bookingIn)) + "</td><td>" + esc((row.outTime || "—") + " / " + (row.inTime || "—")) + '</td><td><span class="tag' + (row.result === "match" ? "" : " warn") + '">' + (labels[row.result] || row.result) + "</span></td><td>" + esc(row.reason || "—") + (row.customerNote ? "<br>" + esc(row.customerNote) : "") + "</td></tr>";
    });
    html += "</tbody></table></div>";
    return shell("csv", html);
  }

  function mailListHtml() {
    var emails = S().allEmails();
    var html = '<div class="main-head"><div><p class="eyebrow">MAIL PREVIEW</p><h1>メールプレビュー</h1><p class="lead">実際には送信していません。失敗させても予約は消えず、再送しても枠は増えません。</p></div></div>' + errorBox();
    var state = S().load();
    html += '<label class="check"><input type="checkbox" data-action="fail-next"' + (state.failNextMail ? " checked" : "") + "> 次のメール作成を失敗させる</label>";
    html += '<div class="table-wrap panel"><table><thead><tr><th>時刻</th><th>種類</th><th>宛先</th><th>件名</th><th>状態</th></tr></thead><tbody>';
    emails.forEach(function (mail) {
      html += '<tr class="clickable" data-href="#/staff/mail/' + mail.id + '"><td>' + esc(jstWhen(mail.createdAt)) + "</td><td>" + esc(mail.kind) + "</td><td>" + esc(mail.to) + "</td><td>" + esc(mail.subject) + "</td><td>" + (mail.status === "sent" ? "送信済み" : "失敗") + (mail.resendOf ? "（再送）" : "") + "</td></tr>";
    });
    html += "</tbody></table></div>";
    return shell("mail", html);
  }
  function mailHtml(id) {
    var mail = S().allEmails().filter(function (item) { return item.id === id; })[0];
    if (!mail) return shell("mail", "<h1>メールが見つかりません。</h1>");
    var html = '<div class="main-head"><div><p class="eyebrow">PREVIEW</p><h1>' + esc(mail.subject) + "</h1></div><a class=\"btn ghost\" href=\"#/staff/mail\">一覧へ</a></div>" + errorBox();
    var match = S().mailMatchesBooking(mail.id);
    html += '<article class="mail-card"><p>作成：' + esc(jstWhen(mail.createdAt)) + "</p><p>宛先：" + esc(mail.to) + "</p><p>状態：" + (mail.status === "sent" ? "送信済み（プレビュー）" : "失敗") + "</p><pre>" + linkify(mail.body) + "</pre>";
    if (!match.current) html += '<div class="warn-box"><p>このメールは、いまの予約内容または宛先と違います。当時の文面を再送するか、最新の内容で案内を作ります。</p></div><div class="inline"><button type="button" class="btn ghost" data-action="resend-ask" data-id="' + esc(mail.id) + '">当時のメールを再送</button><button type="button" class="btn primary" data-action="send-latest" data-id="' + esc(mail.id) + '">最新の案内を送る</button></div>';
    else html += '<button type="button" class="btn primary" data-action="resend" data-id="' + esc(mail.id) + '">再送する</button>';
    html += "</article>";
    if (ui.resendAsk === mail.id) {
      ui.focusDialog = true;
      html += '<div class="modal-back"><div class="modal" role="dialog" aria-modal="true"><h2>当時のメールを再送</h2><p>表示中の文面と宛先のまま、再送プレビューを作ります。いまの予約内容には更新しません。</p><div class="modal-actions"><button type="button" class="btn ghost" data-action="resend-back">戻る</button><button type="button" class="btn primary" data-action="resend" data-id="' + esc(mail.id) + '">当時の内容で再送</button></div></div></div>';
    }
    return shell("mail", html);
  }
  function linkify(body) {
    return esc(body).split("\n").map(function (line) {
      if (/^#\/[A-Za-z0-9\-/]+$/.test(line)) return '<a href="' + line + '">' + line + "</a>";
      if (/^https?:\/\/\S+$/.test(line)) return '<a href="' + line + '" target="_blank" rel="noopener">' + line + "</a>";
      if (/^img\/airport\/airport-meeting-ja\.pdf$/.test(line)) return '<a href="' + line + '" target="_blank" rel="noopener">' + line + "</a>";
      return line;
    }).join("<br>");
  }

  var AUDIT_LABELS = {
    "booking.create": "予約の登録", "booking.add": "送迎の追加", "booking.update": "予約の変更", "booking.cancel": "予約の取消",
    "wait.accept": "キャンセル待ちの受付", "capacity.change": "受付枠の変更", "interval.change": "時間間隔の変更",
    "vehicle.assign": "別車両での送迎手配", "csv.preview": "CSV取込", "mail.resend": "メール再送", "mail.latest": "最新案内の送信",
    "account.invite": "アカウントの招待", "account.activate": "利用開始", "account.suspend": "利用停止", "account.role": "権限変更",
    "account.password": "パスワード再設定", "login.ok": "ログイン成功", "login.fail": "ログイン失敗", "logout": "ログアウト",
    "promote.run": "繰上げ", "taxi.run": "タクシー案内", "audit.purge": "保存期間の管理処理"
  };
  function auditQuery() {
    ui.audit = ui.audit || { from: "", to: "", actor: "all", action: "", repNo: "" };
    return ui.audit;
  }
  function auditRows(extra) {
    return S().searchAudit(Object.assign({}, auditQuery(), extra || {}));
  }
  function auditTable(rows) {
    if (!rows.length) return "<p>該当する履歴はありません。</p>";
    return '<div class="table-wrap"><table><thead><tr><th>日時</th><th>操作者</th><th>種類</th><th>対象</th><th>結果</th><th>概要</th></tr></thead><tbody>' +
      rows.map(function (row) {
        var who = row.actorName || (row.actorType === "customer" ? "お客さま" : row.actorType === "system" ? "システム" : "特定できない");
        var target = row.repNo || row.bookingId || "—";
        return '<tr><td><a href="#/staff/audit/' + esc(row.id) + '">' + esc(S().formatJst(new Date(row.at))) + "</a></td><td>" + esc(who) + "</td><td>" + esc(AUDIT_LABELS[row.action] || row.action) + "</td><td>" + esc(target) + "</td><td>" + (row.ok ? "成功" : "失敗") + "</td><td>" + esc(row.summary) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  function auditHtml(bookingId) {
    var q = auditQuery();
    var staff = S().staffList();
    var html = '<div class="main-head"><div><p class="eyebrow">AUDIT</p><h1>' + (bookingId ? "この予約の操作履歴" : "操作履歴") + '</h1></div></div>';
    html += '<div class="warn-box">履歴の編集と削除はできません。このブラウザーの保存データは開発者ツールから変更できます。本番の改ざん防止ではありません。</div>';
    if (!bookingId) {
      html += '<form data-form="staff" data-kind="audit" class="panel" style="padding:16px;margin:12px 0">';
      html += '<div class="pair"><div class="field"><label class="label-row">開始日</label><input class="input" type="date" name="from" value="' + esc(q.from) + '"></div><div class="field"><label class="label-row">終了日</label><input class="input" type="date" name="to" value="' + esc(q.to) + '"></div></div>';
      html += '<div class="pair"><div class="field"><label class="label-row">操作者</label><select class="select" name="actor"><option value="all">すべて</option><option value="customer"' + (q.actor === "customer" ? " selected" : "") + '>お客さま</option><option value="system"' + (q.actor === "system" ? " selected" : "") + '>システム</option><option value="unknown"' + (q.actor === "unknown" ? " selected" : "") + ">特定できない</option>" + staff.map(function (item) { return '<option value="' + esc(item.id) + '"' + (q.actor === item.id ? " selected" : "") + ">" + esc(item.name) + "</option>"; }).join("") + "</select></div>";
      html += '<div class="field"><label class="label-row">種類</label><select class="select" name="action"><option value="">すべて</option>' + Object.keys(AUDIT_LABELS).map(function (key) { return '<option value="' + key + '"' + (q.action === key ? " selected" : "") + ">" + AUDIT_LABELS[key] + "</option>"; }).join("") + "</select></div></div>";
      html += '<div class="field"><label class="label-row">受付番号</label><input class="input" name="repNo" value="' + esc(q.repNo) + '"></div><button class="btn primary" type="submit">検索</button></form>';
    }
    html += auditTable(auditRows(bookingId ? { bookingId: bookingId, from: "", to: "", actor: "all", action: "", repNo: "" } : {}));
    return shell("audit", html);
  }
  function auditValue(value) {
    if (value == null || value === "") return "—";
    if (typeof value === "object") return Object.keys(value).map(function (key) { return key + ": " + value[key]; }).join(" / ");
    return String(value);
  }
  function auditDetailHtml(id) {
    var row = S().auditById(id);
    if (!row) return shell("audit", "<h1>履歴が見つかりません。</h1>");
    var who = row.actorName || (row.actorType === "customer" ? "お客さま" : row.actorType === "system" ? "システム" : "特定できない");
    var html = '<div class="main-head"><div><p class="eyebrow">AUDIT</p><h1>' + esc(AUDIT_LABELS[row.action] || row.action) + '</h1></div><a class="btn ghost" href="#/staff/audit">一覧へ</a></div>';
    html += '<section class="panel"><div class="panel-body">';
    html += "<p>履歴ID：" + esc(row.id) + "</p><p>日時：" + esc(S().formatJst(new Date(row.at))) + "</p><p>操作者：" + esc(who) + (row.actorId ? " / " + esc(row.actorId) : "") + "</p>";
    html += "<p>結果：" + (row.ok ? "成功" : "失敗") + "</p><p>内容：" + esc(row.summary) + "</p>";
    if (!row.ok) html += "<p>失敗理由：" + esc(row.reason || "—") + "</p>";
    html += "<p>変更前：" + esc(auditValue(row.before)) + "</p><p>変更後：" + esc(auditValue(row.after)) + "</p>";
    if (row.bookingId) html += '<p><a href="#/staff/booking/' + esc(row.bookingId) + '">対象の予約</a></p>';
    html += "</div></section>";
    return shell("audit", html);
  }
  function accountsHtml() {
    var me = sessionStaff();
    if (!me || me.role !== "admin") return shell("accounts", '<h1>スタッフアカウント</h1><div class="warn-box">この操作は管理責任者だけが実行できます。</div>');
    var html = '<div class="main-head"><div><p class="eyebrow">ACCOUNTS</p><h1>スタッフアカウント</h1></div></div>';
    html += errorBox();
    html += '<div class="warn-box">招待メールは送信しません。表示される初期パスワードは、この画面だけのデモです。</div>';
    if (ui.demoPassword) html += '<div class="warn-box">招待したアカウントのデモ用初期パスワード：' + esc(ui.demoPassword) + "</div>";
    html += '<form data-form="staff" data-kind="invite" class="panel" style="padding:16px;margin:12px 0"><h2>招待</h2><div class="pair"><div class="field"><label class="label-row">氏名</label><input class="input" name="name"></div><div class="field"><label class="label-row">メールアドレス</label><input class="input" name="email" placeholder="name.demo@example.com"></div></div><button class="btn primary" type="submit">招待する</button></form>';
    html += '<div class="table-wrap"><table><thead><tr><th>氏名</th><th>メール</th><th>権限</th><th>状態</th><th></th></tr></thead><tbody>';
    S().staffList().forEach(function (staff) {
      var status = staff.status === "active" ? "利用開始済み" : staff.status === "invited" ? "招待中" : "停止";
      html += "<tr><td>" + esc(staff.name) + "</td><td>" + esc(staff.email) + "</td><td>" + (staff.role === "admin" ? "管理責任者" : "スタッフ") + "</td><td>" + status + "</td><td>";
      if (staff.status === "invited") html += '<button type="button" class="btn ghost small" data-action="activate-staff" data-id="' + esc(staff.id) + '">利用開始</button> ';
      if (staff.status !== "suspended") html += '<button type="button" class="btn ghost small" data-action="suspend-ask" data-id="' + esc(staff.id) + '">利用停止</button> ';
      html += '<form data-form="staff" data-kind="role" data-id="' + esc(staff.id) + '" class="inline"><select class="select" name="role"><option value="staff"' + (staff.role === "staff" ? " selected" : "") + '>スタッフ</option><option value="admin"' + (staff.role === "admin" ? " selected" : "") + '>管理責任者</option></select><button class="btn ghost small" type="submit">権限を変更</button></form>';
      html += "</td></tr>";
    });
    html += "</tbody></table></div>";
    if (ui.suspendAsk) html += '<div class="modal-back"><div class="modal" role="dialog"><h2>利用停止</h2><p>停止するとログインできなくなります。過去の操作履歴は残します。</p><button type="button" class="btn primary" data-action="suspend-staff" data-id="' + esc(ui.suspendAsk) + '">停止する</button> <button type="button" class="btn ghost" data-action="suspend-back">やめる</button></div></div>';
    return shell("accounts", html);
  }

  function staffHtml() {
    if ((route[0] || "") === "password") return passwordHtml();
    if (!authed()) return loginHtml();
    var head = route[0] || "list";
    if (head === "new") return newHtml();
    if (head === "capacity") return capacityHtml();
    if (head === "wait") return waitHtml();
    if (head === "interval") return intervalHtml();
    if (head === "csv") return csvHtml();
    if (head === "mail") return route[1] ? mailHtml(route[1]) : mailListHtml();
    if (head === "audit" && route[1]) return auditDetailHtml(route[1]);
    if (head === "audit") return auditHtml();
    if (head === "accounts") return accountsHtml();
    if (head === "booking" && route[2] === "edit") return editHtml(route[1]);
    if (head === "booking" && route[2] === "audit") return auditHtml(route[1]);
    if (head === "booking") return detailHtml(route[1]);
    return listHtml();
  }

  function demoHtml() {
    var state = S().load();
    var now = S().nowDate();
    var parts = S().jstParts(now);
    var sample = state.sampleDate;
    var win = sample ? S().windowState(sample) : { state: "missing" };
    var julyMax = S().addCalendarMonths("2026-07-31", 7);
    var labels = { open: "受付できます", closed: "前日20:00を過ぎているため受付できません", tooFar: "7か月より先です", past: "日付を過ぎています", missing: "—" };
    var delays = S().demoDelays();
    var millis = S().formatJst(now).slice(-3);
    var outcomes = { received: "受信直後", ok: "確定", deadline: "受付終了", slot: "空き不足", invalid: "入力エラー", duplicate: "同じ申込の再表示" };
    var html = banner() + '<main class="main"><p class="eyebrow">REVIEW</p><h1>確認用の設定と注記</h1><p class="lead">ここは先方確認用です。お客さま向けの文面には入れていません。</p>' + errorBox();
    html += '<section class="panel" style="padding:16px;margin-bottom:16px"><h2>疑似サーバーの現在日時</h2>';
    html += "<p>受付時刻はデモ用の疑似判定です。本番ではサーバー側で判定します。この再現は、端末時計の改ざん防止や、同時申込の制御を保証しません。</p>";
    var clockLabel = S().clockRunning() ? "（進んでいます）" : state.demoNow ? "（固定）" : "（端末時計）";
    html += "<p>日本時間で判定します。いま：<strong data-clock>" + esc(S().formatJst(now)) + "</strong>" + clockLabel + "</p>";
    html += "<p>2026年12月2日の送迎なら、締切は2026年12月1日 20:00:00.000です。ちょうどは受付できます。20:00:00.001以降は受付終了です。</p>";
    html += "<p>遅延は待ち時間ではありません。疑似受信、保存、メールの記録時刻だけを、指定したミリ秒だけ進めます。画面の時計自体は遅延では動きません。</p>";
    html += "<p>サンプルの送迎日 " + esc(ymdText(sample)) + "：" + esc(labels[win.state] || win.state) + "</p>";
    html += "<p>予約できる最終日：" + esc(ymdText(S().maxBookableDate())) + "</p>";
    html += "<p>2026年7月31日の7暦月後は " + esc(ymdText(julyMax)) + " です。31日がない月は月末になります。</p>";
    html += '<form data-form="staff" data-kind="clock">';
    html += '<div class="pair"><div class="field"><label class="label-row" for="demoDate">日付</label><input class="input" id="demoDate" type="date" name="demoDate" value="' + esc(parts.ymd) + '"></div>';
    html += '<div class="field"><label class="label-row" for="demoTime">時分</label><input class="input" id="demoTime" type="time" name="demoTime" value="' + esc(parts.hour + ":" + parts.minute) + '"></div></div>';
    html += '<div class="pair"><div class="field"><label class="label-row" for="demoSec">秒</label><input class="input" id="demoSec" name="demoSec" inputmode="numeric" value="' + esc(parts.second) + '"></div>';
    html += '<div class="field"><label class="label-row" for="demoMs">ミリ秒</label><input class="input" id="demoMs" name="demoMs" inputmode="numeric" value="' + esc(millis) + '"></div></div>';
    html += '<div class="pair"><div class="field"><label class="label-row" for="receiveMs">受信までの遅延（ミリ秒）</label><input class="input" id="receiveMs" name="receiveMs" type="number" min="0" step="1" value="' + delays.receiveMs + '"></div>';
    html += '<div class="field"><label class="label-row" for="saveMs">受信後の保存遅延（ミリ秒）</label><input class="input" id="saveMs" name="saveMs" type="number" min="0" step="1" value="' + delays.saveMs + '"></div></div>';
    html += '<div class="field"><label class="label-row" for="mailMs">保存後のメール生成遅延（ミリ秒）</label><input class="input" id="mailMs" name="mailMs" type="number" min="0" step="1" value="' + delays.mailMs + '"></div>';
    html += '<button class="btn primary" type="submit">この日時と遅延にする</button></form>';
    html += '<div class="inline" style="margin-top:8px">';
    html += '<button type="button" class="btn ghost small" data-action="preset" data-preset="dec-exact">12/1 20:00:00.000</button>';
    html += '<button type="button" class="btn ghost small" data-action="preset" data-preset="dec-plus">12/1 20:00:00.001</button>';
    html += '<button type="button" class="btn ghost small" data-action="preset" data-preset="dec-receive">19:59:59クリック、2秒後に受信</button>';
    html += '<button type="button" class="btn ghost small" data-action="preset" data-preset="dec-save">19:59:59受信、保存記録は2秒後</button>';
    html += '<button type="button" class="btn ghost small" data-action="preset" data-preset="dec-mail">保存後、メール記録だけ2秒後</button>';
    html += '<button type="button" class="btn ghost small" data-action="preset" data-preset="dec-run">19:59:50から時計を進める</button>';
    html += '<button type="button" class="btn ghost small" data-action="preset" data-preset="before">サンプル日前日 19:59:59</button>';
    html += '<button type="button" class="btn ghost small" data-action="preset" data-preset="exact">前日 20:00:00</button>';
    html += '<button type="button" class="btn ghost small" data-action="preset" data-preset="after">前日 20:00:01</button>';
    html += '<button type="button" class="btn ghost small" data-action="preset" data-preset="july">2026-07-31 10:00</button>';
    html += '<button type="button" class="btn ghost small" data-action="preset" data-preset="now">実際の現在時刻</button>';
    html += "</div></section>";
    html += '<section class="panel" style="padding:16px;margin-bottom:16px"><h2>疑似受信ログ</h2><p class="hint">お客さま画面には出しません。受信時刻は、申込を処理する境界で一度だけ記録します。</p>';
    var logs = S().receiveLog().slice().reverse();
    if (!logs.length) html += "<p>まだ受信はありません。</p>";
    else {
      html += '<div class="table-wrap"><table><thead><tr><th>受信（日本時間）</th><th>結果</th><th>保存</th><th>メール</th></tr></thead><tbody>';
      logs.forEach(function (entry) {
        html += "<tr><td>" + esc(entry.receivedAt ? S().formatJst(new Date(entry.receivedAt)) : "—") + "</td><td>" + esc(outcomes[entry.outcome] || entry.outcome || "") + "</td><td>" + esc(entry.savedAt ? S().formatJst(new Date(entry.savedAt)) : "—") + "</td><td>" + esc(entry.mailedAt ? S().formatJst(new Date(entry.mailedAt)) : "—") + "</td></tr>";
      });
      html += "</tbody></table></div>";
    }
    html += "</section>";
    html += '<section class="panel" style="padding:16px;margin-bottom:16px"><h2>デモの切替</h2>';
    html += '<label class="check"><input type="checkbox" data-action="fail-next"' + (state.failNextMail ? " checked" : "") + "> 次のメール作成を失敗させる</label>";
    html += '<p>繰上げ判定と20時判定は、この画面で押したときだけ動きます。ブラウザーを閉じた定時処理は再現していません。本番の定時処理が完成したわけではありません。</p>';
    html += '<p><button type="button" class="btn ghost" data-action="run-promote">繰上げ判定を実行</button> <button type="button" class="btn ghost" data-action="run-taxi">20時判定を実行</button></p>';
    html += '<p>操作履歴の保存期間は1年です。下のボタンは、この画面を開いているときのデモ実行です。ブラウザーを閉じた定期削除ではありません。</p>';
    html += '<p><button type="button" class="btn ghost" data-action="purge-audit">保存期間の管理処理を実行</button></p>';
    var autos = S().autoLog();
    if (autos.length) {
      html += "<ul>";
      autos.slice(0, 8).forEach(function (item) {
        html += "<li>" + esc(jstWhen(item.at)) + " / " + esc(item.kind) + " / " + esc(item.count) + "件。 " + esc(item.note || item.provisional || "") + "</li>";
      });
      html += "</ul>";
    }
    html += '<p><button type="button" class="btn ghost" data-action="reset-data">サンプルデータに戻す</button></p>';
    html += '<form data-form="staff" data-kind="fill" class="inline"><select class="select" name="fillDate">' + [0, 1, 2, 3, 4].map(function (offset) {
      var day = S().addDays(sample, offset);
      return '<option value="' + day + '">' + day + "</option>";
    }).join("") + '</select><select class="select" name="fillTime">' + S().TIMES.map(function (time) { return '<option value="' + time + '">' + time + "</option>"; }).join("") + '</select><button class="btn ghost" type="submit">この枠の残りをデモ予約で埋める</button></form>';
    html += '<p><button type="button" class="btn ghost" data-action="example">お客さま画面に入力例を入れる</button></p></section>';
    html += '<section class="panel" style="padding:16px;margin-bottom:16px"><h2>サンプルの確認リンク</h2><ul class="review-list"><li><a href="#/r/demo-yamada">山田花子（往復）</a></li><li><a href="#/r/demo-sato">佐藤蓮（貸出のみ、返却は未予約、同行番号あり）</a></li><li><a href="#/r/demo-takahashi">高橋葵（貸出、返却は送迎不要）</a></li><li><a href="#/r/demo-kim">金珉周（返却のみ）</a></li><li><a href="#/r/demo-suzuki">鈴木美咲（送迎車2台）</a></li></ul><p class="hint">固定のリンクはデモ用です。本番のアクセス制御ではありません。</p></section>';
    html += '<section class="panel" style="padding:16px"><h2>先方回答待ち</h2><ol class="review-list">' +
      "<li>Q1 初回の機能範囲に不足がないか。いまの画面は要件定義書の範囲で作っています。</li>" +
      "<li>Q2 返却の選択時刻は、手続き後の送迎車の出発時刻です。15:00出発なら14:50までの来店を案内します。</li>" +
      "<li>Q3 予約確認は専用リンクです。モックの紛失・遅延・当日変更・道迷いの窓口は Sample@example.jp です。実送信はしません。</li>" +
      "<li>Q4 前日20:00を過ぎたあとも、お客さまは取消できます。再予約と当日変更はメール相談です。</li>" +
      "<li>Q5 照合はExcel列サンプルのプレビューです。実CSVの読込は未検証で、本番対応済みではありません。</li>" +
      "<li>Q6 モックの連絡先は Sample@example.jp です。店舗の予約通知先 info@oasis-rent.com とは別です。</li>" +
      "<li>Q7 タクシー補助は那覇空港と店舗の直行、1予約上限1,500円です。赤嶺駅は対象外です。自動精算はしていません。</li>" +
      "</ol><p class=\"hint\">空港から店舗までの送迎では、予約完了画面と案内メールに案内PDFへのリンクを出します。赤嶺駅の案内メールは地図リンク https://maps.app.goo.gl/1HtRxMHYUZ1FvQtr7 だけです。集合場所は推測で描いていません。</p></section>";
    html += '<p><a href="#/">お客さま画面</a> / <a href="#/staff">スタッフ画面</a></p></main>';
    return html;
  }

  function capture(form) {
    var data = {};
    form.querySelectorAll("[name]").forEach(function (el) {
      if (el.type === "checkbox") data[el.name] = el.checked;
      else data[el.name] = el.value;
    });
    return data;
  }
  function rememberForm(form) {
    var data = capture(form);
    if (form.dataset.kind === "edit" && ui.edit) ui.edit = Object.assign(ui.edit, data);
    if (form.dataset.kind === "new") ui.create = Object.assign({}, ui.create || {}, data);
    if (form.dataset.kind === "capacity") ui.cap = Object.assign({}, ui.cap || {}, data);
    return data;
  }
  function buildNew(data) {
    return {
      source: "staff", consent: true, lang: "ja", idempotencyKey: ui.newKey, repNo: data.repNo,
      companionNos: String(data.companions || "").split(/\n+/), name: data.personName, email: data.email,
      phoneCc: data.phoneCc || "+81", phone: data.phone, outDate: data.outDate, inDate: data.inDate, note: data.note,
      pickupChoice: data.pickupChoice, returnChoice: data.returnChoice,
      pickup: { place: data.pickupPlace, vehicles: data.pickupVehicles, pax: data.pickupPax, luggage: data.pickupLuggage, time: data.pickupTime, flightNo: data.flightNo, flightDate: data.flightDate, flightTime: data.flightTime },
      return: { place: data.returnPlace, vehicles: data.returnVehicles, pax: data.returnPax, luggage: data.returnLuggage, time: data.returnTime }
    };
  }
  function buildEdit(data) {
    function leg(side) {
      return {
        status: data[side + "Status"], place: data[side + "Place"], vehicles: data[side + "Vehicles"],
        pax: data[side + "Pax"], luggage: data[side + "Luggage"], time: data[side + "Time"],
        flightNo: data.flightNo, flightDate: data.flightDate, flightTime: data.flightTime
      };
    }
    return {
      repNo: data.repNo, companionNos: String(data.companions || "").split(/\n+/), name: data.personName,
      email: data.email, phoneCc: data.phoneCc, phone: data.phone, outDate: data.outDate, inDate: data.inDate,
      note: data.note, lang: ui.edit.lang || "ja", legs: { pickup: leg("pickup"), return: leg("return") }
    };
  }

  function handleSubmit(event) {
    var form = event.target;
    if (!form || form.dataset.form !== "staff" || !root || !root.contains(form)) return false;
    event.preventDefault();
    var data = rememberForm(form);
    ui.errors = [];
    ui.slotProblems = [];
    ui.kept = false;
    if (form.dataset.kind === "login") {
      var logged = S().loginStaff(data.email, data.pass);
      if (logged.ok) {
        sessionStorage.removeItem("oasis-staff");
        sessionStorage.setItem("oasis-staff-id", logged.staff.id);
        ui.notice = "";
        if (location.hash !== "#/staff") location.hash = "#/staff";
        else paint();
      } else {
        ui.notice = logged.reason === "suspended" ? "このアカウントは停止されています。" : "メールアドレスまたはパスワードが違います。";
        paint();
      }
      return true;
    }
    if (form.dataset.kind === "password") {
      var reset = S().resetStaffPassword(data.email, data.pass);
      ui.passwordDone = !!reset.ok;
      ui.notice = reset.ok ? "" : (reset.reason === "short" ? "8文字以上にしてください。" : "対象のアカウントが見つからないか、停止されています。");
      paint();
      return true;
    }
    if (!sessionStaff()) { paint(); return true; }
    if (form.dataset.kind === "audit") {
      ui.audit = { from: data.from || "", to: data.to || "", actor: data.actor || "all", action: data.action || "", repNo: data.repNo || "" };
      paint();
      return true;
    }
    if (form.dataset.kind === "invite" || form.dataset.kind === "role") {
      if (sessionStaff().role !== "admin") { ui.notice = "この操作は管理責任者だけが実行できます。"; paint(); return true; }
      if (form.dataset.kind === "invite") {
        var invited = S().inviteStaff({ name: data.name, email: data.email });
        ui.demoPassword = invited.demoPassword || "";
        ui.notice = invited.ok ? "招待しました。メールは送信していません。" : (invited.reason === "duplicate" ? "同じメールアドレスがあります。" : invited.reason === "invalid" ? "氏名と @example.com のメールアドレスが必要です。" : "招待できません。");
      } else {
        var changed = S().setStaffRole(form.dataset.id, data.role);
        ui.notice = changed.ok ? "権限を変更しました。" : (changed.reason === "lastAdmin" ? "有効な管理責任者がいなくなるため、変更していません。" : "権限を変更できません。");
        if (changed.ok && form.dataset.id === sessionStorage.getItem("oasis-staff-id") && data.role !== "admin") location.hash = "#/staff";
      }
      paint();
      return true;
    }
    if (form.dataset.kind === "new") {
      var created = S().commitNew(buildNew(data));
      if (!created.ok) { ui.errors = created.errors || []; ui.slotProblems = created.slotProblems || []; paint(); return true; }
      ui.create = null;
      ui.newKey = "";
      ui.notice = created.mailOk ? "登録しました。案内も作成しました。" : "登録しました。案内の作成は失敗しています。予約は残っています。";
      location.hash = "#/staff/booking/" + created.booking.id;
      return true;
    }
    if (form.dataset.kind === "memo") {
      var memo = S().setStaffMemo(form.dataset.id, data.staffMemo);
      ui.notice = memo.ok ? (memo.unchanged ? "メモは変わっていません。" : "スタッフメモを保存しました。") : "予約が見つかりません。";
      focusName = "staffMemo";
      paint();
      return true;
    }
    if (form.dataset.kind === "interval") {
      var step = Number(data.step);
      var times = S().buildTimes(step);
      ui.intervalPreview = { from: data.from, to: data.to, step: step, times: times };
      if ((event.submitter && event.submitter.value) === "save" || data.intent === "save") {
        var saved = S().setIntervalPlan({ from: data.from, to: data.to, step: step });
        if (!saved.ok) { ui.errors = saved.errors || []; ui.notice = saved.busy ? "予約または待機がある日は変更できません。" : ""; paint(); return true; }
        ui.notice = "時間間隔を保存しました。最終時刻は " + times[times.length - 1] + " です。";
      } else ui.notice = "最終時刻は " + times[times.length - 1] + " です。まだ保存していません。";
      paint();
      return true;
    }
    if (form.dataset.kind === "edit") {
      var updated = S().staffUpdate(ui.edit.id, buildEdit(data));
      if (!updated.ok) { ui.errors = updated.errors || []; ui.slotProblems = updated.slotProblems || []; ui.kept = !!updated.kept; paint(); return true; }
      ui.edit = null;
      ui.notice = updated.mailOk ? "変更を保存しました。" : "変更は保存しました。案内の作成は失敗しています。";
      location.hash = "#/staff/booking/" + updated.booking.id;
      return true;
    }
    if (form.dataset.kind === "capacity") return openCapacityDialog();
    if (form.dataset.kind === "clock") {
      var time = data.demoTime || "10:00";
      var sec = String(Math.max(0, Math.min(59, Math.floor(Number(data.demoSec) || 0)))).padStart(2, "0");
      var ms = String(Math.max(0, Math.min(999, Math.floor(Number(data.demoMs) || 0)))).padStart(3, "0");
      if (time.length === 5) time += ":" + sec;
      S().setDemoDelays({ receiveMs: data.receiveMs, saveMs: data.saveMs, mailMs: data.mailMs });
      S().setDemoNow(data.demoDate + "T" + time + "." + ms);
      ui.notice = "疑似サーバーの日時と遅延を変えました。サンプルの日付は、リセットするとこの基準で作り直します。";
      paint();
      return true;
    }
    if (form.dataset.kind === "fill") {
      var filled = S().fillRemaining(data.fillDate, data.fillTime);
      ui.notice = filled.ok ? "残り" + filled.taken + "台をデモ予約で埋めました。" : "この枠はすでに空きがありません。";
      paint();
      return true;
    }
    return true;
  }

  function handleClick(event) {
    if (event.target.classList && event.target.classList.contains("modal-back")) {
      ui.capDialog = false;
      ui.capAck = false;
      ui.capStale = false;
      ui.cancelAsk = null;
      ui.resendAsk = null;
      paint();
      return true;
    }
    var node = event.target.closest("[data-action], [data-href]");
    if (!node || !root || !root.contains(node)) return false;
    if (node.dataset.href) { location.hash = node.dataset.href; return true; }
    var action = node.dataset.action;
    if (action === "logout") {
      if (sessionStaff()) S().logoutStaff();
      sessionStorage.removeItem("oasis-staff-id");
      sessionStorage.removeItem("oasis-staff");
      ui.notice = "";
      location.hash = "#/staff";
      paint();
      return true;
    }
    if (location.hash.indexOf("#/demo") !== 0 && !sessionStaff()) { paint(); return true; }
    if (action === "shift-day") {
      setStaffDate(S().addDays(staffDate(), Number(node.dataset.delta)));
      paint();
      return true;
    }
    if (action === "download-pdf") { downloadDayPdf(); return true; }
    if (action === "staff-cancel-ask") {
      ui.returnFocus = document.activeElement;
      ui.cancelAsk = { id: node.dataset.id, side: node.dataset.side };
      paint();
      return true;
    }
    if (action === "cancel-back") { ui.cancelAsk = null; paint(); return true; }
    if (action === "staff-cancel") {
      var result = S().cancelSide(node.dataset.token, node.dataset.side, "staff");
      ui.cancelAsk = null;
      ui.errors = result.ok ? [] : (result.errors || []);
      ui.notice = result.ok ? (result.already ? "すでに取り消されています。空きは増やしていません。" : "取り消しました。もう一方の予約は残しています。") : "";
      paint();
      return true;
    }
    if (action === "resend-ask") {
      ui.returnFocus = document.activeElement;
      ui.resendAsk = node.dataset.id;
      paint();
      return true;
    }
    if (action === "resend-back") { ui.resendAsk = null; paint(); return true; }
    if (action === "resend") {
      var sent = S().resend(node.dataset.id);
      ui.resendAsk = null;
      ui.notice = sent.ok ? "当時のメールの再送プレビューを作りました。予約と台数は変えていません。" : "再送も失敗させました。予約と台数は変えていません。";
      paint();
      return true;
    }
    if (action === "send-latest") {
      var latest = S().sendLatest(node.dataset.id);
      ui.notice = latest.ok ? "最新の予約内容で案内を作りました。予約と台数は変えていません。" : "最新の案内も失敗させました。予約と台数は変えていません。";
      paint();
      return true;
    }
    if (action === "preset") {
      var preset = node.dataset.preset;
      var zero = { receiveMs: 0, saveMs: 0, mailMs: 0 };
      S().setDemoDelays(zero);
      if (preset === "now") S().setDemoNow(null);
      else if (preset === "july") S().setDemoNow("2026-07-31T10:00:00.000");
      else if (preset === "dec-exact") S().setDemoNow("2026-12-01T20:00:00.000");
      else if (preset === "dec-plus") S().setDemoNow("2026-12-01T20:00:00.001");
      else if (preset === "dec-receive") { S().setDemoNow("2026-12-01T19:59:59.000"); S().setDemoDelays({ receiveMs: 2000, saveMs: 0, mailMs: 0 }); }
      else if (preset === "dec-save") { S().setDemoNow("2026-12-01T19:59:59.000"); S().setDemoDelays({ receiveMs: 0, saveMs: 2000, mailMs: 0 }); }
      else if (preset === "dec-mail") { S().setDemoNow("2026-12-01T19:59:59.000"); S().setDemoDelays({ receiveMs: 0, saveMs: 0, mailMs: 2000 }); }
      else if (preset === "dec-run") { S().setDemoDelays(zero); S().startDemoClock("2026-12-01T19:59:50.000"); }
      else {
        var sampleDay = S().load().sampleDate;
        var prev = S().addDays(sampleDay, -1);
        var clock = preset === "before" ? "19:59:59.000" : preset === "exact" ? "20:00:00.000" : "20:00:01.000";
        S().setDemoNow(prev + "T" + clock);
      }
      ui.notice = "疑似サーバーの日時を変えました。開いている入力画面にも反映されます。";
      paint();
      return true;
    }
    if (action === "reset-data") {
      S().reset();
      sessionStorage.removeItem("oasis-shuttle-draft");
      sessionStorage.removeItem("oasis-last");
      sessionStorage.removeItem("oasis-staff-date");
      ui.create = null;
      ui.edit = null;
      ui.notice = "サンプルデータに戻しました。";
      paint();
      return true;
    }
    if (action === "capacity-open") return openCapacityDialog();
    if (action === "capacity-back") { ui.capDialog = false; ui.capAck = false; ui.capStale = false; paint(); return true; }
    if (action === "capacity-apply") return applyCapacity();
    if (action === "example") { global.OasisCustomer.fillExample(); return true; }
    if (action === "suspend-back") { ui.suspendAsk = ""; paint(); return true; }
    if (action === "suspend-ask") { ui.suspendAsk = node.dataset.id; paint(); return true; }
    if (action === "suspend-staff" || action === "activate-staff") {
      if (!sessionStaff() || sessionStaff().role !== "admin") { ui.notice = "この操作は管理責任者だけが実行できます。"; paint(); return true; }
      var accountResult = action === "suspend-staff" ? S().suspendStaff(node.dataset.id) : S().activateStaff(node.dataset.id);
      ui.suspendAsk = "";
      ui.notice = accountResult.ok ? (action === "suspend-staff" ? "利用停止にしました。過去の履歴は残しています。" : "利用開始にしました。") : (accountResult.reason === "lastAdmin" ? "有効な管理責任者がいなくなるため、停止していません。" : "操作できません。");
      paint();
      return true;
    }
    if (action === "purge-audit") {
      S().setActor({ type: "system", id: "", name: "システム" });
      var purged = S().purgeAudit();
      ui.notice = "保存期間の管理処理を実行しました。削除 " + purged.removed + " 件。予約とメールは残しています。ブラウザーを閉じた定期処理ではありません。";
      paint();
      return true;
    }
    if (action === "run-promote") {
      var promoted = S().runPromotion();
      ui.notice = "繰上げ判定を実行しました。確定した件数は " + promoted.promoted.length + " 件です。画面内の手動実行です。";
      paint();
      return true;
    }
    if (action === "run-taxi") {
      var taxi = S().runTaxiSweep();
      ui.notice = "20時判定を実行しました。案内を作った件数は " + taxi.sent + " 件です。同じ案内は増やしません。";
      paint();
      return true;
    }
    if (action === "csv-reload") {
      var image = S().csvReload();
      ui.notice = image.unchanged ? "照合の表示時刻だけ更新しました。予約は変えていません。" : "照合を更新しました。";
      paint();
      return true;
    }
    if (action === "alphard") {
      var assigned = S().assignAlphard(node.dataset.id, node.dataset.detail);
      ui.errors = assigned.ok ? [] : (assigned.errors || []);
      ui.notice = assigned.ok ? "別車両での送迎を手配しました。通常枠は使っていません。" : "変更できません。";
      paint();
      return true;
    }
    if (action === "staff-cancel-detail") {
      var cancelled = S().cancelDetail(node.dataset.token, node.dataset.side, node.dataset.detail, "staff");
      ui.notice = cancelled.ok ? "1台だけ取り消しました。ほかの明細は残しています。" : "取り消せません。";
      paint();
      return true;
    }
    return false;
  }
  function handleChange(event) {
    var el = event.target;
    if (!el || !root || !root.contains(el)) return false;
    if (el.dataset.action === "fail-next") { S().setFailNext(el.checked); ui.notice = el.checked ? "次の1回のメール作成を失敗させます。" : "メール作成の失敗設定を解除しました。"; paint(); return true; }
    if (el.dataset.action === "capacity-ack") { ui.capAck = !!el.checked; paint(); return true; }
    if (el.dataset.action === "capacity-filter") { ui.capOnlyHit = !!el.checked; paint(); return true; }
    if (el.name === "filter") { ui.filter = el.value; focusName = "filter"; paint(); return true; }
    if (el.name === "lookup") { ui.lookup = el.value; focusName = "lookup"; paint(); return true; }
    if (el.name === "cancelled") { ui.cancelled = el.checked; paint(); return true; }
    if (el.name === "staffDate") { setStaffDate(el.value); paint(); return true; }
    var form = el.closest("form");
    if (form && form.dataset.form === "staff") {
      rememberForm(form);
      if (form.dataset.kind === "capacity" || form.dataset.kind === "edit" || form.dataset.kind === "new") {
        if (form.dataset.kind === "capacity") clearCapacityConfirm();
        focusName = el.name;
        paint();
      }
      return true;
    }
    return false;
  }

  global.OasisStaff = {
    render: function (mount, parts) { root = mount; mode = "staff"; route = parts || []; paint(); },
    renderDemo: function (mount) { root = mount; mode = "demo"; paint(); },
    handleClick: handleClick,
    handleChange: handleChange,
    handleSubmit: handleSubmit
  };
})(typeof globalThis !== "undefined" ? globalThis : window);

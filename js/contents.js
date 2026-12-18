(function (global) {
  "use strict";

  var cases = [
    ["1", "希望枠が満枠", "通常予約は選べず、キャンセル待ちを申し込める", "11:00は時刻だけが灰色で、ほかの時刻と同じ大きさです。通常予約は選べず、時刻一覧の下からキャンセル待ちを申し込めます。", ["irr-01-full.png"]],
    ["2", "スタッフが受付停止した枠", "通常予約・キャンセル待ちとも申し込めない", "14:20は時刻だけが灰色で、通常予約もキャンセル待ちもありません。11:00の満枠は、時刻一覧の下からキャンセル待ちを申し込めます。", ["irr-02-stopped.png"]],
    ["3", "2台のうち片方の枠が確保できない", "片方だけ確定せず、変更または待機を案内する", "受付番号が2件以上で10〜18名のとき、同じ時刻の送迎車2台です。空きが1台だけの時刻には確定しません。片方だけを確定することはありません。受付番号が1件のときは最大8名です。再現は、受付番号を2件にして、空き1台の時刻へ12名で申し込んでください。", []],
    ["4", "確認中に空き枠が埋まった", "確定できない理由と、再選択の案内", "確認画面を開いたあとで枠が埋まり、確定できません。日時を選び直す案内が出ます。", ["irr-04-filled-during-confirm.png"]],
    ["5", "19:55に入力開始、20:01に送信", "受付終了として確定せず、入力内容を保持する", "送信の時点で前日20:00を過ぎているため、受付終了として確定しません。入力内容は残ります。画面に出るアドレスはモック用の仮のものです。専用のアドレスへの相談を案内します。", ["irr-05-deadline-submit.png"]],
    ["6", "20時までにサーバーが受信し、処理完了が20時以降", "空き・入力条件を満たせば確定する。処理中に締切を過ぎても受付終了にしない", "受信が20:00より前で、保存の完了が20:00より後でも、空きと入力条件を満たせば確定します。処理中に締切を過ぎても、受付終了にはしません。締切後に送信した No.5 とは別の結果です。処理中の文面は確認画面に出ます。下の1枚目は、その文面を見出しの上に置いて撮っています。", ["irr-06-processing.png", "irr-06-done.png"], ["処理中", "確定後"]],
    ["7", "入力中に締切を迎える", "締切案内を表示し、入力内容を残して店舗へのメール相談を案内する", "日時の入力画面に締切案内が出ます。入力内容は残ります。画面に出るアドレスはモック用の仮のものです。専用のアドレスへの相談を案内します。", ["irr-07-deadline-during-input.png"]],
    ["8", "返却日が7暦月先の上限を超える", "貸出側のみ申し込み、返却の受付開始日を案内する", "返却日が予約できる期間より先のときは、貸出側だけ予約できます。返却の予約受付開始日を案内します。この例では2027年1月1日です。", ["irr-08-too-far.png"]],
    ["9", "同じ受付番号で重複申込", "重複を知らせ、既存予約の確認方法を案内する", "すでに使われている受付番号では確定しません。同じ受付番号の送迎を追加するときは、完了メールのリンクから操作する案内が出ます。", ["irr-09-duplicate.png"]],
    ["10", "キャンセル待ちの受付完了", "「送迎未確定」であることと、今後の流れ", "受付完了の画面で、送迎は未確定です。空きができた場合だけ、同じ希望日時で繰り上げます。", ["irr-10-wait-done.png"]],
    ["11", "キャンセル待ちから繰上げ", "通常送迎が確定した最新状態", "同じ希望日時のまま、通常送迎が予約済みになった最新状態です。", ["irr-11-promoted.png"]],
    ["12", "別車両での送迎を手配", "別車両送迎の手配済み状態", "スタッフが手配したあと、お客さま画面では「別車両送迎手配済み」と表示されます。", ["irr-12-alphard.png"]],
    ["13", "前日20時まで待機のまま", "タクシー利用案内、補助条件、繰上げ待機の継続", "予約内容は「タクシー案内済み・繰上げ待機」です。待機は続きます。案内メールには、那覇空港と店舗の直行に限る補助条件が入ります。補助は受付番号ごとに片道1,500円、往復は受付番号ごとに3,000円です。この金額は確認用の変更案です。", ["irr-13-taxi-wait.png", "irr-13-taxi-mail.png"], ["予約の状態", "案内メール"]],
    ["14", "タクシー案内後に繰上げ", "通常送迎が確定し、以前のタクシー案内から変更されたこと", "お客さまの予約内容は、通常送迎の予約済みに変わっています。管理画面の履歴には、タクシー案内のあと、空きができたため通常の送迎に繰り上げた記録が残ります。", ["irr-14-confirmed.png", "irr-14-from-taxi.png"], ["お客さまの予約内容", "変更履歴"]],
    ["15", "12名→6名で送迎車2を解放", "送迎車1が残り、送迎車2だけが空くこと", "確定済みの2台を6名に減らすと、送迎車1を残して送迎車2を1回だけ解放します。画面には「送迎車は1台に変更されました」と出ます。1台だけを取り消す操作はありません。予約確認の「団体の人数変更」から再現します。", []],
    ["16", "締切後の取消・再予約", "取消は可能、再予約はメール相談となる案内", "前日20:00を過ぎたあとも、取消の操作は残ります。取り消すと、その枠は保持されません。再予約の画面では受付終了となります。画面に出るアドレスはモック用の仮のものです。専用のアドレスへの相談を案内します。", ["irr-16-cancel-after-deadline.png", "irr-16-rebook-closed.png"], ["締切後の取消", "再予約はメール相談"]],
    ["17", "完了メールを紛失・専用リンクが無効", "問い合わせ先と再案内の流れ", "専用リンクが無効なときは、「このリンクでは予約が見つかりません。」と出ます。問い合わせ先と、その後の相談の流れは注意事項にあります。画面に出るアドレスはモック用の仮のものです。専用のアドレスへ案内します。", ["irr-17-invalid-link.png", "irr-17-contact.png"], ["無効な専用リンク", "注意事項の連絡先"]],
    ["18", "メール通知に失敗", "予約は保持され、管理画面で通知状況と再送操作を確認できる", "予約は残ったまま、管理画面のメールで状態が「失敗」と出ます。再送する操作があります。再送しても、枠の取り直しや取消のやり直しはしません。", ["irr-18-mail-failed.png"], [], true],
    ["19", "CSV照合で不一致・番号なし", "日付不一致、翌日の再照合、当日の要確認。予約は自動取消されない", "スタッフ画面のCSV照合で、架空サンプルを選んで確認してから取り込みます。日付が違う番号は案内プレビューを作り、送迎は消しません。初日に無い番号は翌日まで再照合です。貸出当日は自動メールにせず、要確認にします。実CSVの読込は未検証です。以前の表画像は、今の取込結果ではありません。", []],
    ["20", "追加受付台数の設定が車両数を超える", "予約済み＋追加受付が2台を超えるため保存できない", "予約済み2台の枠へ追加受付1台を足すと合計3台になります。判定は設定エラーで、保存できません。", ["irr-20-capacity.png"], [], true],
    ["21", "予約・待機がある期間の時間間隔変更", "変更できない理由と対象期間", "2026-12-20から2026-12-22は予約があるため、時間間隔を上書きできません。対象期間は開始日と終了日に残ります。保存済みの別期間は変わりません。", ["irr-21-interval.png"], [], true]
  ];

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function inline(value) {
    var text = esc(String(value || "").replace(/\\([\\`*_{}\[\]()#+\-.!|])/g, "$1"));
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, href) {
      var target = href;
      if (/01_要件定義書\.md/.test(href)) target = "#/contents/req";
      else if (/02_画面・通知・受入確認\.md/.test(href)) target = "#/contents/screens";
      var extra = /^https?:/.test(target) ? ' target="_blank" rel="noopener"' : "";
      return '<a href="' + esc(target) + '"' + extra + ">" + label + "</a>";
    });
    text = text.replace(/`([^`]+)`/g, "<code>$1</code>");
    text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    return text;
  }

  function headingId(text) {
    return text.replace(/\s+/g, "-").replace(/[.#。・、（）()]/g, "").toLowerCase();
  }

  function tableRule(row) {
    var cells = row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|");
    return cells.length > 1 && cells.every(function (cell) { return /^\s*:?-{1,}:?\s*$/.test(cell); });
  }

  function table(rows) {
    var body = rows.filter(function (row) { return !tableRule(row); });
    var html = '<div class="table-wrap"><table>';
    body.forEach(function (row, index) {
      if (tableRule(row)) return;
      var cells = row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|");
      if (cells.every(function (cell) { return /^\s*:?-{1,}:?\s*$/.test(cell); })) return;
      var tag = index === 0 ? "th" : "td";
      html += "<tr>" + cells.map(function (cell) { return "<" + tag + ">" + inline(cell.trim()) + "</" + tag + ">"; }).join("") + "</tr>";
    });
    return html + "</table></div>";
  }

  function renderMd(src, idPrefix) {
    var lines = String(src || "").replace(/\r\n/g, "\n").split("\n");
    var html = "";
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      if (!line.trim()) { i += 1; continue; }
      var heading = /^(#{1,3})\s+(.*)$/.exec(line);
      if (heading) {
        var level = heading[1].length;
        var text = heading[2].trim();
        html += "<h" + level + ' id="' + esc((idPrefix || "") + headingId(text)) + '">' + inline(text) + "</h" + level + ">";
        i += 1;
        continue;
      }
      if (line.trim().charAt(0) === "|") {
        var rows = [];
        while (i < lines.length && lines[i].trim().charAt(0) === "|") {
          rows.push(lines[i]);
          i += 1;
        }
        html += table(rows);
        continue;
      }
      if (/^[-*]\s+/.test(line)) {
        html += "<ul>";
        while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
          html += "<li>" + inline(lines[i].replace(/^[-*]\s+/, "")) + "</li>";
          i += 1;
        }
        html += "</ul>";
        continue;
      }
      if (/^\d+\.\s+/.test(line)) {
        html += "<ol>";
        while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
          html += "<li>" + inline(lines[i].replace(/^\d+\.\s+/, "")) + "</li>";
          i += 1;
        }
        html += "</ol>";
        continue;
      }
      var para = [];
      while (i < lines.length && lines[i].trim() && lines[i].trim().charAt(0) !== "|" && !/^#{1,3}\s+/.test(lines[i]) && !/^[-*]\s+/.test(lines[i]) && !/^\d+\.\s+/.test(lines[i])) {
        para.push(lines[i].trim());
        i += 1;
      }
      html += "<p>" + inline(para.join(" ")) + "</p>";
    }
    return html;
  }

  function banner() {
    return '<div class="mock-banner"><span>操作確認用モック／実際の予約・メール送信は行われません</span><a href="#/contents">目次</a></div>';
  }

  function nav(current) {
    var items = [
      ["home", "目次", "#/contents"],
      ["req", "1. 要件定義書", "#/contents/req"],
      ["screens", "2. 画面・通知・動作確認", "#/contents/screens"],
      ["mock", "3. モック", "#/"],
      ["irregular", "4. イレギュラー時の画面例", "#/contents/irregular"],
      ["schedule", "5. スケジュール", "#/contents/schedule"]
    ];
    return '<nav class="contents-nav">' + items.map(function (item) {
      return '<a href="' + item[2] + '"' + (item[0] === current ? ' aria-current="page"' : "") + ">" + item[1] + "</a>";
    }).join("") + "</nav>";
  }

  function shell(current, body) {
    document.body.classList.add("mode-contents");
    document.body.classList.remove("mode-customer");
    document.body.classList.remove("mode-staff");
    return banner() + '<div class="contents">' + nav(current) + body + "</div>";
  }

  function home() {
    var html = "<h1>目次</h1>";
    html += "<p>送迎予約の内容は、この画面から確認します。要件を読んでからモックを操作し、例外は画面例で見ます。</p>";
    html += '<ol class="contents-order">';
    html += '<li><a href="#/contents/req"><strong>要件定義書</strong></a><span>何を作るか。確定した業務と、画面の前提。<a href="#/contents/req-v2">変更・追加要件（v2）</a></span></li>';
    html += '<li><a href="#/contents/screens"><strong>画面・通知・動作確認</strong></a><span>どの画面で、何を入力し、どの文言を出し、何を合格とするか。</span></li>';
    html += '<li><a href="#/"><strong>モック</strong></a><span>お客さま画面とスタッフ画面を、その場で操作する。</span></li>';
    html += '<li><a href="#/checkin"><strong>オンラインチェックイン・送迎予約はこちら</strong></a><span>規約を確認してから、送迎を使うかどうかを選びます。</span></li>';
    html += '<li><a href="#/contents/irregular"><strong>イレギュラー時の画面例</strong></a><span>満枠、締切、待機、照合など、通常完了以外の画面。</span></li>';
    html += '<li><a href="#/contents/schedule"><strong>スケジュール</strong></a><span>開発スケジュール案。</span></li>';
    html += "</ol>";
    return shell("home", html);
  }

  function shots(files, labels, wide) {
    return files.map(function (file, index) {
      var caption = labels && labels[index] ? labels[index] : "";
      var src = "img/irregular/" + file + "?v=49";
      return '<figure class="shot' + (wide ? " wide" : " narrow") + '"><button type="button" class="shot-open" aria-label="' + esc((caption || "画面例") + "を拡大") + '" data-shot="' + esc(src) + '" data-alt="' + esc(caption || "画面例") + '"><img src="' + esc(src) + '" alt="' + esc(caption || "画面例") + '"></button>' + (caption ? "<figcaption>" + esc(caption) + "</figcaption>" : "") + "</figure>";
    }).join("");
  }

  function closeShot() {
    var layer = document.querySelector(".shot-zoom");
    if (layer) layer.remove();
    document.removeEventListener("keydown", onShotKey);
  }

  function onShotKey(event) {
    if (event.key === "Escape") closeShot();
  }

  function openShot(src, alt, wide) {
    closeShot();
    var layer = document.createElement("div");
    layer.className = "shot-zoom" + (wide ? " wide" : "");
    layer.setAttribute("role", "dialog");
    layer.setAttribute("aria-modal", "true");
    layer.setAttribute("aria-label", alt || "拡大した画面");
    layer.innerHTML = '<button type="button" class="shot-zoom-close">閉じる</button><img src="' + esc(src) + '" alt="' + esc(alt || "画面例") + '">';
    layer.addEventListener("click", function (event) {
      if (event.target === layer || event.target.classList.contains("shot-zoom-close")) closeShot();
    });
    document.body.appendChild(layer);
    document.addEventListener("keydown", onShotKey);
    layer.querySelector(".shot-zoom-close").focus();
  }

  function irregular() {
    var html = "<h1>イレギュラー時の画面例</h1>";
    html += "<p>画像がある例は、2026年11月30日時点の画面です。画像を外した例は、今の操作で再現します。残っている画像はクリックすると拡大します。</p>";
    html += '<div class="table-wrap"><table><thead><tr><th>No.</th><th>イレギュラーな状況</th><th>画面で確認する内容</th></tr></thead><tbody>';
    cases.forEach(function (item) {
      html += '<tr><td><a href="#/contents/irregular/' + item[0] + '">' + item[0] + "</a></td><td>" + esc(item[1]) + "</td><td>" + esc(item[2]) + "</td></tr>";
    });
    html += "</tbody></table></div>";
    html += '<section class="irr-case"><h2>追加の再現</h2><ul class="review-list">';
    html += '<li><a href="#/r/demo-suzuki/resize">代表交代と人数変更</a>（サンプルの2台予約。古い画像はありません）</li>';
    html += "<li>0名にすると、その方向は取消済みになります。送迎不要とは別です。</li>";
    html += "<li>待機中の人数を減らしても、確保していない送迎車は空きにしません。</li>";
    html += '<li><a href="#/checkin">送迎なしのチェックイン</a>は、代表番号・氏名・メール・規約同意だけで完了します。途中で送迎入力をやめても完了は残ります。</li>';
    html += '<li><a href="#/staff/csv">翌日の再照合、前日案内、当日の要確認</a>は、架空サンプルの「初日」「同日の再取込」「翌日」で見ます。</li>';
    html += "</ul></section>";
    cases.forEach(function (item) {
      html += '<section class="irr-case" id="irr-' + item[0] + '"><h2>No.' + item[0] + " " + esc(item[1]) + "</h2>";
      html += "<p>" + esc(item[3]) + "</p>";
      html += shots(item[4], item[5] || [], !!item[6]);
      html += "</section>";
    });
    return shell("irregular", html);
  }

  function schedule() {
    var src = "img/schedule.png?v=53";
    var html = "<h1>スケジュール</h1>";
    html += "<p>オンラインチェックイン・送迎予約の開発スケジュール案です。公開目標は2月18日です。画面をクリックすると拡大します。</p>";
    html += '<figure class="shot wide"><button type="button" class="shot-open" aria-label="開発スケジュール案を拡大" data-shot="' + esc(src) + '" data-alt="オアシスレンタカー オンラインチェックイン・送迎予約 開発スケジュール案"><img src="' + esc(src) + '" alt="オアシスレンタカー オンラインチェックイン・送迎予約 開発スケジュール案"></button></figure>';
    return shell("schedule", html);
  }

  function render(mount, page, anchor) {
    var docs = global.OasisDocs || { req: "", screens: "" };
    var html = "";
    if (page === "req") {
      html = shell("req", '<div class="note-box"><p>このページは統合版1.2です。本文見出しの「統合版1.1」は作成時点の表記で、末尾の更新記録が1.2です。</p><p><a href="#/contents/req-v2">変更・追加要件（v2）</a>は、それより前の差分です。古い資料から削除した第15章と、この完全版の第15章（チェックイン）は別です。</p></div><article class="doc">' + renderMd(docs.req) + "</article>");
    } else if (page === "req-v2") {
      html = shell("req", '<div class="note-box"><p>これは統合版1.2より前の差分です。現在の仕様は<a href="#/contents/req">要件定義書（統合版1.2）</a>です。</p></div><article class="doc">' + renderMd(docs.reqV2 || "", "v2-") + "</article>");
    } else if (page === "screens") {
      html = shell("screens", '<article class="doc">' + renderMd(docs.screens) + "</article>");
    } else if (page === "irregular") {
      html = irregular();
    } else if (page === "schedule") {
      html = schedule();
    } else {
      html = home();
    }
    mount.innerHTML = html;
    closeShot();
    mount.querySelectorAll(".shot-open").forEach(function (button) {
      button.addEventListener("click", function () {
        openShot(button.getAttribute("data-shot"), button.getAttribute("data-alt"), button.closest(".shot").classList.contains("wide"));
      });
    });
    if (page === "irregular" && anchor) {
      var target = document.getElementById("irr-" + anchor);
      if (target && target.scrollIntoView) target.scrollIntoView();
    }
  }

  global.OasisContents = { render: render };
})(typeof globalThis !== "undefined" ? globalThis : window);

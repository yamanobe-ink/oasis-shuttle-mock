(function (global) {
  "use strict";

  var DRAFT_KEY = "oasis-shuttle-draft";
  var LANG_KEY = "oasis-lang";
  var LAST_KEY = "oasis-last";
  var COUNTRIES = [
    ["+81", "日本 +81"], ["+82", "한국 +82"], ["+886", "台灣 +886"], ["+86", "中国 +86"],
    ["+852", "香港 +852"], ["+1", "US +1"], ["+44", "UK +44"], ["+61", "Australia +61"],
    ["+65", "Singapore +65"], ["+66", "ไทย +66"]
  ];
  var ui = { errors: [], slotProblems: [], processing: false, copied: false };
  var root = null;
  var route = null;
  var submitting = false;

  function S() { return global.OasisStore; }
  function I() { return global.OasisI18n; }
  function lang() { return sessionStorage.getItem(LANG_KEY) || "ja"; }
  function t(key, vars) { return I().t(lang(), key, vars); }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function defaultDraft() {
    return {
      mode: "new", lang: lang(), repNo: "", companionNos: [], name: "", email: "",
      phoneCc: "+81", phone: "", outDate: "", inDate: "", note: "",
      pickupChoice: "book", returnChoice: "book",
      pickup: { place: "airport", vehicles: "1", pax: "", luggage: "0", time: "", flightNo: "", flightDate: "", flightTime: "" },
      return: { place: "airport", vehicles: "1", pax: "", luggage: "0", time: "" },
      consent: false, idempotencyKey: "", token: "", side: "", was: "", mode: "new"
    };
  }
  function draft() {
    try {
      var saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "null");
      if (saved && saved.mode === "add" && saved.fields) return saved;
      if (!saved || !saved.pickup || !saved.return) return defaultDraft();
      return saved;
    } catch (e) { return defaultDraft(); }
  }
  function saveDraft(value) { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(value)); }
  function setPath(obj, path, value) {
    var bits = path.split(".");
    var cur = obj;
    for (var i = 0; i < bits.length - 1; i++) {
      if (!cur[bits[i]] || typeof cur[bits[i]] !== "object") cur[bits[i]] = {};
      cur = cur[bits[i]];
    }
    cur[bits[bits.length - 1]] = value;
  }
  function banner() {
    return '<div class="mock-banner"><span>操作確認用モック／実際の予約・メール送信は行われません</span><a href="#/contents">目次</a><a href="#/demo">' + esc(t("reviewLink")) + "</a></div>";
  }
  function header() {
    var langs = [["ja", "日本語"], ["en", "English"], ["zh-Hant", "繁體中文"], ["ko", "한국어"]];
    return '<header class="site-head"><a class="brand" href="#/" data-action="restart"><span class="brand-kicker">Rent a car</span><span class="brand-name">Oasis</span></a><nav class="langs">' +
      langs.map(function (item) {
        return '<button type="button" class="lang' + (lang() === item[0] ? " active" : "") + '" data-action="lang" data-lang="' + item[0] + '">' + item[1] + "</button>";
      }).join("") + "</nav></header>";
  }
  function steps(current) {
    var items = ["notes", "info", "when", "confirm", "done"];
    var labels = ["stepNotes", "stepInfo", "stepWhen", "stepConfirm", "stepDone"];
    var index = items.indexOf(current);
    return '<ol class="steps">' + items.map(function (item, i) {
      var cls = i < index ? "done" : i === index ? "current" : "";
      return '<li class="step ' + cls + '"><span class="n">' + (i < index ? "✓" : i + 1) + "</span>" + esc(t(labels[i])) + "</li>";
    }).join("") + "</ol>";
  }
  function label(text, required, id) {
    return '<label class="label-row"' + (id ? ' for="' + esc(id) + '"' : "") + '><span>' + esc(text) + '</span><span class="' + (required ? "req" : "opt") + '">' + esc(t(required ? "required" : "optional")) + "</span></label>";
  }
  function errText(error) {
    return t(error.key, {
      cap: error.cap,
      vehicles: error.vehicles,
      number: error.number,
      opens: error.opens ? I().formatYmd(lang(), error.opens) : "",
      side: error.side === "pickup" ? t("sidePickup") : error.side === "return" ? t("sideReturn") : (error.side || "")
    });
  }
  function fieldError(field) {
    var found = ui.errors.filter(function (error) { return error.field === field; })[0];
    return found ? '<p class="field-error">' + esc(errText(found)) + "</p>" : "";
  }
  function errorBox() {
    if (!ui.errors.length && !ui.slotProblems.length) return "";
    var items = ui.errors.map(errText);
    if (ui.slotProblems.length) items.push(t("slotBanner"));
    var unique = [];
    items.forEach(function (item) { if (unique.indexOf(item) < 0) unique.push(item); });
    return '<div class="error-summary"><strong>' + esc(t("summaryError")) + "</strong><ul>" + unique.map(function (item) {
      return "<li>" + esc(item) + "</li>";
    }).join("") + "</ul></div>";
  }
  function countries(selected) {
    return COUNTRIES.map(function (item) {
      return '<option value="' + item[0] + '"' + (item[0] === selected ? " selected" : "") + ">" + esc(item[1]) + "</option>";
    }).join("");
  }
  function choiceButtons(side, selected) {
    return '<div class="choices">' + ["book", "none", "later"].map(function (value) {
      var key = value === "book" ? "choiceBook" : value === "none" ? "choiceNone" : "choiceLater";
      return '<button type="button" class="choice' + (selected === value ? " on" : "") + '" data-action="choice" data-side="' + side + '" data-value="' + value + '">' + esc(t(key)) + "</button>";
    }).join("") + "</div>";
  }
  function deadlineWhen(date) {
    var parts = S().jstParts(S().deadlineDate(date));
    var y = parts.year;
    var m = String(Number(parts.month));
    var d = String(Number(parts.day));
    var code = lang();
    if (code === "en") {
      var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return d + " " + months[Number(parts.month) - 1] + " " + y + ", 20:00 (Japan time)";
    }
    if (code === "ko") return y + "년 " + m + "월 " + d + "일 20:00 (일본 시간)";
    return y + "年" + m + "月" + d + "日 20:00（日本時間）";
  }
  function deadlineLine(side, date) {
    if (!date) return "";
    var sideName = t(side === "pickup" ? "sidePickup" : "sideReturn");
    return '<p class="deadline-line">' + esc(t("deadlineLine", { side: sideName, when: deadlineWhen(date) })) + "</p>";
  }
  function deadlineAlert() {
    return '<div class="warn-box deadline-alert"><p>' + esc(t("deadlineClosed")) + '</p><div class="consult-row"><input class="input" readonly value="Sample@example.jp" aria-label="' + esc(t("consultMail")) + '" data-consult-mail><button type="button" class="btn ghost small" data-action="copy-mail">' + esc(ui.copied ? t("copiedMail") : t("copyMail")) + "</button></div></div>";
  }
  function deadlineClosed(date) {
    return !!(date && S().windowState(date).state === "closed");
  }
  function deadlineErrorFor(side) {
    return ui.errors.some(function (error) {
      return error.key === "deadlineClosed" && (!side || error.side === side);
    });
  }
  function windowNote(date) {
    if (!date) return "";
    var state = S().windowState(date);
    if (state.state === "open") return "";
    if (state.state === "tooFar") return '<div class="warn-box"><strong>' + esc(t("tooFarTitle")) + "</strong><p>" + esc(t("tooFarBody", { opens: I().formatYmd(lang(), state.opens) })) + "</p></div>";
    if (state.state === "closed") return deadlineAlert();
    if (state.state === "past") return '<div class="warn-box">' + esc(t("pastBody")) + "</div>";
    return "";
  }
  function blocks(errors) {
    return errors.filter(function (error) {
      return error.key !== "windowClosed" && error.key !== "deadlineClosed";
    });
  }
  function returnPreview(d) {
    if (d.returnChoice !== "book" || !d.inDate || !d.outDate) return null;
    var back = S().windowState(d.inDate);
    var out = S().windowState(d.outDate);
    if (back.state === "tooFar" && out.state === "open") return back;
    return null;
  }
  function toInput(d) {
    return {
      lang: lang(), repNo: d.repNo, companionNos: d.companionNos, name: d.name, email: d.email,
      phoneCc: d.phoneCc, phone: d.phone, outDate: d.outDate, inDate: d.inDate, note: d.note,
      pickupChoice: d.pickupChoice, returnChoice: d.returnChoice, pickup: d.pickup, return: d.return,
      consent: !!d.consent, idempotencyKey: d.idempotencyKey, source: "customer"
    };
  }
  function step1Errors(d) {
    var probe = toInput(d);
    probe.consent = true;
    probe.pickupChoice = "later";
    probe.returnChoice = "later";
    var errors = S().validateNew(probe).filter(function (error) { return error.key !== "consentRequired"; });
    [["pickup", d.pickupChoice, d.outDate], ["return", d.returnChoice, d.inDate]].forEach(function (item) {
      if (item[1] !== "book") return;
      if (item[0] === "return" && returnPreview(d)) return;
      var state = S().windowState(item[2]);
      if (state.state !== "open") {
        var key = "window" + state.state.charAt(0).toUpperCase() + state.state.slice(1);
        errors.push({ field: item[0] + "Choice", key: key, side: item[0], opens: state.opens || "", date: item[2] });
      }
    });
    return errors;
  }
  function carDate(input, fallback) {
    return (input && input.date) || fallback;
  }
  function carSlots(d) {
    var rows = [];
    function add(side, fallback, input, choice) {
      if (choice !== "book" || !input) return;
      if (input.time) rows.push({ side: side, car: "first", date: carDate(input, fallback), time: input.time, units: String(input.vehicles) === "2" && !(input.second && input.second.time) ? Number(input.vehicles) : 1 });
      if (String(input.vehicles) === "2" && input.second && input.second.time) {
        rows.push({ side: side, car: "second", date: carDate(input.second, carDate(input, fallback)), time: input.second.time, units: 1 });
      }
    }
    add("pickup", d.outDate, d.pickup, d.pickupChoice);
    add("return", d.inDate, d.return, d.returnChoice);
    return rows;
  }
  function selectedSlotProblem(d) {
    var totals = {};
    var sides = {};
    carSlots(d).forEach(function (row) {
      var key = row.date + "|" + row.time;
      totals[key] = (totals[key] || 0) + row.units;
      sides[key] = sides[key] || [];
      if (sides[key].indexOf(row.side) < 0) sides[key].push(row.side);
    });
    var problems = [];
    Object.keys(totals).forEach(function (key) {
      var bits = key.split("|");
      var info = S().slotInfo(bits[0], bits[1]);
      if (info.hold || info.available < totals[key]) {
        problems.push({ date: bits[0], time: bits[1], sides: sides[key], capacity: info.capacity, available: info.available, closed: info.capacity === 0, hold: !!info.hold });
      }
    });
    return problems;
  }
  function canWait(d) {
    var problems = selectedSlotProblem(d);
    return problems.length > 0 && problems.every(function (item) { return !item.hold; });
  }

  function otherHold(side, date, time) {
    var d = draft();
    if (!d || d.mode === "add") return 0;
    var total = 0;
    var car = String(side).indexOf("second") >= 0 ? "second" : "first";
    var base = String(side).split(".")[0];
    carSlots(d).forEach(function (row) {
      if (row.date === date && row.time === time && !(row.side === base && row.car === car)) total += row.units;
    });
    return total;
  }
  function timeGrid(side, date, need, selected) {
    need = Number(need) || 1;
    var times = S().timesFor ? S().timesFor(date) : S().TIMES;
    var waits = [];
    var grid = '<div class="time-grid">' + times.map(function (time) {
      var info = S().slotInfo(date, time);
      var remain = info.available - otherHold(side, date, time);
      var stopped = !!info.hold;
      var full = !stopped && remain < need;
      var disabled = stopped || full;
      var label = disabled ? "" : t("availSlot", { n: Math.max(remain, 0) });
      if (full) waits.push(time);
      return '<button type="button" class="time' + (selected === time ? " selected" : "") + (disabled ? " unavailable" : "") + '" data-action="pick-time" data-side="' + side + '" data-time="' + time + '"' + (disabled ? " disabled" : "") + "><b>" + time + "</b>" + (label ? "<small>" + esc(label) + "</small>" : "") + "</button>";
    }).join("") + "</div>";
    if (!waits.length) return grid;
    return grid + '<div class="wait-offers">' + waits.map(function (time) {
      return '<button type="button" class="btn ghost" data-action="pick-wait" data-side="' + side + '" data-time="' + time + '">' + esc(time) + "　" + esc(t("waitAction")) + "</button>";
    }).join("") + "</div>";
  }
  function flightFields(prefix, input, date) {
    return '<div class="field">' + label(t("flightNo"), true) + '<input class="input" data-bind="' + prefix + '.flightNo" value="' + esc(input.flightNo) + '" placeholder="GK305">' + fieldError("flightNo") + "</div>" +
      '<div class="flight-when"><div class="field">' + label(t("flightDate"), true) + '<input class="input" type="date" data-bind="' + prefix + '.flightDate" value="' + esc(input.flightDate || date) + '">' + fieldError("flightDate") + '</div>' +
      '<div class="field">' + label(t("flightTime"), true) + '<input class="input" type="time" data-bind="' + prefix + '.flightTime" value="' + esc(input.flightTime) + '">' + fieldError("flightTime") + "</div></div>";
  }
  function legFields(side, date, input, isPickup) {
    var placeLabel = side === "pickup" ? t("placePickup") : t("placeReturn");
    var timeLabel = side === "pickup" ? t("pickupTimeLabel") : t("returnTimeLabel");
    var html = '<div class="field">' + label(placeLabel, true) +
      '<select class="select" data-bind="' + side + '.place">' +
      '<option value="airport"' + (input.place === "airport" ? " selected" : "") + ">" + esc(t("placeAirport")) + "</option>" +
      '<option value="akamine"' + (input.place === "akamine" ? " selected" : "") + ">" + esc(t("placeAkamine")) + "</option>" +
      "</select>" + fieldError(side + "Place") + "</div>";
    if (isPickup && input.place === "airport") html += flightFields(side, input, date);
    html += '<div class="field">' + label(t("vehicles"), true) + '<div class="choices">' +
      ["1", "2"].map(function (count) {
        return '<label class="radio"><input type="radio" name="' + side + 'Vehicles" data-bind="' + side + '.vehicles" value="' + count + '"' + (String(input.vehicles) === count ? " checked" : "") + "> " + esc(t(count === "1" ? "vehicle1" : "vehicle2")) + "</label>";
      }).join("") + "</div><p class=\"hint\">" + esc(t("vehiclesHint")) + "</p>" + fieldError(side + "Vehicles") + "</div>";
    html += '<div class="field">' + label(t("pax"), true) + '<input class="input" type="number" min="1" step="1" inputmode="numeric" data-bind="' + side + '.pax" value="' + esc(input.pax) + '">' + fieldError(side + "Pax") + "</div>";
    html += '<div class="field">' + label(t("luggage"), true) + '<input class="input" type="number" min="0" step="1" inputmode="numeric" data-bind="' + side + '.luggage" value="' + esc(input.luggage) + '"><p class="hint">' + esc(t("luggageHint")) + "</p>" + fieldError(side + "Luggage") + "</div>";
    html += '<div class="field">' + label(t("shuttleDate"), true) + '<p><strong>' + esc(I().formatYmd(lang(), date)) + "（" + esc(I().weekday(lang(), date)) + "）</strong></p><p class=\"hint\">" + esc(t("dateFixed")) + "</p>" + deadlineLine(side, date) + "</div>";
    html += windowNote(date);
    var win = S().windowState(date);
    if (win.state === "open") {
      var firstNeed = String(input.vehicles) === "2" ? 1 : Number(input.vehicles) || 1;
      html += '<div class="field"><div class="time-head"><strong>' + esc(timeLabel) + "</strong><span class=\"hint\">" + esc(t("pickTime")) + "</span></div>" + timeGrid(side, carDate(input, date), firstNeed, input.time) + fieldError(side + "Time") + "</div>";
    }
    if (String(input.vehicles) === "2") {
      if (!input.second) input.second = { place: input.place || "airport", pax: "", luggage: "0", time: "", date: date, flightNo: "", flightDate: "", flightTime: "" };
      var second = input.second;
      var prefix = side + ".second";
      html += '<section class="section-card"><h2>' + esc(t("carLine", { n: 2 })) + "</h2>";
      html += '<div class="field">' + label(placeLabel, true) + '<select class="select" data-bind="' + prefix + '.place"><option value="airport"' + (second.place === "airport" ? " selected" : "") + ">" + esc(t("placeAirport")) + '</option><option value="akamine"' + (second.place === "akamine" ? " selected" : "") + ">" + esc(t("placeAkamine")) + "</option></select></div>";
      if (isPickup && second.place === "airport") html += flightFields(prefix, second, second.date || date);
      html += '<div class="field">' + label(t("pax"), true) + '<input class="input" type="number" min="1" step="1" data-bind="' + prefix + '.pax" value="' + esc(second.pax) + '"></div>';
      html += '<div class="field">' + label(t("luggage"), true) + '<input class="input" type="number" min="0" step="1" data-bind="' + prefix + '.luggage" value="' + esc(second.luggage || "0") + '"></div>';
      html += '<div class="field">' + label(t("shuttleDate"), true) + '<input class="input" type="date" data-bind="' + prefix + '.date" value="' + esc(second.date || date) + '"></div>';
      var secondDate = second.date || date;
      if (S().windowState(secondDate).state === "open") {
        html += '<div class="field"><div class="time-head"><strong>' + esc(timeLabel) + "</strong></div>" + timeGrid(prefix, secondDate, 1, second.time) + "</div>";
      }
      html += "</section>";
    }
    if (side === "return") html += '<p class="hint">' + esc(t("returnVisit")) + "</p>";
    return html;
  }
  function sideQuiet(choice, date) {
    if (choice === "none") return '<p>' + esc(t("noneLine")) + "</p>";
    var html = '<p>' + esc(t("laterLine")) + "</p>";
    if (date) {
      var state = S().windowState(date);
      if (state.state === "tooFar") html += "<p>" + esc(t("tooFarBody", { opens: I().formatYmd(lang(), state.opens) })) + "</p>";
    }
    return html;
  }
  function statusClass(status) {
    if (status === "booked") return "booked";
    if (status === "later") return "later";
    if (status === "cancelled") return "cancelled";
    return "none";
  }
  function cardFromLeg(booking, side) {
    var leg = booking.legs[side];
    var title = t(side === "pickup" ? "sidePickup" : "sideReturn");
    var html = '<article class="side-card ' + statusClass(leg.status) + '"><p class="kicker">' + (side === "pickup" ? "PICKUP" : "RETURN") + '</p><div class="label-row"><h2>' + esc(title) + '</h2><span class="badge ' + statusClass(leg.status) + '">' + esc(I().statusName(lang(), leg.status)) + "</span></div>";
    if (leg.status === "not_needed") html += "<p>" + esc(t("noneLine")) + "</p>";
    else if (leg.status === "later") {
      html += "<p>" + esc(t("laterLine")) + "</p>";
      var date = side === "pickup" ? booking.outDate : booking.inDate;
      var state = S().windowState(date);
      if (state.state === "tooFar") html += "<p>" + esc(t("tooFarBody", { opens: I().formatYmd(lang(), state.opens) })) + "</p>";
    } else if (leg.details && leg.details.length) {
      leg.details.forEach(function (detail, index) {
        html += "<h3>" + esc(t("carLine", { n: index + 1 })) + " / " + esc(I().statusName(lang(), detail.status)) + "</h3>";
        html += '<div class="when-main"><span class="date">' + esc(I().formatYmd(lang(), detail.date)) + '</span><span class="clock">' + esc(detail.time || "") + "</span></div>";
        html += kv(side === "pickup" ? t("placePickup") : t("placeReturn"), I().placeName(lang(), detail.place));
        html += kv(t("pax"), t("people", { n: detail.pax }));
        html += kv(t("luggage"), t("luggageCount", { n: detail.luggage }));
        if (detail.flightNo) html += kv(t("flightLabel"), detail.flightNo + " / " + I().formatYmd(lang(), detail.flightDate) + " " + detail.flightTime);
        if (side === "return" && detail.time && detail.status !== "cancelled") {
          var bits = detail.time.split(":");
          var total = Number(bits[0]) * 60 + Number(bits[1]) - 10;
          if (total < 0) total = 0;
          var arrive = ("0" + Math.floor(total / 60)).slice(-2) + ":" + ("0" + (total % 60)).slice(-2);
          html += '<p class="hint">' + esc(t("returnVisitTime", { time: detail.time, arrive: arrive })) + "</p>";
        }
      });
    } else {
      html += '<div class="when-main"><span class="date">' + esc(I().formatYmd(lang(), leg.date)) + '</span><span class="clock">' + esc(leg.time || "") + "</span></div>";
      html += '<p class="hint">' + esc(side === "return" ? t("returnTimeLabel") : t("pickupTimeLabel")) + "</p>";
      html += kv(side === "pickup" ? t("placePickup") : t("placeReturn"), I().placeName(lang(), leg.place));
      html += kv(t("vehicles"), t("vehicleCount", { n: leg.vehicles }));
      html += kv(t("pax"), t("people", { n: leg.pax }));
      html += kv(t("luggage"), t("luggageCount", { n: leg.luggage }));
      if (leg.flightNo) html += kv(t("flightLabel"), leg.flightNo + " / " + I().formatYmd(lang(), leg.flightDate) + " " + leg.flightTime);
      if (side === "return" && leg.time) html += '<p class="hint">' + esc(t("returnVisitTime", { time: leg.time, arrive: "" })) + "</p>";
    }
    return html + "</article>";
  }
  function cardFromDraft(d, side) {
    var choice = side === "pickup" ? d.pickupChoice : d.returnChoice;
    var input = d[side];
    var date = side === "pickup" ? d.outDate : d.inDate;
    var status = choice === "book" ? "booked" : choice === "none" ? "not_needed" : "later";
    var fake = {
      outDate: d.outDate, inDate: d.inDate,
      legs: { pickup: {}, return: {} }
    };
    fake.legs[side] = {
      status: status, place: input.place, vehicles: input.vehicles, pax: input.pax, luggage: input.luggage,
      date: date, time: input.time, flightNo: input.flightNo, flightDate: input.flightDate, flightTime: input.flightTime
    };
    fake.legs[side === "pickup" ? "return" : "pickup"] = { status: "later" };
    var html = cardFromLeg(fake, side);
    if (choice === "book" && !ui.processing && (deadlineClosed(date) || deadlineErrorFor(side))) html += deadlineAlert();
    return html;
  }
  function kv(labelText, value) {
    return '<div class="kv"><span>' + esc(labelText) + "</span><strong>" + esc(value || "") + "</strong></div>";
  }
  function noticeListHtml() {
    var keys = ["notice1", "notice2", "notice3", "notice4", "noticeDeadline", "notice5", "notice6", "notice7", "notice8", "noticeLate", "noticeLateHow"];
    return keys.map(function (key) {
      return "<li>" + esc(t(key)) + "</li>";
    }).join("") + '<li>' + esc(t("noticeTaxi")) + ' <a href="#/guide/taxi">' + esc(t("noticeTaxiLink")) + "</a></li>";
  }
  function notices() {
    return '<section class="section-card"><h2>' + esc(t("noticesTitle")) + '</h2><ul class="notices">' + noticeListHtml() + '</ul><label class="check"><input type="checkbox" data-bind="consent"' + (draft().consent ? " checked" : "") + "> " + esc(t("consent")) + "</label>" + fieldError("consent") + "</section>";
  }
  function arrivalWarn(d) {
    var input = d.pickup;
    if (d.pickupChoice !== "book" || input.place !== "airport" || !input.flightDate || !input.flightTime || !input.time) return "";
    if (input.flightDate === d.outDate && input.flightTime > input.time) return '<div class="warn-box">' + esc(t("arrivalWarn")) + "</div>";
    return "";
  }
  function pickupPlacesOf(booking) {
    var leg = booking.legs && booking.legs.pickup;
    if (!leg) return [];
    var ok = { booked: 1, alphard: 1, waiting: 1, taxi_wait: 1 };
    var details = (leg.details && leg.details.length) ? leg.details : (ok[leg.status] ? [{ status: leg.status, place: leg.place }] : []);
    var places = [];
    details.forEach(function (detail) {
      if (!ok[detail.status] || !detail.place || places.indexOf(detail.place) >= 0) return;
      places.push(detail.place);
    });
    return places;
  }
  function airportGuide() {
    return '<section class="section-card meeting"><p><a href="img/airport/airport-meeting-ja.pdf" target="_blank" rel="noopener">' + esc(t("guidePdfLink")) + "</a></p></section>";
  }
  function akamineGuide() {
    return '<section class="section-card meeting"><h3>' + esc(t("guideAkamineTitle")) + "</h3><p>" + esc(t("guideAkamineBody")) + '</p><p><a href="https://maps.app.goo.gl/1HtRxMHYUZ1FvQtr7" target="_blank" rel="noopener">https://maps.app.goo.gl/1HtRxMHYUZ1FvQtr7</a></p></section>';
  }
  function placeGuide(booking) {
    var places = pickupPlacesOf(booking);
    var html = "";
    if (places.indexOf("airport") >= 0) html += airportGuide();
    if (places.indexOf("akamine") >= 0) html += akamineGuide();
    return html;
  }
  function footer() {
    return '<p class="footer-links"><a href="#/staff">' + esc(t("staffFooter")) + "</a></p>";
  }
  function shell(step, body) {
    return banner() + '<div class="phone">' + header() + (step ? steps(step) : "") + '<main class="page">' + body + footer() + "</main></div>";
  }

  function notesPage() {
    var d = draft();
    if (d.mode !== "new") { d = defaultDraft(); saveDraft(d); }
    var html = '<p class="eyebrow">PLEASE READ</p><h1>' + esc(t("notesTitle")) + '</h1><p class="lead">' + esc(t("notesLead")) + "</p>" + errorBox();
    html += '<form data-form="customer"><section class="section-card"><h2>' + esc(t("noticesTitle")) + '</h2><ul class="notices">' + noticeListHtml() + "</ul>";
    html += '<label class="check"><input type="checkbox" data-bind="consent"' + (d.consent ? " checked" : "") + "> " + esc(t("consent")) + "</label>" + fieldError("consent") + "</section>";
    html += '<div class="actions"><button type="button" class="btn primary" data-action="next-notes">' + esc(t("notesNext")) + "</button></div></form>";
    return shell("notes", html);
  }
  function guidePage(topic) {
    var title = topic === "taxi" ? t("taxiGuideTitle") : t("notesTitle");
    var body = topic === "taxi" ? t("taxiGuideBody") : "";
    return shell("", '<h1>' + esc(title) + '</h1><div class="lead" style="white-space:pre-wrap">' + esc(body) + '</div><div class="actions"><a class="btn primary" href="#/reserve/notes">' + esc(t("guideBack")) + "</a></div>");
  }
  function infoPage() {
    var d = draft();
    if (d.mode !== "new") { d = defaultDraft(); saveDraft(d); }
    var today = S().todayYmd();
    var min = S().earliestBookableDate();
    var max = S().maxBookableDate();
    var far = S().addCalendarMonths(today, 14);
    var preview = returnPreview(d);
    var html = '<p class="eyebrow">AIRPORT TRANSFER</p><h1>' + esc(t("title")) + "</h1><p class=\"lead\">" + esc(t("lead")) + "</p>" + errorBox();
    html += '<form data-form="customer">';
    html += '<div class="field">' + label(t("repNo"), true, "repNo") + '<input class="input" id="repNo" data-bind="repNo" value="' + esc(d.repNo) + '" placeholder="' + esc(t("repPh")) + '"><p class="hint">' + esc(t("repHint")) + "</p>" + fieldError("repNo") + fieldError("companions") + "</div>";
    html += '<div class="field">' + label(t("companions"), false) + '<p class="hint">' + esc(t("companionsHint")) + "</p>";
    (d.companionNos || []).forEach(function (no, index) {
      html += '<div class="split" style="margin-top:8px"><input class="input" data-companion="' + index + '" value="' + esc(no) + '" placeholder="' + esc(t("companionPh")) + '"><button type="button" class="btn ghost" data-action="remove-companion" data-index="' + index + '">' + esc(t("remove")) + "</button></div>";
    });
    html += '<button type="button" class="btn ghost" data-action="add-companion" style="margin-top:8px">' + esc(t("addCompanion")) + "</button></div>";
    html += '<div class="field">' + label(t("name"), true, "guestName") + '<input class="input" id="guestName" data-bind="name" value="' + esc(d.name) + '"><p class="hint">' + esc(t("nameHint")) + "</p>" + fieldError("name") + "</div>";
    html += '<div class="field">' + label(t("email"), true, "guestEmail") + '<input class="input" id="guestEmail" type="email" data-bind="email" value="' + esc(d.email) + '"><p class="hint">' + esc(t("emailHint")) + "</p>" + fieldError("email") + "</div>";
    html += '<div class="field">' + label(t("phone"), true, "guestPhone") + '<div class="phone-row"><select class="select" data-bind="phoneCc" aria-label="' + esc(t("phone")) + '">' + countries(d.phoneCc) + '</select><input class="input" id="guestPhone" data-bind="phone" value="' + esc(d.phone) + '" placeholder="90-1234-5678"></div>' + fieldError("phone") + "</div>";
    var rentalMin = d.pickupChoice === "book" ? min : S().addDays(today, -370);
    html += '<div class="field">' + label(t("outDate"), true, "outDate") + '<input class="input" id="outDate" type="date" data-bind="outDate" min="' + rentalMin + '" max="' + max + '" value="' + esc(d.outDate) + '">' + (d.pickupChoice === "book" ? "" : '<p class="hint">' + esc(t("pastRentalHint")) + "</p>") + fieldError("outDate") + fieldError("pickupChoice") + "</div>";
    html += '<div class="field">' + label(t("inDate"), true) + '<input class="input" type="date" data-bind="inDate" min="' + esc(d.outDate || min) + '" max="' + far + '" value="' + esc(d.inDate) + '"><p class="hint">' + esc(t("dateHint")) + "</p>" + fieldError("inDate") + fieldError("returnChoice") + "</div>";
    html += '<div class="info-box">' + esc(t("roundTripHint")) + "</div>";
    html += '<div class="field"><div class="section-card"><h2>' + esc(t("pickupSection")) + "</h2>" + choiceButtons("pickup", d.pickupChoice) + (d.pickupChoice === "book" ? deadlineLine("pickup", d.outDate) + windowNote(d.outDate) : "") + "</div></div>";
    html += '<div class="field"><div class="section-card"><h2>' + esc(t("returnSection")) + "</h2>" + choiceButtons("return", d.returnChoice) + (preview ? '<div class="warn-box"><strong>' + esc(t("tooFarTitle")) + "</strong><p>" + esc(t("tooFarBody", { opens: I().formatYmd(lang(), preview.opens) })) + "</p></div>" : "") + (d.returnChoice === "book" ? deadlineLine("return", d.inDate) + windowNote(d.inDate) : "") + "</div></div>";
    html += '<div class="field">' + label(t("note"), false) + '<textarea class="textarea" data-bind="note">' + esc(d.note) + '</textarea><p class="hint">' + esc(t("noteHint")) + "</p></div>";
    var nextLabel = d.pickupChoice === "book" || (d.returnChoice === "book" && !preview) ? t("nextWhen") : t("nextConfirm");
    html += '<div class="actions"><button type="button" class="btn primary" data-action="next-info">' + esc(nextLabel) + "</button></div></form>";
    return shell("info", html);
  }

  function whenPage() {
    var d = draft();
    var html = '<p class="eyebrow">PICKUP SCHEDULE</p><h1>' + esc(t("stepWhen")) + "</h1><p class=\"lead\">" + esc(t("timeNote")) + "</p>" + errorBox();
    var later = d.returnChoice === "later" ? S().windowState(d.inDate) : null;
    if (later && later.state === "tooFar") html += '<div class="warn-box"><strong>' + esc(t("tooFarTitle")) + "</strong><p>" + esc(t("tooFarBody", { opens: I().formatYmd(lang(), later.opens) })) + "</p></div>";
    html += '<form data-form="customer">';
    html += '<section class="section-card"><h2>' + esc(t("pickupSection")) + "</h2>" + (d.pickupChoice === "book" ? legFields("pickup", d.outDate, d.pickup, true) : sideQuiet(d.pickupChoice, d.outDate)) + "</section>";
    html += '<section class="section-card"><h2>' + esc(t("returnSection")) + "</h2>" + (d.returnChoice === "book" ? legFields("return", d.inDate, d.return, false) : sideQuiet(d.returnChoice, d.inDate)) + "</section>";
    if (d.outDate && d.outDate === d.inDate) html += '<p class="hint">' + esc(t("sameDayNote")) + "</p>";
    html += '<div class="actions row"><a class="btn ghost" href="#/reserve/info">' + esc(t("back")) + '</a><button type="button" class="btn primary" data-action="next-when">' + esc(t("nextConfirm")) + "</button></div></form>";
    return shell("when", html);
  }

  function confirmPage() {
    var d = draft();
    var html = '<p class="eyebrow">CONFIRM YOUR BOOKING</p><h1>' + esc(t("confirmTitle")) + "</h1><p class=\"lead\">" + esc(t("confirmLead")) + "</p>" + errorBox() + arrivalWarn(d);
    html += cardFromDraft(d, "pickup") + cardFromDraft(d, "return");
    html += '<section class="section-card"><h2>' + esc(t("name")) + "</h2>" + kv(t("repNo"), d.repNo) + kv(t("companions"), (d.companionNos || []).filter(Boolean).join(", ") || t("noneShort")) + kv(t("name"), d.name) + kv(t("email"), d.email) + kv(t("phone"), d.phoneCc + " " + d.phone) + kv(t("note"), d.note || t("noneShort")) + '<a href="#/reserve/info">' + esc(t("editInput")) + "</a></section>";
    html += '<form data-form="customer"><p class="hint">' + esc(t("agreedNote")) + ' <a href="#/reserve/notes">' + esc(t("reviewNotes")) + "</a></p><p class=\"hint\">" + esc(t("submitNote")) + "</p>";
    if (ui.processing) html += '<div class="info-box" role="status">' + esc(t("processing")) + "</div>";
    else if (deadlineClosed(d.pickupChoice === "book" ? d.outDate : "") || deadlineClosed(d.returnChoice === "book" ? d.inDate : "") || deadlineErrorFor("")) html += deadlineAlert();
    if (!ui.processing && canWait(d)) html += '<div class="info-box">' + esc(t("waitNote")) + "</div>";
    html += '<div class="actions row"><a class="btn ghost" href="' + ((d.pickupChoice === "book" || d.returnChoice === "book") ? "#/reserve/when" : "#/reserve/info") + '">' + esc(t("editWhen")) + '</a>';
    if (canWait(d) && !ui.processing) html += '<button type="button" class="btn primary" data-action="submit-wait">' + esc(t("waitAction")) + "</button>";
    html += '<button type="button" class="btn primary" data-action="submit-new"' + (ui.processing ? " disabled" : "") + ">" + esc(ui.processing ? t("processingShort") : t("submit")) + "</button></div></form>";
    return shell("confirm", html);
  }

  function donePage() {
    var last = null;
    try { last = JSON.parse(sessionStorage.getItem(LAST_KEY) || "null"); } catch (e) { last = null; }
    var booking = last && S().findByToken(last.token);
    if (!booking) return shell("done", '<h1>' + esc(t("notFound")) + '</h1><a class="btn primary" href="#/">' + esc(t("newBooking")) + "</a>");
    var waiting = booking.legs.pickup.status === "waiting" || booking.legs.pickup.status === "taxi_wait" || booking.legs.return.status === "waiting" || booking.legs.return.status === "taxi_wait";
    var html = '<div class="center"><div class="done-mark" aria-hidden="true">✓</div><p class="eyebrow">BOOKING COMPLETE</p><h1>' + esc(waiting ? t("doneWaitTitle") : t("doneTitle")) + "</h1><p class=\"lead\">" + esc(waiting ? t("doneWaitLead") : t("doneLead")) + "</p></div>";
    html += cardFromLeg(booking, "pickup") + cardFromLeg(booking, "return");
    html += placeGuide(booking);
    html += '<div class="' + (last.mailOk ? "ok-box" : "warn-box") + '">' + esc(last.mailOk ? t("mailOk") : t("mailFail")) + "<br>" + esc(booking.email) + "</div>";
    html += '<div class="actions"><a class="btn primary" href="#/r/' + esc(booking.token) + '">' + esc(t("viewBooking")) + '</a><a class="btn ghost" href="#/r/' + esc(booking.token) + '/mail">' + esc(t("viewMail")) + '</a><a href="#/" data-action="restart">' + esc(t("newBooking")) + "</a></div>";
    return shell("done", html);
  }

  function viewPage(token) {
    var booking = S().findByToken(token);
    if (!booking) return shell("", '<h1>' + esc(t("notFound")) + "</h1>");
    var html = '<p class="eyebrow">YOUR BOOKING</p><h1>' + esc(t("viewTitle")) + "</h1>" + errorBox();
    html += cardFromLeg(booking, "pickup") + actionsFor(booking, "pickup");
    html += cardFromLeg(booking, "return") + actionsFor(booking, "return");
    html += placeGuide(booking);
    html += '<p><a href="#/r/' + esc(token) + '/mail">' + esc(t("viewMail")) + "</a></p>";
    return shell("", html);
  }
  function canCustomerCancel(booking, side) {
    var leg = booking.legs[side];
    if (!leg || leg.status === "later" || leg.status === "cancelled") return false;
    if (leg.status === "not_needed") return true;
    return true;
  }
  function actionsFor(booking, side) {
    var leg = booking.legs[side];
    var token = booking.token;
    var details = (leg.details || []).filter(function (detail) {
      return detail.status === "booked" || detail.status === "waiting" || detail.status === "taxi_wait" || detail.status === "alphard";
    });
    if (details.length) {
      return details.map(function (detail, index) {
        return '<p><a class="btn danger" href="#/r/' + esc(token) + "/cancel/" + side + "/" + esc(detail.id) + '">' + esc(t("carLine", { n: index + 1 })) + " / " + esc(t("cancelAction")) + "</a></p>";
      }).join("");
    }
    if (leg.status === "booked" || leg.status === "not_needed") {
      if (!canCustomerCancel(booking, side)) return '<p class="hint">' + esc(t("cancelClosed")) + "</p>";
      return '<p><a class="btn danger" href="#/r/' + esc(token) + "/cancel/" + side + '">' + esc(t("cancelAction")) + "</a></p>";
    }
    if (leg.status === "later") return '<p><a class="btn primary" href="#/r/' + esc(token) + "/book/" + side + '">' + esc(t("bookAction")) + "</a></p>";
    if (leg.status === "cancelled") return '<p><a class="btn primary" href="#/r/' + esc(token) + "/book/" + side + '">' + esc(t("rebookAction")) + "</a></p>";
    return "";
  }

  function cancelPage(token, side, detailId) {
    var booking = S().findByToken(token);
    if (!booking) return shell("", '<h1>' + esc(t("notFound")) + "</h1>");
    var sideName = t(side === "pickup" ? "sidePickup" : "sideReturn");
    var html = '<h1>' + esc(t("cancelTitle")) + "</h1><p class=\"lead\">" + esc(t("cancelLead", { side: sideName })) + "</p>" + errorBox();
    html += cardFromLeg(booking, side);
    html += '<div class="warn-box">' + esc(t("cancelWarn")) + "</div><p>" + esc(t("cancelOther")) + "</p>";
    html += '<div class="actions row"><a class="btn ghost" href="#/r/' + esc(token) + '">' + esc(t("back")) + '</a><button type="button" class="btn danger" data-action="cancel-do" data-token="' + esc(token) + '" data-side="' + side + '" data-detail="' + esc(detailId || "") + '">' + esc(t("cancelDo")) + "</button></div>";
    return shell("", html);
  }
  function cancelledPage(token, side) {
    var booking = S().findByToken(token);
    if (!booking) return shell("", '<h1>' + esc(t("notFound")) + "</h1>");
    var sideName = t(side === "pickup" ? "sidePickup" : "sideReturn");
    return shell("", '<div class="center"><div class="done-mark">✓</div><h1>' + esc(t("cancelledTitle")) + "</h1><p>" + esc(t("cancelledLead", { side: sideName })) + '</p></div>' + cardFromLeg(booking, "pickup") + cardFromLeg(booking, "return") + '<div class="actions"><a class="btn primary" href="#/r/' + esc(token) + '">' + esc(t("backToBooking")) + '</a><a class="btn ghost" href="#/r/' + esc(token) + "/book/" + side + '">' + esc(t("rebookAction")) + "</a></div>");
  }

  function ensureSide(token, side) {
    var d = draft();
    if (d.mode === "add" && d.token === token && d.side === side && d.fields) return d;
    var booking = S().findByToken(token);
    d = {
      mode: "add", token: token, side: side, lang: lang(), consent: false,
      idempotencyKey: "side-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      was: booking ? booking.legs[side].status : "",
      fields: { place: "airport", vehicles: "1", pax: "", luggage: "0", time: "", flightNo: "", flightDate: booking ? (side === "pickup" ? booking.outDate : booking.inDate) : "", flightTime: "" }
    };
    saveDraft(d);
    return d;
  }
  function bookPage(token, side, extra) {
    var booking = S().findByToken(token);
    if (!booking) return shell("", '<h1>' + esc(t("notFound")) + "</h1>");
    var leg = booking.legs[side];
    if (!leg || (leg.status !== "later" && leg.status !== "cancelled")) {
      return shell("", '<h1>' + esc(t("sideNotOpen")) + '</h1><a href="#/r/' + esc(token) + '">' + esc(t("backToBooking")) + "</a>");
    }
    var d = ensureSide(token, side);
    var sideName = t(side === "pickup" ? "sidePickup" : "sideReturn");
    var date = side === "pickup" ? booking.outDate : booking.inDate;
    if (extra === "done") return donePage();
    if (extra === "confirm") {
      var input = d.fields;
      var fakeDraft = { pickupChoice: side === "pickup" ? "book" : "none", returnChoice: side === "return" ? "book" : "none", outDate: booking.outDate, inDate: booking.inDate, pickup: side === "pickup" ? input : { place: "", vehicles: "", pax: "", luggage: "", time: "" }, return: side === "return" ? input : { place: "", vehicles: "", pax: "", luggage: "", time: "" }, consent: d.consent };
      var html = '<h1>' + esc(t(d.was === "cancelled" ? "rebookTitle" : "addTitle")) + "</h1>" + errorBox();
      html += cardFromLeg(booking, side === "pickup" ? "return" : "pickup");
      html += cardFromDraft(fakeDraft, side);
      html += '<form data-form="customer">' + notices().replace('data-bind="consent"', 'data-bind="consent"');
      if (ui.processing) html += '<div class="info-box" role="status">' + esc(t("processing")) + "</div>";
      else if (deadlineClosed(date) || deadlineErrorFor(side)) html += deadlineAlert();
      html += '<div class="actions row"><a class="btn ghost" href="#/r/' + esc(token) + "/book/" + side + '">' + esc(t("back")) + '</a><button type="button" class="btn primary" data-action="submit-side" data-token="' + esc(token) + '" data-side="' + side + '"' + (ui.processing ? " disabled" : "") + ">" + esc(ui.processing ? t("processingShort") : t("submit")) + "</button></div></form>";
      return shell("", html);
    }
    var form = sideFields(side, date, d.fields);
    var page = '<p class="lead">' + esc(t(d.was === "cancelled" ? "rebookLead" : "addLead", { side: sideName })) + "</p><p class=\"hint\">" + esc(t("addLangNote")) + "</p>" + errorBox() + '<form data-form="customer">' + form + '<div class="actions row"><a class="btn ghost" href="#/r/' + esc(token) + '">' + esc(t("back")) + '</a><button type="button" class="btn primary" data-action="side-next" data-token="' + esc(token) + '" data-side="' + side + '">' + esc(t("nextConfirm")) + "</button></div></form>";
    return shell("", '<h1>' + esc(t(d.was === "cancelled" ? "rebookTitle" : "addTitle")) + "</h1>" + page);
  }
  function sideFields(side, date, input) {
    var placeLabel = side === "pickup" ? t("placePickup") : t("placeReturn");
    var timeLabel = side === "pickup" ? t("pickupTimeLabel") : t("returnTimeLabel");
    var html = '<section class="section-card">';
    html += '<div class="field">' + label(placeLabel, true) + '<select class="select" data-bind="fields.place"><option value="airport"' + (input.place === "airport" ? " selected" : "") + ">" + esc(t("placeAirport")) + '</option><option value="akamine"' + (input.place === "akamine" ? " selected" : "") + ">" + esc(t("placeAkamine")) + "</option></select>" + fieldError("pickupPlace") + fieldError("returnPlace") + fieldError(side + "Place") + "</div>";
    if (side === "pickup" && input.place === "airport") html += flightFields("fields", input, date);
    html += '<div class="field">' + label(t("vehicles"), true) + '<div class="choices">' + ["1", "2"].map(function (count) {
      return '<label class="radio"><input type="radio" name="sideVehicles" data-bind="fields.vehicles" value="' + count + '"' + (String(input.vehicles) === count ? " checked" : "") + "> " + esc(t(count === "1" ? "vehicle1" : "vehicle2")) + "</label>";
    }).join("") + '</div><p class="hint">' + esc(t("vehiclesHint")) + "</p></div>";
    html += '<div class="field">' + label(t("pax"), true) + '<input class="input" type="number" min="1" step="1" data-bind="fields.pax" value="' + esc(input.pax) + '">' + fieldError(side + "Pax") + "</div>";
    html += '<div class="field">' + label(t("luggage"), true) + '<input class="input" type="number" min="0" step="1" data-bind="fields.luggage" value="' + esc(input.luggage) + '"><p class="hint">' + esc(t("luggageHint")) + "</p>" + fieldError(side + "Luggage") + "</div>";
    html += '<div class="field">' + label(t("shuttleDate"), true) + "<p><strong>" + esc(I().formatYmd(lang(), date)) + "</strong></p><p class=\"hint\">" + esc(t("dateFixed")) + "</p>" + deadlineLine(side, date) + "</div>";
    html += windowNote(date);
    if (S().windowState(date).state === "open") {
      html += '<div class="field"><div class="time-head"><strong>' + esc(timeLabel) + "</strong></div>" + timeGrid("fields", date, input.vehicles, input.time) + fieldError(side + "Time") + "</div>";
    }
    if (side === "return") html += '<p class="hint">' + esc(t("returnVisit")) + "</p>";
    return html + "</section>";
  }

  function mailPage(token) {
    var booking = S().findByToken(token);
    if (!booking) return shell("", '<h1>' + esc(t("notFound")) + "</h1>");
    var emails = S().emailsFor(booking.id);
    var html = '<h1>' + esc(t("mailTitle")) + "</h1>";
    if (!emails.length) html += '<p class="hint">' + esc(t("mailFail")) + "</p>";
    emails.filter(function (mail) { return mail.role === "customer"; }).forEach(function (mail) {
      var live = I().buildMail(booking, { kind: mail.kind || "confirm", side: mail.side || "both" }, "customer");
      html += '<article class="mail-card"><p class="kicker">' + esc(t("mailCustomer")) + "</p><h2>" + esc(live.subject) + "</h2><p>" + esc(mail.to) + "</p><p>" + esc(mail.status === "sent" ? t("mailSent") : t("mailFailed")) + "</p><pre>" + linkify(live.body) + "</pre></article>";
    });
    html += '<a class="btn ghost" href="#/r/' + esc(token) + '">' + esc(t("backToBooking")) + "</a>";
    return shell("", html);
  }
  function linkify(body) {
    return esc(body).split("\n").map(function (line) {
      if (/^#\/[A-Za-z0-9\-/]+$/.test(line)) return '<a href="' + line + '">' + line + "</a>";
      if (/^https?:\/\/\S+$/.test(line)) return '<a href="' + line + '" target="_blank" rel="noopener">' + line + "</a>";
      if (/^img\/airport\/airport-meeting-ja\.pdf$/.test(line)) return '<a href="' + line + '" target="_blank" rel="noopener">' + line + "</a>";
      return line;
    }).join("<br>");
  }

  function paint() {
    if (!root || !route) return;
    if (route.name === "flow" && draft().mode === "add") saveDraft(defaultDraft());
    var html = "";
    if (route.name === "guide") {
      html = guidePage(route.topic);
    } else if (route.name === "flow") {
      var step = route.step || "notes";
      if ((step === "info" || step === "when" || step === "confirm") && !draft().consent) {
        location.hash = "#/reserve/notes";
        return;
      }
      if (step === "notes") html = notesPage();
      else if (step === "when") html = whenPage();
      else if (step === "confirm") html = confirmPage();
      else if (step === "done") html = donePage();
      else html = infoPage();
    } else if (route.action === "cancel") html = cancelPage(route.token, route.side, route.extra);
    else if (route.action === "cancelled") html = cancelledPage(route.token, route.side);
    else if (route.action === "book") html = bookPage(route.token, route.side, route.extra);
    else if (route.action === "mail") html = mailPage(route.token);
    else html = viewPage(route.token);
    var kept = window.scrollY;
    root.innerHTML = html;
    document.body.classList.add("mode-customer");
    document.body.classList.remove("mode-staff");
    document.documentElement.lang = lang();
    if (scrollMode === "keep") window.scrollTo(0, kept);
    else if (scrollMode === "error") {
      var target = document.querySelector(".error-summary") || document.querySelector(".field-error");
      if (target) target.scrollIntoView({ block: "start" });
      else window.scrollTo(0, 0);
    } else window.scrollTo(0, 0);
    scrollMode = "route";
    lastDeadlineSig = deadlineSignature();
    var dialog = document.querySelector(".modal");
    if (dialog) {
      dialog.tabIndex = -1;
      var opener = dialog.querySelector("button, input, a[href]") || dialog;
      opener.focus();
    }
  }

  function remember(result, kind) {
    sessionStorage.setItem(LAST_KEY, JSON.stringify({ token: result.booking.token, mailOk: !!result.mailOk, kind: kind }));
  }
  function nextNotes() {
    var d = draft();
    if (d.mode !== "new") { d = defaultDraft(); saveDraft(d); }
    if (!d.consent) {
      ui.errors = [{ field: "consent", key: "consentRequired" }];
      paint();
      return;
    }
    ui.errors = [];
    saveDraft(d);
    location.hash = "#/reserve/info";
  }
  function nextInfo() {
    var d = draft();
    d.lang = lang();
    var preview = returnPreview(d);
    if (preview) d.returnChoice = "later";
    saveDraft(d);
    ui.errors = step1Errors(d);
    ui.slotProblems = [];
    if (blocks(ui.errors).length) { scrollMode = "error"; paint(); return; }
    var skipWhen = d.pickupChoice !== "book" && d.returnChoice !== "book";
    location.hash = skipWhen ? "#/reserve/confirm" : "#/reserve/when";
  }
  function nextWhen() {
    var d = draft();
    if (!d.idempotencyKey) d.idempotencyKey = "idem-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    d.pickup.flightDate = d.pickup.flightDate || d.outDate;
    saveDraft(d);
    var probe = toInput(d);
    probe.consent = true;
    ui.errors = S().validateNew(probe).filter(function (error) { return error.key !== "consentRequired"; });
    ui.slotProblems = blocks(ui.errors).length ? [] : selectedSlotProblem(d);
    var deadlineOnly = ui.errors.some(function (error) { return error.key === "windowClosed" || error.key === "deadlineClosed"; }) && !blocks(ui.errors).length;
    if (blocks(ui.errors).length || (ui.slotProblems.length && !deadlineOnly && !canWait(d))) { scrollMode = "error"; paint(); return; }
    location.hash = "#/reserve/confirm";
  }
  function showResult(result, kind) {
    submitting = false;
    ui.processing = false;
    if (!result.ok) {
      ui.errors = result.errors || [];
      ui.slotProblems = result.slotProblems || [];
      scrollMode = "error";
      paint();
      return;
    }
    remember(result, kind);
    location.hash = "#/reserve/done";
  }
  function processingWait() {
    var delays = S().demoDelays();
    return delays.receiveMs || delays.saveMs || delays.mailMs ? 700 : 0;
  }
  function submitNew(asWait) {
    if (submitting) return;
    submitting = true;
    ui.processing = true;
    ui.errors = [];
    ui.slotProblems = [];
    var d = draft();
    if (!d.idempotencyKey) d.idempotencyKey = "idem-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    d.lang = lang();
    saveDraft(d);
    var input = toInput(d);
    input.asWait = !!asWait;
    paint();
    var opened = S().openReceipt("new", input, S().fingerprintNew(input));
    if (opened.duplicate) { showResult(opened.result, "confirm"); return; }
    setTimeout(function () {
      showResult(S().finalizeNew(input, opened.receipt.id), "confirm");
    }, processingWait());
  }
  function sideNext(token, side) {
    var d = ensureSide(token, side);
    var booking = S().findByToken(token);
    var date = side === "pickup" ? booking.outDate : booking.inDate;
    if (side === "pickup" && d.fields.place === "airport" && !d.fields.flightDate) d.fields.flightDate = date;
    saveDraft(d);
    var probe = {
      source: "customer", consent: true, lang: lang(), repNo: booking.repNo, companionNos: booking.companionNos,
      name: booking.name, email: booking.email, phoneCc: booking.phoneCc, phone: booking.phone,
      outDate: booking.outDate, inDate: booking.inDate, note: booking.note,
      pickupChoice: side === "pickup" ? "book" : "none",
      returnChoice: side === "return" ? "book" : "none",
      pickup: side === "pickup" ? d.fields : { place: "airport", vehicles: "1", pax: "1", luggage: "0", time: "09:00" },
      return: side === "return" ? d.fields : { place: "airport", vehicles: "1", pax: "1", luggage: "0", time: "09:00" }
    };
    if (side !== "pickup") probe.pickupChoice = "none";
    ui.errors = S().validateNew(probe).filter(function (error) {
      return error.key !== "consentRequired" && error.field.indexOf(side === "pickup" ? "return" : "pickup") !== 0;
    });
    var info = d.fields.time ? S().slotInfo(date, d.fields.time) : null;
    ui.slotProblems = [];
    if (info && (info.capacity === 0 || info.available < Number(d.fields.vehicles || 1))) {
      ui.slotProblems = [{ sides: [side], date: date, time: d.fields.time, capacity: info.capacity, available: info.available, closed: info.capacity === 0 }];
    }
    if (ui.errors.length || ui.slotProblems.length) { scrollMode = "error"; paint(); return; }
    location.hash = "#/r/" + token + "/book/" + side + "/confirm";
  }
  function submitSide(token, side) {
    if (submitting) return;
    submitting = true;
    ui.processing = true;
    ui.errors = [];
    ui.slotProblems = [];
    var d = ensureSide(token, side);
    var payload = Object.assign({ consent: !!d.consent, idempotencyKey: d.idempotencyKey, lang: lang() }, d.fields);
    var kind = d.was === "cancelled" ? "rebook" : "add";
    paint();
    var opened = S().openReceipt("add", payload, S().fingerprintSide(token, side, payload));
    if (opened.duplicate) { showResult(opened.result, kind); return; }
    setTimeout(function () {
      showResult(S().finalizeSide(token, side, payload, opened.receipt.id), kind);
    }, processingWait());
  }

  function handleClick(event) {
    S().setActor({ type: "customer", id: "", name: "お客さま" });
    var node = event.target.closest("[data-action]");
    if (!node || !root || !root.contains(node)) return false;
    var action = node.dataset.action;
    if (action === "copy-mail") {
      var field = root.querySelector("[data-consult-mail]");
      if (field && field.select) field.select();
      if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
        global.navigator.clipboard.writeText("Sample@example.jp");
      }
      ui.copied = true;
      paint();
      return true;
    }
    if (action === "lang") {
      sessionStorage.setItem(LANG_KEY, node.dataset.lang);
      var current = draft();
      current.lang = node.dataset.lang;
      saveDraft(current);
      paint();
      return true;
    }
    if (action === "restart") {
      saveDraft(defaultDraft());
      ui.errors = [];
      ui.slotProblems = [];
      if (location.hash !== "#/" && location.hash !== "") location.hash = "#/";
      else paint();
      return true;
    }
    if (action === "choice") {
      var d = draft();
      d[node.dataset.side + "Choice"] = node.dataset.value;
      saveDraft(d);
      ui.errors = [];
      paint();
      return true;
    }
    if (action === "add-companion") {
      var withRow = draft();
      withRow.companionNos.push("");
      saveDraft(withRow);
      paint();
      return true;
    }
    if (action === "remove-companion") {
      var rows = draft();
      rows.companionNos.splice(Number(node.dataset.index), 1);
      saveDraft(rows);
      paint();
      return true;
    }
    if (action === "pick-time" || action === "pick-wait") {
      var picked = draft();
      if (picked.mode === "add") picked.fields.time = node.dataset.time;
      else setPath(picked, node.dataset.side + ".time", node.dataset.time);
      picked.waitChoice = action === "pick-wait";
      saveDraft(picked);
      scrollMode = "keep";
      paint();
      return true;
    }
    if (action === "next-notes") { nextNotes(); return true; }
    if (action === "next-info") { nextInfo(); return true; }
    if (action === "next-when") { nextWhen(); return true; }
    if (action === "submit-new") { submitNew(false); return true; }
    if (action === "submit-wait") { submitNew(true); return true; }
    if (action === "side-next") { sideNext(node.dataset.token, node.dataset.side); return true; }
    if (action === "submit-side") { submitSide(node.dataset.token, node.dataset.side); return true; }
    if (action === "cancel-do") {
      var result = node.dataset.detail
        ? S().cancelDetail(node.dataset.token, node.dataset.side, node.dataset.detail, "customer")
        : S().cancelSide(node.dataset.token, node.dataset.side, "customer");
      if (!result.ok) { ui.errors = result.errors || []; paint(); return true; }
      remember(result, "cancel");
      location.hash = "#/r/" + node.dataset.token + "/cancelled/" + node.dataset.side;
      return true;
    }
    return false;
  }
  function handleInput(event) {
    var el = event.target;
    if (!el || !el.dataset || !root || !root.contains(el)) return false;
    var d = draft();
    if (el.dataset.bind) {
      var value = el.type === "checkbox" ? el.checked : el.value;
      setPath(d, el.dataset.bind, value);
      if (el.dataset.bind === "fields.place" && value === "airport" && !d.fields.flightDate) {
        var booking = S().findByToken(d.token);
        if (booking) d.fields.flightDate = d.side === "pickup" ? booking.outDate : booking.inDate;
      }
      saveDraft(d);
      return true;
    }
    if (el.dataset.companion != null) {
      d.companionNos[Number(el.dataset.companion)] = el.value;
      saveDraft(d);
      return true;
    }
    return false;
  }
  function handleChange(event) {
    if (!handleInput(event)) return false;
    var bind = event.target.dataset.bind || "";
    if (bind === "consent") return true;
    if (event.target.dataset.companion != null) return true;
    if (bind === "repNo" || bind === "name" || bind === "email" || bind === "phone" || bind === "note" || /\.(pax|luggage|flightNo|flightTime|flightDate)$/.test(bind)) return true;
    scrollMode = "keep";
    paint();
    return true;
  }
  function handleSubmit(event) {
    S().setActor({ type: "customer", id: "", name: "お客さま" });
    var form = event.target;
    if (!form || form.dataset.form !== "customer" || !root || !root.contains(form)) return false;
    event.preventDefault();
    if (route && route.name === "flow" && route.step === "notes") nextNotes();
    else if (route && route.name === "flow" && route.step === "info") nextInfo();
    else if (route && route.step === "when") nextWhen();
    else if (route && route.step === "confirm") submitNew();
    else if (route && route.action === "book" && route.extra === "confirm") submitSide(route.token, route.side);
    else if (route && route.action === "book") sideNext(route.token, route.side);
    return true;
  }

  function fillExample() {
    var day = S().load().sampleDate || S().earliestBookableDate();
    var back = S().addDays(day, 3);
    var example = defaultDraft();
    example.repNo = "DEMO" + Date.now().toString(36).toUpperCase();
    example.name = "デモ 花";
    example.email = "demo.hana@example.com";
    example.phone = "90-0000-1111";
    example.outDate = day;
    example.inDate = back;
    example.note = "入力例です。";
    example.pickup.time = "14:20";
    example.pickup.pax = "2";
    example.pickup.luggage = "1";
    example.pickup.flightNo = "NH100";
    example.pickup.flightDate = day;
    example.pickup.flightTime = "12:00";
    example.return.place = "akamine";
    example.return.time = "16:20";
    example.return.pax = "2";
    example.return.luggage = "1";
    example.consent = true;
    saveDraft(example);
    ui.errors = [];
    location.hash = "#/reserve/info";
  }

  var scrollMode = "route";
  var routeKey = "";
  var lastDeadlineSig = "";
  function deadlineSignature() {
    if (!route) return "";
    var d = draft();
    var bits = [];
    if (route.action === "book" && d.mode === "add") {
      var booking = S().findByToken(d.token);
      var date = booking ? (d.side === "pickup" ? booking.outDate : booking.inDate) : "";
      if (date) bits.push(date + S().windowState(date).state);
    } else if (route.name === "flow" && (route.step === "info" || route.step === "when" || route.step === "confirm")) {
      if (d.pickupChoice === "book" && d.outDate) bits.push("p" + d.outDate + S().windowState(d.outDate).state);
      if (d.returnChoice === "book" && d.inDate) bits.push("r" + d.inDate + S().windowState(d.inDate).state);
    }
    return bits.join("|");
  }
  function onDemoClock() {
    if (submitting || !root || !route) return;
    var sig = deadlineSignature();
    if (!sig || sig === lastDeadlineSig) return;
    lastDeadlineSig = sig;
    paint();
  }
  global.addEventListener("oasis-demo-clock", onDemoClock);
  global.addEventListener("storage", function (event) {
    if (event && event.key && event.key !== "oasis-shuttle-mock-v1") return;
    onDemoClock();
  });
  setInterval(onDemoClock, 500);
  global.OasisCustomer = {
    render: function (mount, nextRoute) {
      root = mount;
      var key = JSON.stringify(nextRoute);
      if (routeKey !== key) { ui.errors = []; ui.slotProblems = []; ui.copied = false; routeKey = key; }
      route = nextRoute;
      paint();
    },
    handleClick: handleClick,
    handleInput: handleInput,
    handleChange: handleChange,
    handleSubmit: handleSubmit,
    fillExample: fillExample
  };
})(typeof globalThis !== "undefined" ? globalThis : window);

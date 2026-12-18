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
      pickup: { place: "airport", vehicles: "1", pax: "", luggage: "0", time: "", flightNo: "", flightDate: "", flightTime: "", flightKind: "" },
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
    return '<div class="mock-banner"><span>操作確認用モック／実際の予約・メール送信は行われません</span><a href="#/checkin">' + esc(t("checkinEntry")) + '</a><a href="#/contents">目次</a><a href="#/demo">' + esc(t("reviewLink")) + "</a></div>";
  }
  function header() {
    var langs = [["ja", "日本語"], ["en", "English"], ["zh-Hant", "繁體中文"], ["ko", "한국어"]];
    return '<header class="site-head"><a class="brand" href="#/" data-action="restart"><span class="brand-name">Oasis</span></a><nav class="langs">' +
      langs.map(function (item) {
        return '<button type="button" class="lang' + (lang() === item[0] ? " active" : "") + '" data-action="lang" data-lang="' + item[0] + '">' + item[1] + "</button>";
      }).join("") + "</nav></header>";
  }
  function steps(current) {
    var items = ["notes", "info", "when", "confirm", "done"];
    var labels = ["stepNotes", "stepInfo", "stepWhen", "stepConfirm", "stepDone"];
    var fromCheckin = !!draft().checkinId;
    var index = items.indexOf(current);
    return '<ol class="steps">' + items.map(function (item, i) {
      var cls = i < index ? "done" : i === index ? "current" : "";
      var label = item === "notes" && fromCheckin ? t("stepShuttleNotes") : t(labels[i]);
      return '<li class="step ' + cls + '"><span class="n">' + (i < index ? "✓" : i + 1) + "</span>" + esc(label) + "</li>";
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
    if (ui.slotProblems.length) items.push(t("waitUnavailable"));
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
      consent: !!d.consent, idempotencyKey: d.idempotencyKey, source: "customer", checkinId: d.checkinId || ""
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
  function partyCount(d) {
    if (!d) return 1;
    if (d.mode === "add") {
      var booking = S().findByToken(d.token);
      return booking ? S().receptionCount(booking.repNo, booking.companionNos) : 1;
    }
    return S().receptionCount(d.repNo, d.companionNos);
  }
  function carSlots(d) {
    var rows = [];
    var many = partyCount(d);
    function add(side, fallback, input, choice) {
      if (choice !== "book" || !input || !input.time) return;
      var need = S().carsForPax(input.pax, many) || 1;
      rows.push({ side: side, car: "first", date: carDate(input, fallback), time: input.time, units: need });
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
  function flightBlocks(isPickup, input, date, time) {
    if (!isPickup || !input || input.place !== "airport") return false;
    if (!input.flightKind || !input.flightDate || !input.flightTime) return false;
    return !S().shuttleAfterFlight(input.flightDate, input.flightTime, input.flightKind, date, time);
  }
  function timeGrid(side, date, need, selected, input, isPickup) {
    need = Number(need) || 1;
    var times = S().timesFor ? S().timesFor(date) : S().TIMES;
    var waits = [];
    var open = 0;
    var grid = '<div class="time-grid">' + times.map(function (time) {
      var info = S().slotInfo(date, time);
      var remain = info.available - otherHold(side, date, time);
      var stopped = !!info.hold;
      var blocked = flightBlocks(isPickup, input, date, time);
      if (blocked) return "";
      var full = !stopped && remain < need;
      var disabled = stopped || full;
      var label = disabled ? "" : t("availSlot", { n: Math.max(remain, 0) });
      if (full) waits.push(time);
      if (!disabled) open += 1;
      return '<button type="button" class="time' + (selected === time ? " selected" : "") + (disabled ? " unavailable" : "") + '" data-action="pick-time" data-side="' + side + '" data-time="' + time + '"' + (disabled ? " disabled" : "") + "><b>" + time + "</b>" + (label ? "<small>" + esc(label) + "</small>" : "") + "</button>";
    }).join("") + "</div>";
    if (!open && !waits.length) grid += '<div class="info-box">' + esc(t("flightEmpty")) + "</div>";
    if (!waits.length) return grid;
    return grid + '<div class="wait-offers">' + waits.map(function (time) {
      return '<button type="button" class="btn ghost wait-apply" data-action="pick-wait" data-side="' + side + '" data-time="' + time + '">' + esc(time) + "　" + esc(t("waitAction")) + "</button>";
    }).join("") + "</div>";
  }
  function flightFields(prefix, input, date) {
    var kind = '<div class="field">' + label(t("flightKind"), true) + '<div class="choice-row"><label class="choice"><input type="radio" name="' + prefix + 'Kind" data-bind="' + prefix + '.flightKind" value="domestic"' + (input.flightKind === "domestic" ? " checked" : "") + "> " + esc(t("domestic")) + '</label><label class="choice"><input type="radio" name="' + prefix + 'Kind" data-bind="' + prefix + '.flightKind" value="international"' + (input.flightKind === "international" ? " checked" : "") + "> " + esc(t("international")) + "</label></div>" + fieldError("flightKind") + "</div>";
    if (input.flightKind === "international") kind += '<div class="info-box">' + esc(t("flightIntlNote")) + "</div>";
    return kind + '<div class="field">' + label(t("flightNo"), true) + '<input class="input" data-bind="' + prefix + '.flightNo" value="' + esc(input.flightNo) + '" placeholder="GK305">' + fieldError("flightNo") + "</div>" +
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
    var many = partyCount(draft());
    var cap = many >= 2 ? 18 : 8;
    html += '<div class="field">' + label(t("pax"), true) + '<input class="input" type="number" min="1" max="' + cap + '" step="1" inputmode="numeric" data-bind="' + side + '.pax" value="' + esc(input.pax) + '">' + (many < 2 ? '<p class="hint">' + esc(t("paxSingleHint")) + "</p>" : "") + fieldError(side + "Pax") + "</div>";
    html += '<div aria-live="polite" data-car-summary>' + carSummary(input.pax, many) + "</div>";
    html += '<div class="field">' + label(t("luggage"), true) + '<input class="input" type="number" min="0" step="1" inputmode="numeric" data-bind="' + side + '.luggage" value="' + esc(input.luggage) + '"><p class="hint">' + esc(t("luggageHint")) + "</p>" + fieldError(side + "Luggage") + "</div>";
    var judged = S().carsForPax(input.pax, many);
    html += '<div class="field">' + label(t("shuttleDate"), true) + '<p><strong>' + esc(I().formatYmd(lang(), date)) + "（" + esc(I().weekday(lang(), date)) + "）</strong></p><p class=\"hint\">" + esc(t("dateFixed")) + "</p>" + deadlineLine(side, date) + "</div>";
    html += windowNote(date);
    var win = S().windowState(date);
    if (win.state === "open" && judged) {
      html += '<div class="field"><div class="time-head"><strong>' + esc(timeLabel) + "</strong><span class=\"hint\">" + esc(t("pickTime")) + "</span></div>" + timeGrid(side, carDate(input, date), judged, input.time, input, isPickup) + fieldError(side + "Time") + "</div>";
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
    var html = '<article class="side-card ' + statusClass(leg.status) + '"><div class="label-row"><h2>' + esc(title) + '</h2><span class="badge ' + statusClass(leg.status) + '">' + esc(I().statusName(lang(), leg.status)) + "</span></div>";
    if (leg.status === "not_needed") html += "";
    else if (leg.status === "later") {
      html += "<p>" + esc(t("laterLine")) + "</p>";
      var date = side === "pickup" ? booking.outDate : booking.inDate;
      var state = S().windowState(date);
      if (state.state === "tooFar") html += "<p>" + esc(t("tooFarBody", { opens: I().formatYmd(lang(), state.opens) })) + "</p>";
    } else if (leg.details && leg.details.length) {
      var head = leg.details.filter(function (detail) { return detail.status !== "cancelled"; })[0] || leg.details[0];
      html += '<div class="when-main"><span class="date">' + esc(I().formatYmd(lang(), head.date)) + '</span><span class="clock">' + esc(head.time || "") + "</span></div>";
      html += kv(side === "pickup" ? t("placePickup") : t("placeReturn"), I().placeName(lang(), head.place));
      html += kv(t("pax"), t("people", { n: leg.pax }));
      html += kv(t("luggage"), t("luggageCount", { n: leg.luggage }));
      html += kv(t("vehicles"), leg.details.filter(function (detail) { return detail.status === "booked" || detail.status === "waiting" || detail.status === "taxi_wait" || detail.status === "alphard"; }).map(function (detail) {
        return detail.carNo ? t("shuttleCar", { n: detail.carNo }) : I().statusName(lang(), detail.status);
      }).join(" / "));
      if (head.flightNo) html += kv(t("flightLabel"), (head.flightKind ? t(head.flightKind === "international" ? "international" : "domestic") + " / " : "") + head.flightNo + " / " + I().formatYmd(lang(), head.flightDate) + " " + head.flightTime);
      if (side === "return" && head.time && head.status !== "cancelled") {
        var bits = head.time.split(":");
        var total = Number(bits[0]) * 60 + Number(bits[1]) - 10;
        if (total < 0) total = 0;
        var arrive = ("0" + Math.floor(total / 60)).slice(-2) + ":" + ("0" + (total % 60)).slice(-2);
        html += '<p class="hint">' + esc(t("returnVisitTime", { time: head.time, arrive: arrive })) + "</p>";
      }
    } else {
      html += '<div class="when-main"><span class="date">' + esc(I().formatYmd(lang(), leg.date)) + '</span><span class="clock">' + esc(leg.time || "") + "</span></div>";
      html += '<p class="hint">' + esc(side === "return" ? t("returnTimeLabel") : t("pickupTimeLabel")) + "</p>";
      html += kv(side === "pickup" ? t("placePickup") : t("placeReturn"), I().placeName(lang(), leg.place));
      html += kv(t("vehicles"), t("vehicleCount", { n: leg.vehicles }));
      html += kv(t("pax"), t("people", { n: leg.pax }));
      html += kv(t("luggage"), t("luggageCount", { n: leg.luggage }));
      if (leg.flightNo) html += kv(t("flightLabel"), (leg.flightKind ? t(leg.flightKind === "international" ? "international" : "domestic") + " / " : "") + leg.flightNo + " / " + I().formatYmd(lang(), leg.flightDate) + " " + leg.flightTime);
      if (side === "return" && leg.time) html += '<p class="hint">' + esc(t("returnVisitTime", { time: leg.time, arrive: "" })) + "</p>";
    }
    return html + "</article>";
  }
  function cardFromDraft(d, side) {
    var choice = side === "pickup" ? d.pickupChoice : d.returnChoice;
    var input = d[side];
    var date = side === "pickup" ? d.outDate : d.inDate;
    var need = S().carsForPax(input.pax, partyCount(d)) || Number(input.vehicles) || 1;
    var info = input.time ? S().slotInfo(input.date || date, input.time) : null;
    var waitingSide = choice === "book" && info && !info.hold && info.available < need;
    var status = waitingSide ? "waiting" : choice === "book" ? "booked" : choice === "none" ? "not_needed" : "later";
    var fake = {
      outDate: d.outDate, inDate: d.inDate,
      legs: { pickup: {}, return: {} }
    };
    var judgedCars = S().carsForPax(input.pax, partyCount(d));
    fake.legs[side] = {
      status: status, place: input.place, vehicles: judgedCars || input.vehicles, pax: input.pax, luggage: input.luggage,
      date: date, time: input.time, flightNo: input.flightNo, flightDate: input.flightDate, flightTime: input.flightTime, flightKind: input.flightKind || ""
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
    var fromCheckin = !!d.checkinId;
    var html = "";
    if (fromCheckin) {
      html += '<header class="checkin-hero"><p class="checkin-kicker">' + esc(t("checkinDoneTitle")) + '</p><h1>' + esc(t("shuttleFromHere")) + '</h1><p class="checkin-lead">' + esc(t("shuttleFromHereLead")) + "</p></header>";
    } else {
      html += '<h1>' + esc(t("notesTitle")) + '</h1><p class="lead">' + esc(t("notesLead")) + "</p>";
    }
    html += errorBox();
    html += '<form data-form="customer"><section class="section-card"><h2>' + esc(t("noticesTitle")) + '</h2><ul class="notices">' + noticeListHtml() + "</ul>";
    html += '<label class="check"><input type="checkbox" data-bind="consent"' + (d.consent ? " checked" : "") + "> " + esc(t(fromCheckin ? "shuttleConsent" : "consent")) + "</label>" + fieldError("consent") + "</section>";
    html += '<div class="actions"><button type="button" class="btn primary" data-action="next-notes">' + esc(t(fromCheckin ? "shuttleNotesNext" : "notesNext")) + "</button></div></form>";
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
    var html = '<h1>' + esc(t("title")) + "</h1><p class=\"lead\">" + esc(t("lead")) + "</p>" + errorBox();
    html += '<form data-form="customer">';
    if (d.checkinId) {
      html += '<section class="section-card"><h2>' + esc(t("shuttleUseTitle")) + "</h2><p>" + esc(t("shuttleUseLead")) + "</p>" + kv(t("outDate"), I().formatYmd(lang(), d.outDate) + "（" + I().weekday(lang(), d.outDate) + "）") + kv(t("inDate"), I().formatYmd(lang(), d.inDate) + "（" + I().weekday(lang(), d.inDate) + "）") + '<p><a href="#/checkin/form" data-action="edit-checkin">' + esc(t("editRegistered")) + "</a></p></section>";
    } else {
    html += '<div class="field">' + label(t("checkinRepNo"), true, "repNo") + '<input class="input" id="repNo" data-bind="repNo" value="' + esc(d.repNo) + '" placeholder="' + esc(t("repPh")) + '"><p class="hint">' + esc(t("repHint")) + "</p>" + fieldError("repNo") + "</div>";
    html += '<div class="field">' + label(t("checkinExtraTitle"), false) + '<p class="hint">' + esc(t("checkinExtraBody")) + '</p><p class="hint checkin-extra-note">' + esc(t("checkinExtraNote")) + "</p>" + fieldError("companions");
    (d.companionNos || []).forEach(function (no, index) {
      html += '<div class="checkin-extra-row" style="grid-template-columns:minmax(0,1fr) auto"><input class="input" style="min-width:0" aria-label="' + esc(t("checkinExtraLabel")) + ' ' + (index+1) + '" data-companion="' + index + '" value="' + esc(no) + '" placeholder="' + esc(t("checkinExtraLabel")) + '"><button type="button" class="btn ghost" data-action="remove-companion" data-index="' + index + '">' + esc(t("remove")) + "</button></div>";
    });
    html += '<button type="button" class="btn ghost" data-action="add-companion" style="margin-top:8px">' + esc(t((d.companionNos || []).length ? "checkinExtraMore" : "checkinExtraAdd")) + "</button></div>";
    html += '<div class="field">' + label(t("name"), true, "guestName") + '<input class="input" id="guestName" data-bind="name" value="' + esc(d.name) + '"><p class="hint">' + esc(t("nameHint")) + "</p>" + fieldError("name") + "</div>";
    html += '<div class="field">' + label(t("email"), true, "guestEmail") + '<input class="input" id="guestEmail" type="email" data-bind="email" value="' + esc(d.email) + '"><p class="hint">' + esc(t("emailHint")) + "</p>" + fieldError("email") + "</div>";
    html += '<div class="field">' + label(t("phone"), true, "guestPhone") + '<div class="phone-row"><select class="select" data-bind="phoneCc" aria-label="' + esc(t("phone")) + '">' + countries(d.phoneCc) + '</select><input class="input" id="guestPhone" data-bind="phone" value="' + esc(d.phone) + '" placeholder="90-1234-5678"></div>' + fieldError("phone") + "</div>";
    var rentalMin = d.pickupChoice === "book" ? min : S().addDays(today, -370);
    html += '<div class="field">' + label(t("outDate"), true, "outDate") + '<input class="input" id="outDate" type="date" data-bind="outDate" min="' + rentalMin + '" max="' + max + '" value="' + esc(d.outDate) + '">' + (d.pickupChoice === "book" ? "" : '<p class="hint">' + esc(t("pastRentalHint")) + "</p>") + fieldError("outDate") + fieldError("pickupChoice") + "</div>";
    html += '<div class="field">' + label(t("inDate"), true) + '<input class="input" type="date" data-bind="inDate" min="' + esc(d.outDate || min) + '" max="' + far + '" value="' + esc(d.inDate) + '"><p class="hint">' + esc(t("dateHint")) + "</p>" + fieldError("inDate") + fieldError("returnChoice") + "</div>";
    }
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
    var html = '<h1>' + esc(t("stepWhen")) + "</h1><p class=\"lead\">" + esc(t("timeNote")) + "</p>" + (d.flightCleared ? '<div class="info-box">' + esc(t("flightCleared")) + "</div>" : "") + errorBox();
    var later = d.returnChoice === "later" ? S().windowState(d.inDate) : null;
    if (later && later.state === "tooFar") html += '<div class="warn-box"><strong>' + esc(t("tooFarTitle")) + "</strong><p>" + esc(t("tooFarBody", { opens: I().formatYmd(lang(), later.opens) })) + "</p></div>";
    html += '<form data-form="customer">';
    html += '<section class="section-card"><h2>' + esc(t("pickupSection")) + "</h2>" + (d.pickupChoice === "book" ? legFields("pickup", d.outDate, d.pickup, true) : sideQuiet(d.pickupChoice, d.outDate)) + "</section>";
    html += '<section class="section-card"><h2>' + esc(t("returnSection")) + "</h2>" + (d.returnChoice === "book" ? legFields("return", d.inDate, d.return, false) : sideQuiet(d.returnChoice, d.inDate)) + "</section>";
    if (d.outDate && d.outDate === d.inDate) html += '<p class="hint">' + esc(t("sameDayNote")) + "</p>";
    html += '<div class="actions row"><a class="btn ghost" href="#/reserve/info">' + esc(t("back")) + '</a><button type="button" class="btn primary" data-action="next-when">' + esc(t("nextConfirm")) + "</button></div></form>";
    return shell("when", html);
  }

  function draftSideStatus(d, side) {
    var choice = side === "pickup" ? d.pickupChoice : d.returnChoice;
    if (choice === "none") return "not_needed";
    if (choice !== "book") return "later";
    var input = d[side] || {};
    var date = side === "pickup" ? d.outDate : d.inDate;
    var need = S().carsForPax(input.pax, partyCount(d)) || Number(input.vehicles) || 1;
    var info = input.time ? S().slotInfo(input.date || date, input.time) : null;
    if (info && !info.hold && info.available < need) return "waiting";
    return "booked";
  }
  function confirmPage() {
    var d = draft();
    var pickupState = draftSideStatus(d, "pickup");
    var returnState = draftSideStatus(d, "return");
    var waitingDraft = pickupState === "waiting" || returnState === "waiting";
    var preview = waitingDraft ? I().waitPreview(lang(), pickupState, returnState, "new") : null;
    var html = '<h1>' + esc(preview ? preview.title : t("confirmTitle")) + "</h1><p class=\"lead\">" + esc(preview ? preview.lead : t("confirmLead")) + "</p>" + errorBox() + arrivalWarn(d);
    html += cardFromDraft(d, "pickup") + cardFromDraft(d, "return");
    if (d.checkinId) {
      html += '<section class="section-card"><h2>' + esc(t("shuttleUseTitle")) + "</h2><p>" + esc(t("shuttleUseLead")) + "</p>" + kv(t("outDate"), I().formatYmd(lang(), d.outDate)) + kv(t("inDate"), I().formatYmd(lang(), d.inDate)) + kv(t("note"), d.note || t("noneShort")) + '<a href="#/checkin/form" data-action="edit-checkin">' + esc(t("editRegistered")) + "</a></section>";
    } else {
      html += '<section class="section-card"><h2>' + esc(t("name")) + "</h2>" + kv(t("repNo"), d.repNo) + kv(t("companions"), (d.companionNos || []).filter(Boolean).join(", ") || t("noneShort")) + kv(t("name"), d.name) + kv(t("email"), d.email) + kv(t("phone"), d.phoneCc + " " + d.phone) + kv(t("outDate"), d.outDate) + kv(t("inDate"), d.inDate) + kv(t("note"), d.note || t("noneShort")) + '<a href="#/reserve/info">' + esc(t("editInput")) + "</a></section>";
    }
    html += '<form data-form="customer"><p class="hint">' + esc(t("agreedNote")) + ' <a href="#/reserve/notes">' + esc(t("reviewNotes")) + "</a></p>";
    if (!canWait(d)) html += '<p class="hint">' + esc(t("submitNote")) + "</p>";
    if (ui.processing) html += '<div class="info-box" role="status">' + esc(t("processing")) + "</div>";
    else if (deadlineClosed(d.pickupChoice === "book" ? d.outDate : "") || deadlineClosed(d.returnChoice === "book" ? d.inDate : "") || deadlineErrorFor("")) html += deadlineAlert();
    html += '<div class="actions"><a class="btn ghost" href="' + ((d.pickupChoice === "book" || d.returnChoice === "book") ? "#/reserve/when" : "#/reserve/info") + '">' + esc(t("editWhen")) + "</a>";
    if (canWait(d) && !ui.processing) html += '<button type="button" class="btn primary" data-action="submit-wait">' + esc(preview ? preview.button : t("waitAction")) + "</button>";
    else html += '<button type="button" class="btn primary" data-action="submit-new"' + (ui.processing ? " disabled" : "") + ">" + esc(ui.processing ? t("processingShort") : t("submit")) + "</button>";
    html += "</div></form>";
    return shell("confirm", html);
  }

  function donePage() {
    var last = null;
    try { last = JSON.parse(sessionStorage.getItem(LAST_KEY) || "null"); } catch (e) { last = null; }
    var booking = last && S().findByToken(last.token);
    if (!booking) return shell("done", '<h1>' + esc(t("notFound")) + '</h1><a class="btn primary" href="#/">' + esc(t("newBooking")) + "</a>");
    function sideWaiting(status) { return status === "waiting" || status === "taxi_wait"; }
    var pickupWait = sideWaiting(booking.legs.pickup.status);
    var returnWait = sideWaiting(booking.legs.return.status);
    var waiting = pickupWait || returnWait;
    var pickupStatus = booking.legs.pickup.status;
    var returnStatus = booking.legs.return.status;
    function firmStatus(status) { return status === "booked" || status === "alphard"; }
    var doneTitle = t("doneTitle");
    var doneLead = t("doneLead");
    if (waiting) {
      doneTitle = t("doneWaitTitle");
      doneLead = I().waitOutcome(lang(), pickupStatus, returnStatus);
    } else if (!firmStatus(pickupStatus) && !firmStatus(returnStatus)) {
      if (pickupStatus === "not_needed" && returnStatus === "not_needed") {
        doneTitle = t("doneNoneTitle");
        doneLead = t("doneNoneLead");
      } else {
        doneTitle = t("doneLaterTitle");
        doneLead = t("doneLaterLead");
      }
    }
    var html = '<div class="center"><div class="done-mark" aria-hidden="true">✓</div><h1>' + esc(doneTitle) + "</h1><p class=\"lead\">" + esc(doneLead) + "</p></div>";
    html += cardFromLeg(booking, "pickup") + cardFromLeg(booking, "return");
    html += placeGuide(booking);
    html += '<div class="' + (last.mailOk ? "ok-box" : "warn-box") + '">' + esc(last.mailOk ? t("mailOk") : t("mailFail")) + "<br>" + esc(booking.email) + "</div>";
    html += '<div class="actions"><a class="btn primary" href="#/r/' + esc(booking.token) + '">' + esc(t("viewBooking")) + '</a><a class="btn ghost" href="#/r/' + esc(booking.token) + '/mail">' + esc(t("viewMail")) + '</a><a href="#/" data-action="restart">' + esc(t("newBooking")) + "</a></div>";
    return shell("done", html);
  }

  function bothUnused(booking) {
    return booking.legs.pickup.status === "not_needed" && booking.legs.return.status === "not_needed";
  }
  function activeShuttle(leg) {
    if (!leg) return false;
    if ((leg.details || []).some(function (detail) {
      return detail.status === "booked" || detail.status === "waiting" || detail.status === "taxi_wait" || detail.status === "alphard";
    })) return true;
    return leg.status === "booked" || leg.status === "waiting" || leg.status === "taxi_wait" || leg.status === "alphard";
  }
  function showResize(booking) {
    if (bothUnused(booking)) return false;
    if ((booking.companionNos || []).length) return true;
    return ["pickup", "return"].some(function (side) {
      var leg = booking.legs[side];
      return activeShuttle(leg) && (Number(leg.pax) >= 10 || Number(leg.vehicles) >= 2);
    });
  }
  function sideWindow(booking, side) {
    return S().windowState(side === "pickup" ? booking.outDate : booking.inDate);
  }
  function bookOffer(booking, side, labelKey) {
    var leg = booking.legs[side];
    var state = sideWindow(booking, side);
    var label = leg.status === "cancelled" ? t("rebookAction") : t(labelKey || "bookShuttle");
    if (state.state === "open") {
      return '<p><a class="btn primary" href="#/r/' + esc(booking.token) + "/book/" + side + '">' + esc(label) + "</a></p>";
    }
    if (state.state === "tooFar") return windowNote(side === "pickup" ? booking.outDate : booking.inDate);
    return deadlineAlert();
  }
  function checkinMailCard(checkinId) {
    var mail = (S().load().emails || []).filter(function (item) { return item.kind === "checkinComplete" && item.checkinId === checkinId; })[0];
    if (!mail) return "";
    return '<article class="mail-card"><p class="kicker">' + esc(t("mailCustomer")) + "</p><h2>" + esc(mail.subject) + "</h2><pre>" + linkify(mail.body) + "</pre></article>";
  }
  function procedurePage(booking) {
    var checkedIn = !!booking.checkinId;
    var html = '<div class="center"><div class="done-mark" aria-hidden="true">✓</div><h1>' + esc(t(checkedIn ? "checkinDoneTitle" : "procedureTitle")) + '</h1><p class="lead">' + esc(t(checkedIn ? "checkinDoneLead" : "shuttleUnusedLead")) + "</p></div>";
    html += '<section class="section-card"><h2>' + esc(t("procedureTitle")) + "</h2>";
    html += kv(t("repNo"), booking.repNo);
    html += kv(t("guestName"), booking.name);
    if (checkedIn) html += kv(t("checkinWord"), t("checkinStateDone"));
    html += kv(t("shuttleService"), t("shuttleUnused"));
    html += "</section>";
    html += '<section class="section-card"><h2>' + esc(t("shuttleAbout")) + "</h2><p>" + esc(t("shuttleLater")) + "</p>";
    var states = ["pickup", "return"].map(function (side) { return sideWindow(booking, side).state; });
    if (states.indexOf("open") >= 0) html += '<p><a class="btn primary" href="#/r/' + esc(booking.token) + '/book">' + esc(t("bookShuttle")) + "</a></p>";
    else if (states.indexOf("tooFar") >= 0) html += windowNote(booking.outDate);
    else html += deadlineAlert();
    html += "</section>";
    if (checkedIn) {
      html += checkinMailCard(booking.checkinId);
      html += '<p><a href="#/checkin">' + esc(t("checkinNotesLink")) + "</a></p>";
    }
    return shell("", html);
  }
  function viewPage(token) {
    var booking = S().findByToken(token);
    if (!booking) return shell("", '<h1>' + esc(t("notFound")) + "</h1>");
    if (bothUnused(booking)) return procedurePage(booking);
    var html = '<h1>' + esc(t("viewTitle")) + "</h1>" + errorBox();
    html += cardFromLeg(booking, "pickup") + actionsFor(booking, "pickup");
    html += cardFromLeg(booking, "return") + actionsFor(booking, "return");
    if (showResize(booking)) html += '<p><a class="btn ghost" href="#/r/' + esc(token) + '/resize">' + esc(t("resizeAction")) + "</a></p>";
    html += placeGuide(booking);
    html += '<p><a href="#/r/' + esc(token) + '/mail">' + esc(t("viewMail")) + "</a></p>";
    return shell("", html);
  }
  function actionsFor(booking, side) {
    var leg = booking.legs[side];
    var token = booking.token;
    if (leg.status === "not_needed" || leg.status === "later" || leg.status === "cancelled") return bookOffer(booking, side);
    if (activeShuttle(leg)) {
      return '<p><a class="btn danger" href="#/r/' + esc(token) + "/cancel/" + side + '">' + esc(t("cancelAction")) + "</a></p>";
    }
    return "";
  }

  function bookChooser(token) {
    var booking = S().findByToken(token);
    if (!booking) return shell("", '<h1>' + esc(t("notFound")) + "</h1>");
    var html = '<h1>' + esc(t("bookShuttle")) + '</h1><p class="lead">' + esc(t("bookChoose")) + "</p>";
    ["pickup", "return"].forEach(function (side) {
      var leg = booking.legs[side];
      if (!leg || (leg.status !== "not_needed" && leg.status !== "later" && leg.status !== "cancelled")) return;
      html += '<section class="section-card"><h2>' + esc(t(side === "pickup" ? "sidePickup" : "sideReturn")) + "</h2>";
      html += bookOffer(booking, side, side === "pickup" ? "bookPickup" : "bookReturn");
      html += "</section>";
    });
    html += '<p><a class="btn ghost" href="#/r/' + esc(token) + '">' + esc(t("back")) + "</a></p>";
    return shell("", html);
  }
  function cancelPage(token, side, detailId) {
    var booking = S().findByToken(token);
    if (!booking) return shell("", '<h1>' + esc(t("notFound")) + "</h1>");
    if (!booking.legs[side] || booking.legs[side].status === "not_needed" || booking.legs[side].status === "later") {
      return shell("", '<h1>' + esc(t("sideNotOpen")) + '</h1><p><a href="#/r/' + esc(token) + '">' + esc(t("back")) + "</a></p>");
    }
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
      fields: { place: "airport", vehicles: "1", pax: "", luggage: "0", time: "", flightNo: "", flightDate: booking ? (side === "pickup" ? booking.outDate : booking.inDate) : "", flightTime: "", flightKind: "" }
    };
    saveDraft(d);
    return d;
  }
  function bookPage(token, side, extra) {
    if (!side) return bookChooser(token);
    var booking = S().findByToken(token);
    if (!booking) return shell("", '<h1>' + esc(t("notFound")) + "</h1>");
    var leg = booking.legs[side];
    if (!leg || (leg.status !== "later" && leg.status !== "cancelled" && leg.status !== "not_needed")) {
      return shell("", '<h1>' + esc(t("sideNotOpen")) + '</h1><a href="#/r/' + esc(token) + '">' + esc(t("backToBooking")) + "</a>");
    }
    var d = ensureSide(token, side);
    var sideName = t(side === "pickup" ? "sidePickup" : "sideReturn");
    var date = side === "pickup" ? booking.outDate : booking.inDate;
    if (extra === "done") return donePage();
    if (extra === "confirm") {
      var input = d.fields;
      var fakeDraft = { pickupChoice: side === "pickup" ? "book" : "none", returnChoice: side === "return" ? "book" : "none", outDate: booking.outDate, inDate: booking.inDate, pickup: side === "pickup" ? input : { place: "", vehicles: "", pax: "", luggage: "", time: "" }, return: side === "return" ? input : { place: "", vehicles: "", pax: "", luggage: "", time: "" }, consent: d.consent };
      var otherStatus = booking.legs[side === "pickup" ? "return" : "pickup"].status;
      var sideWait = !!d.waitChoice && canWait(Object.assign({}, fakeDraft, { mode: "add", token: token, repNo: booking.repNo, companionNos: booking.companionNos }));
      var addPickup = side === "pickup" ? (sideWait ? "waiting" : "booked") : otherStatus;
      var addReturn = side === "return" ? (sideWait ? "waiting" : "booked") : otherStatus;
      var addPreview = sideWait ? I().waitPreview(lang(), addPickup, addReturn, "add") : null;
      var html = '<h1>' + esc(addPreview ? addPreview.title : t(d.was === "cancelled" ? "rebookTitle" : "addTitle")) + "</h1>" + (addPreview ? '<p class="lead">' + esc(addPreview.lead) + "</p>" : "") + errorBox();
      html += cardFromLeg(booking, side === "pickup" ? "return" : "pickup");
      html += cardFromDraft(fakeDraft, side);
      html += '<form data-form="customer">' + notices().replace('data-bind="consent"', 'data-bind="consent"');
      if (ui.processing) html += '<div class="info-box" role="status">' + esc(t("processing")) + "</div>";
      else if (deadlineClosed(date) || deadlineErrorFor(side)) html += deadlineAlert();
      html += '<div class="actions"><a class="btn ghost" href="#/r/' + esc(token) + "/book/" + side + '">' + esc(t("back")) + "</a>";
      if (sideWait && !ui.processing) html += '<button type="button" class="btn primary" data-action="submit-side" data-wait="1" data-token="' + esc(token) + '" data-side="' + side + '">' + esc(addPreview.button) + "</button>";
      else html += '<button type="button" class="btn primary" data-action="submit-side" data-token="' + esc(token) + '" data-side="' + side + '"' + (ui.processing ? " disabled" : "") + ">" + esc(ui.processing ? t("processingShort") : t("submit")) + "</button>";
      html += "</div></form>";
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
    var sideMany = partyCount(draft());
    var sideCap = sideMany >= 2 ? 18 : 8;
    html += '<div class="field">' + label(t("pax"), true) + '<input class="input" type="number" min="1" max="' + sideCap + '" step="1" data-bind="fields.pax" value="' + esc(input.pax) + '">' + (sideMany < 2 ? '<p class="hint">' + esc(t("paxSingleHint")) + "</p>" : "") + fieldError(side + "Pax") + "</div>";
    html += '<div aria-live="polite" data-car-summary>' + carSummary(input.pax, sideMany) + "</div>";
    var judgedSide = S().carsForPax(input.pax, sideMany);
    html += '<div class="field">' + label(t("luggage"), true) + '<input class="input" type="number" min="0" step="1" data-bind="fields.luggage" value="' + esc(input.luggage) + '"><p class="hint">' + esc(t("luggageHint")) + "</p>" + fieldError(side + "Luggage") + "</div>";
    html += '<div class="field">' + label(t("shuttleDate"), true) + "<p><strong>" + esc(I().formatYmd(lang(), date)) + "</strong></p><p class=\"hint\">" + esc(t("dateFixed")) + "</p>" + deadlineLine(side, date) + "</div>";
    html += windowNote(date);
    if (S().windowState(date).state === "open") {
      html += '<div class="field"><div class="time-head"><strong>' + esc(timeLabel) + "</strong></div>" + timeGrid("fields", date, judgedSide || 1, input.time, input, side === "pickup") + fieldError(side + "Time") + "</div>";
    }
    if (side === "return") html += '<p class="hint">' + esc(t("returnVisit")) + "</p>";
    return html + "</section>";
  }

  function mailPage(token) {
    var booking = S().findByToken(token);
    if (!booking) return shell("", '<h1>' + esc(t("notFound")) + "</h1>");
    var emails = S().emailsFor(booking.id).slice();
    (S().load().emails || []).forEach(function (mail) {
      if (mail.kind === "checkinComplete" && booking.checkinId && mail.checkinId === booking.checkinId && emails.indexOf(mail) < 0) emails.push(mail);
    });
    var html = '<h1>' + esc(t("mailTitle")) + "</h1>";
    if (!emails.length) html += '<p class="hint">' + esc(t("mailFail")) + "</p>";
    emails.filter(function (mail) { return mail.role === "customer"; }).forEach(function (mail) {
      var live = mail.kind === "checkinComplete" ? mail : I().buildMail(booking, { kind: mail.kind || "confirm", side: mail.side || "both" }, "customer");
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

  function checkinState() {
    var raw = sessionStorage.getItem("oasis-checkin-draft");
    var data = raw ? JSON.parse(raw) : null;
    if (!data) data = { useShuttle: "", repNo: "", name: "", email: "", phone: "", phoneCc: "+81", extraNos: [], outDate: "", inDate: "", consent: false };
    if (!Array.isArray(data.extraNos)) {
      if (Array.isArray(data.companions)) data.extraNos = data.companions.slice();
      else if (typeof data.companions === "string" && data.companions.trim()) data.extraNos = data.companions.split(/[\n,]/).map(function (item) { return item.trim(); }).filter(Boolean);
      else data.extraNos = [];
    }
    return data;
  }
  function readCheckinForm(form, data) {
    if (!form) return data;
    if (form.elements.repNo) data.repNo = form.elements.repNo.value;
    if (form.elements.personName) data.name = form.elements.personName.value;
    if (form.elements.email) data.email = form.elements.email.value;
    if (form.elements.phone) data.phone = form.elements.phone.value;
    data.extraNos = [].map.call(form.querySelectorAll('input[name="extraNo"]'), function (el) { return el.value; });
    return data;
  }
  function saveCheckinState(data) {
    sessionStorage.setItem("oasis-checkin-draft", JSON.stringify(data));
  }
  var CHECKIN_HEADINGS = {
    "事故・故障時の対応": 1, "事故時の注意事項": 1, "貸出期間中について": 1, "交通違反の場合": 1, "給油について": 1, "延長について": 1, "チャイルドシート/ジュニアシートについて": 1, "レンタル車両について": 1, "貸渡約款について": 1,
    "Accident and Breakdown Procedures": 1, "Important Notes in Case of an Accident": 1, "During the Rental Period": 1, "In Case of Traffic Violations": 1, "Fueling": 1, "Rental Period Extension": 1, "Child Seats / Junior Seats": 1, "Rental Vehicles": 1, "Rental Agreement Terms and Conditions": 1,
    "事故及故障時的處理方式": 1, "事故時的注意事項": 1, "租車期間注意事項": 1, "發生交通違規時": 1, "關於加油": 1, "關於延長租車期間": 1, "關於兒童安全座椅／兒童增高座墊": 1, "關於租賃車輛": 1, "關於租車契約條款": 1,
    "사고및고장발생시대응방법": 1, "사고발생시주의사항": 1, "렌탈기간중주의사항": 1, "교통법규위반시": 1, "주유안내": 1, "렌탈기간연장안내": 1, "차일드시트 / 주니어시트이용안내": 1, "렌탈차량안내": 1, "차량대여약관안내": 1
  };
  function checkinParagraph(line, termsUrl, extraClass) {
    var linked = {
      "こちらをご確認ください。": '<a href="' + esc(termsUrl) + '" target="_blank" rel="noopener">こちら</a>をご確認ください。',
      "Please check here.": 'Please check <a href="' + esc(termsUrl) + '" target="_blank" rel="noopener">here</a>.',
      "請由此確認。": '請<a href="' + esc(termsUrl) + '" target="_blank" rel="noopener">由此</a>確認。',
      "여기에서 확인해 주세요.": '<a href="' + esc(termsUrl) + '" target="_blank" rel="noopener">여기</a>에서 확인해 주세요.'
    };
    var cls = extraClass ? ' class="' + extraClass + '"' : "";
    if (linked[line]) return "<p" + cls + ">" + linked[line] + "</p>";
    return "<p" + cls + ">" + esc(line) + "</p>";
  }
  function checkinKind(line) {
    if (/^▪/.test(line)) return "checkin-sub";
    if (/^※/.test(line)) return "checkin-note";
    if (/^(・|①|②|<|＜)/.test(line)) return "checkin-item";
    return "";
  }
  function checkinDocument(lines, termsUrl) {
    var html = '<article class="checkin-sheet"><header class="checkin-hero"><h1>' + esc(lines[0] || t("checkinEntry")) + "</h1>";
    if (lines[1]) html += '<p class="checkin-lead">' + esc(lines[1]) + "</p>";
    html += "</header>";
    var open = false;
    lines.slice(2).forEach(function (line) {
      if (CHECKIN_HEADINGS[line]) {
        if (open) html += "</section>";
        html += '<section class="checkin-section"><h2>' + esc(line) + "</h2>";
        open = true;
        return;
      }
      if (!open) {
        html += '<section class="checkin-section">';
        open = true;
      }
      html += checkinParagraph(line, termsUrl, checkinKind(line));
    });
    if (open) html += "</section>";
    return html + "</article>";
  }
  function checkinPage(step, docId, docLang) {
    if (step === "doc") {
      var catalog = global.OasisConsentCatalog || { items: [] };
      var doc = (catalog.items || []).filter(function (item) { return item.id === docId; })[0];
      var asked = docLang || lang();
      var ver = "";
      var hash = String(location.hash || "");
      var queryAt = hash.indexOf("?");
      if (queryAt >= 0) ver = new URLSearchParams(hash.slice(queryAt + 1)).get("ver") || "";
      if (!doc || (ver && ver !== doc.version)) return shell("", "<h1>" + esc(t("docMissing")) + "</h1><p>" + esc(t("docMissingBody")) + "</p>");
      var lines = doc.text && doc.text[asked];
      if (!lines || !lines.length) return shell("", "<h1>" + esc(t("docMissing")) + "</h1><p>" + esc(t("docMissingBody")) + "</p>");
      var pdf = doc.pdf && typeof doc.pdf === "object" ? (doc.pdf[asked] || "") : (doc.pdf || "");
      var html = "<p>" + esc(t("docVersion")) + " " + esc(doc.version) + "　" + esc(t("docEffective")) + " " + esc(doc.effective) + "　" + esc(asked) + "</p>";
      html += checkinDocument(lines, doc.termsUrl);
      if (pdf) html += '<p><a class="btn primary" href="' + esc(pdf) + '" target="_blank" rel="noopener">' + esc(t("openPdf")) + "</a></p>";
      else html += '<p class="hint">' + esc(t("docNoPdf")) + "</p>";
      return shell("", html);
    }
    var catalogNow = global.OasisConsentCatalog || { items: [], current: "" };
    var currentDoc = (catalogNow.items || []).filter(function (item) { return item.id === catalogNow.current; })[0] || {};
    var lines = currentDoc.text && currentDoc.text[lang()];
    if (!lines || !lines.length) return shell("", "<h1>" + esc(t("docMissing")) + "</h1><p>" + esc(t("docMissingBody")) + "</p>");
    var data = checkinState();
    if (step === "done") {
      var saved = data.token ? S().findByToken(data.token) : null;
      if (!data.token) return shell("", '<header class="checkin-hero"><h1>' + esc(t("checkinTitle")) + '</h1><p class="checkin-lead">' + esc(t("checkinSaved")) + "</p></header>");
      if (saved && bothUnused(saved)) return procedurePage(saved);
      return shell("", '<header class="checkin-hero"><h1>' + esc(t("checkinTitle")) + "</h1><p class=\"checkin-lead\">" + esc(t("checkinSaved")) + '</p></header><div class="checkin-actions"><a class="btn primary" href="#/r/' + esc(data.token || "") + '">' + esc(t("back")) + "</a></div>");
    }
    if (step === "form" && !data.consent) {
      return shell("", '<header class="checkin-hero"><h1>' + esc(t("checkinTitle")) + "</h1><p class=\"checkin-lead\">" + esc(t("consentRequired")) + '</p></header><div class="checkin-actions"><a class="btn primary" href="#/checkin">' + esc(t("back")) + "</a></div>");
    }
    if (step === "form") {
      var yes = data.useShuttle === "yes";
      var html = errorBox();
      html += '<header class="checkin-hero"><h1>' + esc(t("checkinTitle")) + '</h1><p class="checkin-lead">' + esc(t(yes ? "checkinFormYes" : "checkinFormNo")) + "</p></header>";
      html += '<form data-form="checkin">';
      html += '<div class="checkin-section checkin-form">';
      html += '<div class="field">' + label(t("checkinRepNo"), true) + '<input class="input" name="repNo" value="' + esc(data.repNo) + '">' + fieldError("repNo") + "</div>";
      html += '<div class="field">' + label(t("name"), true) + '<input class="input" name="personName" value="' + esc(data.name) + '">' + fieldError("name") + "</div>";
      html += '<div class="field">' + label(t("email"), true) + '<input class="input" name="email" value="' + esc(data.email) + '">' + fieldError("email") + "</div>";
      html += '<div class="field">' + label(t("phone"), true) + '<input class="input" name="phone" value="' + esc(data.phone) + '">' + fieldError("phone") + "</div>";
      html += '<div class="field">' + label(t("outDate"), true) + '<input class="input" type="date" name="outDate" value="' + esc(data.outDate || "") + '">' + fieldError("outDate") + "</div>";
      html += '<div class="field">' + label(t("inDate"), true) + '<input class="input" type="date" name="inDate" value="' + esc(data.inDate || "") + '">' + fieldError("inDate") + "</div>";
      html += "</div>";
      if (true) {
        var extras = data.extraNos || [];
        html += '<section class="checkin-section checkin-extra"><h2>' + esc(t("checkinExtraTitle")) + "</h2>";
        html += "<p>" + esc(t("checkinExtraBody")) + "</p>";
        html += '<p class="checkin-extra-note">' + esc(t("checkinExtraNote")) + "</p>";
        if (extras.length) {
          html += '<div class="field"><div class="label-row"><span>' + esc(t("checkinExtraLabel")) + "</span></div>";
          extras.forEach(function (no, index) {
            html += '<div class="checkin-extra-row"><input class="input" name="extraNo" value="' + esc(no) + '"><button type="button" class="btn ghost" data-action="checkin-remove-extra" data-index="' + index + '">' + esc(t("remove")) + "</button></div>";
          });
          html += fieldError("companions") + "</div>";
          html += '<button type="button" class="btn ghost" data-action="checkin-add-extra">' + esc(t("checkinExtraMore")) + "</button>";
        } else {
          html += '<button type="button" class="btn ghost" data-action="checkin-add-extra">' + esc(t("checkinExtraAdd")) + "</button>";
        }
        html += "</section>";
      }
      html += '<input type="hidden" name="consent" value="on">';
      html += '<div class="checkin-actions"><button class="btn primary" type="submit">' + esc(t(yes ? "checkinProceed" : "checkinFinish")) + '</button>';
      html += '<a class="btn ghost" href="#/checkin">' + esc(t("back")) + "</a></div></form>";
      return shell("", html);
    }
    var text = checkinDocument(lines, currentDoc.termsUrl || "https://oasis-rent.com/terms.html");
    text += '<form class="checkin-decide" data-form="checkin-choice">' + errorBox();
    text += '<label class="checkin-agree"><input type="checkbox" name="consent"' + (data.consent ? " checked" : "") + "> <span>" + esc(t("checkinConsent")) + "</span></label>";
    text += '<p class="checkin-bridge">' + esc(t("checkinBridge")) + "</p>";
    text += '<p class="checkin-ask">' + esc(t("checkinAsk")) + "</p>";
    text += '<div class="checkin-actions"><button class="btn primary" type="submit" name="useShuttle" value="yes">' + esc(t("checkinYes")) + '</button>';
    text += '<button class="btn ghost" type="submit" name="useShuttle" value="no">' + esc(t("checkinNo")) + "</button></div></form>";
    return shell("", text);
  }
  function legPast(leg) {
    if (!leg || !leg.date || !leg.time) return false;
    var parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(S().nowDate());
    var map = {};
    parts.forEach(function (part) { map[part.type] = part.value; });
    return (leg.date + "T" + leg.time) <= (map.year + "-" + map.month + "-" + map.day + "T" + map.hour + ":" + map.minute);
  }
  function resizeState(token) {
    var raw = sessionStorage.getItem("oasis-shuttle-resize");
    var data = raw ? JSON.parse(raw) : null;
    var booking = S().findByToken(token);
    if (!booking) return null;
    if (!data || data.token !== token) {
      data = {
        token: token,
        removeNos: [],
        newRepNo: "",
        name: booking.name,
        email: booking.email,
        phone: booking.phone,
        phoneCc: booking.phoneCc || "+81",
        pickupPax: booking.legs.pickup.pax == null ? "" : String(booking.legs.pickup.pax),
        returnPax: booking.legs.return.pax == null ? "" : String(booking.legs.return.pax),
        consent: false,
        idempotencyKey: "resize-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
      };
      sessionStorage.setItem("oasis-shuttle-resize", JSON.stringify(data));
    }
    return data;
  }
  function resizePage(token, step) {
    var booking = S().findByToken(token);
    if (!booking) return shell("", '<h1>' + esc(t("notFound")) + "</h1>");
    var data = resizeState(token);
    var numbers = [booking.repNo].concat(booking.companionNos || []);
    if (step === "confirm") {
      var html = '<h1>' + esc(t("resizeAction")) + "</h1>" + errorBox();
      html += "<p>変更前の代表番号 " + esc(booking.repNo) + " / 同行 " + esc((booking.companionNos || []).join("、") || "なし") + "</p>";
      html += "<p>外す番号 " + esc((data.removeNos || []).join("、") || "なし") + "</p>";
      if ((data.removeNos || []).indexOf(booking.repNo) >= 0) html += "<p>新しい代表 " + esc(data.newRepNo) + " / " + esc(data.name) + " / " + esc(data.email) + "</p>";
      ["pickup", "return"].forEach(function (side) {
        var leg = booking.legs[side];
        html += "<p>" + esc(t(side === "pickup" ? "sidePickup" : "sideReturn")) + " " + esc(leg.pax == null ? "—" : leg.pax + "名") + " → " + esc(data[side + "Pax"] === "" ? "変更なし" : data[side + "Pax"] + "名") + " / " + esc(leg.time || leg.status) + "</p>";
      });
      html += '<div class="actions row"><a class="btn ghost" href="#/r/' + esc(token) + '/resize">' + esc(t("back")) + '</a><button type="button" class="btn primary" data-action="resize-submit" data-token="' + esc(token) + '">' + esc(t("resizeApply")) + "</button></div>";
      return shell("", html);
    }
    var form = '<h1>' + esc(t("resizeAction")) + "</h1><p>" + esc(t("resizeLead")) + "</p>" + errorBox();
    form += '<form data-form="resize" data-token="' + esc(token) + '">';
    numbers.forEach(function (no) {
      var checked = (data.removeNos || []).indexOf(no) >= 0;
      form += '<label class="check"><input type="checkbox" name="remove" value="' + esc(no) + '"' + (checked ? " checked" : "") + "> " + esc(no) + (no === booking.repNo ? "（代表）" : "") + "</label>";
    });
    form += '<div class="field">' + label(t("repNo"), false) + '<input class="input" name="newRepNo" value="' + esc(data.newRepNo) + '"></div>';
    form += '<div class="field">' + label(t("name"), false) + '<input class="input" name="personName" value="' + esc(data.name) + '"></div>';
    form += '<div class="field">' + label(t("email"), false) + '<input class="input" name="email" value="' + esc(data.email) + '"></div>';
    form += '<div class="field">' + label(t("phone"), false) + '<input class="input" name="phone" value="' + esc(data.phone) + '"></div>';
    ["pickup", "return"].forEach(function (side) {
      var leg = booking.legs[side];
      var active = leg.status === "booked" || leg.status === "waiting" || leg.status === "taxi_wait";
      if (!active) return;
      var labelText = t(side === "pickup" ? "sidePickup" : "sideReturn") + " " + t("pax");
      if (legPast(leg)) {
        form += "<p>" + esc(labelText) + " " + esc(t("resizePast")) + "</p>";
        return;
      }
      form += '<div class="field">' + label(labelText, true) + '<input class="input" name="' + side + 'Pax" value="' + esc(data[side + "Pax"]) + '"></div>';
    });
    form += '<label class="check"><input type="checkbox" name="consent"' + (data.consent ? " checked" : "") + "> " + esc(t("checkinConsent")) + "</label>";
    form += '<div class="actions row"><a class="btn ghost" href="#/r/' + esc(token) + '">' + esc(t("back")) + '</a><button class="btn primary" type="submit">' + esc(t("resizeReview")) + "</button></div></form>";
    return shell("", form);
  }
  function paint() {
    if (!root || !route) return;
    if (route.name === "flow" && draft().mode === "add") saveDraft(defaultDraft());
    var html = "";
    if (route.name === "checkin") {
      html = checkinPage(route.step, route.token, route.docLang);
    } else if (route.name === "guide") {
      html = guidePage(route.topic);
    } else if (route.name === "flow") {
      var prefill = sessionStorage.getItem("oasis-checkin-prefill");
      if (prefill && draft().mode !== "add") {
        var pre = JSON.parse(prefill);
        var seeded = defaultDraft();
        seeded.repNo = pre.repNo || "";
        seeded.name = pre.name || "";
        seeded.email = pre.email || "";
        seeded.phone = pre.phone || "";
        seeded.phoneCc = pre.phoneCc || "+81";
        seeded.companionNos = pre.companions || [];
        seeded.outDate = pre.outDate || "";
        seeded.inDate = pre.inDate || "";
        seeded.pickup.flightDate = pre.outDate || "";
        seeded.checkinId = pre.id || "";
        seeded.consent = !!pre.keepConsent;
        saveDraft(seeded);
        sessionStorage.removeItem("oasis-checkin-prefill");
      }
      var step = route.step || "notes";
      if (!draft().checkinId) {
        location.hash = "#/checkin";
        return;
      }
      if ((step === "info" || step === "when" || step === "confirm") && !draft().consent) {
        location.hash = "#/reserve/notes";
        return;
      }
      if (step === "notes") html = notesPage();
      else if (step === "when") html = whenPage();
      else if (step === "confirm") html = confirmPage();
      else if (step === "done") html = donePage();
      else html = infoPage();
    } else if (route.action === "resize") html = resizePage(route.token, route.side);
    else if (route.action === "cancel") html = cancelPage(route.token, route.side, route.extra);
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
      var bad = document.querySelector(".field-error");
      var box = bad && bad.closest ? bad.closest(".field") : null;
      var input = box && box.querySelector("input, select, textarea");
      var summary = document.querySelector(".error-summary");
      if (summary) summary.scrollIntoView({ block: "start" });
      if (input && input.focus) input.focus({ preventScroll: true });
      else if (!summary && bad) bad.scrollIntoView({ block: "center" });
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
      checkinId: booking.checkinId || "",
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
    var sideNeed = S().carsForPax(d.fields.pax, S().receptionCount(booking.repNo, booking.companionNos)) || 1;
    if (info && (info.hold || info.available < sideNeed)) {
      if (!(d.waitChoice && !info.hold && info.available < sideNeed)) {
        ui.slotProblems = [{ sides: [side], date: date, time: d.fields.time, capacity: info.capacity, available: info.available, closed: info.capacity === 0, hold: !!info.hold }];
      }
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
    var payload = Object.assign({ consent: !!d.consent, idempotencyKey: d.idempotencyKey, lang: lang(), asWait: !!d.waitChoice }, d.fields);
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
    if (action === "checkin-add-extra" || action === "checkin-remove-extra") {
      var checkinForm = node.closest("form");
      var checkinDraft = readCheckinForm(checkinForm, checkinState());
      if (action === "checkin-add-extra") checkinDraft.extraNos.push("");
      else checkinDraft.extraNos.splice(Number(node.dataset.index), 1);
      saveCheckinState(checkinDraft);
      scrollMode = "keep";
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
      picked.waitChoice = ["pickup", "return"].some(function (side) {
        var choice = side === "pickup" ? picked.pickupChoice : picked.returnChoice;
        var input = picked[side];
        if (choice !== "book" || !input || !input.time) return false;
        var when = side === "pickup" ? picked.outDate : picked.inDate;
        var cars = S().carsForPax(input.pax, partyCount(picked)) || 1;
        var slot = S().slotInfo(when, input.time);
        return slot && !slot.hold && slot.available < cars;
      });
      if (action === "pick-time") picked.flightCleared = false;
      saveDraft(picked);
      if (action === "pick-wait" && picked.mode !== "add") { nextWhen(); return true; }
      scrollMode = "keep";
      paint();
      return true;
    }
    if (action === "edit-checkin") {
      var current = draft();
      var record = (S().load().checkins || []).filter(function (item) { return item.id === current.checkinId; })[0];
      if (record) {
        saveCheckinState({
          id: record.id, useShuttle: "yes", consent: true,
          repNo: record.repNo, name: record.name, email: record.email,
          phone: record.phone, phoneCc: record.phoneCc || "+81",
          extraNos: (record.numbers || []).filter(function (no) { return no !== record.repNo; }),
          outDate: record.outDate || current.outDate || "",
          inDate: record.inDate || current.inDate || ""
        });
      }
      location.hash = "#/checkin/form";
      return true;
    }
    if (action === "next-notes") { nextNotes(); return true; }
    if (action === "next-info") { nextInfo(); return true; }
    if (action === "next-when") { nextWhen(); return true; }
    if (action === "submit-new") { submitNew(false); return true; }
    if (action === "submit-wait") { submitNew(true); return true; }
    if (action === "side-next") { sideNext(node.dataset.token, node.dataset.side); return true; }
    if (action === "submit-side") { submitSide(node.dataset.token, node.dataset.side); return true; }
    if (action === "resize-submit") {
      var saved = JSON.parse(sessionStorage.getItem("oasis-shuttle-resize") || "null");
      if (!saved) return true;
      var resized = S().resizeGroup(node.dataset.token, {
        removeNos: saved.removeNos,
        newRepNo: saved.newRepNo,
        name: saved.name,
        email: saved.email,
        phone: saved.phone,
        phoneCc: saved.phoneCc,
        pickupPax: saved.pickupPax,
        returnPax: saved.returnPax,
        consent: saved.consent,
        idempotencyKey: saved.idempotencyKey
      });
      if (!resized.ok) { ui.errors = resized.errors || []; paint(); return true; }
      sessionStorage.removeItem("oasis-shuttle-resize");
      location.hash = "#/r/" + resized.booking.token;
      return true;
    }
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
  function clearStaleTime(d) {
    function wipeFlight(input) {
      if (!input || input.place === "airport") return;
      input.flightNo = "";
      input.flightDate = "";
      input.flightTime = "";
      input.flightKind = "";
    }
    wipeFlight(d.pickup);
    if (d.fields && d.side === "pickup") wipeFlight(d.fields);
    function check(input, date, pickup) {
      if (!input || !input.time || !pickup || input.place !== "airport") return;
      if (!input.flightKind || !input.flightDate || !input.flightTime) return;
      if (!S().shuttleAfterFlight(input.flightDate, input.flightTime, input.flightKind, date, input.time)) {
        input.time = "";
        d.waitChoice = false;
        d.flightCleared = true;
      }
    }
    if (d.mode === "add") {
      var booking = S().findByToken(d.token);
      check(d.fields, booking ? (d.side === "pickup" ? booking.outDate : booking.inDate) : "", d.side === "pickup");
    } else check(d.pickup, d.outDate, true);
    saveDraft(d);
  }
  function carSummary(value, receptions) {
  var n = Number(value);
  if (!Number.isInteger(n) || n < 1) return "";
  var limit = S().paxLimitError(n, receptions);
  if (limit) return '<div class="warn-box">' + esc(t(limit.key)) + "</div>";
  var cars = S().carsForPax(n, receptions);
  var language = lang().slice(0, 2);
  var unit = {ja:"台", zh:"台", ko:"대", en:""}[language] || "";
  return '<div class="car-summary"><div class="car-summary-row">' + esc(t("vehicles")) + '<strong>' + cars + unit + '</strong></div></div>';
}
  function handleInput(event) {
    var el = event.target;
    if (!el || !el.dataset || !root || !root.contains(el)) return false;
    var d = draft();
    if (el.dataset.bind) {
      var value = el.type === "checkbox" ? el.checked : el.value;
      setPath(d, el.dataset.bind, value);
      if (el.dataset.bind.endsWith(".pax")) {
        var summary = el.closest(".field").nextElementSibling;
        if (summary && summary.hasAttribute("data-car-summary")) summary.innerHTML = carSummary(value, partyCount(d));
      }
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
    if (/\.flight(Kind|Time|Date)$/.test(bind) || bind.indexOf(".place") >= 0) clearStaleTime(draft());
    if (bind === "repNo" || bind === "name" || bind === "email" || bind === "phone" || bind === "note" || /\.(luggage|flightNo)$/.test(bind)) return true;
    scrollMode = "keep";
    paint();
    return true;
  }
  function handleSubmit(event) {
    S().setActor({ type: "customer", id: "", name: "お客さま" });
    var form = event.target;
    if (!form || !root || !root.contains(form)) return false;
    if (form.dataset.form === "checkin-choice" || form.dataset.form === "checkin" || form.dataset.form === "resize") {
      event.preventDefault();
      var body = event.submitter ? new FormData(form, event.submitter) : new FormData(form);
      if (form.dataset.form === "checkin-choice") {
        var choice = checkinState();
        choice.useShuttle = body.get("useShuttle") || "";
        choice.consent = !!body.get("consent");
        saveCheckinState(choice);
        if (!choice.consent) { ui.errors = [{ field: "consent", key: "consentRequired" }]; scrollMode = "error"; paint(); return true; }
        if (!choice.useShuttle) { ui.errors = [{ key: "choiceRequired", side: "pickup" }]; scrollMode = "error"; paint(); return true; }
        ui.errors = [];
        location.hash = "#/checkin/form";
        return true;
      }
      if (form.dataset.form === "checkin") {
        var draftCheckin = checkinState();
        draftCheckin.repNo = body.get("repNo") || "";
        draftCheckin.name = body.get("personName") || "";
        draftCheckin.email = body.get("email") || "";
        draftCheckin.phone = body.get("phone") || "";
        draftCheckin.outDate = body.get("outDate") || "";
        draftCheckin.inDate = body.get("inDate") || "";
        draftCheckin.extraNos = body.getAll("extraNo");
        draftCheckin.consent = !!body.get("consent");
        saveCheckinState(draftCheckin);
        var dateErrors = [];
        if (!draftCheckin.outDate) dateErrors.push({ field: "outDate", key: "outRequired" });
        if (!draftCheckin.inDate) dateErrors.push({ field: "inDate", key: "inRequired" });
        if (dateErrors.length) { ui.errors = dateErrors; scrollMode = "error"; paint(); return true; }
        var extraNos = (draftCheckin.extraNos || []).map(function (item) { return String(item || "").trim(); }).filter(Boolean);
        var savedCheckin = S().saveCheckin({
          useShuttle: draftCheckin.useShuttle === "yes",
          repNo: draftCheckin.repNo,
          name: draftCheckin.name,
          email: draftCheckin.email,
          phone: draftCheckin.phone,
          phoneCc: draftCheckin.phoneCc,
          companionNos: extraNos,
          outDate: draftCheckin.outDate,
          inDate: draftCheckin.inDate,
          checkinId: draftCheckin.id || "",
          consent: draftCheckin.consent,
          lang: lang()
        });
        if (!savedCheckin.ok) { ui.errors = savedCheckin.errors || []; scrollMode = "error"; paint(); return true; }
        if (savedCheckin.updated) {
          sessionStorage.setItem("oasis-checkin-prefill", JSON.stringify({
            id: savedCheckin.checkin.id,
            repNo: savedCheckin.checkin.repNo,
            name: savedCheckin.checkin.name,
            email: savedCheckin.checkin.email,
            phone: savedCheckin.checkin.phone,
            phoneCc: savedCheckin.checkin.phoneCc,
            companions: (savedCheckin.checkin.numbers || []).filter(function (no) { return no !== savedCheckin.checkin.repNo; }),
            outDate: savedCheckin.checkin.outDate,
            inDate: savedCheckin.checkin.inDate,
            keepConsent: true
          }));
          location.hash = "#/reserve/info";
          return true;
        }
        if (savedCheckin.linked && savedCheckin.booking) {
          location.hash = "#/r/" + savedCheckin.booking.token;
          return true;
        }
        if (draftCheckin.useShuttle === "yes") {
          sessionStorage.setItem("oasis-checkin-prefill", JSON.stringify({
            id: savedCheckin.checkin.id,
            repNo: draftCheckin.repNo,
            name: draftCheckin.name,
            email: draftCheckin.email,
            phone: draftCheckin.phone,
            phoneCc: draftCheckin.phoneCc,
            companions: extraNos,
            outDate: draftCheckin.outDate,
            inDate: draftCheckin.inDate
          }));
          location.hash = "#/reserve/notes";
          return true;
        }
        if (!savedCheckin.booking) {
          draftCheckin.token = "";
          saveCheckinState(draftCheckin);
          location.hash = "#/checkin/done";
          return true;
        }
        draftCheckin.token = savedCheckin.booking.token;
        saveCheckinState(draftCheckin);
        location.hash = "#/checkin/done";
        return true;
      }
      var resizeToken = form.dataset.token;
      var resizeData = resizeState(resizeToken);
      resizeData.removeNos = body.getAll("remove");
      resizeData.newRepNo = body.get("newRepNo") || "";
      resizeData.name = body.get("personName") || "";
      resizeData.email = body.get("email") || "";
      resizeData.phone = body.get("phone") || "";
      if (body.get("pickupPax") != null) resizeData.pickupPax = body.get("pickupPax");
      if (body.get("returnPax") != null) resizeData.returnPax = body.get("returnPax");
      resizeData.consent = !!body.get("consent");
      sessionStorage.setItem("oasis-shuttle-resize", JSON.stringify(resizeData));
      location.hash = "#/r/" + resizeToken + "/resize/confirm";
      return true;
    }
    if (form.dataset.form !== "customer") return false;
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

(function (global) {
  "use strict";

  var STORAGE_KEY = "oasis-shuttle-mock-v1";
  var SHOP_EMAIL = "info@oasis-rent.com";
  var CONSENT_VERSION = "2026-11-26";
  var TIMES = [
    "09:00", "09:40", "10:20", "11:00", "11:40", "12:20",
    "13:00", "13:40", "14:20", "15:00", "15:40", "16:20",
    "17:00", "17:40", "18:20", "19:00", "19:40"
  ];

  function pad(n) { return String(n).padStart(2, "0"); }

  function ymd(y, m, d) { return y + "-" + pad(m) + "-" + pad(d); }

  function jstParts(date) {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    }).formatToParts(date);
    function get(type) {
      for (var i = 0; i < parts.length; i++) if (parts[i].type === type) return parts[i].value;
      return "";
    }
    var hour = get("hour");
    if (hour === "24") hour = "00";
    return {
      year: get("year"),
      month: get("month"),
      day: get("day"),
      hour: hour,
      minute: get("minute"),
      second: get("second"),
      ymd: get("year") + "-" + get("month") + "-" + get("day")
    };
  }

  function readRaw() {
    try { return JSON.parse(global.localStorage.getItem(STORAGE_KEY) || "null"); }
    catch (e) { return null; }
  }

  function parseJst(value) {
    var text = String(value || "").trim();
    if (!text) return new Date(NaN);
    if (/[zZ]$/.test(text) || /[+-]\d\d:\d\d$/.test(text)) return new Date(text);
    return new Date(text + "+09:00");
  }

  function nowDate() {
    var raw = readRaw();
    if (raw && raw.demoRun && raw.demoRun.anchorDemo) {
      var base = parseJst(raw.demoRun.anchorDemo);
      var elapsed = Date.now() - Number(raw.demoRun.anchorReal || 0);
      if (!isNaN(base.getTime())) return new Date(base.getTime() + elapsed);
    }
    if (raw && raw.demoNow) {
      var fixed = parseJst(raw.demoNow);
      if (!isNaN(fixed.getTime())) return fixed;
    }
    return new Date();
  }

  function jstMillis(date) {
    var parts = jstParts(date);
    var whole = parseJst(parts.ymd + "T" + parts.hour + ":" + parts.minute + ":" + parts.second);
    var ms = date.getTime() - whole.getTime();
    if (ms < 0) ms = 0;
    if (ms > 999) ms = ms % 1000;
    return ms;
  }

  function formatJst(date) {
    var parts = jstParts(date || nowDate());
    return parts.ymd + " " + parts.hour + ":" + parts.minute + ":" + parts.second + "." + String(jstMillis(date || nowDate())).padStart(3, "0");
  }

  function formatJstDisplay(date) {
    var parts = jstParts(date || nowDate());
    return Number(parts.year) + "年" + Number(parts.month) + "月" + Number(parts.day) + "日 " + parts.hour + ":" + parts.minute + "（日本時間）";
  }

  function publicPageUrl(hash) {
    var base = global.OasisPublicBase || "";
    if (!base && typeof location !== "undefined" && location.href) base = String(location.href).split("#")[0];
    if (!base) base = "http://127.0.0.1:8766/index.html";
    return String(base).split("#")[0] + (hash || "");
  }

  function notifyClock() {
    if (typeof global.dispatchEvent !== "function" || typeof global.Event !== "function") return;
    try { global.dispatchEvent(new global.Event("oasis-demo-clock")); } catch (e) { /* node selfcheck has no DOM event */ }
  }

  function todayYmd(date) {
    return jstParts(date || nowDate()).ymd;
  }

  function addDays(value, days) {
    var bits = value.split("-").map(Number);
    var dt = new Date(Date.UTC(bits[0], bits[1] - 1, bits[2]));
    dt.setUTCDate(dt.getUTCDate() + days);
    return ymd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }

  function cmp(a, b) {
    if (a < b) return -1;
    if (a > b) return 1;
    return 0;
  }

  function addCalendarMonths(value, months) {
    var bits = value.split("-").map(Number);
    var total = bits[0] * 12 + (bits[1] - 1) + months;
    var year = Math.floor(total / 12);
    var monthIndex = total - year * 12;
    var last = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
    return ymd(year, monthIndex + 1, Math.min(bits[2], last));
  }

  function eachDate(from, to) {
    var out = [];
    var cursor = from;
    var guard = 0;
    while (cmp(cursor, to) <= 0 && guard++ < 200) {
      out.push(cursor);
      cursor = addDays(cursor, 1);
    }
    return out;
  }

  function deadlineDate(shuttleYmd) {
    return new Date(addDays(shuttleYmd, -1) + "T20:00:00+09:00");
  }

  function receptionStart(target) {
    var start = addCalendarMonths(target, -7);
    var guard = 0;
    while (cmp(addCalendarMonths(start, 7), target) < 0 && guard++ < 100) start = addDays(start, 1);
    guard = 0;
    while (guard++ < 100) {
      var prev = addDays(start, -1);
      if (cmp(addCalendarMonths(prev, 7), target) >= 0) start = prev;
      else break;
    }
    return start;
  }

  function maxBookableDate(date) {
    return addCalendarMonths(todayYmd(date || nowDate()), 7);
  }

  function windowState(shuttleYmd, date) {
    var now = date || nowDate();
    var today = todayYmd(now);
    var max = addCalendarMonths(today, 7);
    if (!shuttleYmd) return { state: "missing", max: max };
    if (cmp(shuttleYmd, today) < 0) return { state: "past", max: max };
    if (cmp(shuttleYmd, max) > 0) return { state: "tooFar", max: max, opens: receptionStart(shuttleYmd) };
    var deadline = deadlineDate(shuttleYmd);
    if (now.getTime() > deadline.getTime()) return { state: "closed", max: max, deadline: deadline.toISOString() };
    return { state: "open", max: max, deadline: deadline.toISOString() };
  }

  function earliestBookableDate(date) {
    var now = date || nowDate();
    var cursor = addDays(todayYmd(now), 1);
    for (var i = 0; i < 21; i++) {
      if (windowState(cursor, now).state === "open") return cursor;
      cursor = addDays(cursor, 1);
    }
    return cursor;
  }

  function emptyState() {
    return {
      version: 1,
      demoNow: null,
      demoRun: null,
      demoDelays: { receiveMs: 0, saveMs: 0, mailMs: 0 },
      receipts: {},
      submissions: {},
      receiveLog: [],
      intervals: [],
      autoLog: [],
      allowLateCancel: false,
      failNextMail: false,
      capacity: {},
      capacityLog: [],
      bookings: [],
      emails: [],
      checkins: [],
      csv: { imports: [], byNo: {}, notices: {} },
      idempotency: {},
      sampleDate: null,
      sampleReturnDate: null
    };
  }

  function uid(prefix) {
    return prefix + "-" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function normalizeNo(value) {
    return String(value || "").trim().toUpperCase();
  }

  function cleanNumbers(list) {
    var out = [];
    (list || []).forEach(function (item) {
      var text = String(item || "").trim();
      if (text) out.push(text);
    });
    return out;
  }

  function blankLeg(status) {
    return {
      status: status,
      place: "",
      vehicles: null,
      pax: null,
      luggage: null,
      date: "",
      time: "",
      flightNo: "",
      flightDate: "",
      flightTime: "",
      details: []
    };
  }

  function slotKey(date, time) { return date + "|" + time; }

  function eachStoredDetail(state, fn) {
    state.bookings.forEach(function (booking) {
      ["pickup", "return"].forEach(function (side) {
        var leg = booking.legs && booking.legs[side];
        if (!leg) return;
        if (leg.details && leg.details.length) {
          leg.details.forEach(function (detail) { fn(booking, side, detail); });
        } else if (leg.status === "booked" && leg.date && leg.time) {
          fn(booking, side, { id: "", status: "booked", date: leg.date, time: leg.time, units: Number(leg.vehicles) || 1 });
        }
      });
    });
  }

  function usedVehicles(state, date, time, except) {
    var total = 0;
    eachStoredDetail(state, function (booking, side, detail) {
      if (detail.status !== "booked" || detail.date !== date || detail.time !== time) return;
      if (except && except.id === booking.id && (!except.side || except.side === side) && (!except.detailId || except.detailId === detail.id)) return;
      total += detail.units || 1;
    });
    return total;
  }

  function capRecord(state, date, time) {
    var stored = state.capacity[slotKey(date, time)];
    if (stored && typeof stored === "object") return { open: Number(stored.open) || 0, hold: !!stored.hold, explicit: true };
    if (stored === 0 || stored === 1 || stored === 2) return { open: stored, hold: stored === 0, explicit: true, legacyTotal: true };
    return { open: 0, hold: false, explicit: false };
  }

  function slotInfo(state, date, time, except) {
    var used = usedVehicles(state, date, time, except);
    var record = capRecord(state, date, time);
    var open = record.explicit
      ? (record.legacyTotal ? Math.max(0, record.open - used) : record.open)
      : Math.max(0, 2 - used);
    var hold = record.explicit ? (record.legacyTotal ? (record.open === 0 || (open === 0 && record.open < 2)) : record.hold) : false;
    return {
      date: date,
      time: time,
      capacity: open,
      used: used,
      available: open,
      open: open,
      hold: hold,
      over: false
    };
  }

  function migrateCapacity(state) {
    Object.keys(state.capacity || {}).forEach(function (key) {
      var value = state.capacity[key];
      if (typeof value !== "number") return;
      var bits = key.split("|");
      var used = usedVehicles(state, bits[0], bits[1]);
      var open = Math.max(0, value - used);
      if (value === 0 || (open === 0 && value < 2)) state.capacity[key] = { open: 0, hold: true };
      else if (open === Math.max(0, 2 - used)) delete state.capacity[key];
      else state.capacity[key] = { open: open, hold: false };
    });
  }

  function consumeAdditional(state, needs) {
    Object.keys(needs).forEach(function (key) {
      var amount = needs[key];
      if (!amount) return;
      var bits = key.split("|");
      var record = capRecord(state, bits[0], bits[1]);
      if (!record.explicit) return;
      var open = record.legacyTotal ? Math.max(0, record.open - usedVehicles(state, bits[0], bits[1])) : record.open;
      state.capacity[key] = { open: Math.max(0, open - amount), hold: !!record.hold };
    });
  }

  function releaseAdditional(state, date, time, vehicles) {
    if (!vehicles) return;
    var key = slotKey(date, time);
    var record = capRecord(state, date, time);
    if (!record.explicit || record.hold) return;
    var used = usedVehicles(state, date, time);
    var restored = Math.min(Math.max(0, 2 - used), record.open + vehicles);
    if (restored === Math.max(0, 2 - used)) delete state.capacity[key];
    else state.capacity[key] = { open: restored, hold: false };
  }

  function adjustAdditional(state, beforeNeeds, afterNeeds) {
    var keys = {};
    Object.keys(beforeNeeds).forEach(function (key) { keys[key] = true; });
    Object.keys(afterNeeds).forEach(function (key) { keys[key] = true; });
    Object.keys(keys).forEach(function (key) {
      var delta = (afterNeeds[key] || 0) - (beforeNeeds[key] || 0);
      if (!delta) return;
      var bits = key.split("|");
      var record = capRecord(state, bits[0], bits[1]);
      if (!record.explicit) return;
      if (delta > 0) state.capacity[key] = { open: Math.max(0, record.open - delta), hold: record.hold };
      else if (!record.hold) releaseAdditional(state, bits[0], bits[1], -delta);
    });
  }

  function totalBookedVehicles(state) {
    var total = 0;
    eachStoredDetail(state, function (booking, side, detail) {
      if (detail.status === "booked") total += detail.units || 1;
    });
    return total;
  }

  function syncLegacy(leg) {
    var details = leg.details || [];
    var active = details.filter(function (detail) { return detail.status !== "cancelled"; });
    var booked = details.filter(function (detail) { return detail.status === "booked"; });
    var head = booked[0] || active[0] || details[0] || {};
    leg.place = head.place || "";
    leg.time = head.time || "";
    leg.date = head.date || "";
    leg.pax = active.reduce(function (sum, detail) { return sum + (Number(detail.pax) || 0); }, 0) || null;
    leg.luggage = active.reduce(function (sum, detail) { return sum + (Number(detail.luggage) || 0); }, 0);
    leg.vehicles = booked.length || null;
    leg.flightNo = head.flightNo || "";
    leg.flightDate = head.flightDate || "";
    leg.flightTime = head.flightTime || "";
    leg.flightKind = head.flightKind || "";
    if (!details.length) return leg;
    if (booked.length) leg.status = "booked";
    else if (details.some(function (detail) { return detail.status === "waiting"; })) leg.status = "waiting";
    else if (details.some(function (detail) { return detail.status === "taxi_wait"; })) leg.status = "taxi_wait";
    else if (details.some(function (detail) { return detail.status === "alphard"; })) leg.status = "alphard";
    else leg.status = "cancelled";
    return leg;
  }

  function migrateBookings(state) {
    var changed = false;
    state.bookings.forEach(function (booking) {
      ["pickup", "return"].forEach(function (side) {
        var leg = booking.legs[side];
        if (!leg || Array.isArray(leg.details)) return;
        changed = true;
        var details = [];
        if (leg.status === "booked" || leg.status === "cancelled") {
          var count = Math.max(1, Math.min(2, Number(leg.vehicles) || 1));
          var pax = Number(leg.pax) || 0;
          var luggage = Number(leg.luggage) || 0;
          var paxBase = Math.floor(pax / count);
          var paxRem = pax % count;
          var lugBase = Math.floor(luggage / count);
          var lugRem = luggage % count;
          for (var i = 0; i < count; i++) {
            details.push({
              id: "mig-" + booking.id + "-" + side + "-" + i,
              status: leg.status === "cancelled" ? "cancelled" : "booked",
              numbers: numbersOf(booking),
              place: leg.place || "",
              pax: paxBase + (i < paxRem ? 1 : 0),
              luggage: lugBase + (i < lugRem ? 1 : 0),
              date: leg.date || "",
              time: leg.time || "",
              flightNo: leg.flightNo || "",
              flightDate: leg.flightDate || "",
              flightTime: leg.flightTime || "",
              flightKind: leg.flightKind || "",
              note: "",
              taxiAt: ""
            });
          }
        }
        booking.legs[side] = syncLegacy({ status: leg.status, details: details });
      });
      var times = {};
      ["pickup", "return"].forEach(function (side) {
        (booking.legs[side].details || []).forEach(function (detail) {
          if (detail.status === "cancelled" || !detail.time) return;
          times[side + detail.time] = true;
          var bucket = times[side] || {};
          bucket[detail.time] = true;
          times[side] = bucket;
        });
      });
      var split = ["pickup", "return"].some(function (side) {
        return times[side] && Object.keys(times[side]).length > 1;
      });
      if (split && !booking.legacySplit) {
        booking.legacySplit = true;
        changed = true;
      }
    });
    if (assignMissingCars(state)) changed = true;
    return changed;
  }

  function assignMissingCars(state) {
    var slots = {};
    var changed = false;
    eachStoredDetail(state, function (booking, side, detail) {
      if (detail.status !== "booked" || !detail.date || !detail.time || !detail.id) return;
      var key = slotKey(detail.date, detail.time);
      slots[key] = slots[key] || [];
      slots[key].push(detail);
    });
    Object.keys(slots).forEach(function (key) {
      var used = {};
      slots[key].forEach(function (detail) {
        if (detail.carNo === "1" || detail.carNo === "2") used[detail.carNo] = true;
      });
      var free = ["1", "2"].filter(function (car) { return !used[car]; });
      slots[key].forEach(function (detail) {
        if (detail.carNo === "1" || detail.carNo === "2") return;
        detail.carNo = free.shift() || "";
        changed = true;
      });
    });
    return changed;
  }

  function numbersOf(booking) {
    return [booking.repNo].concat(booking.companionNos || []).map(normalizeNo).filter(Boolean);
  }

  function findNumberConflict(state, numbers, side, exceptId) {
    var wanted = numbers.map(normalizeNo).filter(Boolean);
    for (var i = 0; i < state.bookings.length; i++) {
      var booking = state.bookings[i];
      if (booking.id === exceptId) continue;
      var leg = booking.legs[side];
      if (!leg || leg.status === "cancelled") continue;
      var used = {};
      numbersOf(booking).forEach(function (n) { used[n] = true; });
      for (var j = 0; j < wanted.length; j++) {
        if (used[wanted[j]]) return { number: wanted[j], bookingId: booking.id, side: side };
      }
    }
    return null;
  }

  function internalDuplicate(numbers) {
    var seen = {};
    var list = numbers.map(normalizeNo).filter(Boolean);
    for (var i = 0; i < list.length; i++) {
      if (seen[list[i]]) return list[i];
      seen[list[i]] = true;
    }
    return null;
  }

  function isWhole(value, min) {
    if (typeof value === "number") return Number.isInteger(value) && value >= min;
    return new RegExp("^\\d+$").test(String(value || "").trim()) && Number(value) >= min;
  }

  function asInt(value) { return Number(String(value).trim()); }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
  }

  var stampCursor = null;

  function isoNow() {
    if (stampCursor) return stampCursor;
    return nowDate().toISOString();
  }

  function history(type, side, message, at) {
    return { at: at || isoNow(), type: type, side: side || "", message: message };
  }

  function fallbackMail(booking, opts, role) {
    var sideName = opts.side === "pickup" ? "貸出" : opts.side === "return" ? "返却" : "貸出・返却";
    var subject = "【オアシスレンタカー】送迎予約のご案内（" + sideName + "）";
    var lines = [
      booking.name + " 様",
      "",
      "送迎予約の内容です。",
      "代表受付番号：" + booking.repNo,
      "予約確認：" + "#/r/" + booking.token
    ];
    if (role === "shop") {
      lines.push("管理画面：" + "#/staff/booking/" + booking.id);
      lines.push("電話：" + booking.phoneCc + " " + booking.phone);
    }
    return { subject: subject, body: lines.join("\n") };
  }

  function buildMail(booking, opts, role) {
    if (global.OasisI18n && global.OasisI18n.buildMail) return global.OasisI18n.buildMail(booking, opts, role);
    return fallbackMail(booking, opts, role);
  }

  function sendMails(state, booking, opts) {
    var fail = !!state.failNextMail;
    if (fail) state.failNextMail = false;
    var created = [];
    ["customer", "shop"].forEach(function (role) {
      var content = buildMail(booking, opts, role);
      var record = {
        id: uid("mail"),
        bookingId: booking.id,
        kind: opts.kind,
        side: opts.side || "",
        role: role,
        to: role === "shop" ? SHOP_EMAIL : booking.email,
        subject: content.subject,
        body: content.body,
        status: fail ? "failed" : "sent",
        createdAt: opts.at || isoNow(),
        resendOf: ""
      };
      state.emails.unshift(record);
      created.push(record);
    });
    booking.history.push(history("mail", opts.side, fail ? "案内メールを作成できませんでした。予約は残っています。" : "案内メールを作成しました。", opts.at || ""));
    return { ok: !fail, emails: created };
  }

  function detailFromSource(source, date, isPickup, numbers) {
    var place = source.place;
    return {
      id: uid("dt"),
      status: "booked",
      numbers: numbers || [],
      place: place,
      pax: asInt(source.pax),
      luggage: asInt(source.luggage),
      date: source.date || date,
      time: source.time,
      flightNo: isPickup && place === "airport" ? String(source.flightNo || "").trim() : "",
      flightDate: isPickup && place === "airport" ? String(source.flightDate || "").trim() : "",
      flightTime: isPickup && place === "airport" ? String(source.flightTime || "").trim() : "",
      flightKind: isPickup && place === "airport" ? String(source.flightKind || "") : "",
      note: String(source.note || "").trim(),
      taxiAt: ""
    };
  }

  function receptionCount(repNo, companionNos) {
    var seen = {};
    var count = 0;
    cleanNumbers([repNo].concat(companionNos || [])).forEach(function (no) {
      var key = normalizeNo(no);
      if (!key || seen[key]) return;
      seen[key] = true;
      count += 1;
    });
    return count;
  }

  function carsForPax(pax, receptions) {
    var count = asInt(pax);
    var many = Number(receptions) >= 2;
    if (count >= 1 && count <= (many ? 9 : 8)) return 1;
    if (many && count >= 10 && count <= 18) return 2;
    return 0;
  }

  function paxLimitError(pax, receptions) {
    var count = asInt(pax);
    if (count < 1) return null;
    var many = Number(receptions) >= 2;
    if (!many && count >= 9) return { key: "paxSingle" };
    if (many && count >= 19) return { key: "paxConsult" };
    return null;
  }

  function shuttleAfterFlight(flightDate, flightTime, kind, shuttleDate, shuttleTime) {
    var flight = parseJst(flightDate + "T" + String(flightTime || "").slice(0, 5));
    var shuttle = parseJst(shuttleDate + "T" + String(shuttleTime || "").slice(0, 5));
    if (isNaN(flight.getTime()) || isNaN(shuttle.getTime())) return false;
    var wait = kind === "international" ? 60 * 60000 : 0;
    return shuttle.getTime() >= flight.getTime() + wait;
  }

  function legFromInput(choice, date, input, isPickup, asWait, receptions) {
    if (choice === "none") return blankLeg("not_needed");
    if (choice === "later") return blankLeg("later");
    input = input || {};
    var count = carsForPax(input.pax, receptions);
    var details = [];
    var stamped = isoNow();
    for (var index = 0; index < count; index += 1) {
      var detail = detailFromSource(input, date, isPickup);
      if (index > 0) {
        detail.pax = 0;
        detail.luggage = 0;
      }
      detail.status = asWait ? "waiting" : "booked";
      if (asWait) detail.waitAt = stamped;
      details.push(detail);
    }
    return syncLegacy({ status: asWait ? "waiting" : "booked", details: details });
  }

  function assignCars(state, details) {
    if (!details.length || !details[0].date || !details[0].time) return;
    var used = {};
    eachStoredDetail(state, function (booking, side, detail) {
      if (details.indexOf(detail) >= 0) return;
      if (detail.status !== "booked" || detail.date !== details[0].date || detail.time !== details[0].time) return;
      if (detail.carNo === "1" || detail.carNo === "2") used[detail.carNo] = true;
    });
    var free = ["1", "2"].filter(function (car) { return !used[car]; });
    details.forEach(function (detail, index) { detail.carNo = free[index] || ""; });
  }

  function validateLeg(input, isPickup, errors, prefix, receptions) {
    if (input.place !== "airport" && input.place !== "akamine") errors.push({ field: prefix + "Place", key: "placeRequired" });
    if (!isWhole(input.pax, 1)) errors.push({ field: prefix + "Pax", key: "paxRequired" });
    else {
      var limit = paxLimitError(input.pax, receptions);
      if (limit) errors.push({ field: prefix + "Pax", key: limit.key });
    }
    if (!isWhole(input.luggage, 0)) errors.push({ field: prefix + "Luggage", key: "luggageInvalid" });
    if (timesForDate(null, input.date || "").indexOf(input.time) < 0) errors.push({ field: prefix + "Time", key: "timeRequired" });
    if (isPickup && input.place === "airport") {
      if (!String(input.flightNo || "").trim()) errors.push({ field: "flightNo", key: "flightRequired" });
      if (!String(input.flightDate || "").trim()) errors.push({ field: "flightDate", key: "flightDateRequired" });
      if (!String(input.flightTime || "").trim()) errors.push({ field: "flightTime", key: "flightTimeRequired" });
      if (input.flightKind !== "domestic" && input.flightKind !== "international") errors.push({ field: "flightKind", key: "flightKindRequired" });
      else if (input.date && input.time && input.flightDate && input.flightTime && !shuttleAfterFlight(input.flightDate, input.flightTime, input.flightKind, input.date, input.time)) {
        errors.push({ field: prefix + "Time", key: input.flightKind === "international" ? "flightIntl" : "flightDomestic" });
      }
    }
  }

  function validateCommon(input, errors) {
    if (!String(input.repNo || "").trim()) errors.push({ field: "repNo", key: "repRequired" });
    if (!String(input.name || "").trim()) errors.push({ field: "name", key: "nameRequired" });
    if (!String(input.email || "").trim()) errors.push({ field: "email", key: "emailRequired" });
    else if (!validEmail(input.email)) errors.push({ field: "email", key: "emailInvalid" });
    if (!String(input.phone || "").trim() || !input.phoneCc) errors.push({ field: "phone", key: "phoneRequired" });
    else if (!validPhone(input.phone)) errors.push({ field: "phone", key: "phoneInvalid" });
    if (!input.outDate) errors.push({ field: "outDate", key: "outRequired" });
    if (!input.inDate) errors.push({ field: "inDate", key: "inRequired" });
    if (input.outDate && input.inDate && cmp(input.inDate, input.outDate) < 0) errors.push({ field: "inDate", key: "dateOrder" });
    var numbers = [input.repNo].concat(cleanNumbers(input.companionNos));
    var dup = internalDuplicate(numbers);
    if (dup) errors.push({ field: "companions", key: "dupInternal", number: dup });
  }

  function validPhone(value) {
    var digits = String(value || "").replace(/\D/g, "");
    return digits.length >= 8 && digits.length <= 15;
  }

  function validYmd(value) {
    var text = String(value || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
    var bits = text.split("-").map(Number);
    var dt = new Date(Date.UTC(bits[0], bits[1] - 1, bits[2]));
    return dt.getUTCFullYear() === bits[0] && dt.getUTCMonth() === bits[1] - 1 && dt.getUTCDate() === bits[2];
  }

  function snapshotConsent(doc, lang) {
    var lines = doc && doc.text && doc.text[lang] && doc.text[lang].length ? doc.text[lang].slice() : [];
    var pdf = "";
    if (doc && doc.pdf && typeof doc.pdf === "object") pdf = doc.pdf[lang] || "";
    else if (doc && typeof doc.pdf === "string") pdf = doc.pdf;
    return {
      id: doc ? doc.id : "",
      version: doc ? doc.version : "",
      effective: doc ? doc.effective : "",
      lang: lang,
      termsUrl: doc ? (doc.termsUrl || "") : "",
      pdf: pdf,
      text: lines
    };
  }

  function makeConsentRecord(input) {
    input = input || {};
    var doc = currentConsentDoc();
    var lang = input.lang || "ja";
    var numbers = (input.numbers || []).slice();
    return {
      id: input.id || uid("ck"),
      bookingId: input.bookingId || "",
      token: input.token || uid("tk"),
      repNo: input.repNo || "",
      numbers: numbers,
      name: input.name || "",
      email: input.email || "",
      phone: input.phone || "",
      phoneCc: input.phoneCc || "+81",
      lang: lang,
      useShuttle: !!input.useShuttle,
      outDate: input.outDate || "",
      inDate: input.inDate || "",
      consentAt: input.consentAt || isoNow(),
      textVersion: input.textVersion || doc.version,
      docId: input.docId || doc.id,
      docSnapshot: input.docSnapshot || snapshotConsent(doc, lang),
      kind: input.kind || (input.useShuttle ? "shuttle" : "none"),
      consentKind: input.consentKind || "checkin"
    };
  }

  function resolveConsentView(record) {
    record = record || {};
    var lang = record.lang || "";
    var snap = record.docSnapshot;
    if (snap && snap.lang === lang && snap.text && snap.text.length) {
      return { ok: true, source: "snapshot", text: snap.text.slice(), pdf: snap.pdf || "", version: record.textVersion || snap.version || "", lang: lang };
    }
    var catalog = global.OasisConsentCatalog || { items: [] };
    var doc = (catalog.items || []).filter(function (item) {
      return item && item.id && item.id === record.docId && String(item.version) === String(record.textVersion);
    })[0];
    var lines = doc && doc.text ? doc.text[lang] : null;
    if (doc && lines && lines.length) {
      var file = "";
      if (doc.pdf && typeof doc.pdf === "object") file = doc.pdf[lang] || "";
      else if (typeof doc.pdf === "string") file = doc.pdf;
      return { ok: true, source: "catalog", text: lines.slice(), pdf: file, version: doc.version, lang: lang };
    }
    return { ok: false, source: "", text: [], pdf: "", version: record.textVersion || "", lang: lang };
  }

  function consentTarget(record, asked) {
    var numbers = [];
    ((record && record.numbers) || []).concat(record && record.repNo ? [record.repNo] : []).forEach(function (no) {
      var key = normalizeNo(no);
      if (key && numbers.indexOf(key) < 0) numbers.push(key);
    });
    var key = normalizeNo(asked);
    if (!key) return { ok: true, number: normalizeNo(record && record.repNo) || "" };
    if (numbers.indexOf(key) < 0) return { ok: false, number: "" };
    return { ok: true, number: key };
  }

  function sampleCheckinBookingId(id) {
    var map = {
      "pdf-ck-book1": "pdf-book1", "pdf-ck-book2": "pdf-book2", "pdf-ck-book3": "pdf-book3",
      "pdf-ck-group1": "pdf-group1", "pdf-ck-group2": "pdf-group2",
      "pdf-ck-full1": "pdf-full1", "pdf-ck-full2": "pdf-full2",
      "pdf-ck-taxi1": "pdf-taxi1", "pdf-ck-van1": "pdf-van1", "pdf-ck-cancel1": "pdf-cancel1",
      "pdf-ck-d29a": "pdf-d29a", "pdf-ck-d29b": "pdf-d29b", "pdf-ck-d29w": "pdf-d29w"
    };
    return map[id] || "";
  }

  function repairSampleFlights(state) {
    var map = {
      "pdf-book1-p": { flightKind: "domestic" },
      "pdf-group1-p1": { flightKind: "international" },
      "pdf-group1-p2": { flightKind: "international" },
      "pdf-full1-p": { flightKind: "domestic" },
      "pdf-staff1-p": { flightKind: "domestic" },
      "pdf-taxi1-p": { flightKind: "international", flightNo: "OZ117", flightTime: "12:00" },
      "mig-sample-yamada-pickup-0": { flightKind: "domestic" },
      "mig-sample-sato-pickup-0": { flightKind: "domestic" },
      "mig-sample-suzuki-pickup-0": { flightKind: "international" },
      "mig-sample-suzuki-pickup-1": { flightKind: "international" }
    };
    var changed = false;
    (state.bookings || []).forEach(function (booking) {
      ["pickup", "return"].forEach(function (side) {
        var leg = booking.legs && booking.legs[side];
        if (!leg || !leg.details) return;
        leg.details.forEach(function (detail) {
          var spec = map[detail.id];
          if (!spec) return;
          if (!detail.flightKind && spec.flightKind) { detail.flightKind = spec.flightKind; changed = true; }
          if (!detail.flightNo && spec.flightNo) { detail.flightNo = spec.flightNo; detail.place = detail.place || "airport"; changed = true; }
          if (!detail.flightTime && spec.flightTime) { detail.flightTime = spec.flightTime; changed = true; }
          if ((detail.flightNo || spec.flightNo) && !detail.flightDate) { detail.flightDate = detail.date || booking.outDate || ""; changed = true; }
        });
        var head = leg.details[0] || {};
        if (head.flightKind && leg.flightKind !== head.flightKind) {
          leg.flightKind = head.flightKind;
          leg.flightNo = head.flightNo || "";
          leg.flightTime = head.flightTime || "";
          leg.flightDate = head.flightDate || "";
          changed = true;
        }
      });
    });
    return changed;
  }

  function repairSampleConsent(state) {
    var changed = false;
    (state.checkins || []).forEach(function (record) {
      var bookingId = sampleCheckinBookingId(record.id);
      if (!bookingId) return;
      var booking = (state.bookings || []).filter(function (item) { return item.id === bookingId; })[0];
      if (booking) {
        if (!record.outDate && booking.outDate) { record.outDate = booking.outDate; changed = true; }
        if (!record.inDate && booking.inDate) { record.inDate = booking.inDate; changed = true; }
      }
      if (!record.docSnapshot || !record.docSnapshot.text || !record.docSnapshot.text.length) {
        record.docSnapshot = snapshotConsent(currentConsentDoc(), record.lang || "ja");
        changed = true;
      }
    });
    return changed;
  }

  function pdfShuttleLines(row, vehicleText, checkinMark) {
    var leg = row.leg || {};
    var booking = row.booking || {};
    var lines = [];
    var alphard = leg.status === "alphard";
    var marks = (leg.carNos || []).filter(Boolean).map(function (no) {
      if (String(no) === "1") return "①";
      if (String(no) === "2") return "②";
      return String(no);
    });
    var pax = (leg.pax == null || leg.pax === "" ? "—" : leg.pax) + "名";
    var place = leg.place === "airport" ? "那覇空港" : leg.place === "akamine" ? "赤嶺駅" : "";
    var flight = "";
    if (row.side === "pickup" && leg.place === "airport" && leg.flightNo) {
      var kind = leg.flightKind === "international" ? "国際線" : leg.flightKind === "domestic" ? "国内線" : "";
      flight = (kind ? kind + " " : "") + leg.flightNo;
    }
    var mark = checkinMark === "未" ? "チェックイン未" : checkinMark === "済" ? "済" : (checkinMark || "");
    var head = alphard ? "【別車両手配済み】" + pax : (marks.length >= 2 ? "【送迎車" + marks.join("・") + "】" + pax : "送迎車" + (marks[0] || "—") + "　" + pax);
    if (!flight && place) head += "　" + place;
    if (mark && mark !== "チェックイン未") head += "　" + mark;
    lines.push(head);
    if (mark === "チェックイン未") lines.push(mark);
    if (flight) lines.push((place ? place + "　" : "") + flight);
    var vehicle = String(vehicleText || "").replace(/\s*\n\s*/g, "・").trim();
    if (vehicle) lines.push("車両番号：" + vehicle);
    var numbers = [booking.repNo].concat(booking.companionNos || []).filter(Boolean);
    if (numbers.length) lines.push("受付番号：" + numbers.join("・"));
    return lines;
  }

  function waitOrders(rows) {
    var rank = {};
    return (rows || []).map(function (row) {
      var key = row.date + "|" + row.time + "|" + row.side;
      rank[key] = (rank[key] || 0) + 1;
      return rank[key];
    });
  }

  function pdfStackHeight(blocks, lineH) {
    return (blocks || []).reduce(function (sum, block) {
      return sum + ((block.lines || []).length * lineH) + 8;
    }, 0);
  }

  function layoutPages(items, limit) {
    var pages = [];
    var page = [];
    var used = 0;
    var seen = {};
    function flush() {
      if (page.length) pages.push(page);
      page = [];
      used = 0;
    }
    (items || []).forEach(function (item) {
      var follow = item.follow || 0;
      if (item.breakBefore && page.length) flush();
      if (page.length && used + item.height + follow > limit) flush();
      if (!page.length && item.section && seen[item.section] && item.continueHeight) {
        var head = { type: "continue", section: item.section, height: item.continueHeight, text: item.continueText || "" };
        page.push(head);
        used += head.height;
      }
      page.push(item);
      used += item.height;
      if (item.section) seen[item.section] = true;
    });
    flush();
    return pages;
  }

  function validateSchedule(input, errors) {
    var pickup = input.pickup || (input.legs && input.legs.pickup) || {};
    var back = input.return || (input.legs && input.legs.return) || {};
    var pickupOn = input.pickupChoice === "book" || pickup.status === "booked";
    var returnOn = input.returnChoice === "book" || back.status === "booked";
    if (pickupOn && pickup.place === "airport" && input.outDate && pickup.time && pickup.flightDate && pickup.flightTime && pickup.flightKind) {
      if (!shuttleAfterFlight(pickup.flightDate, pickup.flightTime, pickup.flightKind, input.outDate, pickup.time)) {
        errors.push({ field: "flightTime", key: pickup.flightKind === "international" ? "flightIntl" : "flightDomestic" });
      }
    }
    if (pickupOn && returnOn && input.outDate && input.outDate === input.inDate) {
      var pickupTimes = [pickup.time];
      var returnTimes = [back.time];
      var latestPickup = pickupTimes.reduce(function (max, time) { return time && time > max ? time : max; }, "");
      var earliestReturn = returnTimes.reduce(function (min, time) { return time && (!min || time < min) ? time : min; }, "");
      if (latestPickup && earliestReturn && latestPickup >= earliestReturn) errors.push({ field: "returnTime", key: "sameDayOrder" });
    }
  }

  function choiceWindowError(choice, date, side, at) {
    if (choice !== "book") return null;
    var win = windowState(date, at || null);
    if (win.state === "open") return null;
    return { field: side + "Choice", key: "window" + win.state.charAt(0).toUpperCase() + win.state.slice(1), side: side, opens: win.opens || "", date: date };
  }

  function validateNew(input, at) {
    var errors = [];
    validateCommon(input, errors);
    if (input.pickupChoice !== "book" && input.pickupChoice !== "none" && input.pickupChoice !== "later") {
      errors.push({ field: "pickupChoice", key: "choiceRequired", side: "pickup" });
    }
    if (input.returnChoice !== "book" && input.returnChoice !== "none" && input.returnChoice !== "later") {
      errors.push({ field: "returnChoice", key: "choiceRequired", side: "return" });
    }
    var pickupWindow = input.source === "staff" ? null : choiceWindowError(input.pickupChoice, input.outDate, "pickup", at);
    var returnWindow = input.source === "staff" ? null : choiceWindowError(input.returnChoice, input.inDate, "return", at);
    if (pickupWindow) errors.push(pickupWindow);
    if (returnWindow) errors.push(returnWindow);
    var receptions = receptionCount(input.repNo, input.companionNos);
    if (input.pickupChoice === "book" && !pickupWindow) validateLeg(Object.assign({ date: input.outDate }, input.pickup || {}), true, errors, "pickup", receptions);
    if (input.returnChoice === "book" && !returnWindow) validateLeg(Object.assign({ date: input.inDate }, input.return || {}), false, errors, "return", receptions);
    validateSchedule(input, errors);
    if (input.source !== "staff" && !input.consent) errors.push({ field: "consent", key: "consentRequired" });
    if (input.source !== "staff" && input.source !== "checkin") {
      var checkinError = customerCheckinError(load(), input);
      if (checkinError) errors.push(checkinError);
    }
    return errors;
  }

  function namesMatch(a, b) {
    return String(a || "").replace(/\s+/g, "").toLowerCase() === String(b || "").replace(/\s+/g, "").toLowerCase();
  }

  function customerCheckinError(state, input) {
    var record = (state.checkins || []).find(function (item) { return item.id && item.id === input.checkinId; });
    if (!record || !record.consentAt) return { field: "checkin", key: "checkinRequired" };
    var wanted = cleanNumbers([input.repNo].concat(input.companionNos || []));
    var have = (record.numbers || []).map(normalizeNo);
    if (!wanted.length || wanted.some(function (no) { return have.indexOf(normalizeNo(no)) < 0; })) {
      return { field: "checkin", key: "checkinRequired" };
    }
    return null;
  }

  function needsFromLegs(legs, includeWaiting) {
    var map = {};
    ["pickup", "return"].forEach(function (side) {
      var leg = legs[side];
      if (!leg) return;
      if (leg.details && leg.details.length) {
        leg.details.forEach(function (detail) {
          var counts = detail.status === "booked" || (includeWaiting && (detail.status === "waiting" || detail.status === "taxi_wait"));
          if (!counts || !detail.date || !detail.time) return;
          var key = slotKey(detail.date, detail.time);
          map[key] = (map[key] || 0) + 1;
        });
        return;
      }
      if (leg.status !== "booked") return;
      var key = slotKey(leg.date, leg.time);
      map[key] = (map[key] || 0) + Number(leg.vehicles || 0);
    });
    return map;
  }

  function checkNeeds(state, needs, except) {
    var problems = [];
    Object.keys(needs).forEach(function (key) {
      var bits = key.split("|");
      var info = slotInfo(state, bits[0], bits[1], except);
      if (info.hold || info.available < needs[key]) {
        problems.push({
          date: bits[0],
          time: bits[1],
          need: needs[key],
          available: info.available,
          capacity: info.capacity,
          closed: info.capacity === 0,
          hold: !!info.hold
        });
      }
    });
    return problems;
  }

  function attachSlotSides(legs, problems) {
    return problems.map(function (problem) {
      var sides = ["pickup", "return"].filter(function (side) {
        var leg = legs[side];
        if (!leg) return false;
        if (leg.details && leg.details.length) {
          return leg.details.some(function (detail) {
            return detail.status !== "cancelled" && detail.date === problem.date && detail.time === problem.time;
          });
        }
        return leg.status === "booked" && leg.date === problem.date && leg.time === problem.time;
      });
      problem.sides = sides;
      return problem;
    });
  }

  function makeBooking(input, ids) {
    var companions = cleanNumbers(input.companionNos);
    var booking = {
      id: ids.id,
      token: ids.token,
      lang: input.lang || "ja",
      repNo: String(input.repNo || "").trim(),
      companionNos: companions,
      name: String(input.name || "").trim(),
      email: String(input.email || "").trim(),
      phoneCc: input.phoneCc || "+81",
      phone: String(input.phone || "").trim(),
      outDate: input.outDate,
      inDate: input.inDate,
      note: String(input.note || "").trim(),
      staffMemo: "",
      consentAt: input.source === "staff" ? "" : (input.consent ? isoNow() : ""),
      consentVersion: input.source === "staff" ? "" : (input.consent ? CONSENT_VERSION : ""),
      createdAt: isoNow(),
      updatedAt: isoNow(),
      source: input.source || "customer",
      legs: {
        pickup: legFromInput(input.pickupChoice, input.outDate, input.pickup || {}, true, input.asWait, receptionCount(input.repNo, input.companionNos)),
        return: legFromInput(input.returnChoice, input.inDate, input.return || {}, false, input.asWait, receptionCount(input.repNo, input.companionNos))
      },
      history: []
    };
    var numbers = numbersOf(booking);
    ["pickup", "return"].forEach(function (side) {
      (booking.legs[side].details || []).forEach(function (detail) { detail.numbers = numbers.slice(); });
    });
    return booking;
  }

  function load() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var created = emptyState();
        seed(created, new Date());
        ensureAccounts(created);
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(created));
        return created;
      }
      var state = JSON.parse(raw);
      if (!state || state.version !== 1 || !Array.isArray(state.bookings)) {
        var resetState = emptyState();
        seed(resetState, new Date());
        ensureAccounts(resetState);
        save(resetState);
        return resetState;
      }
      state.capacity = state.capacity || {};
      state.capacityLog = state.capacityLog || [];
      state.emails = state.emails || [];
      state.checkins = state.checkins || [];
      state.csv = state.csv || { imports: [], byNo: {}, notices: {} };
      state.csv.imports = state.csv.imports || [];
      state.csv.byNo = state.csv.byNo || {};
      state.csv.notices = state.csv.notices || {};
      state.idempotency = state.idempotency || {};
      state.demoDelays = normalizeDelays(state.demoDelays);
      state.receipts = state.receipts || {};
      state.submissions = state.submissions || {};
      state.receiveLog = state.receiveLog || [];
      state.demoRun = state.demoRun || null;
      state.intervals = state.intervals || [];
      state.autoLog = state.autoLog || [];
      ensureAccounts(state);
      if (migrateBookings(state)) save(state);
      if (ensurePdfDemo(state)) save(state);
      if (repairSampleConsent(state)) save(state);
      if (repairSampleFlights(state)) save(state);
      migrateCapacity(state);
      return state;
    } catch (e) {
      var fallback = emptyState();
      seed(fallback, new Date());
      return fallback;
    }
  }

  function save(state) {
    global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function clampDelay(value) {
    var n = Math.floor(Number(value) || 0);
    if (n < 0) n = 0;
    if (n > 86400000) n = 86400000;
    return n;
  }

  function normalizeDelays(value) {
    return {
      receiveMs: clampDelay(value && value.receiveMs),
      saveMs: clampDelay(value && value.saveMs),
      mailMs: clampDelay(value && value.mailMs)
    };
  }

  function fingerprintNew(input) {
    function leg(choice, date, item) {
      item = item || {};
      var second = item.second || {};
      return [choice || "", date || "", item.place || "", item.vehicles || "", item.pax || "", item.luggage || "", item.time || "", item.flightNo || "", item.flightDate || "", item.flightTime || "", second.place || "", second.pax || "", second.luggage || "", second.time || "", second.flightNo || "", second.date || ""].join("|");
    }
    return [
      normalizeNo(input.repNo),
      cleanNumbers(input.companionNos).map(normalizeNo).join(","),
      String(input.name || "").trim(),
      String(input.email || "").trim(),
      input.phoneCc || "",
      String(input.phone || "").trim(),
      input.outDate || "",
      input.inDate || "",
      String(input.note || "").trim(),
      input.lang || "",
      input.asWait ? "wait" : "book",
      leg(input.pickupChoice, input.outDate, input.pickup),
      leg(input.returnChoice, input.inDate, input.return)
    ].join("§");
  }

  function fingerprintSide(token, side, input) {
    input = input || {};
    return [token || "", side || "", input.place || "", input.vehicles || "", input.pax || "", input.luggage || "", input.time || "", input.flightNo || "", input.flightDate || "", input.flightTime || "", input.lang || ""].join("|");
  }

  function deadlineClosedErrors(input, receivedAt) {
    if (!input || input.source === "staff") return [];
    var errors = [];
    [["pickup", input.pickupChoice, input.outDate], ["return", input.returnChoice, input.inDate]].forEach(function (item) {
      if (item[1] !== "book" || !item[2]) return;
      if (windowState(item[2], receivedAt).state === "closed") {
        errors.push({ field: item[0] + "Choice", key: "deadlineClosed", side: item[0], date: item[2] });
      }
    });
    return errors;
  }

  function pushLog(state, entry) {
    state.receiveLog = state.receiveLog || [];
    state.receiveLog.push(entry);
    if (state.receiveLog.length > 40) state.receiveLog = state.receiveLog.slice(-40);
  }

  function replayReceipt(state, receipt) {
    if (receipt.bookingId) {
      var booking = state.bookings.find(function (item) { return item.id === receipt.bookingId; });
      if (booking) return { ok: true, booking: booking, duplicateSubmit: true, mailOk: !!receipt.mailOk, receivedAt: receipt.receivedAt };
    }
    return {
      ok: false,
      errors: receipt.errors || [],
      slotProblems: receipt.slotProblems || [],
      deadline: !!receipt.deadline,
      receivedAt: receipt.receivedAt
    };
  }

  function finishReceipt(state, receipt, result) {
    receipt.consumed = true;
    receipt.bookingId = result.booking ? result.booking.id : "";
    receipt.mailOk = !!result.mailOk;
    receipt.deadline = !!result.deadline;
    receipt.errors = result.errors || [];
    receipt.slotProblems = result.slotProblems || [];
    var outcome = result.ok ? "ok" : result.deadline ? "deadline" : (result.slotProblems && result.slotProblems.length) ? "slot" : "invalid";
    (state.receiveLog || []).forEach(function (entry) {
      if (entry.id === receipt.id) {
        entry.outcome = outcome;
        entry.savedAt = result.savedAt || "";
        entry.mailedAt = result.mailedAt || "";
      }
    });
    if (result.ok && receipt.key) {
      state.submissions[receipt.key] = {
        fingerprint: receipt.fingerprint,
        bookingId: result.booking.id,
        mailOk: !!result.mailOk,
        receivedAt: receipt.receivedAt,
        kind: receipt.kind
      };
    }
    auditOp(state, result.audit || {
      action: receipt.kind === "new" ? (result.wait ? "wait.accept" : "booking.create") : "booking.add",
      ok: !!result.ok,
      bookingId: result.booking ? result.booking.id : "",
      repNo: result.booking ? result.booking.repNo : "",
      summary: result.ok ? "申込を保存しました。" : "申込は保存していません。",
      reason: result.ok ? "" : ((result.errors && result.errors[0] && result.errors[0].key) || ((result.slotProblems && result.slotProblems.length) ? "slot" : "failed"))
    });
    save(state);
    result.receivedAt = receipt.receivedAt;
    return result;
  }

  function openReceipt(kind, input, fingerprint) {
    var state = load();
    state.receipts = state.receipts || {};
    state.submissions = state.submissions || {};
    state.receiveLog = state.receiveLog || [];
    state.demoDelays = normalizeDelays(state.demoDelays);
    var key = (input && input.idempotencyKey) || "";
    if (key && state.submissions[key] && state.submissions[key].fingerprint === fingerprint) {
      var sub = state.submissions[key];
      var existing = state.bookings.find(function (item) { return item.id === sub.bookingId; });
      if (existing) {
        pushLog(state, { id: uid("log"), kind: kind, outcome: "duplicate", receivedAt: sub.receivedAt || "", key: key });
        save(state);
        return { duplicate: true, result: { ok: true, booking: existing, duplicateSubmit: true, mailOk: !!sub.mailOk, receivedAt: sub.receivedAt || "" } };
      }
    }
    var pending = null;
    Object.keys(state.receipts).forEach(function (id) {
      var item = state.receipts[id];
      if (!pending && item && !item.consumed && key && item.key === key && item.fingerprint === fingerprint && item.kind === kind) pending = item;
    });
    if (pending) return { receipt: pending };
    var received = new Date(nowDate().getTime() + state.demoDelays.receiveMs);
    var receipt = {
      id: uid("rx"),
      kind: kind,
      key: key,
      fingerprint: fingerprint,
      receivedAt: received.toISOString(),
      consumed: false
    };
    state.receipts[receipt.id] = receipt;
    pushLog(state, { id: receipt.id, kind: kind, outcome: "received", receivedAt: receipt.receivedAt, key: key });
    save(state);
    return { receipt: receipt };
  }

  function commitNew(input) {
    if (!input || input.source === "staff") return writeNew(input, null);
    var opened = openReceipt("new", input, fingerprintNew(input));
    if (opened.duplicate) return opened.result;
    return writeNew(input, opened.receipt.id);
  }

  function writeNew(input, receiptId) {
    var state = load();
    var key = input.idempotencyKey || "";
    if (input.source === "staff" && key && state.idempotency[key]) {
      var memo = state.idempotency[key];
      var existingId = typeof memo === "string" ? memo : memo.id;
      var existing = state.bookings.find(function (item) { return item.id === existingId; });
      if (existing) return { ok: true, booking: existing, duplicateSubmit: true, mailOk: typeof memo === "string" ? true : !!memo.mailOk };
    }
    var receipt = receiptId ? state.receipts[receiptId] : null;
    var receivedAt = null;
    if (receiptId) {
      if (!receipt || receipt.fingerprint !== fingerprintNew(input)) {
        return { ok: false, errors: [{ key: "receiptChanged" }] };
      }
      if (receipt.consumed) return replayReceipt(state, receipt);
      receivedAt = new Date(receipt.receivedAt);
      var closed = deadlineClosedErrors(input, receivedAt);
      if (closed.length) {
        return finishReceipt(state, receipt, { ok: false, errors: closed, deadline: true });
      }
    }
    var errors = validateNew(input, receivedAt || undefined);
    if (errors.length) {
      if (receipt) return finishReceipt(state, receipt, { ok: false, errors: errors });
      auditOp(state, { action: input.asWait ? "wait.accept" : "booking.create", ok: false, repNo: input.repNo || "", summary: "予約は保存していません。", reason: errors[0].key || "invalid" });
      save(state);
      return { ok: false, errors: errors };
    }
    if (input.source === "staff") {
      var lateError = staffTimingError(input, nowDate(), null);
      if (lateError) {
        auditOp(state, { action: "booking.create", ok: false, repNo: input.repNo || "", summary: "予約は保存していません。", reason: lateError.key });
        save(state);
        return { ok: false, errors: [lateError] };
      }
    }
    var delays = normalizeDelays(state.demoDelays);
    var savedAt = receivedAt ? new Date(receivedAt.getTime() + delays.saveMs) : nowDate();
    var mailedAt = receivedAt ? new Date(savedAt.getTime() + delays.mailMs) : savedAt;
    stampCursor = savedAt.toISOString();
    var booking = null;
    var mail = null;
    try {
      booking = makeBooking(input, { id: uid("bk"), token: uid("tk") });
      var conflicts = [];
      ["pickup", "return"].forEach(function (side) {
        if (booking.legs[side].status === "cancelled") return;
        var found = findNumberConflict(state, numbersOf(booking), side, null);
        if (found) conflicts.push({ field: "repNo", key: "dupExternal", side: side, number: found.number });
      });
      if (conflicts.length) {
        stampCursor = null;
        if (receipt) return finishReceipt(state, receipt, { ok: false, errors: conflicts });
        return { ok: false, errors: conflicts };
      }
      if (input.source !== "staff" && input.source !== "checkin") {
        var prior = (state.checkins || []).find(function (item) { return item.id === input.checkinId; });
        if (prior && prior.bookingId) {
          stampCursor = null;
          var used = { ok: false, errors: [{ field: "checkin", key: "checkinUsed" }] };
          if (receipt) return finishReceipt(state, receipt, used);
          return used;
        }
      }
      var demand = input.asWait ? needsFromLegs(booking.legs, true) : needsFromLegs(booking.legs);
      var problems = attachSlotSides(booking.legs, checkNeeds(state, demand, null));
      if (input.asWait) {
        if (problems.some(function (item) { return item.hold; })) {
          stampCursor = null;
          var stopped = { ok: false, errors: [{ key: "waitStopped" }], slotProblems: problems };
          if (receipt) return finishReceipt(state, receipt, stopped);
          return stopped;
        }
        if (!problems.length) {
          stampCursor = null;
          var openNow = { ok: false, errors: [{ key: "waitNotNeeded" }] };
          if (receipt) return finishReceipt(state, receipt, openNow);
          return openNow;
        }
      } else if (problems.length) {
        stampCursor = null;
        if (receipt) return finishReceipt(state, receipt, { ok: false, slotProblems: problems });
        return { ok: false, slotProblems: problems };
      }
      var verb = input.asWait
        ? "キャンセル待ちとして受け付けました。送迎は未確定です。"
        : (booking.source === "staff" ? "スタッフが予約を登録しました。" : "予約を確定しました。");
      booking.history.push(history("create", "", verb));
      if (input.staffReason) booking.staffReason = String(input.staffReason).trim();
      if (input.checkinId) {
        var linked = (state.checkins || []).find(function (item) { return item.id === input.checkinId && !item.bookingId; });
        if (linked) {
          linked.bookingId = booking.id;
          booking.checkinId = linked.id;
        }
      }
      state.bookings.push(booking);
      if (!input.asWait) {
        ["pickup", "return"].forEach(function (side) {
          assignCars(state, (booking.legs[side].details || []).filter(function (detail) { return detail.status === "booked"; }));
        });
        consumeAdditional(state, needsFromLegs(booking.legs));
      }
      if (input.asWait) noteTaxiAfterSave(state, booking, receivedAt);
      mail = sendMails(state, booking, { kind: input.asWait ? "wait" : "confirm", side: "both", at: mailedAt.toISOString() });
      if (input.source === "staff" && key) state.idempotency[key] = { id: booking.id, mailOk: mail.ok };
    } finally {
      stampCursor = null;
    }
    var done = { ok: true, booking: booking, mailOk: mail.ok, emails: mail.emails, savedAt: savedAt.toISOString(), mailedAt: mailedAt.toISOString(), wait: !!input.asWait };
    if (receipt) return finishReceipt(state, receipt, done);
    auditOp(state, { action: input.asWait ? "wait.accept" : "booking.create", ok: true, bookingId: booking.id, repNo: booking.repNo, summary: verb, before: "", after: { source: booking.source, checkin: checkinStatusFrom(state, numbersOf(booking)) } });
    save(state);
    return done;
  }

  function finalizeNew(input, receiptId) {
    return writeNew(input, receiptId);
  }

  function findByToken(state, token) {
    return state.bookings.find(function (item) { return item.token === token; }) || null;
  }

  function commitSide(token, side, input) {
    var opened = openReceipt(side === "return" ? "add" : "add", input, fingerprintSide(token, side, input));
    if (opened.duplicate) return opened.result;
    return writeSide(token, side, input, opened.receipt.id);
  }

  function writeSide(token, side, input, receiptId) {
    var state = load();
    var receipt = state.receipts[receiptId];
    if (!receipt || receipt.fingerprint !== fingerprintSide(token, side, input)) {
      return { ok: false, errors: [{ key: "receiptChanged" }] };
    }
    if (receipt.consumed) return replayReceipt(state, receipt);
    var booking = findByToken(state, token);
    if (!booking) return finishReceipt(state, receipt, { ok: false, errors: [{ key: "notFound" }] });
    if (!checkinCovers(state, booking.repNo)) {
      return finishReceipt(state, receipt, { ok: false, errors: [{ field: "checkin", key: "checkinRequired" }] });
    }
    var current = booking.legs[side];
    if (!current || (current.status !== "later" && current.status !== "cancelled" && current.status !== "not_needed")) {
      return finishReceipt(state, receipt, { ok: false, errors: [{ key: "sideNotOpen", side: side }] });
    }
    var date = side === "pickup" ? booking.outDate : booking.inDate;
    var receivedAt = new Date(receipt.receivedAt);
    var closed = deadlineClosedErrors({
      source: "customer",
      pickupChoice: side === "pickup" ? "book" : "none",
      returnChoice: side === "return" ? "book" : "none",
      outDate: booking.outDate,
      inDate: booking.inDate
    }, receivedAt);
    if (closed.length) return finishReceipt(state, receipt, { ok: false, errors: closed, deadline: true });
    var win = windowState(date, receivedAt);
    if (win.state !== "open") {
      return finishReceipt(state, receipt, { ok: false, errors: [{ field: side + "Time", key: "window" + win.state.charAt(0).toUpperCase() + win.state.slice(1), side: side, opens: win.opens || "", date: date }] });
    }
    var errors = [];
    var sideReceptions = receptionCount(booking.repNo, booking.companionNos);
    validateLeg(input, side === "pickup", errors, side, sideReceptions);
    if (!input.consent) errors.push({ field: "consent", key: "consentRequired" });
    if (errors.length) return finishReceipt(state, receipt, { ok: false, errors: errors });
    var nextLeg = legFromInput("book", date, input, side === "pickup", input.asWait, sideReceptions);
    (nextLeg.details || []).forEach(function (detail) { detail.numbers = numbersOf(booking); });
    var conflict = findNumberConflict(state, numbersOf(booking), side, booking.id);
    if (conflict) return finishReceipt(state, receipt, { ok: false, errors: [{ field: "repNo", key: "dupExternal", side: side, number: conflict.number }] });
    var probe = { pickup: blankLeg("later"), return: blankLeg("later") };
    probe[side] = nextLeg;
    var demand = input.asWait ? needsFromLegs(probe, true) : needsFromLegs(probe);
    var problems = checkNeeds(state, demand, { id: booking.id, side: side });
    if (input.asWait) {
      if (problems.some(function (item) { return item.hold; })) {
        return finishReceipt(state, receipt, { ok: false, errors: [{ key: "waitStopped" }], slotProblems: problems });
      }
      if (!problems.length) return finishReceipt(state, receipt, { ok: false, errors: [{ key: "waitNotNeeded" }] });
    } else if (problems.length) {
      problems.forEach(function (problem) { problem.sides = [side]; });
      return finishReceipt(state, receipt, { ok: false, slotProblems: problems });
    }
    var delays = normalizeDelays(state.demoDelays);
    var savedAt = new Date(receivedAt.getTime() + delays.saveMs);
    var mailedAt = new Date(savedAt.getTime() + delays.mailMs);
    var previous = current.status;
    if (input.lang) booking.lang = input.lang;
    booking.legs[side] = nextLeg;
    booking.updatedAt = savedAt.toISOString();
    if (!input.asWait) {
      assignCars(state, (nextLeg.details || []).filter(function (detail) { return detail.status === "booked"; }));
      consumeAdditional(state, needsFromLegs(probe));
    }
    if (input.asWait) noteTaxiAfterSave(state, booking, receivedAt);
    var kind = input.asWait ? "wait" : (previous === "cancelled" ? "rebook" : "add");
    var label = side === "pickup" ? "貸出" : "返却";
    booking.history.push(history(kind, side, previous === "cancelled"
      ? label + "時の送迎を再予約しました。"
      : label + "時の送迎を追加で予約しました。", savedAt.toISOString()));
    var mail = sendMails(state, booking, { kind: kind, side: side, at: mailedAt.toISOString() });
    return finishReceipt(state, receipt, { ok: true, booking: booking, mailOk: mail.ok, emails: mail.emails, savedAt: savedAt.toISOString(), mailedAt: mailedAt.toISOString() });
  }

  function cancelSide(token, side, actor) {
    var state = load();
    var booking = findByToken(state, token);
    if (!booking) return { ok: false, errors: [{ key: "notFound" }] };
    var leg = booking.legs[side];
    if (!leg) return { ok: false, errors: [{ key: "notFound" }] };
    if (leg.status === "cancelled") return { ok: true, already: true, booking: booking, released: 0 };
    if (leg.status === "later" || leg.status === "not_needed") return { ok: false, errors: [{ key: "nothingToCancel", side: side }] };
    var released = releaseLeg(state, leg);
    var label = side === "pickup" ? "貸出" : "返却";
    booking.updatedAt = isoNow();
    booking.history.push(history(actor === "staff" ? "staff_cancel" : "cancel", side,
      (actor === "staff" ? "スタッフが" : "") + label + "時の送迎を取り消しました。"));
    var promoted = released ? promoteWaits(state) : { promoted: [] };
    var mail = sendMails(state, booking, { kind: "cancel", side: side });
    auditOp(state, { action: "booking.cancel", ok: true, bookingId: booking.id, repNo: booking.repNo, summary: label + "時の送迎を取り消しました。", before: { status: "active", side: side }, after: { status: "cancelled", released: released, side: side } });
    save(state);
    return { ok: true, booking: booking, released: released, promoted: promoted.promoted || [], mailOk: mail.ok };
  }

  function canCancelSide(leg) {
    if (!leg) return false;
    if (leg.status === "not_needed" || leg.status === "later" || leg.status === "cancelled") return false;
    if (legMomentPast(leg, nowDate())) return false;
    return true;
  }

  function cancelSides(token, sides, actor) {
    var state = load();
    var booking = findByToken(state, token);
    if (!booking) return { ok: false, errors: [{ key: "notFound" }], kept: true };
    var targets = (sides || []).filter(function (side) { return canCancelSide(booking.legs[side]); });
    if (!targets.length) return { ok: false, errors: [{ key: "nothingToCancel" }], kept: true };
    var before = targets.map(function (side) {
      var leg = booking.legs[side];
      return { side: side, status: leg.status, vehicles: leg.vehicles, time: leg.time };
    });
    var released = 0;
    targets.forEach(function (side) { released += releaseLeg(state, booking.legs[side]); });
    booking.updatedAt = isoNow();
    var label = targets.map(function (side) { return side === "pickup" ? "貸出" : "返却"; }).join("・");
    booking.history.push(history(actor === "staff" ? "staff_cancel" : "cancel", targets.join(","),
      (actor === "staff" ? "スタッフが" : "") + label + "の送迎を取り消しました。"));
    var promoted = released ? promoteWaits(state) : { promoted: [] };
    var mail = sendMails(state, booking, { kind: "cancel", side: targets.length > 1 ? "both" : targets[0] });
    auditOp(state, {
      action: "booking.cancel",
      ok: true,
      bookingId: booking.id,
      repNo: booking.repNo,
      summary: label + "の送迎を取り消しました。レンタカー予約自体は取り消していません。",
      before: { sides: before },
      after: { sides: targets, status: "cancelled", released: released }
    });
    save(state);
    return { ok: true, booking: booking, released: released, promoted: promoted.promoted || [], mailOk: mail.ok, sides: targets };
  }

  function releaseLeg(state, leg) {
    var released = 0;
    if (leg.details && leg.details.length) {
      leg.details.forEach(function (detail) {
        if (detail.status === "booked") {
          releaseAdditional(state, detail.date, detail.time, 1);
          released += 1;
        }
        if (detail.status !== "cancelled") detail.status = "cancelled";
      });
      syncLegacy(leg);
      return released;
    }
    released = leg.status === "booked" ? Number(leg.vehicles) || 0 : 0;
    if (released && leg.date && leg.time) releaseAdditional(state, leg.date, leg.time, released);
    leg.status = "cancelled";
    return released;
  }

  function changeSummary(current, input, nextLegs) {
    var bits = [];
    function add(label, from, to) {
      if (String(from == null ? "" : from) !== String(to == null ? "" : to)) bits.push(label + " " + (from || "なし") + " → " + (to || "なし"));
    }
    add("氏名", current.name, String(input.name || "").trim());
    add("メール", current.email, String(input.email || "").trim());
    add("電話", (current.phoneCc || "") + " " + (current.phone || ""), (input.phoneCc || "+81") + " " + String(input.phone || "").trim());
    add("貸出日", current.outDate, input.outDate);
    add("返却日", current.inDate, input.inDate);
    ["pickup", "return"].forEach(function (side) {
      var label = side === "pickup" ? "貸出" : "返却";
      var prev = current.legs[side] || {};
      var next = nextLegs[side] || {};
      add(label + "の状態", prev.status, next.status);
      if (prev.status === "booked" || next.status === "booked") {
        add(label + "の時刻", prev.time, next.time);
        add(label + "の台数", prev.vehicles, next.vehicles);
      }
    });
    if (!bits.length) return "スタッフが予約内容を変更しました。";
    return "スタッフが予約内容を変更しました。" + bits.join("。") + "。";
  }

  function staffUpdate(id, input) {
    var state = load();
    var current = state.bookings.find(function (item) { return item.id === id; });
    if (!current) return { ok: false, errors: [{ key: "notFound" }] };
    var errors = [];
    validateCommon(input, errors);
    ["pickup", "return"].forEach(function (side) {
      var leg = input.legs[side];
      if (!leg || leg.status !== "booked") return;
      var shaped = {
        place: leg.place,
        vehicles: String(leg.vehicles),
        pax: String(leg.pax),
        luggage: String(leg.luggage),
        time: leg.time,
        flightNo: leg.flightNo,
        flightDate: leg.flightDate,
        flightTime: leg.flightTime,
        flightKind: leg.flightKind,
        date: side === "pickup" ? input.outDate : input.inDate
      };
      validateLeg(shaped, side === "pickup", errors, side, receptionCount(input.repNo, input.companionNos));
    });
    if (errors.length) return { ok: false, errors: errors, kept: true };
    validateSchedule(input, errors);
    if (errors.length) return { ok: false, errors: errors, kept: true };

    var staffReceptions = receptionCount(input.repNo, input.companionNos);
    var nextLegs = {
      pickup: nextStaffLeg(current.legs.pickup, input.legs.pickup, input.outDate, true, staffReceptions),
      return: nextStaffLeg(current.legs.return, input.legs.return, input.inDate, false, staffReceptions)
    };
    ["pickup", "return"].forEach(function (side) {
      if (nextLegs[side].status === "cancelled") return;
      var found = findNumberConflict(state, [input.repNo].concat(cleanNumbers(input.companionNos)), side, current.id);
      if (found) errors.push({ field: "repNo", key: "dupExternal", side: side, number: found.number });
    });
    if (errors.length) return { ok: false, errors: errors, kept: true };
    var lateError = staffTimingError(input, nowDate(), current);
    if (lateError) {
      auditOp(state, { action: "booking.update", ok: false, bookingId: current.id, repNo: current.repNo, summary: "変更は保存していません。", reason: lateError.key });
      save(state);
      return { ok: false, errors: [lateError], kept: true };
    }
    var beforeNeeds = needsFromLegs(current.legs);
    var afterNeeds = needsFromLegs(nextLegs);
    var delta = {};
    Object.keys(afterNeeds).forEach(function (key) {
      var extra = afterNeeds[key] - (beforeNeeds[key] || 0);
      if (extra > 0) delta[key] = extra;
    });
    var problems = attachSlotSides(nextLegs, checkNeeds(state, delta, null));
    if (problems.length) {
      auditOp(state, { action: "booking.update", ok: false, bookingId: current.id, repNo: current.repNo, summary: "変更は保存していません。", reason: "slot" });
      save(state);
      return { ok: false, slotProblems: problems, kept: true };
    }

    var summary = changeSummary(current, input, nextLegs);
    current.repNo = String(input.repNo || "").trim();
    current.companionNos = cleanNumbers(input.companionNos);
    current.name = String(input.name || "").trim();
    current.email = String(input.email || "").trim();
    current.phoneCc = input.phoneCc || "+81";
    current.phone = String(input.phone || "").trim();
    current.outDate = input.outDate;
    current.inDate = input.inDate;
    current.note = String(input.note || "").trim();
    if (input.staffReason) current.staffReason = String(input.staffReason).trim();
    current.lang = input.lang || current.lang || "ja";
    current.legs = nextLegs;
    ["pickup", "return"].forEach(function (side) {
      assignCars(state, (current.legs[side].details || []).filter(function (detail) { return detail.status === "booked" && !detail.carNo; }));
    });
    adjustAdditional(state, beforeNeeds, afterNeeds);
    current.updatedAt = isoNow();
    current.history.push(history("staff_update", "", summary));
    var mail = sendMails(state, current, { kind: "staff", side: "both" });
    auditOp(state, { action: "booking.update", ok: true, bookingId: current.id, repNo: current.repNo, summary: summary, before: "", after: { name: current.name, outDate: current.outDate, inDate: current.inDate, reason: current.staffReason || "" } });
    save(state);
    return { ok: true, booking: current, mailOk: mail.ok };
  }

  function setStaffMemo(id, text) {
    var state = load();
    var booking = state.bookings.find(function (item) { return item.id === id; });
    if (!booking) return { ok: false };
    var next = String(text || "").trim();
    var prev = booking.staffMemo || "";
    if (next === prev) return { ok: true, unchanged: true, booking: booking };
    booking.staffMemo = next;
    booking.updatedAt = isoNow();
    booking.history.push(history("staff_memo", "", next ? "スタッフメモを保存しました。" : "スタッフメモを消しました。"));
    auditOp(state, { action: "booking.update", ok: true, bookingId: booking.id, repNo: booking.repNo, summary: "スタッフメモを保存しました。", before: { staffMemo: prev ? "あり" : "なし" }, after: { staffMemo: next ? "あり" : "なし" } });
    save(state);
    return { ok: true, booking: booking };
  }

  function nextStaffLeg(previous, input, date, isPickup, receptions) {
    var status = input.status;
    if (status !== "booked" && status !== "not_needed" && status !== "later" && status !== "cancelled") status = previous.status;
    if (status !== "booked") {
      var cleared = blankLeg(status);
      if (status === "cancelled") {
        cleared.place = previous.place;
        cleared.vehicles = previous.vehicles;
        cleared.pax = previous.pax;
        cleared.luggage = previous.luggage;
        cleared.date = previous.date;
        cleared.time = previous.time;
        cleared.flightNo = previous.flightNo;
        cleared.flightDate = previous.flightDate;
        cleared.flightTime = previous.flightTime;
      }
      if (previous.details && previous.details.length) {
        cleared.details = previous.details.map(function (detail) {
          return Object.assign({}, detail, { status: "cancelled" });
        });
        syncLegacy(cleared);
      }
      return cleared;
    }
    var shaped = {
      place: input.place,
      vehicles: input.vehicles,
      pax: input.pax,
      luggage: input.luggage,
      time: input.time,
      date: date,
      flightNo: input.flightNo,
      flightDate: input.flightDate,
      flightTime: input.flightTime,
      flightKind: input.flightKind,
      second: input.second || null
    };
    var leg = legFromInput("book", date, shaped, isPickup, false, receptions);
    var activePrev = (previous.details || []).filter(function (detail) { return detail.status !== "cancelled"; });
    var samePreviousTime = activePrev.length >= 2 && activePrev[0].time && activePrev[0].time === activePrev[1].time;
    if (!input.second && !samePreviousTime && activePrev.length >= 2 && Number(input.vehicles) === 2 && leg.details && leg.details[1] && activePrev[0].time === input.time) {
      leg.details[1] = Object.assign({}, activePrev[1], { status: "booked" });
      leg.details[0].pax = activePrev[0].pax;
      leg.details[0].luggage = activePrev[0].luggage;
      leg.details[0].place = input.place || activePrev[0].place;
      leg.details[0].time = input.time || activePrev[0].time;
      syncLegacy(leg);
    }
    (leg.details || []).forEach(function (detail) { if (!detail.numbers || !detail.numbers.length) detail.numbers = []; });
    return leg;
  }

  function setCapacity(spec) {
    var state = load();
    var additional = Number(spec.capacity);
    if ([0, 1, 2].indexOf(additional) < 0) return { ok: false, errors: [{ key: "capacityValue" }] };
    var dates = [];
    if (spec.mode === "range") {
      if (!spec.from || !spec.to || cmp(spec.to, spec.from) < 0) return { ok: false, errors: [{ key: "rangeInvalid" }] };
      dates = eachDate(spec.from, spec.to);
      if (!dates.length || dates.length > 120) return { ok: false, errors: [{ key: "rangeInvalid" }] };
    } else if (!spec.date) {
      return { ok: false, errors: [{ key: "dateRequired" }] };
    } else {
      dates = [spec.date];
    }
    if (spec.mode === "slot" && timesForDate(state, spec.date).indexOf(spec.time) < 0) return { ok: false, errors: [{ key: "timeRequired" }] };
    var blocked = [];
    dates.forEach(function (date) {
      var times = spec.mode === "slot" ? [spec.time] : timesForDate(state, date);
      times.forEach(function (time) {
        var used = usedVehicles(state, date, time);
        if (used + additional > 2) blocked.push({ date: date, time: time, used: used, additional: additional });
      });
    });
    if (blocked.length) {
      auditOp(state, { action: "capacity.change", ok: false, summary: "追加受付台数は保存していません。", reason: "additionalOver", before: "", after: { capacity: additional } });
      save(state);
      return { ok: false, errors: [{ key: "additionalOver" }], blocked: blocked };
    }
    dates.forEach(function (date) {
      var times = spec.mode === "slot" ? [spec.time] : timesForDate(state, date);
      times.forEach(function (time) {
        var key = slotKey(date, time);
        var used = usedVehicles(state, date, time);
        if (additional === 0) state.capacity[key] = { open: 0, hold: true };
        else if (additional === Math.max(0, 2 - used)) delete state.capacity[key];
        else state.capacity[key] = { open: additional, hold: false };
      });
    });
    var slotCount = 0;
    dates.forEach(function (date) {
      slotCount += (spec.mode === "slot" ? [spec.time] : timesForDate(state, date)).length;
    });
    state.capacityLog.unshift({
      at: isoNow(),
      mode: spec.mode,
      capacity: additional,
      date: spec.date || "",
      time: spec.time || "",
      from: spec.from || "",
      to: spec.to || "",
      slots: slotCount,
      over: 0
    });
    var promoted = promoteWaits(state);
    auditOp(state, { action: "capacity.change", ok: true, summary: (additional === 0 ? "受付を停止しました。" : "追加受付台数を変更しました。"), before: "", after: { capacity: additional, mode: spec.mode, date: spec.date || "", time: spec.time || "", from: spec.from || "", to: spec.to || "" } });
    save(state);
    return { ok: true, blocked: [], slots: slotCount, promoted: promoted.promoted || [] };
  }

  function mailMatchesBooking(emailId) {
    var state = load();
    var original = state.emails.find(function (item) { return item.id === emailId; });
    var booking = original && state.bookings.find(function (item) { return item.id === original.bookingId; });
    if (!original || !booking) return { current: false };
    var to = original.role === "shop" ? SHOP_EMAIL : booking.email;
    var content = buildMail(booking, { kind: original.kind || "confirm", side: original.side || "both" }, original.role);
    return { current: original.to === to && original.subject === content.subject && original.body === content.body };
  }

  function sendLatest(emailId) {
    var state = load();
    var original = state.emails.find(function (item) { return item.id === emailId; });
    if (!original) return { ok: false, errors: [{ key: "notFound" }] };
    var booking = state.bookings.find(function (item) { return item.id === original.bookingId; });
    if (!booking) return { ok: false, errors: [{ key: "notFound" }] };
    var before = totalBookedVehicles(state);
    var fail = !!state.failNextMail;
    if (fail) state.failNextMail = false;
    var content = buildMail(booking, { kind: original.kind || "staff", side: original.side || "both" }, original.role);
    var copy = {
      id: uid("mail"),
      bookingId: booking.id,
      kind: original.kind,
      side: original.side,
      role: original.role,
      to: original.role === "shop" ? SHOP_EMAIL : booking.email,
      subject: content.subject,
      body: content.body,
      status: fail ? "failed" : "sent",
      createdAt: isoNow(),
      resendOf: original.id,
      fresh: true
    };
    state.emails.unshift(copy);
    booking.history.push(history("mail", original.side, fail ? "最新の案内の作成に失敗しました。予約と台数は変更していません。" : "最新の予約内容で案内を作りました。予約と台数は変更していません。"));
    auditOp(state, { action: "mail.latest", ok: !fail, bookingId: booking.id, repNo: booking.repNo, summary: fail ? "最新案内の作成に失敗しました。" : "最新案内を作成しました。", reason: fail ? "failNextMail" : "", before: { vehicles: before }, after: { vehicles: totalBookedVehicles(state) } });
    save(state);
    return { ok: copy.status === "sent", email: copy, vehiclesUnchanged: before === totalBookedVehicles(state), status: copy.status };
  }

  function resend(emailId) {
    var state = load();
    var original = state.emails.find(function (item) { return item.id === emailId; });
    if (!original) return { ok: false, errors: [{ key: "notFound" }] };
    var before = totalBookedVehicles(state);
    var fail = !!state.failNextMail;
    if (fail) state.failNextMail = false;
    var copy = {
      id: uid("mail"),
      bookingId: original.bookingId,
      kind: original.kind,
      side: original.side,
      role: original.role,
      to: original.to,
      subject: original.subject,
      body: original.body,
      status: fail ? "failed" : "sent",
      createdAt: isoNow(),
      resendOf: original.id
    };
    state.emails.unshift(copy);
    var booking = state.bookings.find(function (item) { return item.id === original.bookingId; });
    if (booking) booking.history.push(history("mail", original.side, fail ? "メールの再送に失敗しました。予約と台数は変更していません。" : "メールを再送しました。予約と台数は変更していません。"));
    auditOp(state, { action: "mail.resend", ok: !fail, bookingId: original.bookingId, repNo: booking ? booking.repNo : "", summary: fail ? "メール再送に失敗しました。" : "メールを再送しました。", reason: fail ? "failNextMail" : "", before: { vehicles: before }, after: { vehicles: totalBookedVehicles(state) } });
    save(state);
    return { ok: copy.status === "sent", email: copy, vehiclesUnchanged: before === totalBookedVehicles(state), status: copy.status };
  }

  function fillRemaining(date, time) {
    var state = load();
    var info = slotInfo(state, date, time);
    if (TIMES.indexOf(time) < 0) return { ok: false, errors: [{ key: "timeRequired" }] };
    if (info.available <= 0 || info.capacity === 0) return { ok: false, reason: "unavailable", info: info };
    var count = info.available;
    var booking = {
      id: uid("hold"),
      token: uid("tk"),
      lang: "ja",
      repNo: "HOLD" + Math.random().toString(36).slice(2, 7).toUpperCase(),
      companionNos: [],
      name: "デモ仮予約",
      email: "hold@example.com",
      phoneCc: "+81",
      phone: "00-0000-0000",
      outDate: date,
      inDate: date,
      note: "確定直前の空き確認用に作った仮予約です。",
      consentAt: isoNow(),
      consentVersion: CONSENT_VERSION,
      createdAt: isoNow(),
      updatedAt: isoNow(),
      source: "hold",
      legs: {
        pickup: {
          status: "booked", place: "airport", vehicles: count, pax: 1, luggage: 0,
          date: date, time: time, flightNo: "DM100", flightDate: date, flightTime: "08:00"
        },
        return: blankLeg("not_needed")
      },
      history: [history("create", "pickup", "デモ用に、この枠の残りを確保しました。")]
    };
    state.bookings.push(booking);
    consumeAdditional(state, needsFromLegs(booking.legs));
    save(state);
    return { ok: true, booking: booking, taken: count };
  }

  function seed(state, now) {
    var day = earliestBookableDate(now);
    var back = addDays(day, 4);
    state.sampleDate = day;
    state.sampleReturnDate = back;
    state.capacity[slotKey(day, "10:20")] = { open: 0, hold: true };
    var stamp = new Date(now.getTime() - 3600 * 1000).toISOString();

    function booked(fields) {
      return {
        status: "booked",
        place: fields.place,
        vehicles: fields.vehicles,
        pax: fields.pax,
        luggage: fields.luggage,
        date: fields.date,
        time: fields.time,
        flightNo: fields.flightNo || "",
        flightDate: fields.flightDate || "",
        flightTime: fields.flightTime || "",
        flightKind: fields.flightKind || ""
      };
    }

    function addSample(fields) {
      var booking = {
        id: fields.id,
        token: fields.token,
        lang: "ja",
        repNo: fields.repNo,
        companionNos: fields.companionNos || [],
        name: fields.name,
        email: fields.email,
        phoneCc: "+81",
        phone: fields.phone,
        outDate: fields.outDate,
        inDate: fields.inDate,
        note: fields.note || "",
        consentAt: stamp,
        consentVersion: CONSENT_VERSION,
        createdAt: stamp,
        updatedAt: stamp,
        source: "sample",
        legs: fields.legs,
        history: [history("create", "", "サンプルの予約です。")]
      };
      booking.history[0].at = stamp;
      state.bookings.push(booking);
      ["customer", "shop"].forEach(function (role) {
        var content = buildMail(booking, { kind: "confirm", side: "both" }, role);
        state.emails.push({
          id: "mail-" + fields.id + "-" + role,
          bookingId: booking.id,
          kind: "confirm",
          side: "both",
          role: role,
          to: role === "shop" ? SHOP_EMAIL : booking.email,
          subject: content.subject,
          body: content.body,
          status: "sent",
          createdAt: stamp,
          resendOf: ""
        });
      });
    }

    addSample({
      id: "sample-yamada",
      token: "demo-yamada",
      repNo: "A0001SAMPLE",
      name: "山田 花子",
      email: "hanako.yamada@example.com",
      phone: "90-1234-5678",
      outDate: day,
      inDate: back,
      note: "ベビーカーが1台あります。",
      legs: {
        pickup: booked({ place: "airport", vehicles: 1, pax: 3, luggage: 2, date: day, time: "11:00", flightNo: "GK305", flightDate: day, flightTime: "09:30", flightKind: "domestic" }),
        return: booked({ place: "akamine", vehicles: 1, pax: 3, luggage: 2, date: back, time: "15:00" })
      }
    });
    addSample({
      id: "sample-sato",
      token: "demo-sato",
      repNo: "B0002SAMPLE",
      companionNos: ["B0002COMP1"],
      name: "佐藤 蓮",
      email: "ren.sato@example.com",
      phone: "80-2222-3344",
      outDate: day,
      inDate: addDays(day, 6),
      note: "",
      legs: {
        pickup: booked({ place: "airport", vehicles: 1, pax: 2, luggage: 1, date: day, time: "09:00", flightNo: "NH482", flightDate: day, flightTime: "08:10", flightKind: "domestic" }),
        return: blankLeg("later")
      }
    });
    addSample({
      id: "sample-takahashi",
      token: "demo-takahashi",
      repNo: "C0003SAMPLE",
      name: "高橋 葵",
      email: "aoi.takahashi@example.com",
      phone: "90-5555-1212",
      outDate: day,
      inDate: addDays(day, 2),
      legs: {
        pickup: booked({ place: "akamine", vehicles: 1, pax: 2, luggage: 1, date: day, time: "09:40" }),
        return: blankLeg("not_needed")
      }
    });
    addSample({
      id: "sample-kim",
      token: "demo-kim",
      repNo: "D0004SAMPLE",
      name: "金 珉周",
      email: "minju.kim@example.com",
      phone: "10-7777-8888",
      outDate: addDays(day, -3),
      inDate: day,
      legs: {
        pickup: blankLeg("not_needed"),
        return: booked({ place: "airport", vehicles: 1, pax: 2, luggage: 1, date: day, time: "09:40" })
      }
    });
    addSample({
      id: "sample-suzuki",
      token: "demo-suzuki",
      repNo: "E0005SAMPLE",
      name: "鈴木 美咲",
      email: "misaki.suzuki@example.com",
      phone: "90-3030-4040",
      outDate: day,
      inDate: addDays(day, 3),
      note: "大きめのスーツケースが4個あります。",
      legs: {
        pickup: booked({ place: "airport", vehicles: 2, pax: 10, luggage: 4, date: day, time: "13:00", flightNo: "MM211", flightDate: day, flightTime: "11:40", flightKind: "international" }),
        return: blankLeg("not_needed")
      }
    });
    ensurePdfDemo(state);
  }

  function pdfDetail(spec) {
    return {
      id: spec.id,
      status: spec.status,
      numbers: spec.numbers || [],
      place: spec.place || "",
      pax: spec.pax == null ? 0 : spec.pax,
      luggage: spec.luggage == null ? 0 : spec.luggage,
      date: spec.date || "",
      time: spec.time || "",
      flightNo: spec.flightNo || "",
      flightDate: spec.flightDate || "",
      flightTime: spec.flightTime || "",
      flightKind: spec.flightKind || "",
      note: "",
      taxiAt: spec.status === "taxi_wait" ? "2026-12-27T11:00:00.000Z" : "",
      carNo: spec.carNo || "",
      units: spec.status === "booked" ? 1 : 0
    };
  }

  function pdfLeg(status, details) {
    var leg = blankLeg(status);
    leg.details = details || [];
    if (!leg.details.length) return leg;
    var head = leg.details[0];
    leg.time = head.time || "";
    leg.date = head.date || "";
    leg.place = head.place || "";
    leg.pax = leg.details.reduce(function (sum, item) { return sum + (Number(item.pax) || 0); }, 0) || null;
    leg.luggage = leg.details.reduce(function (sum, item) { return sum + (Number(item.luggage) || 0); }, 0);
    leg.vehicles = leg.details.filter(function (item) { return item.status === "booked"; }).length || null;
    leg.flightNo = head.flightNo || "";
    leg.flightDate = head.flightDate || "";
    leg.flightTime = head.flightTime || "";
    leg.flightKind = head.flightKind || "";
    return leg;
  }

  function addPdfBooking(state, fields) {
    if (state.bookings.some(function (booking) { return booking.id === fields.id; })) return false;
    var stamp = "2026-12-15T01:00:00.000Z";
    var row = history("create", "", "PDF確認用のサンプルです。");
    row.at = stamp;
    state.bookings.push({
      id: fields.id,
      token: fields.token,
      lang: "ja",
      repNo: fields.repNo,
      companionNos: fields.companionNos || [],
      name: fields.name,
      email: fields.repNo.toLowerCase() + "@example.com",
      phoneCc: "+81",
      phone: "90-0000-1215",
      outDate: fields.outDate,
      inDate: fields.inDate,
      note: fields.note || "",
      staffMemo: fields.staffMemo || "",
      consentAt: stamp,
      consentVersion: CONSENT_VERSION,
      createdAt: stamp,
      updatedAt: stamp,
      source: "sample",
      legs: fields.legs,
      history: [row]
    });
    return true;
  }

  function putPdfCsv(state, no, record) {
    state.csv.byNo[no] = state.csv.byNo[no] || record;
  }

  function ensurePdfDemo(state) {
    if (state.pdfDemoVersion === 2) return false;
    var day = "2026-12-28";
    var next = "2026-12-29";
    var other = "2026-12-30";
    var ckAt = "2026-12-26T05:00:00.000Z";
    var bookAt = "2026-12-26T06:00:00.000Z";
    var staffAt = "2026-12-27T02:00:00.000Z";
    var vanAt = "2026-12-27T02:30:00.000Z";
    var cancelAt = "2026-12-27T03:00:00.000Z";
    var taxiAt = "2026-12-27T11:00:00.000Z";
    state.pdfDemoDate = day;
    state.pdfDemoSimAt = "2026-12-27T11:05:00.000Z";
    state.csv = state.csv || { imports: [], byNo: {}, notices: {} };
    state.csv.byNo = state.csv.byNo || {};
    state.csv.imports = state.csv.imports || [];
    state.csv.notices = state.csv.notices || {};
    state.checkins = state.checkins || [];
    state.emails = state.emails || [];
    state.auditLog = state.auditLog || [];
    ["pdf-wait1", "pdf-wait2", "pdf-taxi2", "pdf-van2", "pdf-cancel2", "pdf-unclear"].forEach(function (id) {
      state.bookings = state.bookings.filter(function (booking) { return booking.id !== id; });
    });
    ["PDF-WAIT1", "PDF-WAIT2", "PDF-TAXI2", "PDF-VAN2", "PDF-CANCEL2"].forEach(function (no) {
      delete state.csv.byNo[no];
    });
    state.checkins = state.checkins.filter(function (item) { return String(item.id || "").indexOf("pdf-ck-") !== 0; });
    function nums(rep, extra) { return [rep].concat(extra || []); }
    function putBooking(fields) {
      var row = {
        id: fields.id,
        token: fields.token,
        lang: "ja",
        repNo: fields.repNo,
        companionNos: fields.companionNos || [],
        name: fields.name,
        email: (fields.email || (String(fields.repNo || "sample").toLowerCase() + "@example.com")),
        phoneCc: "+81",
        phone: fields.phone || "90-0000-1215",
        outDate: fields.outDate,
        inDate: fields.inDate,
        note: fields.note || "",
        staffMemo: fields.staffMemo || "",
        staffReason: fields.staffReason || "",
        consentAt: fields.source === "staff" ? "" : fields.consentAt || bookAt,
        consentVersion: fields.source === "staff" ? "" : CONSENT_VERSION,
        createdAt: fields.createdAt || bookAt,
        updatedAt: fields.updatedAt || fields.createdAt || bookAt,
        source: fields.source || "customer",
        checkinId: fields.checkinId || "",
        legs: fields.legs,
        history: fields.history || [history("create", "", "お客さまが送迎を予約しました。", bookAt)]
      };
      var index = state.bookings.findIndex(function (booking) { return booking.id === fields.id; });
      if (index >= 0) state.bookings[index] = row;
      else state.bookings.push(row);
    }
    function customerHistory(message, at) {
      return [history("checkin", "", "オンラインチェックインを完了しました。", ckAt), history("create", "", message, at || bookAt)];
    }
    putBooking({
      id: "pdf-book1", token: "pdf-book1", repNo: "PDF-BOOK1", name: "青木 蓮", phone: "90-0000-1101", note: "ベビーカーが1台あります。", outDate: day, inDate: day, checkinId: "pdf-ck-book1",
      history: customerHistory("チェックインのあと、貸出の送迎を予約しました。返却は後で予約する状態です。"),
      legs: {
        pickup: pdfLeg("booked", [pdfDetail({ id: "pdf-book1-p", status: "booked", numbers: nums("PDF-BOOK1"), place: "airport", pax: 2, luggage: 1, date: day, time: "09:00", carNo: "1", flightNo: "GK101", flightDate: day, flightTime: "07:40", flightKind: "domestic" })]),
        return: pdfLeg("later", [])
      }
    });
    putBooking({
      id: "pdf-group1", token: "pdf-group1", repNo: "PDF-GROUP1", companionNos: ["PDF-GROUP1B"], name: "青木 美咲", phone: "90-0000-1201", note: "団体の確認用です。", outDate: day, inDate: day, checkinId: "pdf-ck-group1",
      history: customerHistory("代表のチェックインで同行の受付番号も完了にし、貸出を送迎車2台で予約しました。").concat([history("cancel", "return", "返却の送迎を取り消しました。チェックイン完了は残しています。", cancelAt)]),
      legs: {
        pickup: pdfLeg("booked", [
          pdfDetail({ id: "pdf-group1-p1", status: "booked", numbers: nums("PDF-GROUP1", ["PDF-GROUP1B"]), place: "airport", pax: 12, luggage: 4, date: day, time: "10:20", carNo: "1", flightNo: "MM301", flightDate: day, flightTime: "08:50", flightKind: "international" }),
          pdfDetail({ id: "pdf-group1-p2", status: "booked", numbers: nums("PDF-GROUP1", ["PDF-GROUP1B"]), place: "airport", pax: 0, luggage: 0, date: day, time: "10:20", carNo: "2", flightNo: "MM301", flightDate: day, flightTime: "08:50", flightKind: "international" })
        ]),
        return: pdfLeg("cancelled", [pdfDetail({ id: "pdf-group1-r", status: "cancelled", numbers: nums("PDF-GROUP1", ["PDF-GROUP1B"]), place: "airport", pax: 12, luggage: 4, date: day, time: "18:20", carNo: "" })])
      }
    });
    putBooking({
      id: "pdf-book3", token: "pdf-book3", repNo: "PDF-BOOK3", name: "青木 返却", phone: "90-0000-1103", outDate: day, inDate: day, checkinId: "pdf-ck-book3",
      history: customerHistory("貸出は送迎不要、返却の送迎を予約しました。"),
      legs: {
        pickup: pdfLeg("not_needed", []),
        return: pdfLeg("booked", [pdfDetail({ id: "pdf-book3-r", status: "booked", numbers: nums("PDF-BOOK3"), place: "airport", pax: 2, luggage: 1, date: day, time: "11:00", carNo: "1" })])
      }
    });
    putBooking({
      id: "pdf-group2", token: "pdf-group2", repNo: "PDF-GROUP2", companionNos: ["PDF-GROUP2B"], name: "青木 結衣", phone: "90-0000-1202", outDate: day, inDate: day, checkinId: "pdf-ck-group2",
      history: customerHistory("チェックイン後、貸出は後で予約し、返却を送迎車2台で予約しました。"),
      legs: {
        pickup: pdfLeg("later", []),
        return: pdfLeg("booked", [
          pdfDetail({ id: "pdf-group2-r1", status: "booked", numbers: nums("PDF-GROUP2", ["PDF-GROUP2B"]), place: "akamine", pax: 10, luggage: 3, date: day, time: "11:40", carNo: "1" }),
          pdfDetail({ id: "pdf-group2-r2", status: "booked", numbers: nums("PDF-GROUP2", ["PDF-GROUP2B"]), place: "akamine", pax: 0, luggage: 0, date: day, time: "11:40", carNo: "2" })
        ])
      }
    });
    putBooking({
      id: "pdf-full1", token: "pdf-full1", repNo: "PDF-FULL1", name: "青木 満", phone: "90-0000-1301", outDate: day, inDate: day, checkinId: "pdf-ck-full1",
      history: customerHistory("13:00の通常送迎車①を予約しました。"),
      legs: {
        pickup: pdfLeg("booked", [pdfDetail({ id: "pdf-full1-p", status: "booked", numbers: nums("PDF-FULL1"), place: "airport", pax: 2, luggage: 1, date: day, time: "13:00", carNo: "1", flightNo: "NH521", flightDate: day, flightTime: "11:20", flightKind: "domestic" })]),
        return: pdfLeg("not_needed", [])
      }
    });
    putBooking({
      id: "pdf-full2", token: "pdf-full2", repNo: "PDF-FULL2", name: "青木 枠", phone: "90-0000-1302", outDate: day, inDate: day, checkinId: "pdf-ck-full2",
      history: customerHistory("13:00の通常送迎車②を予約しました。この時刻は2台とも埋まりました。"),
      legs: {
        pickup: pdfLeg("booked", [pdfDetail({ id: "pdf-full2-p", status: "booked", numbers: nums("PDF-FULL2"), place: "akamine", pax: 3, luggage: 1, date: day, time: "13:00", carNo: "2" })]),
        return: pdfLeg("not_needed", [])
      }
    });
    putBooking({
      id: "pdf-taxi1", token: "pdf-taxi1", repNo: "PDF-TAXI1", name: "青木 案内", phone: "90-0000-1401", outDate: day, inDate: day, checkinId: "pdf-ck-taxi1",
      history: customerHistory("13:00は通常2台が予約済みのため、キャンセル待ちになりました。", bookAt).concat([history("taxi", "pickup", "前日20:00の判定で、タクシー利用案内を作りました。13:00は満枠のままなので、通常送迎には繰り上がっていません。", taxiAt)]),
      legs: {
        pickup: pdfLeg("taxi_wait", [pdfDetail({ id: "pdf-taxi1-p", status: "taxi_wait", numbers: nums("PDF-TAXI1"), place: "airport", pax: 2, luggage: 1, date: day, time: "13:00", flightNo: "OZ117", flightDate: day, flightTime: "12:00", flightKind: "international" })]),
        return: pdfLeg("later", [])
      }
    });
    putBooking({
      id: "pdf-book2", token: "pdf-book2", repNo: "PDF-BOOK2", name: "青木 葵", phone: "90-0000-1102", outDate: day, inDate: day, checkinId: "pdf-ck-book2",
      history: customerHistory("15:40の通常送迎車①を予約しました。"),
      legs: {
        pickup: pdfLeg("booked", [pdfDetail({ id: "pdf-book2-p", status: "booked", numbers: nums("PDF-BOOK2"), place: "akamine", pax: 2, luggage: 1, date: day, time: "15:40", carNo: "1" })]),
        return: pdfLeg("not_needed", [])
      }
    });
    putBooking({
      id: "pdf-cancel1", token: "pdf-cancel1", repNo: "PDF-CANCEL1", name: "青木 取消", phone: "90-0000-1601", outDate: day, inDate: day, checkinId: "pdf-ck-cancel1",
      history: customerHistory("15:40の通常送迎車②を予約しました。").concat([history("cancel", "pickup", "貸出の送迎を取り消しました。チェックイン完了は残しています。通常枠が1台空きました。", cancelAt)]),
      legs: {
        pickup: pdfLeg("cancelled", [pdfDetail({ id: "pdf-cancel1-p", status: "cancelled", numbers: nums("PDF-CANCEL1"), place: "airport", pax: 2, luggage: 1, date: day, time: "15:40", carNo: "2" })]),
        return: pdfLeg("not_needed", [])
      }
    });
    putBooking({
      id: "pdf-van1", token: "pdf-van1", repNo: "PDF-VAN1", name: "青木 別車", phone: "90-0000-1501", outDate: day, inDate: day, checkinId: "pdf-ck-van1",
      staffMemo: "15:40が2台とも埋まっていたため、待機を別車両に振り分けました。その後の取消で通常枠が1台空いています。",
      history: customerHistory("15:40は満枠のためキャンセル待ちになりました。").concat([history("alphard", "pickup", "通常2台が予約済みだったため、スタッフが別車両に振り分けました。", vanAt)]),
      legs: {
        pickup: pdfLeg("alphard", [pdfDetail({ id: "pdf-van1-p", status: "alphard", numbers: nums("PDF-VAN1"), place: "airport", pax: 4, luggage: 2, date: day, time: "15:40" })]),
        return: pdfLeg("later", [])
      }
    });
    putBooking({
      id: "pdf-staff1", token: "pdf-staff1", repNo: "PDF-STAFF1", name: "青木 電話", phone: "90-0000-1701", email: "pdf-staff1@example.com", outDate: day, inDate: day, source: "staff",
      staffReason: "電話受付",
      staffMemo: "電話受付です。オンラインチェックインは未完了です。お客さまの同意は代行していません。",
      createdAt: staffAt, updatedAt: staffAt,
      history: [history("create", "", "スタッフが電話受付で送迎を登録しました。チェックインは完了にしていません。", staffAt)],
      legs: {
        pickup: pdfLeg("booked", [pdfDetail({ id: "pdf-staff1-p", status: "booked", numbers: nums("PDF-STAFF1"), place: "airport", pax: 2, luggage: 1, date: day, time: "16:20", carNo: "1", flightNo: "GK880", flightDate: day, flightTime: "14:50", flightKind: "domestic" })]),
        return: pdfLeg("not_needed", [])
      }
    });
    putBooking({
      id: "pdf-d29a", token: "pdf-d29a", repNo: "PDF-D29A", name: "青木 翌一", phone: "90-0000-1801", outDate: next, inDate: next, checkinId: "pdf-ck-d29a",
      history: customerHistory("12月29日9:00の通常送迎車①を予約しました。"),
      legs: {
        pickup: pdfLeg("booked", [pdfDetail({ id: "pdf-d29a-p", status: "booked", numbers: nums("PDF-D29A"), place: "airport", pax: 2, luggage: 1, date: next, time: "09:00", carNo: "1" })]),
        return: pdfLeg("not_needed", [])
      }
    });
    putBooking({
      id: "pdf-d29b", token: "pdf-d29b", repNo: "PDF-D29B", name: "青木 翌二", phone: "90-0000-1802", outDate: next, inDate: next, checkinId: "pdf-ck-d29b",
      history: customerHistory("12月29日9:00の通常送迎車②を予約しました。"),
      legs: {
        pickup: pdfLeg("booked", [pdfDetail({ id: "pdf-d29b-p", status: "booked", numbers: nums("PDF-D29B"), place: "airport", pax: 2, luggage: 1, date: next, time: "09:00", carNo: "2" })]),
        return: pdfLeg("not_needed", [])
      }
    });
    putBooking({
      id: "pdf-d29w", token: "pdf-d29w", repNo: "PDF-D29W", name: "青木 翌待", phone: "90-0000-1803", outDate: next, inDate: next, checkinId: "pdf-ck-d29w",
      history: customerHistory("12月29日9:00は通常2台が予約済みのため、キャンセル待ちです。前日20:00前なのでタクシー案内にはしていません。"),
      legs: {
        pickup: pdfLeg("waiting", [pdfDetail({ id: "pdf-d29w-p", status: "waiting", numbers: nums("PDF-D29W"), place: "airport", pax: 2, luggage: 1, date: next, time: "09:00" })]),
        return: pdfLeg("not_needed", [])
      }
    });
    function rental(no, name, vehicle, out, back, outTime, inTime, email) {
      state.csv.byNo[no] = { status: "matched", no: no, name: name, vehicle: vehicle, out: out, back: back, outTime: outTime, inTime: inTime, email: email || (no.toLowerCase() + "@example.com") };
    }
    rental("PDF-BOOK1", "青木 蓮", "沖縄 500 あ 1101", day, day, "08:30", "18:00");
    rental("PDF-BOOK2", "青木 葵", "沖縄 500 あ 1102", day, day, "09:10", "17:30");
    rental("PDF-BOOK3", "青木 返却", "沖縄 500 あ 1103", day, day, "10:00", "16:40");
    rental("PDF-GROUP1", "青木 美咲", "沖縄 500 あ 1201", day, day, "08:00", "19:10");
    rental("PDF-GROUP1B", "青木 美咲", "沖縄 500 あ 1211", day, day, "08:00", "19:10");
    rental("PDF-GROUP2", "青木 結衣", "沖縄 500 あ 1202", day, day, "09:20", "17:00");
    rental("PDF-GROUP2B", "青木 結衣", "沖縄 500 あ 1222", day, day, "09:20", "17:00");
    rental("PDF-FULL1", "青木 満", "沖縄 500 あ 1301", day, day, "12:00", "18:10");
    rental("PDF-FULL2", "青木 枠", "沖縄 500 あ 1302", day, day, "12:10", "18:30");
    rental("PDF-TAXI1", "青木 案内", "沖縄 500 あ 1401", day, day, "12:40", "19:00");
    rental("PDF-VAN1", "青木 別車", "沖縄 500 あ 1501", day, day, "14:50", "18:20");
    rental("PDF-CANCEL1", "青木 取消", "沖縄 500 あ 1601", day, day, "10:40", "17:20");
    rental("PDF-STAFF1", "青木 電話", "沖縄 500 あ 1701", day, day, "15:10", "19:40", "pdf-staff1@example.com");
    rental("PDF-D29A", "青木 翌一", "沖縄 500 あ 1801", next, next, "08:40", "17:00");
    rental("PDF-D29B", "青木 翌二", "沖縄 500 あ 1802", next, next, "08:50", "17:20");
    rental("PDF-D29W", "青木 翌待", "沖縄 500 あ 1803", next, next, "08:20", "16:40");
    rental("PDF-ABS-P", "新城 直", "沖縄 500 あ 1901", day, other, "11:20", "15:00", "abs-p@example.com");
    state.csv.byNo["PDF-ABS-P"].status = "noShuttle";
    rental("PDF-ABS-R", "新城 直子", "沖縄 500 あ 1902", other, day, "09:00", "14:10", "abs-r@example.com");
    state.csv.byNo["PDF-ABS-R"].status = "noShuttle";
    function putCheckin(spec) {
      var booking = state.bookings.filter(function (item) { return item.id === spec.bookingId; })[0];
      var doc = currentConsentDoc();
      state.checkins.push(makeConsentRecord({
        id: spec.id,
        bookingId: spec.bookingId,
        token: spec.id,
        repNo: spec.repNo,
        numbers: spec.numbers,
        name: spec.name,
        email: spec.repNo.toLowerCase() + "@example.com",
        phone: "",
        phoneCc: "+81",
        lang: "ja",
        useShuttle: true,
        outDate: booking ? booking.outDate : "",
        inDate: booking ? booking.inDate : "",
        consentAt: ckAt,
        textVersion: doc.version,
        docId: doc.id,
        docSnapshot: snapshotConsent(doc, "ja"),
        kind: "shuttle",
        consentKind: "checkin"
      }));
    }
    [
      ["pdf-ck-book1", "pdf-book1", "PDF-BOOK1", ["PDF-BOOK1"], "青木 蓮"],
      ["pdf-ck-book2", "pdf-book2", "PDF-BOOK2", ["PDF-BOOK2"], "青木 葵"],
      ["pdf-ck-book3", "pdf-book3", "PDF-BOOK3", ["PDF-BOOK3"], "青木 返却"],
      ["pdf-ck-group1", "pdf-group1", "PDF-GROUP1", ["PDF-GROUP1", "PDF-GROUP1B"], "青木 美咲"],
      ["pdf-ck-group2", "pdf-group2", "PDF-GROUP2", ["PDF-GROUP2", "PDF-GROUP2B"], "青木 結衣"],
      ["pdf-ck-full1", "pdf-full1", "PDF-FULL1", ["PDF-FULL1"], "青木 満"],
      ["pdf-ck-full2", "pdf-full2", "PDF-FULL2", ["PDF-FULL2"], "青木 枠"],
      ["pdf-ck-taxi1", "pdf-taxi1", "PDF-TAXI1", ["PDF-TAXI1"], "青木 案内"],
      ["pdf-ck-van1", "pdf-van1", "PDF-VAN1", ["PDF-VAN1"], "青木 別車"],
      ["pdf-ck-cancel1", "pdf-cancel1", "PDF-CANCEL1", ["PDF-CANCEL1"], "青木 取消"],
      ["pdf-ck-d29a", "pdf-d29a", "PDF-D29A", ["PDF-D29A"], "青木 翌一"],
      ["pdf-ck-d29b", "pdf-d29b", "PDF-D29B", ["PDF-D29B"], "青木 翌二"],
      ["pdf-ck-d29w", "pdf-d29w", "PDF-D29W", ["PDF-D29W"], "青木 翌待"]
    ].forEach(function (item) {
      putCheckin({ id: item[0], bookingId: item[1], repNo: item[2], numbers: item[3], name: item[4] });
    });
    function notice(no, out, to) {
      var key = "checkin|" + no + "|" + out;
      state.csv.notices[key] = { at: "2026-12-26T01:10:00.000Z", status: "sent", kind: "checkinNotice" };
      state.emails.unshift({
        id: "mail-pdf-notice-" + no,
        bookingId: "",
        kind: "checkinNotice",
        side: "",
        role: "customer",
        to: to,
        subject: "【オアシスレンタカー】オンラインチェックインのご案内",
        body: "オンラインチェックイン・送迎予約はこちら\n#/checkin\nこの案内は仮文面です。実メールは送っていません。",
        status: "sent",
        createdAt: "2026-12-26T01:10:00.000Z",
        resendOf: ""
      });
    }
    notice("PDF-ABS-P", day, "abs-p@example.com");
    notice("PDF-ABS-R", other, "abs-r@example.com");
    notice("PDF-STAFF1", day, "pdf-staff1@example.com");
    if (!state.auditLog.some(function (row) { return row.id === "audit-pdf-staff1"; })) {
      state.auditLog.push({
        id: "audit-pdf-staff1", at: staffAt, actorType: "staff", actorId: "staff-one-demo", actorName: "デモスタッフ1",
        action: "booking.create", bookingId: "pdf-staff1", detailId: "", repNo: "PDF-STAFF1",
        summary: "スタッフが予約を登録しました。", before: "", after: { source: "staff", checkin: "open" }, ok: true, reason: ""
      });
    }
    var latest = state.csv.imports[0];
    var covered = latest && latest.from <= day && latest.to >= day;
    if (!covered) {
      var importedOn = "2026-12-12";
      var at = "2026-12-12T01:00:00.000Z";
      var exportedAt = "2026-12-12T00:30:00.000Z";
      if (latest && latest.importedOn >= importedOn) {
        importedOn = "2026-12-26";
        at = "2026-12-26T01:00:00.000Z";
        exportedAt = "2026-12-26T00:30:00.000Z";
        if (latest.importedOn >= importedOn) importedOn = "2026-12-27";
      }
      state.csv.imports = state.csv.imports.filter(function (item) { return item.id !== "pdf-demo-import"; });
      state.csv.imports.unshift({
        id: "pdf-demo-import",
        at: at,
        exportedAt: exportedAt,
        importedOn: importedOn,
        from: "2026-12-27",
        to: "2026-12-31",
        sample: "pdf-demo",
        rows: 18,
        label: "PDF確認用"
      });
    } else {
      var demoImport = state.csv.imports.find(function (item) { return item.id === "pdf-demo-import"; });
      if (demoImport && !demoImport.exportedAt) demoImport.exportedAt = "2026-12-12T00:30:00.000Z";
    }
    state.pdfDemoVersion = 2;
    return true;
  }

  function checkinStatus(numbers) {
    return checkinStatusFrom(load(), numbers);
  }

  function reset() {
    var current = null;
    try { current = JSON.parse(global.localStorage.getItem(STORAGE_KEY) || "null"); } catch (e) { current = null; }
    var state = emptyState();
    if (current) {
      state.demoNow = current.demoNow || null;
      state.demoRun = current.demoRun || null;
      state.demoDelays = normalizeDelays(current.demoDelays);
      state.allowLateCancel = !!current.allowLateCancel;
    }
    seed(state, nowDate());
    save(state);
    return state;
  }

  function setDemoNow(value) {
    var state = load();
    state.demoNow = value || null;
    state.demoRun = null;
    save(state);
    notifyClock();
    return nowDate();
  }

  function setDemoDelays(value) {
    var state = load();
    var prev = normalizeDelays(state.demoDelays);
    var next = value || {};
    state.demoDelays = {
      receiveMs: next.receiveMs == null ? prev.receiveMs : clampDelay(next.receiveMs),
      saveMs: next.saveMs == null ? prev.saveMs : clampDelay(next.saveMs),
      mailMs: next.mailMs == null ? prev.mailMs : clampDelay(next.mailMs)
    };
    save(state);
    notifyClock();
    return state.demoDelays;
  }

  function startDemoClock(value) {
    var state = load();
    var anchor = value || formatJst(nowDate()).replace(" ", "T");
    state.demoNow = anchor;
    state.demoRun = { anchorDemo: anchor, anchorReal: Date.now() };
    save(state);
    notifyClock();
    return nowDate();
  }

  function clockRunning() {
    var raw = readRaw();
    return !!(raw && raw.demoRun && raw.demoRun.anchorDemo);
  }

  function setAllowLateCancel(value) {
    var state = load();
    state.allowLateCancel = !!value;
    save(state);
  }

  function setFailNext(value) {
    var state = load();
    state.failNextMail = !!value;
    save(state);
  }

  function buildTimes(step) {
    var last = step === 30 ? 20 * 60 : step === 50 ? 19 * 60 + 50 : 19 * 60 + 40;
    var out = [];
    for (var minute = 9 * 60; minute <= last; minute += step) {
      out.push(pad(Math.floor(minute / 60)) + ":" + pad(minute % 60));
    }
    return out;
  }

  function timesForDate(state, date) {
    var plans = state && state.intervals ? state.intervals : ((load().intervals) || []);
    var step = 40;
    if (date) {
      plans.forEach(function (plan) {
        if (plan && cmp(date, plan.from) >= 0 && cmp(date, plan.to) <= 0) step = Number(plan.step) || step;
      });
    }
    return buildTimes(step);
  }

  function waitingGroups(state) {
    return state.bookings.filter(function (booking) {
      return ["pickup", "return"].some(function (side) {
        return (booking.legs[side].details || []).some(function (detail) {
          return detail.status === "waiting" || detail.status === "taxi_wait";
        });
      });
    }).sort(function (a, b) {
      if (a.createdAt < b.createdAt) return -1;
      if (a.createdAt > b.createdAt) return 1;
      return 0;
    });
  }

  function promoteWaits(state) {
    var promoted = [];
    var queues = {};
    state.bookings.forEach(function (booking) {
      ["pickup", "return"].forEach(function (side) {
        var pending = (booking.legs[side].details || []).filter(function (detail) {
          return detail.status === "waiting" || detail.status === "taxi_wait";
        });
        var grouped = {};
        pending.forEach(function (detail) {
          var key = slotKey(detail.date, detail.time);
          grouped[key] = grouped[key] || [];
          grouped[key].push(detail);
        });
        Object.keys(grouped).forEach(function (key) {
          var details = grouped[key];
          var at = details.reduce(function (min, detail) {
            var stamp = detail.waitAt || "";
            return !min || (stamp && stamp < min) ? stamp : min;
          }, "");
          queues[key] = queues[key] || [];
          queues[key].push({ booking: booking, side: side, details: details, at: at || booking.createdAt || "", need: details.length });
        });
      });
    });
    Object.keys(queues).forEach(function (key) {
      var bits = key.split("|");
      queues[key].sort(function (a, b) {
        if (a.at < b.at) return -1;
        if (a.at > b.at) return 1;
        return 0;
      });
      for (var index = 0; index < queues[key].length; index += 1) {
        var item = queues[key][index];
        var info = slotInfo(state, bits[0], bits[1]);
        if (info.hold || info.available < item.need) break;
        var wasTaxi = item.details.some(function (detail) { return detail.status === "taxi_wait"; });
        item.details.forEach(function (detail) { detail.status = "booked"; });
        assignCars(state, item.details);
        syncLegacy(item.booking.legs[item.side]);
        var needs = {};
        needs[key] = item.need;
        consumeAdditional(state, needs);
        item.booking.updatedAt = isoNow();
        item.booking.history.push(history("promote", item.side, wasTaxi
          ? "タクシー案内のあと、空きができたため通常の送迎に繰り上げました。"
          : "空きができたため、キャンセル待ちを通常の送迎に繰り上げました。"));
        sendMails(state, item.booking, { kind: "promote", side: item.side });
        if (promoted.indexOf(item.booking.id) < 0) promoted.push(item.booking.id);
      }
    });
    return { promoted: promoted, provisional: "" };
  }

  function noteTaxiAfterSave(state, booking, receivedAt) {
    if (!receivedAt) return 0;
    var now = nowDate();
    var savedAt = booking.updatedAt ? new Date(booking.updatedAt) : now;
    var hit = false;
    ["pickup", "return"].forEach(function (side) {
      (booking.legs[side].details || []).forEach(function (detail) {
        if (detail.status !== "waiting" || !detail.date || detail.taxiAt) return;
        var deadline = deadlineDate(detail.date);
        if (receivedAt.getTime() <= deadline.getTime() && (now.getTime() >= deadline.getTime() || savedAt.getTime() >= deadline.getTime())) {
          detail.status = "taxi_wait";
          detail.taxiAt = isoNow();
          hit = true;
        }
      });
      if (booking.legs[side].details && booking.legs[side].details.length) syncLegacy(booking.legs[side]);
    });
    if (!hit) return 0;
    booking.history.push(history("taxi", "", "受付締切後に保存された待機のため、タクシー利用案内を1通作りました。待機は継続します。"));
    sendMails(state, booking, { kind: "taxi", side: "both" });
    return 1;
  }

  function runTaxiSweep() {
    var state = load();
    var now = nowDate();
    var sent = 0;
    state.bookings.forEach(function (booking) {
      var hit = false;
      ["pickup", "return"].forEach(function (side) {
        (booking.legs[side].details || []).forEach(function (detail) {
          if (detail.status !== "waiting" || !detail.date || detail.taxiAt) return;
          if (now.getTime() < deadlineDate(detail.date).getTime()) return;
          detail.status = "taxi_wait";
          detail.taxiAt = isoNow();
          hit = true;
        });
        if (booking.legs[side].details && booking.legs[side].details.length) syncLegacy(booking.legs[side]);
      });
      if (!hit) return;
      booking.history.push(history("taxi", "", "前日20:00の判定で、タクシー利用案内を作りました。待機は継続します。"));
      sendMails(state, booking, { kind: "taxi", side: "both" });
      sent += 1;
    });
    state.autoLog = state.autoLog || [];
    state.autoLog.unshift({ at: isoNow(), kind: "taxi", count: sent, note: "画面内の手動実行です。ブラウザーを閉じた定時処理は再現していません。" });
    auditOp(state, { action: "taxi.run", ok: true, summary: "タクシー案内の判定を実行しました。", actor: { type: "system", id: "", name: "システム" }, before: "", after: { sent: sent } });
    save(state);
    return { sent: sent, manual: true };
  }

  function runPromotion() {
    var state = load();
    var result = promoteWaits(state);
    state.autoLog = state.autoLog || [];
    state.autoLog.unshift({ at: isoNow(), kind: "promote", count: result.promoted.length, provisional: result.provisional, note: "画面内の手動実行です。ブラウザーを閉じた定時処理は再現していません。" });
    auditOp(state, { action: "promote.run", ok: true, summary: "繰上げ判定を実行しました。", actor: { type: "system", id: "", name: "システム" }, before: "", after: { count: result.promoted.length } });
    save(state);
    return result;
  }

  function assignAlphard(id, detailId) {
    var state = load();
    var booking = state.bookings.find(function (item) { return item.id === id; });
    if (!booking) return { ok: false, errors: [{ key: "notFound" }] };
    var found = null;
    ["pickup", "return"].forEach(function (side) {
      (booking.legs[side].details || []).forEach(function (detail) {
        if (detail.id === detailId) found = { side: side, detail: detail };
      });
    });
    if (!found) return { ok: false, errors: [{ key: "notFound" }] };
    if (found.detail.status !== "waiting" && found.detail.status !== "taxi_wait") return { ok: false, errors: [{ key: "alphardOnlyWait" }] };
    found.detail.status = "alphard";
    syncLegacy(booking.legs[found.side]);
    booking.updatedAt = isoNow();
    booking.history.push(history("alphard", found.side, "別車両での送迎手配済みに変更しました。通常のハイエース枠は使っていません。定員と荷物はハイエースと同じと扱っていません。"));
    var mail = sendMails(state, booking, { kind: "alphard", side: found.side });
    promoteWaits(state);
    auditOp(state, { action: "vehicle.assign", ok: true, bookingId: booking.id, detailId: detailId, repNo: booking.repNo, summary: "別車両での送迎を手配しました。", before: { status: "waiting" }, after: { status: "alphard", side: found.side } });
    save(state);
    return { ok: true, booking: booking, mailOk: mail.ok };
  }

  function cancelDetail(token, side, detailId, actor) {
    var state = load();
    var booking = findByToken(state, token);
    if (!booking || !booking.legs[side]) return { ok: false, errors: [{ key: "notFound" }] };
    var leg = booking.legs[side];
    var detail = (leg.details || []).find(function (item) { return item.id === detailId; });
    if (!detail) return { ok: false, errors: [{ key: "notFound" }] };
    var active = (leg.details || []).filter(function (item) { return item.status !== "cancelled"; });
    if (!active.length) return { ok: true, already: true, booking: booking, released: 0 };
    var released = 0;
    active.forEach(function (item) {
      if (item.status === "booked") {
        releaseAdditional(state, item.date, item.time, 1);
        released += 1;
      }
      item.status = "cancelled";
    });
    syncLegacy(leg);
    booking.updatedAt = isoNow();
    var label = side === "pickup" ? "貸出" : "返却";
    booking.history.push(history(actor === "staff" ? "staff_cancel" : "cancel", side,
      (actor === "staff" ? "スタッフが" : "") + label + "の送迎を取り消しました。同じ方向の送迎車はまとめて取り消します。"));
    var promoted = released ? promoteWaits(state) : { promoted: [] };
    var mail = sendMails(state, booking, { kind: "cancel", side: side });
    auditOp(state, { action: "booking.cancel", ok: true, bookingId: booking.id, detailId: detailId, repNo: booking.repNo, summary: label + "の1台を取り消しました。", before: { status: "active" }, after: { status: "cancelled", released: released } });
    save(state);
    return { ok: true, booking: booking, released: released, promoted: promoted.promoted || [], mailOk: mail.ok };
  }

  function setIntervalPlan(spec) {
    var state = load();
    var step = Number(spec.step);
    if ([30, 40, 50].indexOf(step) < 0) return { ok: false, errors: [{ key: "intervalStep" }] };
    if (!spec.from || !spec.to || cmp(spec.to, spec.from) < 0) return { ok: false, errors: [{ key: "rangeInvalid" }] };
    var dates = eachDate(spec.from, spec.to);
    if (!dates.length || dates.length > 120) return { ok: false, errors: [{ key: "rangeInvalid" }] };
    var overlap = (state.intervals || []).some(function (plan) {
      return cmp(spec.from, plan.to) <= 0 && cmp(spec.to, plan.from) >= 0;
    });
    if (overlap) return { ok: false, errors: [{ key: "intervalOverlap" }] };
    var busy = [];
    dates.forEach(function (date) {
      var used = false;
      eachStoredDetail(state, function (booking, side, detail) {
        if (detail.date === date && detail.status !== "cancelled") used = true;
      });
      if (used) busy.push(date);
    });
    if (busy.length) {
      auditOp(state, { action: "interval.change", ok: false, summary: "時間間隔は保存していません。", reason: "intervalBusy", before: "", after: { from: spec.from, to: spec.to, step: step } });
      save(state);
      return { ok: false, errors: [{ key: "intervalBusy" }], busy: busy };
    }
    state.intervals = state.intervals || [];
    state.intervals.push({ id: uid("iv"), from: spec.from, to: spec.to, step: step, at: isoNow() });
    auditOp(state, { action: "interval.change", ok: true, summary: "時間間隔を保存しました。", before: "", after: { from: spec.from, to: spec.to, step: step } });
    save(state);
    return { ok: true, times: buildTimes(step) };
  }

  function dayBookings(date, includeCancelled) {
    var rows = [];
    load().bookings.forEach(function (booking) {
      ["pickup", "return"].forEach(function (side) {
        var leg = booking.legs[side];
        if (!leg) return;
        if (leg.details && leg.details.length) {
          var groups = {};
          leg.details.forEach(function (detail) {
            if (detail.date !== date) return;
            var visible = detail.status === "booked" || detail.status === "waiting" || detail.status === "taxi_wait" || detail.status === "alphard" || (includeCancelled && detail.status === "cancelled");
            if (!visible) return;
            var key = (detail.time || "") + "|" + detail.status;
            groups[key] = groups[key] || [];
            groups[key].push(detail);
          });
          Object.keys(groups).forEach(function (key) {
            var details = groups[key];
            var head = details[0];
            var people = details.reduce(function (sum, detail) { return sum + (Number(detail.pax) || 0); }, 0);
            var bags = details.reduce(function (sum, detail) { return sum + (Number(detail.luggage) || 0); }, 0);
            rows.push({
              booking: booking,
              side: side,
              detail: head,
              leg: {
                status: head.status,
                place: head.place,
                vehicles: details.length,
                pax: people || leg.pax,
                luggage: bags,
                date: head.date,
                time: head.time,
                flightNo: head.flightNo,
                flightDate: head.flightDate,
                flightTime: head.flightTime,
                flightKind: head.flightKind || "",
                carNos: details.map(function (detail) { return detail.carNo; }).filter(Boolean)
              }
            });
          });
          return;
        }
        if (leg.date !== date) return;
        if (leg.status === "booked" || (includeCancelled && leg.status === "cancelled" && leg.time)) {
          rows.push({ booking: booking, side: side, leg: leg });
        }
      });
    });
    rows.sort(function (a, b) {
      if (a.leg.time < b.leg.time) return -1;
      if (a.leg.time > b.leg.time) return 1;
      if (a.side !== b.side) return a.side === "pickup" ? -1 : 1;
      return a.booking.name < b.booking.name ? -1 : 1;
    });
    return rows;
  }

  function csvImage() {
    var state = load();
    function bookingFor(no) {
      var key = normalizeNo(no);
      return state.bookings.find(function (booking) { return numbersOf(booking).indexOf(key) >= 0; }) || null;
    }
    var suzuki = bookingFor("E0005SAMPLE");
    var shifted = suzuki ? addDays(suzuki.outDate, 1) : "1999-01-01";
    var rows = [
      { no: "A0001SAMPLE", role: "代表", csvOut: "live", csvIn: "live", rentalType: "乗用", rentalStatus: "本予約", outTime: "09:00", inTime: "18:00" },
      { no: "B0002COMP1", role: "同行", csvOut: "live", csvIn: "live", rentalType: "乗用", rentalStatus: "本予約", outTime: "09:00", inTime: "18:00" },
      { no: "E0005SAMPLE", role: "代表", csvOut: shifted, csvIn: "live", rentalType: "乗用", rentalStatus: "本予約", outTime: "13:00", inTime: "17:00" },
      { no: "C0003CHECK", role: "—", csvOut: "2026-12-02", csvIn: "2026-12-05", rentalType: "点検", rentalStatus: "点検", outTime: "10:00", inTime: "16:00", forced: "check", reason: "点検は有効なレンタカー予約として照合しない方針です。" },
      { no: "D0004CANCEL", role: "—", csvOut: "2026-12-02", csvIn: "2026-12-05", rentalType: "乗用", rentalStatus: "取消", outTime: "11:00", inTime: "15:00", forced: "check", reason: "貸渡状況が取消です。送迎は自動では取り消していません。" },
      { no: "F0006DELETE", role: "—", csvOut: "2026-12-02", csvIn: "2026-12-05", rentalType: "乗用", rentalStatus: "削除", outTime: "12:00", inTime: "16:00", forced: "check", reason: "貸渡状況が削除です。送迎は自動では取り消していません。" },
      { no: "", role: "—", csvOut: "", csvIn: "", rentalType: "", rentalStatus: "", outTime: "", inTime: "", forced: "missing", reason: "貸渡Noが空です。番号がないだけでは送迎を無効にしていません。" },
      { no: "Z9999NONE", role: "—", csvOut: "", csvIn: "", rentalType: "乗用", rentalStatus: "本予約", outTime: "09:40", inTime: "18:00" }
    ].map(function (row) {
      var booking = row.no ? bookingFor(row.no) : null;
      var csvOut = row.csvOut === "live" && booking ? booking.outDate : (row.csvOut === "live" ? "" : row.csvOut);
      var csvIn = row.csvIn === "live" && booking ? booking.inDate : (row.csvIn === "live" ? "" : row.csvIn);
      if (row.forced) {
        return { no: row.no, role: row.role, result: row.forced, reason: row.reason, csvOut: csvOut, csvIn: csvIn, bookingOut: booking ? booking.outDate : "", bookingIn: booking ? booking.inDate : "", rentalType: row.rentalType, rentalStatus: row.rentalStatus, outTime: row.outTime, inTime: row.inTime, customerNote: "続きの備考行は別予約にしません", staffNote: "社内備考は送迎明細へ変換しません" };
      }
      if (!booking) {
        return { no: row.no, role: row.role, result: "missing", reason: "対象データなし", csvOut: csvOut, csvIn: csvIn, bookingOut: "", bookingIn: "", rentalType: row.rentalType || "", rentalStatus: row.rentalStatus || "", outTime: row.outTime || "", inTime: row.inTime || "" };
      }
      var mismatch = (csvOut && csvOut !== booking.outDate) || (csvIn && csvIn !== booking.inDate);
      return {
        no: row.no,
        role: row.role,
        result: mismatch ? "check" : "match",
        reason: mismatch ? "貸出日または返却日が一致しません" : "出発時間・返却時間はレンタカーの時刻です。送迎時刻には採用していません。",
        csvOut: csvOut,
        csvIn: csvIn,
        bookingOut: booking.outDate,
        bookingIn: booking.inDate,
        bookingId: booking.id,
        name: booking.name,
        rentalType: row.rentalType || "",
        rentalStatus: row.rentalStatus || "",
        outTime: row.outTime || "",
        inTime: row.inTime || "",
        customerNote: "お客さま備考のサンプルです。",
        staffNote: "社内備考のサンプルです。"
      };
    });
    var known = { A0001SAMPLE: true, B0002COMP1: true, E0005SAMPLE: true, Z9999NONE: true, C0003CHECK: true, D0004CANCEL: true, F0006DELETE: true, "": true };
    state.bookings.forEach(function (booking) {
      numbersOf(booking).forEach(function (no) {
        if (!known[no]) {
          known[no] = true;
          rows.push({
            no: no,
            role: no === normalizeNo(booking.repNo) ? "代表" : "同行",
            result: "unimported",
            reason: "サンプルの照合データにありません",
            csvOut: "",
            csvIn: "",
            bookingOut: booking.outDate,
            bookingIn: booking.inDate,
            bookingId: booking.id,
            name: booking.name
          });
        }
      });
    });
    return {
      takenAt: jstParts(state.csvPreviewAt ? new Date(state.csvPreviewAt) : nowDate()),
      bookingCount: state.bookings.length,
      rows: rows,
      sample: true,
      fileImport: false,
      note: "Excelの列サンプルを模した照合です。実CSVの文字コード・引用符・セル内改行は未検証で、ファイル読込には対応していません。"
    };
  }

  function csvReload() {
    var before = load();
    var bookingStamp = JSON.stringify(before.bookings);
    before.csvPreviewAt = isoNow();
    auditOp(before, { action: "csv.preview", ok: true, summary: "照合イメージを更新しました。予約データは変更していません。", before: "", after: { csvFileImport: false } });
    save(before);
    var image = csvImage();
    image.unchanged = JSON.stringify(load().bookings) === bookingStamp;
    return image;
  }

  var actorBox = { type: "system", id: "", name: "システム" };

  function setActor(actor) {
    actorBox = actor ? { type: actor.type || "system", id: actor.id || "", name: actor.name || "" } : { type: "system", id: "", name: "システム" };
  }

  function auditOp(state, entry) {
    entry = entry || {};
    var actor = entry.anonymous ? { type: "", id: "", name: "" } : (entry.actor || actorBox);
    state.auditLog = state.auditLog || [];
    var row = {
      id: uid("audit"),
      at: isoNow(),
      actorType: actor.type || "",
      actorId: actor.id || "",
      actorName: actor.type ? (actor.name || "") : "",
      action: entry.action || "",
      bookingId: entry.bookingId || "",
      detailId: entry.detailId || "",
      repNo: entry.repNo || "",
      summary: entry.summary || "",
      before: entry.before == null ? "" : entry.before,
      after: entry.after == null ? "" : entry.after,
      ok: !!entry.ok,
      reason: entry.reason || ""
    };
    state.auditLog.push(row);
    return row;
  }

  function demoAccounts() {
    return [
      { id: "staff-admin-demo", name: "デモ管理者", email: "admin.demo@example.com", password: "Demo-Admin-1", role: "admin", status: "active" },
      { id: "staff-one-demo", name: "デモスタッフ1", email: "staff1.demo@example.com", password: "Demo-Staff-1", role: "staff", status: "active" },
      { id: "staff-two-demo", name: "デモスタッフ2", email: "staff2.demo@example.com", password: "Demo-Staff-2", role: "staff", status: "active" }
    ];
  }

  function publicStaff(staff) {
    return { id: staff.id, name: staff.name, email: staff.email, role: staff.role, status: staff.status };
  }

  function ensureAccounts(state) {
    var fresh = !Array.isArray(state.staff);
    if (fresh) state.staff = demoAccounts();
    state.auditLog = state.auditLog || [];
    if (!state.auditSeeded) {
      var past = new Date(nowDate().getTime() - 400 * 86400000).toISOString();
      var recent = new Date(nowDate().getTime() - 86400000).toISOString();
      state.auditLog.push({
        id: "audit-seed-old", at: past, actorType: "staff", actorId: "staff-one-demo", actorName: "デモスタッフ1",
        action: "booking.create", bookingId: "", detailId: "", repNo: "SEED-OLD", summary: "保存期間の確認用です。記録から1年を超えています。",
        before: "", after: { sample: true }, ok: true, reason: ""
      });
      state.auditLog.push({
        id: "audit-seed-new", at: recent, actorType: "staff", actorId: "staff-admin-demo", actorName: "デモ管理者",
        action: "booking.update", bookingId: "", detailId: "", repNo: "SEED-NEW", summary: "保存期間の確認用です。記録から1年以内です。",
        before: { sample: "前" }, after: { sample: "後" }, ok: true, reason: ""
      });
      state.auditSeeded = true;
      save(state);
    }
  }

  function activeAdmins(state, exceptId) {
    return (state.staff || []).filter(function (staff) {
      return staff.role === "admin" && staff.status === "active" && staff.id !== exceptId;
    });
  }

  function actorIsAdmin(state) {
    if (actorBox.type !== "staff" || !actorBox.id) return false;
    var staff = (state.staff || []).find(function (item) { return item.id === actorBox.id; });
    return !!(staff && staff.role === "admin" && staff.status === "active");
  }

  function loginStaff(email, password) {
    var state = load();
    var mail = String(email || "").trim().toLowerCase();
    var staff = (state.staff || []).find(function (item) { return String(item.email).toLowerCase() === mail; });
    if (!staff || staff.password !== String(password || "") || staff.status !== "active") {
      auditOp(state, { anonymous: true, action: "login.fail", ok: false, summary: "ログインに失敗しました。", reason: staff && staff.status !== "active" ? "suspended" : "unmatched" });
      save(state);
      return { ok: false, reason: staff && staff.status !== "active" ? "suspended" : "unmatched" };
    }
    auditOp(state, { action: "login.ok", ok: true, summary: "ログインしました。", actor: { type: "staff", id: staff.id, name: staff.name } });
    save(state);
    return { ok: true, staff: publicStaff(staff) };
  }

  function logoutStaff() {
    var state = load();
    auditOp(state, { action: "logout", ok: true, summary: "ログアウトしました。" });
    save(state);
    return { ok: true };
  }

  function resetStaffPassword(email, password) {
    var state = load();
    var mail = String(email || "").trim().toLowerCase();
    var next = String(password || "");
    var staff = (state.staff || []).find(function (item) { return String(item.email).toLowerCase() === mail; });
    if (!staff || staff.status === "suspended") {
      auditOp(state, { anonymous: true, action: "account.password", ok: false, summary: "パスワード再設定は完了していません。", reason: "unmatched" });
      save(state);
      return { ok: false, reason: "unmatched" };
    }
    if (next.length < 8) {
      auditOp(state, { anonymous: true, action: "account.password", ok: false, summary: "パスワード再設定は完了していません。", reason: "short" });
      save(state);
      return { ok: false, reason: "short" };
    }
    staff.password = next;
    auditOp(state, { action: "account.password", ok: true, summary: staff.name + " のパスワードを再設定しました。", actor: { type: "staff", id: staff.id, name: staff.name } });
    save(state);
    return { ok: true };
  }

  function inviteStaff(input) {
    var state = load();
    if (!actorIsAdmin(state)) return { ok: false, reason: "forbidden" };
    var name = String(input.name || "").trim();
    var email = String(input.email || "").trim().toLowerCase();
    if (!name || !/@example\.(com|jp)$/.test(email)) return { ok: false, reason: "invalid" };
    if ((state.staff || []).some(function (item) { return item.email === email; })) return { ok: false, reason: "duplicate" };
    var password = "Invite-" + Math.random().toString(36).slice(2, 8);
    var staff = { id: uid("staff"), name: name, email: email, password: password, role: input.role==="admin"?"admin":"staff", status: "invited" };
    state.staff.push(staff);
    auditOp(state, { action: "account.invite", ok: true, summary: name + " を招待しました。", after: { email: email, role: staff.role, status: "invited" } });
    save(state);
    return { ok: true, staff: publicStaff(staff), demoPassword: password };
  }

  function resendInvite(id){
    var state=load(), staff=state.staff.find(p=>p.id===id);
    if(!actorIsAdmin(state)||!staff||staff.status!=="invited")return {ok:false};
    staff.password="Invite-"+Math.random().toString(36).slice(2,8);
    auditOp(state,{action:"account.resend",ok:true,summary:staff.name+" に招待を再送しました（デモ）。"});
    save(state);
    return {ok:true,staff:publicStaff(staff),demoPassword:staff.password};
  }

  function activateStaff(id) {
    var state = load();
    if (!actorIsAdmin(state)) return { ok: false, reason: "forbidden" };
    var staff = (state.staff || []).find(function (item) { return item.id === id; });
    if (!staff) return { ok: false, reason: "missing" };
    var before = staff.status;
    staff.status = "active";
    auditOp(state, { action: "account.activate", ok: true, summary: staff.name + " の利用を開始しました。", before: { status: before }, after: { status: "active" } });
    save(state);
    return { ok: true, staff: publicStaff(staff) };
  }

  function suspendStaff(id) {
    var state = load();
    if (!actorIsAdmin(state)) return { ok: false, reason: "forbidden" };
    var staff = (state.staff || []).find(function (item) { return item.id === id; });
    if (!staff) return { ok: false, reason: "missing" };
    if (staff.role === "admin" && staff.status === "active" && !activeAdmins(state, staff.id).length) {
      auditOp(state, { action: "account.suspend", ok: false, summary: "最後の管理責任者は停止していません。", reason: "lastAdmin" });
      save(state);
      return { ok: false, reason: "lastAdmin" };
    }
    var before = staff.status;
    if(id===actorBox.id)return {ok:false,reason:"self"};
    staff.status = "suspended";
    auditOp(state, { action: "account.suspend", ok: true, summary: staff.name + " を利用停止にしました。", before: { status: before, name: staff.name }, after: { status: "suspended", name: staff.name } });
    save(state);
    return { ok: true, staff: publicStaff(staff) };
  }

  function setStaffRole(id, role) {
    var state = load();
    if (!actorIsAdmin(state)) return { ok: false, reason: "forbidden" };
    if (role !== "admin" && role !== "staff") return { ok: false, reason: "invalid" };
    var staff = (state.staff || []).find(function (item) { return item.id === id; });
    if (!staff) return { ok: false, reason: "missing" };
    if (staff.role === "admin" && role !== "admin" && staff.status === "active" && !activeAdmins(state, staff.id).length) {
      auditOp(state, { action: "account.role", ok: false, summary: "最後の管理責任者は変更していません。", reason: "lastAdmin" });
      save(state);
      return { ok: false, reason: "lastAdmin" };
    }
    var before = staff.role;
    staff.role = role;
    auditOp(state, { action: "account.role", ok: true, summary: staff.name + " の権限を変更しました。", before: { role: before }, after: { role: role } });
    save(state);
    return { ok: true, staff: publicStaff(staff) };
  }

  function staffSides(input) {
    if (input.legs) {
      return ["pickup", "return"].filter(function (side) {
        return input.legs[side] && input.legs[side].status === "booked";
      }).map(function (side) {
        var leg = input.legs[side];
        return { side: side, date: side === "pickup" ? input.outDate : input.inDate, time: leg.time, place: leg.place, pax: leg.pax };
      });
    }
    var out = [];
    if (input.pickupChoice === "book" && input.pickup) out.push({ side: "pickup", date: input.outDate, time: input.pickup.time, place: input.pickup.place, pax: input.pickup.pax });
    if (input.returnChoice === "book" && input.return) out.push({ side: "return", date: input.inDate, time: input.return.time, place: input.return.place, pax: input.return.pax });
    return out;
  }

  function staffTimingError(input, at, previous) {
    var reason = String(input.staffReason || "").trim();
    var problem = null;
    staffSides(input).forEach(function (side) {
      if (!side.date || !side.time || problem) return;
      var moment = parseJst(side.date + "T" + side.time + ":00");
      if (moment.getTime() <= at.getTime()) {
        problem = { field: "staffReason", key: "pastShuttle", side: side.side };
        return;
      }
      if (at.getTime() <= deadlineDate(side.date).getTime()) return;
      var prevLeg = previous && previous.legs ? previous.legs[side.side] : null;
      var prevActive = prevLeg && prevLeg.status === "booked";
      var moved = !prevActive || prevLeg.date !== side.date || prevLeg.time !== side.time || prevLeg.place !== side.place;
      if (moved && !reason) problem = { field: "staffReason", key: "staffReason", side: side.side };
    });
    return problem;
  }

  function calendarYearBefore(date) {
    var parts = jstParts(date);
    var year = Number(parts.year) - 1;
    var month = Number(parts.month);
    var day = Number(parts.day);
    var probe = new Date(Date.UTC(year, month - 1, day));
    if (probe.getUTCMonth() !== month - 1) day = 28;
    return parseJst(ymd(year, month, day) + "T" + parts.hour + ":" + parts.minute + ":" + parts.second);
  }

  function activeLegDetails(leg) {
    return (leg && leg.details || []).filter(function (detail) {
      return detail.status === "booked" || detail.status === "waiting" || detail.status === "taxi_wait" || detail.status === "alphard";
    });
  }

  function legMomentPast(leg, at) {
    var head = activeLegDetails(leg)[0] || {};
    if (!head.date || !head.time) return false;
    return parseJst(head.date + "T" + head.time + ":00").getTime() <= at.getTime();
  }

  function resizeGroup(token, input) {
    var state = load();
    input = input || {};
    var key = input.idempotencyKey || "";
    if (key && state.idempotency[key]) {
      var memo = state.idempotency[key];
      var existing = state.bookings.find(function (item) { return item.id === memo.id; });
      if (existing) return { ok: true, booking: existing, duplicateSubmit: true, mailOk: !!memo.mailOk, released: memo.released || 0, message: memo.message || "" };
    }
    var booking = findByToken(state, token);
    if (!booking) return { ok: false, errors: [{ key: "notFound" }], kept: true };
    var at = nowDate();
    var remove = (input.removeNos || []).map(normalizeNo).filter(Boolean);
    var currentNos = numbersOf(booking);
    if (remove.some(function (no) { return currentNos.indexOf(no) < 0; })) {
      return { ok: false, errors: [{ key: "resizeNumber" }], kept: true };
    }
    var remaining = currentNos.filter(function (no) { return remove.indexOf(no) < 0; });
    var rep = normalizeNo(booking.repNo);
    var repRemoved = remove.indexOf(rep) >= 0;
    var nextRep = repRemoved ? normalizeNo(input.newRepNo) : rep;
    var errors = [];
    if (repRemoved) {
      if (!nextRep || remaining.indexOf(nextRep) < 0) errors.push({ key: "newRepRequired" });
      if (!String(input.name || "").trim() || !validEmail(input.email) || !String(input.phone || "").trim() || !validPhone(input.phone)) errors.push({ key: "newRepContact" });
      if (!input.consent) errors.push({ field: "consent", key: "resizeConsent" });
    }
    var plan = {};
    ["pickup", "return"].forEach(function (side) {
      var leg = booking.legs[side];
      var active = activeLegDetails(leg);
      if (!active.length) return;
      if (active.some(function (detail) { return detail.status === "alphard"; })) {
        errors.push({ key: "resizeAlphard", side: side });
        return;
      }
      if (legMomentPast(leg, at)) return;
      if (!isWhole(input[side + "Pax"], 0)) {
        errors.push({ key: "paxRequired", side: side });
        return;
      }
      var pax = asInt(input[side + "Pax"]);
      var limit = pax === 0 ? null : paxLimitError(pax, remaining.length);
      if (limit) {
        errors.push({ key: limit.key === "paxSingle" ? "paxSingleResize" : "paxConsult", side: side });
        return;
      }
      var oldPax = Number(leg.pax) || 0;
      var oldCars = active.length;
      var nextCars = pax === 0 ? 0 : carsForPax(pax, remaining.length);
      var closed = at.getTime() > deadlineDate(active[0].date).getTime();
      if (closed && (pax > oldPax || nextCars > oldCars)) errors.push({ key: "resizeIncrease", side: side });
      plan[side] = { pax: pax, nextCars: nextCars, oldCars: oldCars, waiting: active.some(function (detail) { return detail.status === "waiting" || detail.status === "taxi_wait"; }) };
    });
    if (!errors.length) {
      ["pickup", "return"].forEach(function (side) {
        var item = plan[side];
        if (!item || item.waiting || item.nextCars <= item.oldCars) return;
        var head = activeLegDetails(booking.legs[side])[0];
        var need = {};
        need[slotKey(head.date, head.time)] = item.nextCars - item.oldCars;
        if (checkNeeds(state, need, null).length) errors.push({ key: "resizeSlot", side: side });
      });
    }
    if (errors.length) {
      auditOp(state, { action: "booking.resize", ok: false, bookingId: booking.id, repNo: booking.repNo, summary: "人数変更は保存していません。", reason: errors[0].key });
      save(state);
      return { ok: false, errors: errors, kept: true };
    }
    var backup = JSON.stringify({ bookings: state.bookings, capacity: state.capacity, checkins: state.checkins });
    var released = 0;
    var notes = [];
    try {
      ["pickup", "return"].forEach(function (side) {
        var item = plan[side];
        var leg = booking.legs[side];
        if (!item) return;
        var active = activeLegDetails(leg);
        if (item.pax === 0) {
          active.forEach(function (detail) {
            if (detail.status === "booked") {
              releaseAdditional(state, detail.date, detail.time, 1);
              released += 1;
            }
            detail.status = "cancelled";
          });
          syncLegacy(leg);
          notes.push((side === "pickup" ? "貸出" : "返却") + "は0名のため取消済みです。送迎不要とは別です。");
          return;
        }
        var keep = active.filter(function (detail) { return detail.carNo === "1"; })[0] || active[0];
        if (item.nextCars < item.oldCars) {
          active.forEach(function (detail) {
            if (detail === keep) return;
            if (detail.status === "booked") {
              releaseAdditional(state, detail.date, detail.time, 1);
              released += 1;
            }
            detail.status = "cancelled";
          });
          if (!item.waiting && item.oldCars === 2 && item.nextCars === 1) notes.push("送迎車は1台に変更されました");
        } else if (item.nextCars > item.oldCars) {
          var added = Object.assign({}, keep, { id: uid("dt"), pax: 0, luggage: 0, carNo: "", status: keep.status, waitAt: keep.waitAt || "" });
          leg.details.push(added);
          if (!item.waiting) {
            assignCars(state, [added]);
            var need = {};
            need[slotKey(keep.date, keep.time)] = 1;
            consumeAdditional(state, need);
          }
        }
        keep.pax = item.pax;
        keep.status = keep.status;
        activeLegDetails(leg).forEach(function (detail) {
          if (detail !== keep) {
            detail.pax = 0;
            detail.luggage = 0;
          }
        });
        syncLegacy(leg);
      });
      if (repRemoved) {
        booking.revokedTokens = booking.revokedTokens || [];
        booking.revokedTokens.push(booking.token);
        booking.token = uid("tk");
        booking.repNo = input.newRepNo.trim();
        booking.name = String(input.name || "").trim();
        booking.email = String(input.email || "").trim();
        booking.phoneCc = input.phoneCc || booking.phoneCc || "+81";
        booking.phone = String(input.phone || "").trim();
        var stillShuttle = ["pickup", "return"].some(function (side) {
          return activeLegDetails(booking.legs[side]).some(function (detail) {
            return detail.status === "booked" || detail.status === "waiting" || detail.status === "taxi_wait" || detail.status === "alphard";
          });
        });
        var record = makeConsentRecord({
          bookingId: booking.id,
          token: booking.token,
          repNo: booking.repNo,
          numbers: remaining.slice(),
          name: booking.name,
          email: booking.email,
          phone: booking.phone,
          phoneCc: booking.phoneCc,
          lang: booking.lang || "ja",
          useShuttle: stillShuttle,
          outDate: booking.outDate,
          inDate: booking.inDate,
          kind: "rep-change",
          consentKind: "rep-change"
        });
        state.checkins = state.checkins || [];
        state.checkins.push(record);
        booking.checkinId = record.id;
        notes.push("代表者を交代しました。以前の確認リンクは無効です。");
      }
      booking.companionNos = remaining.filter(function (no) { return normalizeNo(no) !== normalizeNo(booking.repNo); });
      booking.updatedAt = isoNow();
      var summary = notes.join(" ") || "団体の人数を変更しました。";
      booking.history.push(history("resize", "", summary));
      var promoted = released ? promoteWaits(state) : { promoted: [] };
      var mail = sendMails(state, booking, { kind: "resize", side: "both", note: summary });
      if (key) state.idempotency[key] = { id: booking.id, mailOk: mail.ok, released: released, message: summary };
      auditOp(state, { action: "booking.resize", ok: true, bookingId: booking.id, repNo: booking.repNo, summary: summary, before: { numbers: currentNos }, after: { numbers: numbersOf(booking), released: released } });
      save(state);
      return { ok: true, booking: booking, released: released, promoted: promoted.promoted || [], mailOk: mail.ok, message: summary };
    } catch (err) {
      var back = JSON.parse(backup);
      state.bookings = back.bookings;
      state.capacity = back.capacity;
      state.checkins = back.checkins;
      save(state);
      return { ok: false, errors: [{ key: "resizeFailed" }], kept: true };
    }
  }

  function currentConsentDoc() {
    var catalog = global.OasisConsentCatalog;
    var id = catalog && catalog.current;
    var item = catalog && (catalog.items || []).filter(function (doc) { return doc.id === id; })[0];
    return item || { id: "notice-2026-11", version: "2026-11", effective: "2026-11-01", pdf: "", termsUrl: "https://oasis-rent.com/terms.html" };
  }

  function sendCheckinComplete(state, record) {
    state.emails = state.emails || [];
    if (state.emails.some(function (mail) { return mail.kind === "checkinComplete" && mail.checkinId === record.id; })) {
      return { ok: true, duplicate: true, emails: [] };
    }
    var doc = currentConsentDoc();
    var content = global.OasisI18n && global.OasisI18n.checkinCompleteMail
      ? global.OasisI18n.checkinCompleteMail(record, doc)
      : { subject: "【オアシスレンタカー】オンラインチェックイン完了のお知らせ", body: record.name + " 様\n\nオンラインチェックインが完了しました。これは送迎予約の完了通知ではありません。\n" };
    var mail = {
      id: uid("mail"),
      bookingId: record.bookingId || "",
      checkinId: record.id,
      kind: "checkinComplete",
      role: "customer",
      to: record.email,
      from: "reservation@shuttle.oasis-rent.com",
      replyTo: SHOP_EMAIL,
      subject: content.subject,
      body: content.body,
      status: "sent",
      createdAt: isoNow(),
      resendOf: ""
    };
    state.emails.unshift(mail);
    return { ok: true, emails: [mail] };
  }

  function checkinNumberTaken(state, numbers, name, exceptId) {
    var keys = numbers.map(normalizeNo).filter(Boolean);
    var otherCheckin = (state.checkins || []).some(function (item) {
      if (exceptId && item.id === exceptId) return false;
      if (namesMatch(item.name, name)) return false;
      return (item.numbers || [item.repNo]).some(function (no) { return keys.indexOf(normalizeNo(no)) >= 0; });
    });
    if (otherCheckin) return true;
    return (state.bookings || []).some(function (booking) {
      if (namesMatch(booking.name, name)) return false;
      var pickup = booking.legs && booking.legs.pickup ? booking.legs.pickup.status : "";
      var back = booking.legs && booking.legs.return ? booking.legs.return.status : "";
      if (pickup === "cancelled" && back === "cancelled") return false;
      return numbersOf(booking).some(function (no) { return keys.indexOf(no) >= 0; });
    });
  }

  function saveCheckin(input) {
    var state = load();
    input = input || {};
    var errors = [];
    var name = String(input.name || "").trim();
    var rep = String(input.repNo || "").trim();
    var email = String(input.email || "").trim();
    var phone = String(input.phone || "").trim();
    var outDate = String(input.outDate || "").trim();
    var inDate = String(input.inDate || "").trim();
    if (!rep) errors.push({ field: "repNo", key: "repRequired" });
    if (!name) errors.push({ field: "name", key: "nameRequired" });
    if (!email || !validEmail(email)) errors.push({ field: "email", key: "emailInvalid" });
    if (!input.consent) errors.push({ field: "consent", key: "checkinConsent" });
    var companions = cleanNumbers(input.companionNos);
    var same = (state.checkins || []).find(function (item) {
      return namesMatch(item.name, name) && (item.numbers || [item.repNo]).some(function (no) { return normalizeNo(no) === normalizeNo(rep); });
    });
    var editing = null;
    if (input.checkinId) editing = (state.checkins || []).find(function (item) { return item.id === input.checkinId; }) || null;
    else if (same) editing = same;
    if (editing && !namesMatch(editing.name, name)) {
      errors.push({ field: "repNo", key: "numberTaken" });
      editing = null;
    }
    if ((input.phone === undefined || input.phone === null) && editing) phone = String(editing.phone || "").trim();
    if (!phone) errors.push({ field: "phone", key: "phoneRequired" });
    else if (!validPhone(phone)) errors.push({ field: "phone", key: "phoneInvalid" });
    if ((input.outDate === undefined || input.outDate === null) && editing) outDate = String(editing.outDate || "").trim();
    if ((input.inDate === undefined || input.inDate === null) && editing) inDate = String(editing.inDate || "").trim();
    if (!outDate) errors.push({ field: "outDate", key: "outRequired" });
    else if (!validYmd(outDate)) errors.push({ field: "outDate", key: "dateInvalid" });
    if (!inDate) errors.push({ field: "inDate", key: "inRequired" });
    else if (!validYmd(inDate)) errors.push({ field: "inDate", key: "dateInvalid" });
    if (validYmd(outDate) && validYmd(inDate) && cmp(inDate, outDate) < 0) errors.push({ field: "inDate", key: "dateOrder" });
    var dup = internalDuplicate([rep].concat(companions));
    if (dup) errors.push({ field: "companions", key: "dupInternal", number: dup });
    var numbers = rep ? [rep].concat(companions) : companions.slice();
    if (rep && checkinNumberTaken(state, numbers, name, editing ? editing.id : "")) errors.push({ field: "repNo", key: "numberTaken" });
    if (errors.length) return { ok: false, errors: errors };
    if (editing) {
      editing.email = email;
      editing.phone = phone;
      editing.phoneCc = input.phoneCc || editing.phoneCc || "+81";
      editing.outDate = outDate;
      editing.inDate = inDate;
      editing.useShuttle = input.useShuttle === undefined ? editing.useShuttle : !!input.useShuttle;
      editing.numbers = [editing.repNo].concat(companions.filter(function (no) { return normalizeNo(no) !== normalizeNo(editing.repNo); }));
      save(state);
      return { ok: true, checkin: editing, updated: true };
    }
    var record = makeConsentRecord({
      repNo: rep,
      numbers: numbers,
      name: name,
      email: email,
      phone: phone,
      phoneCc: input.phoneCc || "+81",
      lang: input.lang || "ja",
      useShuttle: !!input.useShuttle,
      outDate: outDate,
      inDate: inDate,
      kind: input.useShuttle ? "shuttle" : "none",
      consentKind: "checkin"
    });
    state.checkins = state.checkins || [];
    var owned = (state.bookings || []).find(function (booking) {
      return numbersOf(booking).indexOf(normalizeNo(record.repNo)) >= 0 && namesMatch(booking.name, record.name);
    });
    if (owned) {
      var merged = [];
      numbersOf(owned).concat(record.numbers).forEach(function (no) {
        var key = normalizeNo(no);
        if (key && merged.indexOf(key) < 0) merged.push(key);
      });
      record.numbers = merged;
      record.bookingId = owned.id;
      owned.checkinId = record.id;
      owned.updatedAt = isoNow();
      owned.history = owned.history || [];
      owned.history.push(history("checkin", "", "お客さまがオンラインチェックインを完了しました。送迎予約、日時、送迎車、待機の順番はそのままです。"));
      state.checkins.push(record);
      var linkedMail = sendCheckinComplete(state, record);
      auditOp(state, { action: "checkin.complete", ok: true, bookingId: owned.id, repNo: record.repNo, summary: "既存の送迎予約を残してチェックインを完了しました。", after: { numbers: record.numbers.slice(), linked: true } });
      save(state);
      return { ok: true, checkin: record, booking: owned, linked: true, mailOk: linkedMail.ok };
    }
    if (!input.useShuttle) {
      var booking = makeBooking({
        lang: record.lang,
        repNo: record.repNo,
        companionNos: companions,
        name: record.name,
        email: record.email,
        phoneCc: record.phoneCc,
        phone: record.phone,
        outDate: record.outDate,
        inDate: record.inDate,
        note: "",
        pickupChoice: "none",
        returnChoice: "none",
        consent: false,
        source: "checkin"
      }, { id: uid("bk"), token: record.token });
      booking.checkinId = record.id;
      record.bookingId = booking.id;
      state.bookings.push(booking);
      state.checkins.push(record);
      var mail = sendCheckinComplete(state, record);
      auditOp(state, { action: "checkin.complete", ok: true, bookingId: booking.id, repNo: record.repNo, summary: "送迎なしでチェックインを完了しました。", after: { numbers: record.numbers, version: record.textVersion } });
      save(state);
      return { ok: true, checkin: record, booking: booking, mailOk: mail.ok };
    }
    state.checkins.push(record);
    var openMail = sendCheckinComplete(state, record);
    auditOp(state, { action: "checkin.complete", ok: true, repNo: record.repNo, summary: "チェックインを保存しました。送迎予約は別です。", after: { numbers: record.numbers.slice(), version: record.textVersion, docId: record.docId } });
    save(state);
    return { ok: true, checkin: record, mailOk: openMail.ok };
  }

  function checkinCovers(state, number) {
    var key = normalizeNo(number);
    if (!key) return false;
    var records = (state.checkins || []).filter(function (record) {
      return (record.numbers || []).map(normalizeNo).indexOf(key) >= 0;
    });
    if (!records.length) return false;
    var owners = (state.bookings || []).filter(function (booking) {
      return numbersOf(booking).indexOf(key) >= 0;
    });
    if (!owners.length) return true;
    return records.some(function (record) {
      return owners.some(function (booking) {
        return record.bookingId === booking.id || namesMatch(record.name, booking.name);
      });
    });
  }

  function checkinStatusFrom(state, numbers) {
    var list = (Array.isArray(numbers) ? numbers : String(numbers || "").split(/[、,]/)).map(normalizeNo).filter(Boolean);
    if (!list.length) return "unknown";
    function identified(no) {
      if (checkinCovers(state, no)) return true;
      if (state.csv && state.csv.byNo && state.csv.byNo[no]) return true;
      return (state.bookings || []).some(function (booking) { return numbersOf(booking).indexOf(no) >= 0; });
    }
    if (list.every(function (no) { return checkinCovers(state, no); })) return "done";
    if (list.every(identified)) return "open";
    return "unknown";
  }

  function daysBetween(from, to) {
    var a = parseJst(from + "T00:00:00").getTime();
    var b = parseJst(to + "T00:00:00").getTime();
    return Math.round((b - a) / 86400000);
  }

  function csvSamples() {
    function row(no, out, back, extra) {
      return Object.assign({ no: no, out: out, back: back, status: "貸渡予定", type: "本予約", email: no.toLowerCase() + "@example.com", vehicle: "沖縄 500 あ 0000" }, extra || {});
    }
    var common = [
      row("CSV-MATCH", "2026-12-17", "2026-12-19", { email: "match@example.com", vehicle: "沖縄 500 あ 1001" }),
      row("CSV-DATE", "2026-12-18", "2026-12-20", { email: "date@example.com", vehicle: "沖縄 500 あ 1002" }),
      row("CSV-CANCEL", "2026-12-17", "2026-12-19", { status: "キャンセル", vehicle: "沖縄 500 あ 1003" }),
      row("CSV-INSPECT", "2026-12-17", "2026-12-19", { type: "点検", vehicle: "沖縄 500 あ 1004" }),
      row("CSV-DELETE", "2026-12-17", "2026-12-19", { status: "削除", vehicle: "沖縄 500 あ 1005" }),
      row("CSV-D4", "2026-12-18", "2026-12-20", { email: "d4@example.com" }),
      row("CSV-D3", "2026-12-17", "2026-12-19", { email: "d3@example.com" }),
      row("CSV-D2", "2026-12-16", "2026-12-18", { email: "d2@example.com" }),
      row("CSV-D1", "2026-12-15", "2026-12-17", { email: "d1@example.com" }),
      row("CSV-D0", "2026-12-14", "2026-12-16", { email: "d0@example.com" }),
      row("CSV-PAST", "2026-12-13", "2026-12-15", { email: "past@example.com" }),
      row("CSV-COMP", "2026-12-16", "2026-12-18", { email: "comp@example.com" }),
      row("CSV-BADMAIL", "2026-12-16", "2026-12-18", { email: "not-an-email" })
    ];
    return {
      first: { id: "first", label: "初日", importedOn: "2026-12-14", from: "2026-12-13", to: "2026-12-20", rows: common },
      same: { id: "same", label: "同日の再取込", importedOn: "2026-12-14", from: "2026-12-13", to: "2026-12-20", rows: common },
      next: { id: "next", label: "翌日", importedOn: "2026-12-15", from: "2026-12-13", to: "2026-12-20", rows: common.concat([row("CSV-GONE", "2026-12-17", "2026-12-19", { email: "gone@example.com", vehicle: "沖縄 500 あ 1006" })]) },
      bad: { id: "bad", label: "不正データ", error: "columns" },
      stale: { id: "stale", label: "古い情報", importedOn: "2026-12-01", from: "2026-12-01", to: "2026-12-10", rows: common }
    };
  }

  function validCsvRow(row) {
    if (!row || !row.no) return false;
    if (row.type && row.type !== "本予約") return false;
    if (row.status === "キャンセル" || row.status === "削除") return false;
    return true;
  }

  function pushPreviewMail(state, spec) {
    var fail = !!spec.fail || !!state.failNextMail;
    if (state.failNextMail) state.failNextMail = false;
    var record = {
      id: uid("mail"),
      bookingId: spec.bookingId || "",
      kind: spec.kind,
      side: "",
      role: "customer",
      to: spec.to,
      subject: spec.subject,
      body: spec.body,
      status: fail ? "failed" : "sent",
      createdAt: isoNow(),
      resendOf: ""
    };
    state.emails.unshift(record);
    return record;
  }

  function csvImport(spec) {
    var state = load();
    spec = spec || {};
    if (spec.sample) {
      var sample = csvSamples()[spec.sample];
      if (!sample) return { ok: false, reason: "missing" };
      spec = Object.assign({}, sample, { failMail: spec.failMail });
    }
    if (spec.error) {
      auditOp(state, { action: "csv.import", ok: false, summary: "取込は失敗です。既存データは変えていません。", reason: spec.error });
      save(state);
      return { ok: false, reason: spec.error, held: true };
    }
    var previous = (state.csv.imports || [])[0];
    if (previous && spec.importedOn < previous.importedOn) {
      auditOp(state, { action: "csv.import", ok: false, summary: "古い情報では上書きしていません。", reason: "stale" });
      save(state);
      return { ok: false, reason: "stale", held: true };
    }
    var priorKeys = Object.keys(state.csv.notices);
    var sameDay = previous && previous.importedOn === spec.importedOn;
    var rows = spec.rows || [];
    var valid = rows.filter(validCsvRow);
    var excluded = rows.filter(function (row) { return !validCsvRow(row); });
    var byNo = {};
    valid.forEach(function (row) { byNo[normalizeNo(row.no)] = row; });
    var results = [];
    var notices = [];
    state.bookings.forEach(function (booking) {
      numbersOf(booking).forEach(function (no) {
        var row = byNo[no];
        var outside = booking.outDate < spec.from || booking.outDate > spec.to || booking.inDate < spec.from || booking.inDate > spec.to;
        if (!row) {
          var excludedHit = excluded.some(function(x){return normalizeNo(x.no) === no;});
          var status = excludedHit ? "rentalCancelled" : outside ? "rangeShort" : state.csv.byNo[no] && state.csv.byNo[no].status === "staff" ? "staff" : (previous && !sameDay && state.csv.byNo[no] && state.csv.byNo[no].status === "rematch" ? "staff" : "rematch");
          state.csv.byNo[no] = { status: status, no: no, bookingId: booking.id };
          results.push({ no: no, result: status, bookingId: booking.id });
          return;
        }
        var matched = row.out === booking.outDate && row.back === booking.inDate;
        if (matched) {
          state.csv.byNo[no] = { status: "matched", no: no, bookingId: booking.id, vehicle: row.vehicle || "" };
          results.push({ no: no, result: "matched", bookingId: booking.id, vehicle: row.vehicle || "" });
          return;
        }
        var noticeKey = no + "|" + row.out + "|" + row.back;
        state.csv.byNo[no] = { status: "dateMismatch", no: no, bookingId: booking.id, vehicle: row.vehicle || "" };
        if (!state.csv.notices[noticeKey]) {
          var mail = pushPreviewMail(state, {
            fail: spec.failMail,
            bookingId: booking.id,
            kind: "dateMismatch",
            to: booking.email,
            subject: "【オアシスレンタカー】登録内容のご確認",
            body: booking.name + " 様\n\n登録内容に相違があるため、ご確認ください。\n予約確認：" + "#/r/" + booking.token + "\nこのメールでは送迎を取り消していません。締切後の再予約は店舗へご相談ください。\nSample@example.jp"
          });
          state.csv.notices[noticeKey] = { at: isoNow(), status: mail.status, kind: "dateMismatch" };
        }
        results.push({ no: no, result: "dateMismatch", bookingId: booking.id });
      });
    });
    valid.forEach(function (row) {
      var no = normalizeNo(row.no);
      var gap = daysBetween(spec.importedOn, row.out);
      var covered = checkinCovers(state, no);
      var cancelled = state.bookings.some(function (booking) {
        return numbersOf(booking).indexOf(no) >= 0 && booking.legs.pickup.status === "cancelled" && booking.legs.return.status === "cancelled";
      });
      var noticeKey = "checkin|" + no + "|" + row.out;
      var outcome = "skip";
      if (covered || cancelled || state.csv.notices[noticeKey]) outcome = "excluded";
      else if (!validEmail(row.email)) outcome = "staff";
      else if (gap === 0) outcome = "sameDay";
      else if (gap < 0 || gap > 3) outcome = "outOfRange";
      else {
        var mail = pushPreviewMail(state, {
          fail: spec.failMail,
          kind: "checkinNotice",
          to: row.email,
          subject: "【オアシスレンタカー】オンラインチェックインのご案内",
          body: "オンラインチェックイン・送迎予約はこちら\n#/checkin\nこの案内は仮文面です。実メールは送っていません。"
        });
        state.csv.notices[noticeKey] = { at: isoNow(), status: mail.status, kind: "checkinNotice" };
        outcome = mail.status === "failed" ? "failed" : "sent";
      }
      notices.push({ no: no, out: row.out, gap: gap, outcome: outcome });
      if (!results.some(function (item) { return item.no === no; })) {
        state.csv.byNo[no] = state.csv.byNo[no] || { status: "noShuttle", no: no, vehicle: row.vehicle || "", out: row.out, back: row.back };
        if (!state.csv.byNo[no].out) {
          state.csv.byNo[no].out = row.out;
          state.csv.byNo[no].back = row.back;
        }
        results.push({ no: no, result: state.csv.byNo[no].status, vehicle: row.vehicle || "" });
      }
    });
    excluded.forEach(function (row) {
      if (results.some(function(r){return r.no===normalizeNo(row.no);})) return;
      results.push({ no: row.no, result: "excluded", type: row.type || "", status: row.status || "" });
    });
    state.csv.imports.unshift({
      id: uid("csv"),
      report: {results:results, notices:notices, mail:Object.keys(state.csv.notices).filter(function(k){return priorKeys.indexOf(k)<0;}).map(function(k){return state.csv.notices[k];})},
      at: isoNow(),
      importedOn: spec.importedOn,
      from: spec.from,
      to: spec.to,
      sample: spec.id || "",
      rows: rows.length,
      label: spec.label || ""
    });
    auditOp(state, { action: "csv.import", ok: true, summary: "架空CSVを取り込みました。実ファイルではありません。", after: { importedOn: spec.importedOn, rows: rows.length } });
    save(state);
    return { ok: true, results: results, notices: notices, excluded: excluded.length, sameDay: sameDay, importedOn: spec.importedOn, from: spec.from, to: spec.to };
  }

  function daySheet(date) {
    var state = load();
    var sheet = {
      schedule: dayBookings(date, false),
      pickup: { none: [], later: [], cancelled: [], absent: [] },
      return: { none: [], later: [], cancelled: [], absent: [] },
      rangeShort: false,
      csvMissing: false
    };
    var latestImport = (state.csv.imports || [])[0];
    sheet.csvMissing = !latestImport;
    var seen = { pickup: {}, return: {} };
    state.bookings.forEach(function (booking) {
      ["pickup", "return"].forEach(function (side) {
        var leg = booking.legs[side];
        var rentalDate = side === "pickup" ? booking.outDate : booking.inDate;
        if (rentalDate !== date) return;
        var numbers = numbersOf(booking).join("、");
        var vehicle = "";
        if (latestImport) numbersOf(booking).some(function (no) {
          var hit = state.csv.byNo[no];
          if (hit && hit.vehicle) vehicle = hit.vehicle;
          return !!vehicle;
        });
        var item = { booking: booking, numbers: numbers, vehicle: vehicle, time: leg.time || "" };
        if (leg.status === "not_needed") sheet[side].none.push(item);
        else if (leg.status === "later") sheet[side].later.push(item);
        else if (leg.status === "cancelled") sheet[side].cancelled.push(item);
        numbersOf(booking).forEach(function (no) { seen[side][no] = true; });
      });
    });
    if (latestImport && (date < latestImport.from || date > latestImport.to)) sheet.rangeShort = true;
    if (latestImport) Object.keys(state.csv.byNo || {}).forEach(function (no) {
      var hit = state.csv.byNo[no];
      if (!hit || hit.status !== "noShuttle") return;
      if (hit.out === date && !seen.pickup[no]) sheet.pickup.absent.push({ numbers: no, vehicle: hit.vehicle || "", time: "" });
      if (hit.back === date && !seen.return[no]) sheet.return.absent.push({ numbers: no, vehicle: hit.vehicle || "", time: "" });
    });
    return sheet;
  }

  function purgeAudit() {
    var state = load();
    var limit = calendarYearBefore(nowDate()).getTime();
    var beforeCount = (state.auditLog || []).length;
    state.auditLog = (state.auditLog || []).filter(function (row) {
      return new Date(row.at).getTime() >= limit;
    });
    var removed = beforeCount - state.auditLog.length;
    auditOp(state, { action: "audit.purge", ok: true, summary: "保存期間の管理処理を実行しました。", actor: { type: "system", id: "", name: "システム" }, before: { count: beforeCount }, after: { removed: removed, kept: state.auditLog.length } });
    save(state);
    return { ok: true, removed: removed, kept: state.auditLog.length, manual: true };
  }

  function searchAudit(query) {
    query = query || {};
    var from = query.from ? new Date(query.from + "T00:00:00+09:00").getTime() : null;
    var to = query.to ? new Date(query.to + "T23:59:59.999+09:00").getTime() : null;
    var rep = String(query.repNo || "").trim().toUpperCase();
    return load().auditLog.filter(function (row) {
      var at = new Date(row.at).getTime();
      if (from != null && at < from) return false;
      if (to != null && at > to) return false;
      if (query.action && row.action !== query.action) return false;
      if (query.bookingId && row.bookingId !== query.bookingId) return false;
      if (query.actor === "customer" && row.actorType !== "customer") return false;
      if (query.actor === "system" && row.actorType !== "system") return false;
      if (query.actor === "unknown" && (row.actorType || row.actorId)) return false;
      if (query.actor && query.actor !== "customer" && query.actor !== "system" && query.actor !== "unknown" && query.actor !== "all" && row.actorId !== query.actor) return false;
      if (rep && String(row.repNo || "").toUpperCase().indexOf(rep) < 0) return false;
      return true;
    }).slice().reverse();
  }

  global.OasisStore = {
    TIMES: TIMES,
    SHOP_EMAIL: SHOP_EMAIL,
    CONSENT_VERSION: CONSENT_VERSION,
    load: load,
    save: save,
    reset: reset,
    nowDate: nowDate,
    todayYmd: todayYmd,
    addDays: addDays,
    addCalendarMonths: addCalendarMonths,
    maxBookableDate: maxBookableDate,
    earliestBookableDate: earliestBookableDate,
    receptionStart: receptionStart,
    deadlineDate: deadlineDate,
    windowState: windowState,
    carsForPax: carsForPax,
    paxLimitError: paxLimitError,
    receptionCount: receptionCount,
    shuttleAfterFlight: shuttleAfterFlight,
    cancelSides: cancelSides,
    canCancelSide: canCancelSide,
    consentDoc: currentConsentDoc,
    jstParts: jstParts,
    formatJst: formatJst,
    formatJstDisplay: formatJstDisplay,
    publicPageUrl: publicPageUrl,
    resolveConsentView: resolveConsentView,
    consentTarget: consentTarget,
    pdfShuttleLines: pdfShuttleLines,
    pdfStackHeight: pdfStackHeight,
    layoutPages: layoutPages,
    waitOrders: waitOrders,
    setDemoNow: setDemoNow,
    setDemoDelays: setDemoDelays,
    startDemoClock: startDemoClock,
    clockRunning: clockRunning,
    openReceipt: openReceipt,
    finalizeNew: finalizeNew,
    finalizeSide: function (token, side, input, receiptId) { return writeSide(token, side, input, receiptId); },
    fingerprintNew: fingerprintNew,
    fingerprintSide: fingerprintSide,
    receiveLog: function () { return (load().receiveLog || []).slice(); },
    demoDelays: function () { return normalizeDelays(load().demoDelays); },
    features: { waitlist: true, alphard: true, scheduledJobs: false, csvFileImport: false, productionAuth: false, auditRetentionJob: false },
    setActor: setActor,
    loginStaff: loginStaff,
    logoutStaff: logoutStaff,
    resetStaffPassword: resetStaffPassword,
    inviteStaff: inviteStaff,
    resendInvite: resendInvite,
    activateStaff: activateStaff,
    suspendStaff: suspendStaff,
    setStaffRole: setStaffRole,
    purgeAudit: purgeAudit,
    searchAudit: searchAudit,
    staffList: function () { return (load().staff || []).map(publicStaff); },
    staffById: function (id) {
      var staff = (load().staff || []).find(function (item) { return item.id === id; });
      return staff ? publicStaff(staff) : null;
    },
    auditById: function (id) { return (load().auditLog || []).find(function (item) { return item.id === id; }) || null; },
    runTaxiSweep: runTaxiSweep,
    runPromotion: runPromotion,
    assignAlphard: assignAlphard,
    cancelDetail: cancelDetail,
    resizeGroup: resizeGroup,
    saveCheckin: saveCheckin,
    checkins: function () { return (load().checkins || []).slice(); },
    csvSamples: csvSamples,
    csvImport: csvImport,
    daySheet: daySheet,
    pdfDemoDate: function () { return load().pdfDemoDate || "2026-12-28"; },
    pdfDemoSimAt: function () { return load().pdfDemoSimAt || ""; },
    checkinStatus: checkinStatus,
    setIntervalPlan: setIntervalPlan,
    autoLog: function () { return (load().autoLog || []).slice(); },
    intervals: function () { return (load().intervals || []).slice(); },
    setAllowLateCancel: setAllowLateCancel,
    setFailNext: setFailNext,
    slotInfo: function (date, time, except) { return slotInfo(load(), date, time, except); },
    daySlots: function (date) {
      var state = load();
      return timesForDate(state, date).map(function (time) { return slotInfo(state, date, time); });
    },
    timesFor: function (date) { return timesForDate(load(), date); },
    buildTimes: buildTimes,
    dayBookings: dayBookings,
    validateNew: validateNew,
    commitNew: commitNew,
    commitSide: commitSide,
    cancelSide: cancelSide,
    staffUpdate: staffUpdate,
    setStaffMemo: setStaffMemo,
    setCapacity: setCapacity,
    resend: resend,
    sendLatest: sendLatest,
    mailMatchesBooking: mailMatchesBooking,
    searchBookings: function (query) {
      var raw = String(query || "").trim();
      var q = raw.toUpperCase();
      var name = raw.toLowerCase();
      if (!q) return [];
      return load().bookings.filter(function (booking) {
        if (String(booking.name || "").toLowerCase().indexOf(name) >= 0) return true;
        return numbersOf(booking).some(function (no) { return String(no).toUpperCase().indexOf(q) >= 0; });
      });
    },
    fillRemaining: fillRemaining,
    findByToken: function (token) { return findByToken(load(), token); },
    findById: function (id) { return load().bookings.find(function (item) { return item.id === id; }) || null; },
    emailsFor: function (bookingId) {
      return load().emails.filter(function (item) { return item.bookingId === bookingId; });
    },
    allEmails: function () { return load().emails.slice(); },
    totalBookedVehicles: function () { return totalBookedVehicles(load()); },
    csvImage: csvImage,
    csvReload: csvReload,
    normalizeNo: normalizeNo
  };
})(typeof globalThis !== "undefined" ? globalThis : window);

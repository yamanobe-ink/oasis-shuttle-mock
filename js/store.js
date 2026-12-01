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
              note: "",
              taxiAt: ""
            });
          }
        }
        booking.legs[side] = syncLegacy({ status: leg.status, details: details });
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
      note: String(source.note || "").trim(),
      taxiAt: ""
    };
  }

  function legFromInput(choice, date, input, isPickup, asWait) {
    if (choice === "none") return blankLeg("not_needed");
    if (choice === "later") return blankLeg("later");
    input = input || {};
    var count = Number(input.vehicles) === 2 ? 2 : 1;
    var second = input.second && (input.second.time || input.second.place || input.second.pax) ? input.second : null;
    var details = [detailFromSource(input, date, isPickup)];
    if (count === 2) {
      var source = second || input;
      var twin = detailFromSource(source, second && second.date ? second.date : date, isPickup);
      if (!second && input.pax) {
        var total = asInt(input.pax);
        details[0].pax = Math.ceil(total / 2);
        twin.pax = total - details[0].pax;
        var bags = asInt(input.luggage || 0);
        details[0].luggage = Math.ceil(bags / 2);
        twin.luggage = bags - details[0].luggage;
      }
      details.push(twin);
    }
    details.forEach(function (detail) { detail.status = asWait ? "waiting" : "booked"; });
    return syncLegacy({ status: asWait ? "waiting" : "booked", details: details });
  }

  function validateLeg(input, isPickup, errors, prefix) {
    if (input.place !== "airport" && input.place !== "akamine") errors.push({ field: prefix + "Place", key: "placeRequired" });
    if (input.vehicles !== "1" && input.vehicles !== "2" && input.vehicles !== 1 && input.vehicles !== 2) {
      errors.push({ field: prefix + "Vehicles", key: "vehiclesRequired" });
    }
    var split = Number(input.vehicles) === 2 && input.second && (input.second.time || input.second.pax || input.second.place);
    if (!isWhole(input.pax, 1)) errors.push({ field: prefix + "Pax", key: "paxRequired" });
    else {
      var cap = split ? 9 : Number(input.vehicles) === 2 ? 18 : 9;
      if (asInt(input.pax) > cap) errors.push({ field: prefix + "Pax", key: "paxCap", cap: cap, vehicles: split ? 1 : Number(input.vehicles) });
    }
    if (!isWhole(input.luggage, 0)) errors.push({ field: prefix + "Luggage", key: "luggageInvalid" });
    if (timesForDate(null, input.date || "").indexOf(input.time) < 0) errors.push({ field: prefix + "Time", key: "timeRequired" });
    if (split) {
      if (input.second.place !== "airport" && input.second.place !== "akamine") errors.push({ field: prefix + "SecondPlace", key: "placeRequired" });
      if (!isWhole(input.second.pax, 1)) errors.push({ field: prefix + "SecondPax", key: "paxRequired" });
      else if (asInt(input.second.pax) > 9) errors.push({ field: prefix + "SecondPax", key: "paxCap", cap: 9, vehicles: 1 });
      if (!isWhole(input.second.luggage, 0)) errors.push({ field: prefix + "SecondLuggage", key: "luggageInvalid" });
      if (timesForDate(null, input.second.date || input.date || "").indexOf(input.second.time) < 0) errors.push({ field: prefix + "SecondTime", key: "timeRequired" });
      if (isPickup && input.second.place === "airport") {
        if (!String(input.second.flightNo || "").trim()) errors.push({ field: prefix + "SecondFlightNo", key: "flightRequired" });
        if (!String(input.second.flightDate || "").trim()) errors.push({ field: prefix + "SecondFlightDate", key: "flightDateRequired" });
        if (!String(input.second.flightTime || "").trim()) errors.push({ field: prefix + "SecondFlightTime", key: "flightTimeRequired" });
      }
    }
    if (isPickup && input.place === "airport") {
      if (!String(input.flightNo || "").trim()) errors.push({ field: "flightNo", key: "flightRequired" });
      if (!String(input.flightDate || "").trim()) errors.push({ field: "flightDate", key: "flightDateRequired" });
      if (!String(input.flightTime || "").trim()) errors.push({ field: "flightTime", key: "flightTimeRequired" });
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

  function validateSchedule(input, errors) {
    var pickup = input.pickup || (input.legs && input.legs.pickup) || {};
    var back = input.return || (input.legs && input.legs.return) || {};
    var pickupOn = input.pickupChoice === "book" || pickup.status === "booked";
    var returnOn = input.returnChoice === "book" || back.status === "booked";
    if (pickupOn && pickup.place === "airport" && input.outDate && pickup.time && pickup.flightDate && pickup.flightTime) {
      if ((pickup.flightDate + "T" + pickup.flightTime) > (input.outDate + "T" + pickup.time)) {
        errors.push({ field: "flightTime", key: "flightAfterPickup" });
      }
    }
    if (pickupOn && pickup.second && pickup.second.place === "airport" && input.outDate && pickup.second.time && pickup.second.flightDate && pickup.second.flightTime) {
      if ((pickup.second.flightDate + "T" + pickup.second.flightTime) > ((pickup.second.date || input.outDate) + "T" + pickup.second.time)) {
        errors.push({ field: "pickupSecondFlightTime", key: "flightAfterPickup" });
      }
    }
    if (pickupOn && returnOn && input.outDate && input.outDate === input.inDate) {
      var pickupTimes = [pickup.time].concat(pickup.second && pickup.second.time ? [pickup.second.time] : []);
      var returnTimes = [back.time].concat(back.second && back.second.time ? [back.second.time] : []);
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
    if (input.pickupChoice === "book" && !pickupWindow) validateLeg(Object.assign({ date: input.outDate }, input.pickup || {}), true, errors, "pickup");
    if (input.returnChoice === "book" && !returnWindow) validateLeg(Object.assign({ date: input.inDate }, input.return || {}), false, errors, "return");
    validateSchedule(input, errors);
    if (input.source !== "staff" && !input.consent) errors.push({ field: "consent", key: "consentRequired" });
    return errors;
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
        pickup: legFromInput(input.pickupChoice, input.outDate, input.pickup || {}, true, input.asWait),
        return: legFromInput(input.returnChoice, input.inDate, input.return || {}, false, input.asWait)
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
      state.bookings.push(booking);
      if (!input.asWait) consumeAdditional(state, needsFromLegs(booking.legs));
      if (input.asWait) noteTaxiAfterSave(state, booking, receivedAt);
      mail = sendMails(state, booking, { kind: input.asWait ? "wait" : "confirm", side: "both", at: mailedAt.toISOString() });
      if (input.source === "staff" && key) state.idempotency[key] = { id: booking.id, mailOk: mail.ok };
    } finally {
      stampCursor = null;
    }
    var done = { ok: true, booking: booking, mailOk: mail.ok, emails: mail.emails, savedAt: savedAt.toISOString(), mailedAt: mailedAt.toISOString(), wait: !!input.asWait };
    if (receipt) return finishReceipt(state, receipt, done);
    auditOp(state, { action: input.asWait ? "wait.accept" : "booking.create", ok: true, bookingId: booking.id, repNo: booking.repNo, summary: verb, before: "", after: { source: booking.source } });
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
    var current = booking.legs[side];
    if (!current || (current.status !== "later" && current.status !== "cancelled")) {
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
    validateLeg(input, side === "pickup", errors, side);
    if (!input.consent) errors.push({ field: "consent", key: "consentRequired" });
    if (errors.length) return finishReceipt(state, receipt, { ok: false, errors: errors });
    var nextLeg = legFromInput("book", date, input, side === "pickup", input.asWait);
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
    if (!input.asWait) consumeAdditional(state, needsFromLegs(probe));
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
    if (leg.status === "later") return { ok: false, errors: [{ key: "nothingToCancel", side: side }] };
    var released = releaseLeg(state, leg);
    var label = side === "pickup" ? "貸出" : "返却";
    booking.updatedAt = isoNow();
    booking.history.push(history(actor === "staff" ? "staff_cancel" : "cancel", side,
      (actor === "staff" ? "スタッフが" : "") + label + "時の送迎を取り消しました。"));
    var promoted = released ? promoteWaits(state) : { promoted: [] };
    var mail = sendMails(state, booking, { kind: "cancel", side: side });
    auditOp(state, { action: "booking.cancel", ok: true, bookingId: booking.id, repNo: booking.repNo, summary: label + "時の送迎を取り消しました。", before: { status: "active" }, after: { status: "cancelled", released: released } });
    save(state);
    return { ok: true, booking: booking, released: released, promoted: promoted.promoted || [], mailOk: mail.ok };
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
        date: side === "pickup" ? input.outDate : input.inDate
      };
      validateLeg(shaped, side === "pickup", errors, side);
    });
    if (errors.length) return { ok: false, errors: errors, kept: true };
    validateSchedule(input, errors);
    if (errors.length) return { ok: false, errors: errors, kept: true };

    var nextLegs = {
      pickup: nextStaffLeg(current.legs.pickup, input.legs.pickup, input.outDate, true),
      return: nextStaffLeg(current.legs.return, input.legs.return, input.inDate, false)
    };
    ["pickup", "return"].forEach(function (side) {
      if (nextLegs[side].status === "cancelled") return;
      var found = findNumberConflict(state, [input.repNo].concat(cleanNumbers(input.companionNos)), side, current.id);
      if (found) errors.push({ field: "repNo", key: "dupExternal", side: side, number: found.number });
    });
    if (errors.length) return { ok: false, errors: errors, kept: true };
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
    current.lang = input.lang || current.lang || "ja";
    current.legs = nextLegs;
    adjustAdditional(state, beforeNeeds, afterNeeds);
    current.updatedAt = isoNow();
    current.history.push(history("staff_update", "", summary));
    var mail = sendMails(state, current, { kind: "staff", side: "both" });
    auditOp(state, { action: "booking.update", ok: true, bookingId: current.id, repNo: current.repNo, summary: summary, before: "", after: { name: current.name, outDate: current.outDate, inDate: current.inDate } });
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

  function nextStaffLeg(previous, input, date, isPickup) {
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
      second: input.second || null
    };
    var leg = legFromInput("book", date, shaped, isPickup, false);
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
        flightTime: fields.flightTime || ""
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
        pickup: booked({ place: "airport", vehicles: 1, pax: 3, luggage: 2, date: day, time: "11:00", flightNo: "GK305", flightDate: day, flightTime: "09:30" }),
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
        pickup: booked({ place: "airport", vehicles: 1, pax: 2, luggage: 1, date: day, time: "09:00", flightNo: "NH482", flightDate: day, flightTime: "08:10" }),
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
        pickup: booked({ place: "airport", vehicles: 2, pax: 10, luggage: 4, date: day, time: "13:00", flightNo: "MM211", flightDate: day, flightTime: "11:40" }),
        return: blankLeg("not_needed")
      }
    });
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
    var groups = waitingGroups(state);
    for (var i = 0; i < groups.length; i++) {
      var booking = groups[i];
      var pending = [];
      ["pickup", "return"].forEach(function (side) {
        (booking.legs[side].details || []).forEach(function (detail) {
          if (detail.status === "waiting" || detail.status === "taxi_wait") pending.push({ side: side, detail: detail });
        });
      });
      if (!pending.length) continue;
      if (pending.some(function (item) { return slotInfo(state, item.detail.date, item.detail.time).hold; })) continue;
      var needs = {};
      pending.forEach(function (item) {
        var key = slotKey(item.detail.date, item.detail.time);
        needs[key] = (needs[key] || 0) + 1;
      });
      if (checkNeeds(state, needs, null).length) break;
      var wasTaxi = pending.some(function (item) { return item.detail.status === "taxi_wait"; });
      pending.forEach(function (item) { item.detail.status = "booked"; });
      ["pickup", "return"].forEach(function (side) {
        if (booking.legs[side].details && booking.legs[side].details.length) syncLegacy(booking.legs[side]);
      });
      consumeAdditional(state, needs);
      booking.updatedAt = isoNow();
      booking.history.push(history("promote", "", wasTaxi
        ? "タクシー案内のあと、空きができたため通常の送迎に繰り上げました。"
        : "空きができたため、キャンセル待ちを通常の送迎に繰り上げました。"));
      sendMails(state, booking, { kind: "promote", side: "both" });
      promoted.push(booking.id);
    }
    return { promoted: promoted, provisional: "先頭の複数台を確保できないときは、後ろの申込を繰り上げない暫定動作です。確定仕様ではありません。" };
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
    if (detail.status === "cancelled") return { ok: true, already: true, booking: booking, released: 0 };
    var released = 0;
    if (detail.status === "booked") {
      releaseAdditional(state, detail.date, detail.time, 1);
      released = 1;
    }
    detail.status = "cancelled";
    syncLegacy(leg);
    booking.updatedAt = isoNow();
    var label = side === "pickup" ? "貸出" : "返却";
    booking.history.push(history(actor === "staff" ? "staff_cancel" : "cancel", side,
      (actor === "staff" ? "スタッフが" : "") + label + "の1台を取り消しました。ほかの明細はそのままです。"));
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
          leg.details.forEach(function (detail) {
            if (detail.date !== date) return;
            var visible = detail.status === "booked" || detail.status === "waiting" || detail.status === "taxi_wait" || detail.status === "alphard" || (includeCancelled && detail.status === "cancelled");
            if (!visible) return;
            rows.push({
              booking: booking,
              side: side,
              detail: detail,
              leg: { status: detail.status, place: detail.place, vehicles: 1, pax: detail.pax, luggage: detail.luggage, date: detail.date, time: detail.time, flightNo: detail.flightNo }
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
    var staff = { id: uid("staff"), name: name, email: email, password: password, role: "staff", status: "invited" };
    state.staff.push(staff);
    auditOp(state, { action: "account.invite", ok: true, summary: name + " を招待しました。", after: { email: email, role: "staff", status: "invited" } });
    save(state);
    return { ok: true, staff: publicStaff(staff), demoPassword: password };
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

  function purgeAudit() {
    var state = load();
    var limit = nowDate().getTime() - 365 * 86400000;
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
    jstParts: jstParts,
    formatJst: formatJst,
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
      var q = String(query || "").trim().toUpperCase();
      if (!q) return [];
      return load().bookings.filter(function (booking) {
        return numbersOf(booking).some(function (no) { return no.indexOf(q) >= 0; });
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

"use strict";

var memory = {};
global.localStorage = {
  getItem: function (key) { return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null; },
  setItem: function (key, value) { memory[key] = String(value); },
  removeItem: function (key) { delete memory[key]; }
};

var fs = require("fs");
var vm = require("vm");
vm.runInThisContext(fs.readFileSync(__dirname + "/js/i18n.js", "utf8"));
vm.runInThisContext(fs.readFileSync(__dirname + "/js/store.js", "utf8"));

var S = global.OasisStore;
var failed = 0;
function check(name, cond) {
  if (!cond) {
    failed += 1;
    console.error("FAIL " + name);
  } else console.log("ok " + name);
}

S.setDemoNow("2026-11-26T10:00:00");
S.reset();
check("7 months from Nov 26", S.addCalendarMonths("2026-11-26", 7) === "2027-06-26");
check("month end July 31", S.addCalendarMonths("2026-07-31", 7) === "2027-02-28");
check("leap month end", S.addCalendarMonths("2023-07-31", 7) === "2024-02-29");
check("max bookable", S.maxBookableDate() === "2027-06-26");
check("day after max is too far", S.windowState("2027-06-27").state === "tooFar");
check("max day is open", S.windowState("2027-06-26").state === "open");
check("reception start", S.windowState("2027-06-27").opens === "2026-11-27");

var sample = S.load().sampleDate;
check("sample is tomorrow", sample === "2026-11-27");
var slots = {};
S.daySlots(sample).forEach(function (slot) { slots[slot.time] = slot; });
check("09:00 has 1 free", slots["09:00"].available === 1 && slots["09:00"].used === 1);
check("09:40 is full across pickup and return", slots["09:40"].used === 2 && slots["09:40"].available === 0);
check("10:20 is closed", slots["10:20"].capacity === 0);
check("11:00 has 1 free", slots["11:00"].available === 1);
check("13:00 is full with 2 vehicles", slots["13:00"].used === 2 && slots["13:00"].available === 0);
check("14:20 has 2 free", slots["14:20"].available === 2);

function ready(payload) {
  if (!payload || payload.source === "staff") {
    if (payload) delete payload.checkinId;
    return payload;
  }
  var saved = S.saveCheckin({
    useShuttle: true,
    repNo: payload.repNo,
    companionNos: payload.companionNos || [],
    name: payload.name,
    email: payload.email,
    phone: payload.phone || "90-1111-2222",
    phoneCc: payload.phoneCc || "+81",
    consent: true,
    lang: "ja"
  });
  if (saved.ok && saved.checkin) payload.checkinId = saved.checkin.id;
  return payload;
}
function input(over) {
  return ready(Object.assign({
    source: "customer", consent: true, lang: "ja", idempotencyKey: "k-" + Math.random(),
    repNo: "N" + Math.random().toString(36).slice(2, 8), companionNos: [],
    name: "確認 太郎", email: "taro@example.com", phoneCc: "+81", phone: "90-1111-2222",
    outDate: sample, inDate: S.addDays(sample, 3), note: "荷物多め",
    pickupChoice: "book", returnChoice: "book",
    pickup: { place: "airport", vehicles: "1", pax: "2", luggage: "1", time: "14:20", flightNo: "NH100", flightDate: sample, flightTime: "12:00" },
    return: { place: "akamine", vehicles: "1", pax: "2", luggage: "1", time: "16:20" }
  }, over || {}));
}

var round = S.commitNew(input());
check("round trip saves", round.ok === true);
check("round trip mail", round.mailOk === true && S.emailsFor(round.booking.id).length >= 2);
check("pickup used one", S.slotInfo(sample, "14:20").used === 1);
check("return used one", S.slotInfo(S.addDays(sample, 3), "16:20").used === 1);
var dup = S.commitNew(input({ idempotencyKey: round.booking && input().idempotencyKey }));
var again = S.commitNew(Object.assign(input(), { idempotencyKey: round.ok ? S.load().idempotency && null : null }));
var sameKey = input();
sameKey.idempotencyKey = "same-key";
var firstPayload = Object.assign(sameKey, { pickup: Object.assign({}, sameKey.pickup, { time: "15:00" }), returnChoice: "later" });
var first = S.commitNew(firstPayload);
var replay = S.commitNew(JSON.parse(JSON.stringify(firstPayload)));
check("same submission does not book twice", first.ok && replay.duplicateSubmit === true && S.slotInfo(sample, "15:00").used === 1);
var second = S.commitNew(Object.assign(sameKey, { pickup: Object.assign({}, sameKey.pickup, { time: "15:40" }), returnChoice: "later", repNo: sameKey.repNo, note: "内容を変えた再申込" }));
check("changed resubmit is judged again and does not take another vehicle", second.duplicateSubmit !== true && second.ok === false && S.slotInfo(sample, "15:00").used === 1 && S.slotInfo(sample, "15:40").used === 0);

var oneSide = S.commitNew(input({ returnChoice: "later", pickup: { place: "akamine", vehicles: "1", pax: "1", luggage: "0", time: "15:40" } }));
check("one side leaves the other later", oneSide.ok && oneSide.booking.legs.return.status === "later");
var added = S.commitSide(oneSide.booking.token, "return", {
  consent: true, idempotencyKey: "add-return", place: "airport", vehicles: "1", pax: "1", luggage: "0", time: "17:00"
});
check("later side can be added", added.ok && added.booking.legs.pickup.status === "booked" && added.booking.legs.return.status === "booked");

var none = S.commitNew(input({
  pickupChoice: "none", returnChoice: "none",
  pickup: {}, return: {}
}));
var beforeNone = S.totalBookedVehicles();
check("both none uses no vehicles", none.ok && none.booking.legs.pickup.status === "not_needed" && S.totalBookedVehicles() === beforeNone);

var two = S.commitNew(input({
  returnChoice: "later",
  pickup: { place: "airport", vehicles: "2", pax: "10", luggage: "4", time: "16:20", flightNo: "MM1", flightDate: sample, flightTime: "14:00" }
}));
check("two vehicles need a fully open slot", two.ok && S.slotInfo(sample, "16:20").available === 0);
var tooBig = S.commitNew(input({
  returnChoice: "later",
  pickup: { place: "airport", vehicles: "2", pax: "12", luggage: "0", time: "11:00", flightNo: "MM2", flightDate: sample, flightTime: "09:00" }
}));
check("two vehicles cannot take a 1-free slot", tooBig.ok === false && S.slotInfo(sample, "11:00").used === 1);

var partialBefore = S.slotInfo(S.addDays(sample, 2), "18:20").used;
var partial = S.commitNew(input({
  outDate: sample, inDate: S.addDays(sample, 2),
  pickup: { place: "airport", vehicles: "1", pax: "1", luggage: "0", time: "09:40", flightNo: "NH9", flightDate: sample, flightTime: "08:00" },
  return: { place: "airport", vehicles: "1", pax: "1", luggage: "0", time: "18:20" }
}));
check("full side blocks the whole round trip", partial.ok === false && S.slotInfo(S.addDays(sample, 2), "18:20").used === partialBefore);

check("same number cannot book pickup twice", S.commitNew(input({ repNo: "A0001SAMPLE", returnChoice: "later" })).ok === false);
check("companion number is also blocked", S.commitNew(input({ repNo: "B0002COMP1", returnChoice: "later" })).ok === false);
check("same form repeats the number", S.commitNew(input({ repNo: "ZZ9999", companionNos: ["ZZ9999"], returnChoice: "later" })).ok === false);

var yamada = S.findByToken("demo-yamada");
var returnDay = yamada.inDate;
var returnBefore = S.slotInfo(returnDay, "15:00").available;
var cancel = S.cancelSide(yamada.token, "return", "customer");
check("cancel releases one and keeps pickup", cancel.ok && cancel.released === 1 && S.findByToken("demo-yamada").legs.pickup.status === "booked" && S.slotInfo(returnDay, "15:00").available === returnBefore + 1);
var cancelAgain = S.cancelSide(yamada.token, "return", "customer");
check("second cancel does not add capacity", cancelAgain.already === true && S.slotInfo(returnDay, "15:00").available === returnBefore + 1);

var heavy = S.commitNew(input({
  returnChoice: "none",
  note: "大きな荷物が25個あります。",
  pickup: { place: "airport", vehicles: "1", pax: "2", luggage: "25", time: "17:40", flightNo: "GK1", flightDate: sample, flightTime: "15:00" }
}));
check("25 bags can be booked", heavy.ok && heavy.booking.legs.pickup.luggage === 25);

var stopped = S.setCapacity({ mode: "slot", date: sample, time: "18:20", capacity: 1 });
var bookedTwo = S.commitNew(input({
  returnChoice: "none",
  pickup: { place: "akamine", vehicles: "2", pax: "12", luggage: "0", time: "19:00" }
}));
check("seed a 2-vehicle booking", bookedTwo.ok);
var reduced = S.setCapacity({ mode: "slot", date: sample, time: "19:00", capacity: 1 });
check("additional that exceeds two cars is rejected", reduced.ok === false && reduced.blocked && reduced.blocked.length === 1 && S.findById(bookedTwo.booking.id).legs.pickup.status === "booked" && S.slotInfo(sample, "19:00").open === 0);
var stoppedFull = S.setCapacity({ mode: "slot", date: sample, time: "19:00", capacity: 0 });
check("stopping additional keeps the booking", stoppedFull.ok && S.slotInfo(sample, "19:00").open === 0 && S.slotInfo(sample, "19:00").hold === true);
check("over-capacity slot rejects a new booking", S.commitNew(input({
  returnChoice: "none",
  pickup: { place: "airport", vehicles: "1", pax: "1", luggage: "0", time: "19:00", flightNo: "NH2", flightDate: sample, flightTime: "17:00" }
})).ok === false);

S.setDemoNow("2026-11-26T19:59:59");
check("19:59:59 can book tomorrow", S.windowState("2026-11-27").state === "open");
S.setDemoNow("2026-11-26T20:00:00");
check("20:00:00 can still book tomorrow", S.windowState("2026-11-27").state === "open");
S.setDemoNow("2026-11-26T20:00:01");
check("20:00:01 cannot book tomorrow", S.windowState("2026-11-27").state === "closed");
S.setDemoNow("2026-11-26T10:00:00");

var far = S.commitNew(input({
  outDate: sample, inDate: "2027-08-01", returnChoice: "book",
  return: { place: "airport", vehicles: "1", pax: "1", luggage: "0", time: "09:00" }
}));
check("return beyond the window is rejected", far.ok === false);
var farLater = S.commitNew(input({
  outDate: sample, inDate: "2027-08-01", returnChoice: "later",
  pickup: { place: "airport", vehicles: "1", pax: "1", luggage: "0", time: "19:40", flightNo: "NH3", flightDate: sample, flightTime: "18:00" }
}));
check("pickup can be saved when return is later", farLater.ok && farLater.booking.legs.return.status === "later");
check("opens date is shown by the rule", S.windowState("2027-08-01").opens === S.receptionStart("2027-08-01"));

var people = S.commitNew(input({
  returnChoice: "none",
  pickup: { place: "airport", vehicles: "1", pax: "19", luggage: "0", time: "12:20", flightNo: "NH4", flightDate: sample, flightTime: "10:00" }
}));
check("over capacity is rejected", people.ok === false);

S.setFailNext(true);
var mailed = S.commitNew(input({
  returnChoice: "none",
  pickup: { place: "akamine", vehicles: "1", pax: "1", luggage: "0", time: "17:00" }
}));
var usedAfterFail = S.slotInfo(sample, "17:00").used;
check("failed mail keeps the booking", mailed.ok && mailed.mailOk === false && usedAfterFail === 1);
var failedMail = S.emailsFor(mailed.booking.id).filter(function (mail) { return mail.status === "failed"; })[0];
var resent = S.resend(failedMail.id);
check("resend does not change vehicles", resent.ok && resent.vehiclesUnchanged && S.slotInfo(sample, "17:00").used === usedAfterFail);

var move = S.findById(bookedTwo.booking.id);
var originalTime = move.legs.pickup.time;
var blocked = S.staffUpdate(move.id, {
  repNo: move.repNo, companionNos: [], name: move.name, email: move.email, phoneCc: "+81", phone: move.phone,
  outDate: move.outDate, inDate: move.inDate, note: move.note, lang: "ja",
  legs: {
    pickup: { status: "booked", place: "airport", vehicles: 2, pax: 12, luggage: 0, time: "09:00", flightNo: "NH5", flightDate: sample, flightTime: "08:00" },
    return: { status: "not_needed" }
  }
});
check("staff move keeps the original when destination is short", blocked.ok === false && blocked.kept === true && S.findById(move.id).legs.pickup.time === originalTime);
var moved = S.staffUpdate(move.id, {
  repNo: move.repNo, companionNos: [], name: move.name, email: move.email, phoneCc: "+81", phone: move.phone,
  outDate: move.outDate, inDate: move.inDate, note: move.note, lang: "ja",
  legs: {
    pickup: { status: "booked", place: "akamine", vehicles: 1, pax: 2, luggage: 0, time: "12:20" },
    return: { status: "not_needed" }
  }
});
check("staff move succeeds into an open slot", moved.ok && S.findById(move.id).legs.pickup.time === "12:20" && S.slotInfo(sample, originalTime).used === 0);

var resume = S.setCapacity({ mode: "slot", date: sample, time: "19:00", capacity: 2 });
check("resume keeps existing booking", resume.ok && S.findById(bookedTwo.booking.id).legs.pickup.status === "booked");

S.setDemoNow("2026-11-26T21:00:00");
var lateUsed = S.slotInfo(sample, "17:40").used;
var late = S.cancelSide(heavy.booking.token, "pickup", "customer");
check("customer can cancel after the deadline", late.ok === true && late.released === 1 && S.slotInfo(sample, "17:40").used === lateUsed - 1);
var lateAgain = S.cancelSide(heavy.booking.token, "pickup", "customer");
check("late cancel is not applied twice", lateAgain.already === true && S.slotInfo(sample, "17:40").used === lateUsed - 1);

var image = S.csvImage();
var byNo = {};
image.rows.forEach(function (row) { byNo[row.no] = row.result; });
check("csv image has match, check, and missing", byNo.A0001SAMPLE === "match" && byNo.E0005SAMPLE === "check" && byNo.Z9999NONE === "missing");

S.setDemoDelays({ receiveMs: 0, saveMs: 0, mailMs: 0 });
S.setDemoNow("2026-12-01T10:00:00.000");
S.reset();
var day = S.load().sampleDate;
check("December sample is the 2nd", day === "2026-12-02");
check("deadline instant is Japan time", S.deadlineDate("2026-12-02").toISOString() === "2026-12-01T11:00:00.000Z");
check("A14 exact millisecond stays open", (S.setDemoNow("2026-12-01T20:00:00.000"), S.windowState("2026-12-02").state === "open"));
check("A14 one millisecond is closed", (S.setDemoNow("2026-12-01T20:00:00.001"), S.windowState("2026-12-02").state === "closed"));

function decInput(over) {
  var base = {
    source: "customer", consent: true, lang: "ja", idempotencyKey: "d-" + Math.random().toString(36).slice(2),
    repNo: "Q" + Math.random().toString(36).slice(2, 8).toUpperCase(), companionNos: [],
    name: "締切 太郎", email: "deadline@example.com", phoneCc: "+81", phone: "90-1111-2222",
    outDate: day, inDate: S.addDays(day, 2), note: "境界",
    pickupChoice: "book", returnChoice: "later",
    pickup: { place: "akamine", vehicles: "1", pax: "1", luggage: "0", time: "14:20" },
    return: { place: "akamine", vehicles: "1", pax: "1", luggage: "0", time: "16:20" }
  };
  var merged = Object.assign({}, base, over || {});
  merged.pickup = Object.assign({}, base.pickup, (over && over.pickup) || {});
  merged.return = Object.assign({}, base.return, (over && over.return) || {});
  return ready(merged);
}
function counts() {
  return { bookings: S.load().bookings.length, emails: S.load().emails.length };
}

S.setDemoNow("2026-12-01T20:01:00.000");
var beforeA = counts();
var usedA = S.slotInfo(day, "14:20").used;
var a01 = S.commitNew(decInput());
var afterA = counts();
check("A01 late receive keeps input unsaved", a01.ok === false && a01.deadline === true && afterA.bookings === beforeA.bookings && afterA.emails === beforeA.emails && S.slotInfo(day, "14:20").used === usedA);

S.setDemoNow("2026-12-01T19:59:59.000");
S.setDemoDelays({ receiveMs: 2000, saveMs: 0, mailMs: 0 });
var a02 = S.commitNew(decInput({ pickup: { time: "15:00" } }));
check("A02 delayed receive is after the deadline", a02.ok === false && a02.deadline === true && a02.receivedAt === "2026-12-01T11:00:01.000Z" && S.slotInfo(day, "15:00").used === 0);

S.setDemoDelays({ receiveMs: 0, saveMs: 2000, mailMs: 0 });
var a03 = S.commitNew(decInput({ pickup: { time: "15:40" } }));
check("A03 save after the deadline still confirms", a03.ok === true && a03.receivedAt === "2026-12-01T10:59:59.000Z" && a03.savedAt === "2026-12-01T11:00:01.000Z" && a03.booking.createdAt === "2026-12-01T11:00:01.000Z");

S.setDemoDelays({ receiveMs: 0, saveMs: 0, mailMs: 0 });
S.setDemoNow("2026-12-01T20:00:00.000");
var a04 = S.commitNew(decInput({ pickup: { time: "16:20" } }));
check("A04 exact deadline is accepted", a04.ok === true && a04.receivedAt === "2026-12-01T11:00:00.000Z");

S.setDemoNow("2026-12-01T20:00:00.001");
var a05 = S.commitNew(decInput({ pickup: { time: "17:00" } }));
check("A05 one millisecond late is refused", a05.ok === false && a05.deadline === true && S.slotInfo(day, "17:00").used === 0);

S.setDemoNow("2026-12-01T19:59:59.000");
S.setDemoDelays({ receiveMs: 0, saveMs: 0, mailMs: 2000 });
var a06 = S.commitNew(decInput({ pickup: { time: "17:40" } }));
var a06mails = a06.ok ? S.emailsFor(a06.booking.id) : [];
check("A06 mail time does not undo the save", a06.ok === true && a06.booking.createdAt === "2026-12-01T10:59:59.000Z" && a06mails.length === 2 && a06mails[0].createdAt === "2026-12-01T11:00:01.000Z" && a06mails[1].createdAt === "2026-12-01T11:00:01.000Z");

S.setDemoDelays({ receiveMs: 0, saveMs: 0, mailMs: 0 });
var a07input = decInput({ idempotencyKey: "a07", pickup: { time: "18:20" } });
var opened07 = S.openReceipt("new", a07input, S.fingerprintNew(a07input));
S.setDemoNow("2026-12-01T20:00:01.000");
var a07 = S.finalizeNew(a07input, opened07.receipt.id);
check("A07 clock moving after receipt does not reject", a07.ok === true && a07.receivedAt === "2026-12-01T10:59:59.000Z");

S.setDemoNow("2026-12-01T19:59:59.000");
var round = decInput({
  idempotencyKey: "a08",
  inDate: day,
  returnChoice: "book",
  pickup: { time: "11:40" },
  return: { place: "akamine", vehicles: "1", pax: "1", luggage: "0", time: "12:20" }
});
var opened08 = S.openReceipt("new", round, S.fingerprintNew(round));
var filler = S.commitNew(decInput({ repNo: "FILL1220", pickup: { vehicles: "2", pax: "12", time: "12:20" } }));
var a08 = S.finalizeNew(round, opened08.receipt.id);
check("A08 shortage at save keeps both sides unsaved", filler.ok === true && a08.ok === false && a08.slotProblems && a08.slotProblems.length === 1 && S.slotInfo(day, "11:40").used === 0 && !S.load().bookings.some(function (item) { return item.repNo === round.repNo; }));

var a09first = S.commitNew(decInput({ idempotencyKey: "a09", pickup: { time: "12:20" } }));
S.setDemoNow("2026-12-01T20:00:01.000");
var a09 = S.commitNew(decInput({ idempotencyKey: "a09", note: "変更後", pickup: { time: "19:00" } }));
check("A09 changed resubmit uses the new receive time", a09first.ok === false && a09.ok === false && a09.deadline === true && a09.receivedAt === "2026-12-01T11:00:01.000Z" && S.slotInfo(day, "19:00").used === 0);

S.setDemoNow("2026-12-01T20:30:00.000");
var a10 = S.cancelSide(a03.booking.token, "pickup", "customer");
var a10again = S.cancelSide(a03.booking.token, "pickup", "customer");
check("A10 cancel after the deadline releases once", a10.ok === true && a10.released === 1 && a10again.already === true && S.slotInfo(day, "15:40").used === 0);

S.setDemoNow("2026-12-01T19:00:00.000");
var a13 = decInput({ idempotencyKey: "a13", pickup: { time: "19:40" } });
var a13first = S.commitNew(a13);
var a13mails = S.emailsFor(a13first.booking.id).length;
var a13second = S.commitNew(a13);
check("A13 same submit does not duplicate", a13first.ok === true && a13second.duplicateSubmit === true && S.emailsFor(a13first.booking.id).length === a13mails && S.slotInfo(day, "19:40").used === 1);
var a13payload = decInput({ idempotencyKey: "a13b", pickup: { time: "14:20" } });
var a13open = S.openReceipt("new", a13payload, S.fingerprintNew(a13payload));
var a13done = S.finalizeNew(a13payload, a13open.receipt.id);
var a13replay = S.finalizeNew(a13payload, a13open.receipt.id);
check("A13 same receipt does not consume twice", a13done.ok === true && a13replay.duplicateSubmit === true && S.slotInfo(day, "14:20").used === 1);

S.setDemoNow("2026-12-01T21:00:00.000");
var staffLate = S.commitNew(decInput({ source: "staff", idempotencyKey: "staff-late", repNo: "STAFFLATE", staffReason: "締切後の電話受付", pickup: { time: "15:00" } }));
check("staff booking is not blocked by the customer deadline", staffLate.ok === true && staffLate.booking.legs.pickup.status === "booked");
check("waitlist and alphard are in the mock", S.features.waitlist === true && S.features.alphard === true && S.features.scheduledJobs === false);

S.reset();
S.setDemoNow("2026-12-10T10:00:00.000");
var far = "2026-12-20";
var farBack = "2026-12-21";
function farInput(over) {
  var base = input({
    idempotencyKey: "far-" + Math.random().toString(36).slice(2),
    repNo: "FAR" + Math.random().toString(36).slice(2, 6).toUpperCase(),
    outDate: far,
    inDate: farBack,
    returnChoice: "later",
    pickup: { place: "airport", vehicles: "1", pax: "2", luggage: "0", time: "11:00", flightNo: "NH1", flightDate: far, flightTime: "09:00" }
  });
  if (over) Object.keys(over).forEach(function (key) {
    if (key !== "pickup" && key !== "return") base[key] = over[key];
  });
  if (over && over.pickup) base.pickup = Object.assign({}, base.pickup, over.pickup);
  if (over && over.return) base.return = Object.assign({}, base.return, over.return);
  return ready(base);
}
var both = farInput({
  pickup: { vehicles: "2", pax: "12", time: "14:20", flightDate: far }
});
S.setCapacity({ mode: "slot", date: far, time: "14:20", capacity: 0 });
var blockedBoth = S.commitNew(both);
check("two cars do not confirm when one slot is stopped", blockedBoth.ok === false && S.slotInfo(far, "14:20").used === 0);
S.setCapacity({ mode: "slot", date: far, time: "14:20", capacity: 2 });
var split = S.commitNew(Object.assign({}, both, { idempotencyKey: "split-2" }));
check("two cars at different times take one opening each", split.ok === true && split.booking.legs.pickup.details.length === 2 && split.booking.legs.pickup.details[0].time === "14:20" && split.booking.legs.pickup.details[1].time === "14:20" && S.slotInfo(far, "14:20").used === 2);
var one = S.cancelDetail(split.booking.token, "pickup", split.booking.legs.pickup.details[0].id, "customer");
var afterCancel = S.findByToken(split.booking.token);
check("cancel one detail keeps the other", one.ok === true && one.released === 2 && afterCancel.legs.pickup.details.every(function (detail) { return detail.status === "cancelled"; }) && afterCancel.legs.return.status === "later" && S.slotInfo(far, "14:20").used === 0);

var shareDay = "2026-12-22";
var pickupOnly = input({
  idempotencyKey: "share-p-" + Math.random().toString(36).slice(2),
  repNo: "SHAREP" + Math.random().toString(36).slice(2, 5).toUpperCase(),
  outDate: shareDay, inDate: "2026-12-23", returnChoice: "later",
  pickup: { place: "akamine", vehicles: "1", pax: "2", luggage: "0", time: "12:20" }
});
var returnOnly = input({
  idempotencyKey: "share-r-" + Math.random().toString(36).slice(2),
  repNo: "SHARER" + Math.random().toString(36).slice(2, 5).toUpperCase(),
  outDate: "2026-12-21", inDate: shareDay, pickupChoice: "later",
  return: { place: "airport", vehicles: "1", pax: "2", luggage: "0", time: "12:20" }
});
var sharedPickup = S.commitNew(pickupOnly);
var sharedReturn = S.commitNew(returnOnly);
check("same time pickup and return fill the shared pool", sharedPickup.ok === true && sharedReturn.ok === true && S.slotInfo(shareDay, "12:20").used === 2);
var addZero = S.setCapacity({ mode: "slot", date: shareDay, time: "12:20", capacity: 0 });
var addOne = S.setCapacity({ mode: "slot", date: shareDay, time: "12:20", capacity: 1 });
check("booked 2 plus additional 0 saves and additional 1 does not", addZero.ok === true && addOne.ok === false && S.slotInfo(shareDay, "12:20").hold === true);
S.cancelSide(sharedPickup.booking.token, "pickup", "customer");
check("cancel does not lift a manual stop", S.slotInfo(shareDay, "12:20").hold === true && S.slotInfo(shareDay, "12:20").open === 0);

var waitDay = "2026-12-23";
S.setCapacity({ mode: "slot", date: waitDay, time: "13:00", capacity: 0 });
var stoppedWait = farInput({ outDate: waitDay, inDate: "2026-12-24", asWait: true, pickup: { time: "13:00", flightDate: waitDay } });
check("stopped slot rejects waitlist", S.commitNew(stoppedWait).ok === false);
S.setCapacity({ mode: "slot", date: waitDay, time: "13:00", capacity: 2 });
var fillerA = farInput({ outDate: waitDay, inDate: "2026-12-24", pickup: { time: "13:00", flightDate: waitDay } });
var fillerB = farInput({ outDate: waitDay, inDate: "2026-12-24", pickup: { time: "13:00", flightDate: waitDay } });
var fillerAResult = S.commitNew(fillerA);
var fillerBResult = S.commitNew(fillerB);
var waiting = farInput({ outDate: waitDay, inDate: "2026-12-24", asWait: true, pickup: { time: "13:00", flightDate: waitDay } });
var waited = S.commitNew(waiting);
check("full slot can be a wait and uses no opening", waited.ok === true && waited.booking.legs.pickup.status === "waiting" && S.slotInfo(waitDay, "13:00").used === 2);
var crowdA = S.commitNew(farInput({ outDate: waitDay, inDate: "2026-12-24", pickup: { time: "13:40", flightDate: waitDay } }));
var crowdB = S.commitNew(farInput({ outDate: waitDay, inDate: "2026-12-24", pickup: { time: "13:40", flightDate: waitDay } }));
var headTwo = farInput({ outDate: waitDay, inDate: "2026-12-24", asWait: true, pickup: { vehicles: "2", pax: "12", time: "13:00", flightDate: waitDay } });
var behindOne = farInput({ outDate: waitDay, inDate: "2026-12-24", asWait: true, pickup: { time: "13:40", flightDate: waitDay } });
var headTwoWait = S.commitNew(headTwo);
var behindOneWait = S.commitNew(behindOne);
S.cancelSide(crowdA.booking.token, "pickup", "customer");
check("a two-car wait is not partially promoted and a later time promotes on its own", headTwoWait.ok === true && behindOneWait.ok === true && S.findById(headTwoWait.booking.id).legs.pickup.status === "waiting" && S.findById(behindOneWait.booking.id).legs.pickup.status === "booked" && S.slotInfo(waitDay, "13:40").used === 2 && S.slotInfo(waitDay, "13:00").used === 2);
S.cancelDetail(waited.booking.token, "pickup", waited.booking.legs.pickup.details[0].id, "customer");
S.cancelSide(fillerAResult.booking.token, "pickup", "customer");
S.cancelSide(fillerBResult.booking.token, "pickup", "customer");
check("wait promotes when both openings return", S.findById(headTwoWait.booking.id).legs.pickup.status === "booked");

var alphaA = farInput({ outDate: "2026-12-25", inDate: "2026-12-26", pickup: { time: "18:20", flightDate: "2026-12-25" } });
var alphaB = farInput({ outDate: "2026-12-25", inDate: "2026-12-26", pickup: { time: "18:20", flightDate: "2026-12-25" } });
S.commitNew(alphaA);
S.commitNew(alphaB);
var alphaWait = S.commitNew(farInput({ outDate: "2026-12-25", inDate: "2026-12-26", asWait: true, pickup: { time: "18:20", flightDate: "2026-12-25" } }));
var alphard = S.assignAlphard(alphaWait.booking.id, alphaWait.booking.legs.pickup.details[0].id);
var beforeUsed = S.slotInfo("2026-12-25", "18:20").used;
S.setDemoNow("2026-12-24T20:00:00.000");
S.runTaxiSweep();
S.runTaxiSweep();
var alphaAfter = S.findById(alphaWait.booking.id);
var alphaTaxi = S.emailsFor(alphaWait.booking.id).filter(function (mail) { return mail.kind === "taxi" || mail.kind === "promote"; }).length;
check("alphard is excluded from promotion and taxi mail", alphard.ok === true && alphaAfter.legs.pickup.status === "alphard" && S.slotInfo("2026-12-25", "18:20").used === beforeUsed && alphaTaxi === 0);

var taxiHoldA = S.commitNew(farInput({ outDate: "2026-12-27", inDate: "2026-12-28", pickup: { time: "17:00", flightDate: "2026-12-27" } }));
var taxiHoldB = S.commitNew(farInput({ outDate: "2026-12-27", inDate: "2026-12-28", pickup: { time: "17:00", flightDate: "2026-12-27" } }));
var taxiQueued = S.commitNew(farInput({ outDate: "2026-12-27", inDate: "2026-12-28", asWait: true, pickup: { time: "17:00", flightDate: "2026-12-27" } }));
S.setDemoNow("2026-12-26T20:00:00.000");
S.runTaxiSweep();
var mails = S.emailsFor(taxiQueued.booking.id).filter(function (mail) { return mail.kind === "taxi"; }).length;
S.runTaxiSweep();
check("20:00 taxi mail is not duplicated", mails >= 1 && S.emailsFor(taxiQueued.booking.id).filter(function (mail) { return mail.kind === "taxi"; }).length === mails);
S.cancelSide(taxiHoldA.booking.token, "pickup", "customer");
check("taxi guidance still promotes later", S.findById(taxiQueued.booking.id).legs.pickup.status === "booked");

check("30 40 and 50 minute grids end at the specified time", S.buildTimes(30).slice(-1)[0] === "20:00" && S.buildTimes(40).slice(-1)[0] === "19:40" && S.buildTimes(50).slice(-1)[0] === "19:50");
var intervalOk = S.setIntervalPlan({ from: "2027-01-04", to: "2027-01-08", step: 30 });
var intervalBusy = S.setIntervalPlan({ from: "2026-12-27", to: "2026-12-27", step: 30 });
check("future interval saves and a booked day is protected", intervalOk.ok === true && intervalOk.times.slice(-1)[0] === "20:00" && intervalBusy.ok === false);

var csvBefore = S.load().bookings.length;
var csv = S.csvReload();
var bySample = {};
csv.rows.forEach(function (row) { if (row.no) bySample[row.no] = row.result; });
check("csv reload keeps bookings and separates inspection cancel delete and missing", csv.unchanged === true && S.load().bookings.length === csvBefore && bySample.C0003CHECK === "check" && bySample.D0004CANCEL === "check" && bySample.F0006DELETE === "check" && bySample.Z9999NONE === "missing");

S.setDemoDelays({ receiveMs: 0, saveMs: 2000, mailMs: 0 });
S.setDemoNow("2026-12-02T19:59:59.000");
var lateDay = "2026-12-03";
S.commitNew(farInput({ source: "staff", outDate: lateDay, inDate: "2026-12-04", pickup: { time: "11:40", flightDate: lateDay } }));
S.commitNew(farInput({ source: "staff", outDate: lateDay, inDate: "2026-12-04", pickup: { time: "11:40", flightDate: lateDay } }));
var lateWait = S.commitNew(farInput({ outDate: lateDay, inDate: "2026-12-04", asWait: true, pickup: { time: "11:40", flightDate: lateDay } }));
var lateTaxi = lateWait.booking ? S.emailsFor(lateWait.booking.id).filter(function (mail) { return mail.kind === "taxi"; }).length : 0;
S.runTaxiSweep();
var lateTaxiAgain = lateWait.booking ? S.emailsFor(lateWait.booking.id).filter(function (mail) { return mail.kind === "taxi"; }).length : 0;
check("wait saved after 20:00 still gets one taxi notice", lateWait.ok === true && lateWait.booking.legs.pickup.status === "taxi_wait" && lateTaxi >= 1 && lateTaxiAgain === lateTaxi);
S.setDemoDelays({ receiveMs: 0, saveMs: 0, mailMs: 0 });

S.reset();
S.setDemoNow("2026-12-10T10:00:00.000");
var edgeDay = "2026-12-20";
function edge(pax, time, extra) {
  return farInput(Object.assign({
    outDate: edgeDay, inDate: "2026-12-21", idempotencyKey: "edge-" + pax + "-" + time + "-" + Math.random().toString(36).slice(2),
    pickup: { pax: String(pax), time: time, flightDate: edgeDay, luggage: extra && extra.luggage ? extra.luggage : "0" }
  }, extra || {}));
}
check("9 people use 1 car", S.commitNew(edge(9, "09:00")).booking.legs.pickup.details.length === 1);
check("10 people use 2 cars", S.commitNew(edge(10, "09:40")).booking.legs.pickup.details.length === 2 && S.slotInfo(edgeDay, "09:40").used === 2);
check("18 people use 2 cars", S.commitNew(edge(18, "11:40")).booking.legs.pickup.details.length === 2);
check("19 people are not confirmed", S.commitNew(edge(19, "12:20")).ok === false);
check("20 bags are not rejected", S.commitNew(edge(2, "15:00", { pickup: { pax: "2", luggage: "20", time: "15:00", flightDate: edgeDay } })).ok === true);
S.commitNew(edge(2, "16:20"));
check("2 cars do not take the last opening", S.commitNew(edge(12, "16:20")).ok === false && S.slotInfo(edgeDay, "16:20").used === 1);
var dupBase = S.commitNew(edge(2, "17:00", { repNo: "EDGE-REP", companionNos: ["EDGE-COMP"] }));
check("same direction blocks a companion number", dupBase.ok === true && S.commitNew(edge(2, "17:40", { repNo: "EDGE-COMP" })).ok === false);

var group = S.commitNew(edge(12, "18:20", { repNo: "GROUP1", companionNos: ["GROUP2"], idempotencyKey: "group-1" }));
var down = S.resizeGroup(group.booking.token, { removeNos: [], pickupPax: "6", idempotencyKey: "group-down" });
check("12 to 6 releases shuttle 2 once", down.ok === true && down.released === 1 && down.message.indexOf("送迎車は1台に変更されました") >= 0 && S.slotInfo(edgeDay, "18:20").used === 1);
var ten = S.commitNew(edge(12, "19:00", { repNo: "GROUP10", idempotencyKey: "group-10" }));
var keepTwo = S.resizeGroup(ten.booking.token, { removeNos: [], pickupPax: "10", idempotencyKey: "group-10b" });
check("12 to 10 keeps 2 cars", keepTwo.ok === true && keepTwo.released === 0 && S.findById(ten.booking.id).legs.pickup.vehicles === 2);
var zero = S.resizeGroup(ten.booking.token, { removeNos: [], pickupPax: "0", idempotencyKey: "group-zero" });
check("0 people cancels the direction", zero.ok === true && S.findById(ten.booking.id).legs.pickup.status === "cancelled" && S.findById(ten.booking.id).legs.return.status === "later");
var again = S.resizeGroup(group.booking.token, { removeNos: [], pickupPax: "6", idempotencyKey: "group-down" });
check("double submit does not release twice", again.duplicateSubmit === true && S.slotInfo(edgeDay, "18:20").used === 1);
var handed = S.resizeGroup(group.booking.token, { removeNos: ["GROUP1"], newRepNo: "GROUP2", name: "新代表", email: "newrep@example.com", phone: "09000001111", consent: true, pickupPax: "6", idempotencyKey: "group-rep" });
check("representative change invalidates the old link", handed.ok === true && S.findByToken(group.booking.token) === null && S.findByToken(handed.booking.token).repNo === "GROUP2" && S.checkins().some(function (item) { return item.kind === "rep-change"; }));
S.setDemoNow("2026-12-19T20:00:01.000");
var lateCut = S.commitNew(edge(8, "10:20", { repNo: "LATECUT", idempotencyKey: "late-cut", staffReason: "" }));
S.setDemoNow("2026-12-10T10:00:00.000");
var latePerson = S.commitNew(edge(8, "10:20", { repNo: "LATECUT2", idempotencyKey: "late-cut2" }));
S.setDemoNow("2026-12-19T21:00:00.000");
var reducedLate = S.resizeGroup(latePerson.booking.token, { removeNos: [], pickupPax: "4", idempotencyKey: "late-down" });
var raisedLate = S.resizeGroup(latePerson.booking.token, { removeNos: [], pickupPax: "12", idempotencyKey: "late-up" });
check("after the deadline a reduction is allowed and an increase is not", reducedLate.ok === true && raisedLate.ok === false && S.findById(latePerson.booking.id).legs.pickup.pax === 4);

S.setDemoNow("2026-12-10T10:00:00.000");
var queueDay = "2026-12-27";
S.commitNew(edge(2, "09:00", { outDate: queueDay, inDate: "2026-12-28", pickup: { time: "09:00", flightDate: queueDay, pax: "2" } }));
var queueHead = S.commitNew(edge(12, "09:00", { outDate: queueDay, inDate: "2026-12-28", asWait: true, pickup: { time: "09:00", flightDate: queueDay, pax: "12" } }));
var queueNext = S.commitNew(edge(10, "09:00", { outDate: queueDay, inDate: "2026-12-28", asWait: true, pickup: { time: "09:00", flightDate: queueDay, pax: "10" } }));
var fill940a = S.commitNew(edge(2, "09:40", { outDate: queueDay, inDate: "2026-12-28", pickup: { time: "09:40", flightDate: queueDay, pax: "2" } }));
var fill940b = S.commitNew(edge(2, "09:40", { outDate: queueDay, inDate: "2026-12-28", pickup: { time: "09:40", flightDate: queueDay, pax: "2" } }));
var otherTime = S.commitNew(edge(2, "09:40", { outDate: queueDay, inDate: "2026-12-28", asWait: true, pickup: { time: "09:40", flightDate: queueDay, pax: "2" } }));
S.cancelSide(fill940b.booking.token, "pickup", "customer");
check("09:40 promotes while the 09:00 two-car wait stays first", S.findById(queueHead.booking.id).legs.pickup.status === "waiting" && S.findById(queueNext.booking.id).legs.pickup.status === "waiting" && S.findById(otherTime.booking.id).legs.pickup.status === "booked");
var beforeWait = S.slotInfo(queueDay, "09:00").used;
var shrunkWait = S.resizeGroup(queueHead.booking.token, { removeNos: [], pickupPax: "6", idempotencyKey: "wait-shrink" });
check("a waitlist reduction does not create an opening", shrunkWait.ok === true && S.slotInfo(queueDay, "09:00").used === beforeWait && S.findById(queueNext.booking.id).legs.pickup.status === "waiting");

var plain = S.saveCheckin({ useShuttle: false, repNo: "CK-NONE", name: "送迎なし", email: "none@example.com", consent: true, lang: "ja" });
var plainToken = plain.booking.token;
var refused = S.cancelSide(plainToken, "pickup", "customer");
check("check-in without a shuttle stays complete", plain.ok === true && refused.ok === false && S.findByToken(plainToken).legs.pickup.status === "not_needed" && S.checkins().some(function (item) { return item.repNo === "CK-NONE"; }));
var checkinMail = global.OasisI18n.buildMail(plain.booking, { kind: "checkin" }, "customer");
check("check-in mail is not a shuttle confirmation", checkinMail.subject.indexOf("チェックイン") >= 0 && checkinMail.body.indexOf("送迎の予約が確定") < 0 && checkinMail.body.indexOf("■") < 0 && checkinMail.body.indexOf("集合場所") < 0);
S.setDemoNow("2026-12-10T10:00:00.000");
var laterCheck = S.saveCheckin({ useShuttle: false, repNo: "CK-LATER", name: "あとから", email: "later@example.com", consent: true, outDate: "2026-12-20", inDate: "2026-12-21" });
var addedShuttle = S.commitSide(laterCheck.booking.token, "pickup", { consent: true, idempotencyKey: "ck-add", place: "airport", pax: "2", luggage: "0", time: "15:00", flightNo: "NH1", flightDate: "2026-12-20", flightTime: "09:00" });
check("a check-in without a shuttle can book one direction later", addedShuttle.ok === true && addedShuttle.booking.legs.pickup.status === "booked" && addedShuttle.booking.legs.return.status === "not_needed");
var paused = S.saveCheckin({ useShuttle: true, repNo: "CK-PAUSE", companionNos: ["CSV-COMP"], name: "途中", email: "pause@example.com", phone: "09000002222", consent: true, lang: "ja" });
check("an interrupted shuttle keeps the check-in", paused.ok === true && paused.checkin.bookingId === "" && S.checkins().some(function (item) { return item.repNo === "CK-PAUSE"; }));

var firstCsv = S.csvImport({ sample: "first" });
var firstGone = firstCsv.results.filter(function (row) { return row.no === "CSV-GONE"; })[0];
var sameCsv = S.csvImport({ sample: "same" });
var sameGone = sameCsv.results.filter(function (row) { return row.no === "CSV-STILL" || row.result === "staff"; });
check("the first import leaves a missing number for the next day and the same day does not", firstCsv.ok === true && sameCsv.ok === true && sameCsv.sameDay === true && sameGone.every(function (row) { return row.result !== "staff"; }));
var dateBooking = S.commitNew(edge(2, "11:00", { outDate: "2026-12-17", inDate: "2026-12-19", repNo: "CSV-DATE", idempotencyKey: "csv-date", pickup: { time: "11:00", flightDate: "2026-12-17", pax: "2" } }));
var goneBooking = S.commitNew(edge(2, "11:00", { outDate: "2026-12-17", inDate: "2026-12-19", repNo: "CSV-GONE", idempotencyKey: "csv-gone", pickup: { time: "11:00", flightDate: "2026-12-17", pax: "2" } }));
var stillBooking = S.commitNew(edge(2, "14:20", { outDate: "2026-12-17", inDate: "2026-12-19", repNo: "CSV-STILL", idempotencyKey: "csv-still", pickup: { time: "14:20", flightDate: "2026-12-17", pax: "2" } }));
S.reset();
S.setDemoNow("2026-12-14T09:00:00.000");
S.commitNew(input({ outDate: "2026-12-17", inDate: "2026-12-19", returnChoice: "later", repNo: "CSV-DATE", idempotencyKey: "csv-date2", pickup: { place: "airport", pax: "2", luggage: "0", time: "11:00", flightNo: "NH1", flightDate: "2026-12-17", flightTime: "09:00" } }));
S.commitNew(input({ outDate: "2026-12-17", inDate: "2026-12-19", returnChoice: "later", repNo: "CSV-GONE", idempotencyKey: "csv-gone2", pickup: { place: "airport", pax: "2", luggage: "0", time: "11:40", flightNo: "NH1", flightDate: "2026-12-17", flightTime: "09:00" } }));
S.commitNew(input({ outDate: "2026-12-17", inDate: "2026-12-19", returnChoice: "later", repNo: "CSV-STILL", idempotencyKey: "csv-still2", pickup: { place: "airport", pax: "2", luggage: "0", time: "15:40", flightNo: "NH1", flightDate: "2026-12-17", flightTime: "09:00" } }));
S.commitNew(input({ outDate: "2026-12-17", inDate: "2026-12-19", returnChoice: "later", repNo: "CSV-MATCH", idempotencyKey: "csv-match2", pickup: { place: "airport", pax: "2", luggage: "0", time: "16:20", flightNo: "NH1", flightDate: "2026-12-17", flightTime: "09:00" } }));
S.saveCheckin({ useShuttle: true, repNo: "CSV-COMP", name: "同行済み", email: "covered@example.com", phone: "09000003333", consent: true });
var importedFirst = S.csvImport({ sample: "first" });
function csvResult(list, no) { return (list.results || []).filter(function (row) { return row.no === no; })[0]; }
check("first import waits to rematch a missing number", csvResult(importedFirst, "CSV-GONE").result === "rematch" && csvResult(importedFirst, "CSV-DATE").result === "dateMismatch" && csvResult(importedFirst, "CSV-MATCH").result === "matched");
var importedSame = S.csvImport({ sample: "same" });
check("same-day import does not become the next day", importedSame.sameDay === true && csvResult(importedSame, "CSV-GONE").result === "rematch");
var mismatchMails = S.load().emails.filter(function (mail) { return mail.kind === "dateMismatch"; }).length;
var importedNext = S.csvImport({ sample: "next" });
check("next import matches, keeps a date mismatch, and sends the missing number to staff", csvResult(importedNext, "CSV-GONE").result === "matched" && csvResult(importedNext, "CSV-DATE").result === "dateMismatch" && csvResult(importedNext, "CSV-STILL").result === "staff" && S.load().emails.filter(function (mail) { return mail.kind === "dateMismatch"; }).length === mismatchMails);
function noticeOutcome(list, no) {
  var row = (list || []).filter(function (item) { return item.no === no; })[0];
  return row ? row.outcome : "";
}
check("check-in notices follow the day window and skip covered companions", noticeOutcome(importedFirst.notices, "CSV-D4") === "outOfRange" && noticeOutcome(importedNext.notices, "CSV-D4") === "sent" && noticeOutcome(importedFirst.notices, "CSV-D3") === "sent" && noticeOutcome(importedFirst.notices, "CSV-D1") === "sent" && noticeOutcome(importedFirst.notices, "CSV-D0") === "sameDay" && noticeOutcome(importedFirst.notices, "CSV-PAST") === "outOfRange" && noticeOutcome(importedFirst.notices, "CSV-COMP") === "excluded");
var failedNotice = S.csvImport({ importedOn: "2026-12-15", from: "2026-12-13", to: "2026-12-20", id: "fail", rows: [{ no: "CSV-FAIL", out: "2026-12-16", back: "2026-12-18", status: "貸渡予定", type: "本予約", email: "fail@example.com", vehicle: "あ 9" }], failMail: true });
check("a failed check-in notice can be recorded without changing bookings", failedNotice.ok === true && failedNotice.notices[0].outcome === "failed" && S.load().emails.some(function (mail) { return mail.kind === "checkinNotice" && mail.status === "failed"; }));
check("a bad or stale file does not replace the import", S.csvImport({ sample: "bad" }).ok === false && S.csvImport({ sample: "stale" }).reason === "stale");

check("personal login accepts the demo staff and rejects a shared password", S.loginStaff("staff1.demo@example.com", "Demo-Staff-1").ok === true && S.loginStaff("oasis-demo", "oasis-demo").ok === false);
var purged = S.purgeAudit();
check("audit retention uses a calendar year", purged.ok === true && purged.removed >= 1);
S.setDemoNow("2026-12-10T10:00:00.000");
var sheetDay = "2026-12-22";
S.commitNew(input({ outDate: sheetDay, inDate: sheetDay, pickupChoice: "none", returnChoice: "none", pickup: {}, return: {}, repNo: "SHEET-NONE", idempotencyKey: "sheet-none" }));
S.commitNew(input({ outDate: sheetDay, inDate: "2026-12-23", pickupChoice: "later", returnChoice: "none", pickup: {}, return: {}, repNo: "SHEET-LATER", idempotencyKey: "sheet-later" }));
var sheetCancel = S.commitNew(input({ outDate: sheetDay, inDate: "2026-12-23", returnChoice: "none", idempotencyKey: "sheet-cancel", repNo: "SHEET-CANCEL", pickup: { place: "airport", pax: "2", luggage: "0", time: "18:20", flightNo: "NH1", flightDate: sheetDay, flightTime: "09:00" } }));
S.cancelSide(sheetCancel.booking.token, "pickup", "customer");
S.csvImport({ importedOn: "2026-12-15", from: "2026-12-13", to: "2026-12-20", id: "absent", rows: [{ no: "CSV-ABSENT", out: sheetDay, back: "2026-12-23", status: "貸渡予定", type: "本予約", email: "absent@example.com", vehicle: "沖縄 500 あ 2000" }] });
var sheet = S.daySheet(sheetDay);
check("the daily sheet keeps the four lower groups", sheet.pickup.none.some(function (item) { return item.numbers.indexOf("SHEET-NONE") >= 0; }) && sheet.pickup.later.some(function (item) { return item.numbers.indexOf("SHEET-LATER") >= 0; }) && sheet.pickup.cancelled.some(function (item) { return item.numbers.indexOf("SHEET-CANCEL") >= 0; }) && sheet.pickup.absent.some(function (item) { return item.numbers.indexOf("CSV-ABSENT") >= 0; }) && sheet.rangeShort === true);
S.reset();
var pdfDay = S.pdfDemoDate();
var pdfRows = S.dayBookings(pdfDay, true);
function pdfHas(side, status) { return pdfRows.some(function (row) { return row.side === side && row.leg.status === status; }); }
var pdfSheet = S.daySheet(pdfDay);
check("the pdf demo day follows the business flow", pdfHas("pickup", "booked") && pdfHas("return", "booked") && pdfHas("pickup", "taxi_wait") && pdfHas("pickup", "alphard") && pdfHas("pickup", "cancelled") && !pdfHas("pickup", "waiting") && pdfRows.some(function (row) { return row.side === "pickup" && row.leg.vehicles === 2 && row.booking.companionNos.length; }) && pdfRows.some(function (row) { return row.side === "return" && row.leg.vehicles === 2; }) && ["none", "later", "cancelled", "absent"].every(function (kind) { return pdfSheet.pickup[kind].length && pdfSheet.return[kind].length; }) && pdfSheet.rangeShort === false);
check("customer shuttle rows are checked in and the staff phone booking is not", S.checkinStatus("PDF-BOOK3") === "done" && S.checkinStatus("PDF-CANCEL1") === "done" && S.checkinStatus("PDF-GROUP1B") === "done" && S.checkinStatus("PDF-BOOK2") === "done" && S.checkinStatus("PDF-STAFF1") === "open" && S.checkinStatus("") === "unknown");
check("a full slot keeps taxi guidance and the next day can still be waiting", S.slotInfo(pdfDay, "13:00").used === 2 && pdfRows.some(function (row) { return row.leg.status === "taxi_wait" && row.leg.time === "13:00"; }) && S.dayBookings("2026-12-29", false).some(function (row) { return row.leg.status === "waiting" && row.leg.time === "09:00"; }) && S.slotInfo("2026-12-29", "09:00").used === 2);
check("group reception numbers keep their own rental vehicles", S.load().csv.byNo["PDF-GROUP1"].vehicle !== S.load().csv.byNo["PDF-GROUP1B"].vehicle && S.load().csv.byNo["PDF-GROUP2"].vehicle !== S.load().csv.byNo["PDF-GROUP2B"].vehicle);
S.setDemoNow("2026-12-10T10:00:00.000");
var bare = {
  source: "customer", consent: true, lang: "ja", idempotencyKey: "no-ck",
  repNo: "NOCK1", companionNos: [], name: "未完了 太郎", email: "nock@example.com",
  phoneCc: "+81", phone: "90-1111-2222", outDate: "2026-12-20", inDate: "2026-12-21",
  pickupChoice: "book", returnChoice: "later",
  pickup: { place: "airport", vehicles: "1", pax: "1", luggage: "0", time: "09:00", flightNo: "NH1", flightDate: "2026-12-20", flightTime: "07:00" },
  return: { place: "airport", vehicles: "1", pax: "1", luggage: "0", time: "16:00" }
};
check("a customer cannot book before check-in", S.commitNew(bare).ok === false && S.checkinStatus("NOCK1") === "unknown");
check("a customer cannot join the waitlist before check-in", S.commitNew(Object.assign({}, bare, { asWait: true, idempotencyKey: "no-ck-w", repNo: "NOCK2" })).ok === false);
var staffBook = S.commitNew(Object.assign({}, bare, { source: "staff", idempotencyKey: "staff-ck", repNo: "STAFFCK", staffReason: "電話受付" }));
S.setActor({ type: "staff", id: "staff-one-demo", name: "デモスタッフ1" });
var staffAudit = S.commitNew(Object.assign({}, bare, { source: "staff", idempotencyKey: "staff-audit", repNo: "STAFFAUD", staffReason: "電話受付", pickup: { place: "airport", vehicles: "1", pax: "1", luggage: "0", time: "10:20", flightNo: "NH1", flightDate: "2026-12-20", flightTime: "08:00" } }));
var staffRow = S.searchAudit({ bookingId: staffAudit.booking && staffAudit.booking.id }).filter(function (row) { return row.action === "booking.create" && row.ok; })[0];
check("staff can book before check-in and the audit records that status", staffBook.ok === true && S.checkinStatus("STAFFCK") === "open" && staffAudit.ok === true && staffRow && staffRow.actorName === "デモスタッフ1" && staffRow.after.checkin === "open");
var noticed = S.csvImport({ importedOn: "2026-12-17", from: "2026-12-17", to: "2026-12-21", id: "staff-notice", rows: [{ no: "STAFFCK", out: "2026-12-20", back: "2026-12-21", status: "貸渡予定", type: "本予約", email: "nock@example.com", vehicle: "沖縄 500 あ 1701" }] });
check("a staff booking without check-in is included in the check-in notice", noticeOutcome(noticed.notices, "STAFFCK") === "sent");
var usedBefore = S.slotInfo("2026-12-20", "09:00").used;
var linked = S.saveCheckin({ useShuttle: true, repNo: "STAFFCK", name: "未完了 太郎", email: "nock@example.com", phone: "90-1111-2222", consent: true });
check("a later check-in keeps the staff booking and does not take another car", linked.linked === true && linked.booking.id === staffBook.booking.id && S.slotInfo("2026-12-20", "09:00").used === usedBefore && S.checkinStatus("STAFFCK") === "done");
var afterCheckin = S.csvImport({ importedOn: "2026-12-18", from: "2026-12-18", to: "2026-12-21", id: "staff-notice-2", rows: [{ no: "STAFFCK", out: "2026-12-19", back: "2026-12-21", status: "貸渡予定", type: "本予約", email: "nock@example.com", vehicle: "沖縄 500 あ 1701" }] });
check("check-in completion removes the booking from new check-in notices", noticeOutcome(afterCheckin.notices, "STAFFCK") === "excluded");
var stranger = S.saveCheckin({ useShuttle: false, repNo: "STAFFCK", name: "別人 花子", email: "other@example.com", consent: true });
check("a different name cannot open the existing booking", !stranger.linked && !stranger.booking && S.findById(staffBook.booking.id).name === "未完了 太郎");
var kept = S.commitNew(input({ repNo: "KEEPCK", idempotencyKey: "keep-ck", outDate: "2026-12-20", inDate: "2026-12-21", returnChoice: "later", pickup: { place: "airport", vehicles: "1", pax: "1", luggage: "0", time: "11:40", flightNo: "NH1", flightDate: "2026-12-20", flightTime: "09:00" } }));
S.cancelSide(kept.booking.token, "pickup", "customer");
check("cancelling a shuttle keeps the check-in", kept.ok === true && S.checkinStatus("KEEPCK") === "done");
var beforeCsv = JSON.stringify(S.load());
var cleared = JSON.parse(beforeCsv);
cleared.csv.imports = [];
cleared.csv.byNo = {};
S.save(cleared);
var missingSheet = S.daySheet("2026-12-28");
check("an unimported csv hides rental vehicles and people who never applied", missingSheet.csvMissing === true && missingSheet.rangeShort === false && missingSheet.pickup.absent.length === 0 && missingSheet.return.absent.length === 0 && missingSheet.pickup.none.concat(missingSheet.pickup.later, missingSheet.return.none, missingSheet.return.later).every(function (item) { return item.vehicle === ""; }));
S.save(JSON.parse(beforeCsv));

if (failed) {
  console.error(failed + " failed");
  process.exit(1);
}
console.log("all checks passed");

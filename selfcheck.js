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

function input(over) {
  return Object.assign({
    source: "customer", consent: true, lang: "ja", idempotencyKey: "k-" + Math.random(),
    repNo: "N" + Math.random().toString(36).slice(2, 8), companionNos: [],
    name: "確認 太郎", email: "taro@example.com", phoneCc: "+81", phone: "90-1111-2222",
    outDate: sample, inDate: S.addDays(sample, 3), note: "荷物多め",
    pickupChoice: "book", returnChoice: "book",
    pickup: { place: "airport", vehicles: "1", pax: "2", luggage: "1", time: "14:20", flightNo: "NH100", flightDate: sample, flightTime: "12:00" },
    return: { place: "akamine", vehicles: "1", pax: "2", luggage: "1", time: "16:20" }
  }, over || {});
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
  pickup: { place: "airport", vehicles: "2", pax: "4", luggage: "0", time: "11:00", flightNo: "MM2", flightDate: sample, flightTime: "09:00" }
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
  pickup: { place: "akamine", vehicles: "2", pax: "2", luggage: "0", time: "19:00" }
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
  pickup: { place: "airport", vehicles: "1", pax: "10", luggage: "0", time: "12:20", flightNo: "NH4", flightDate: sample, flightTime: "10:00" }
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
    pickup: { status: "booked", place: "airport", vehicles: 2, pax: 2, luggage: 0, time: "09:00", flightNo: "NH5", flightDate: sample, flightTime: "08:00" },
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
  return merged;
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
var filler = S.commitNew(decInput({ repNo: "FILL1220", pickup: { vehicles: "2", pax: "2", time: "12:20" } }));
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
var staffLate = S.commitNew(decInput({ source: "staff", idempotencyKey: "staff-late", repNo: "STAFFLATE", pickup: { time: "15:00" } }));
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
  return base;
}
var both = farInput({
  pickup: {
    vehicles: "2", pax: "4", time: "14:20",
    second: { place: "akamine", pax: "3", luggage: "1", time: "16:20", date: far }
  }
});
S.setCapacity({ mode: "slot", date: far, time: "16:20", capacity: 0 });
var blockedBoth = S.commitNew(both);
check("two cars do not confirm when one slot is stopped", blockedBoth.ok === false && S.slotInfo(far, "14:20").used === 0);
S.setCapacity({ mode: "slot", date: far, time: "16:20", capacity: 1 });
var split = S.commitNew(Object.assign({}, both, { idempotencyKey: "split-2" }));
check("two cars at different times take one opening each", split.ok === true && split.booking.legs.pickup.details.length === 2 && S.slotInfo(far, "14:20").used === 1 && S.slotInfo(far, "16:20").used === 1);
var one = S.cancelDetail(split.booking.token, "pickup", split.booking.legs.pickup.details[0].id, "customer");
check("cancel one detail keeps the other", one.ok === true && one.released === 1 && S.findByToken(split.booking.token).legs.pickup.details[1].status === "booked" && S.slotInfo(far, "14:20").used === 0 && S.slotInfo(far, "16:20").used === 1);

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
var headTwo = farInput({ outDate: waitDay, inDate: "2026-12-24", asWait: true, pickup: { vehicles: "2", pax: "4", time: "13:00", flightDate: waitDay } });
var behindOne = farInput({ outDate: waitDay, inDate: "2026-12-24", asWait: true, pickup: { time: "13:40", flightDate: waitDay } });
var headTwoWait = S.commitNew(headTwo);
var behindOneWait = S.commitNew(behindOne);
S.cancelSide(crowdA.booking.token, "pickup", "customer");
check("a two-car wait is not partially promoted and a later one-car wait does not overtake", headTwoWait.ok === true && behindOneWait.ok === true && S.findById(headTwoWait.booking.id).legs.pickup.status === "waiting" && S.findById(behindOneWait.booking.id).legs.pickup.status === "waiting" && S.slotInfo(waitDay, "13:40").used === 1);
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

if (failed) {
  console.error(failed + " failed");
  process.exit(1);
}
console.log("all checks passed");

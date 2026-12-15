import { describe, expect, it } from "vitest";
import { isYmd, timeRange, utcToZoned, zonedToUtc } from "@/lib/dates";
import { isEmail, makeRef, money, parseMoney, slugify } from "@/lib/format";
import { remaining, tracksStock, workshopState } from "@/lib/inventory";
import { BUSINESS_DEFAULTS, merge } from "@/lib/site";
import { mergeTemplate, render, TEMPLATES } from "@/lib/templates";

const TZ = "America/Tijuana";

describe("dates", () => {
  it("turns typed local time into the right instant, winter and summer", () => {
    expect(zonedToUtc("2027-01-15T16:00", TZ)?.toISOString()).toBe("2027-01-16T00:00:00.000Z");
    expect(zonedToUtc("2027-07-16T16:00", TZ)?.toISOString()).toBe("2027-07-16T23:00:00.000Z");
  });
  it("round trips across the day the clocks change", () => {
    for (const t of ["2027-03-14T01:30", "2027-03-14T03:30", "2027-11-07T00:30", "2027-11-07T12:00"]) expect(utcToZoned(zonedToUtc(t, TZ) as Date, TZ)).toBe(t);
  });
  it("rejects dates that don't exist", () => {
    expect(zonedToUtc("2027-02-30T10:00", TZ)).toBeNull();
    expect(zonedToUtc("", TZ)).toBeNull();
    expect(isYmd("2027-02-30")).toBe(false);
  });
  it("writes a readable time range", () => {
    const at = (t: string) => zonedToUtc(`2027-01-15T${t}`, TZ) as Date;
    expect(timeRange(at("16:00"), at("18:00"), TZ)).toBe("4 to 6 PM");
    expect(timeRange(at("11:00"), at("13:30"), TZ)).toBe("11 AM to 1:30 PM");
  });
});

describe("money", () => {
  it("formats both currencies", () => {
    expect(money(6500)).toBe("$65");
    expect(money(6550)).toBe("$65.50");
    expect(money(100000, "MXN")).toBe("$1,000 MXN");
  });
  it("parses what people type and refuses junk", () => {
    expect(parseMoney("$1,250.5")).toBe(125050);
    expect(parseMoney("-5")).toBeNull();
    expect(parseMoney("1.999")).toBeNull();
    expect(parseMoney("free")).toBeNull();
  });
});

describe("seats and stock", () => {
  const now = new Date("2027-01-01T12:00:00Z");
  const later = new Date("2027-01-01T12:30:00Z");
  const earlier = new Date("2027-01-01T11:00:00Z");
  it("counts confirmed seats and live holds, and frees expired ones", () => {
    const claims = [
      { qty: 2, firm: true, holdExpiresAt: null },
      { qty: 3, firm: false, holdExpiresAt: later },
      { qty: 4, firm: false, holdExpiresAt: earlier },
    ];
    expect(remaining(10, claims, now)).toBe(5);
    expect(remaining(4, claims, now)).toBe(0);
  });
  it("knows when a workshop can be booked", () => {
    const w = { startsAt: new Date("2027-01-10T00:00:00Z"), endsAt: new Date("2027-01-10T02:00:00Z"), bookingDeadline: null as Date | null };
    expect(workshopState(w, 8, now)).toBe("open");
    expect(workshopState(w, 2, now)).toBe("few");
    expect(workshopState(w, 0, now)).toBe("full");
    expect(workshopState({ ...w, bookingDeadline: earlier }, 8, now)).toBe("closed");
    expect(workshopState(w, 8, new Date("2027-01-11T00:00:00Z"))).toBe("past");
  });
  it("only counts stock for pieces that sit on a shelf", () => {
    expect(tracksStock("one_of_a_kind")).toBe(true);
    expect(tracksStock("made_to_order")).toBe(false);
  });
});

describe("words", () => {
  it("makes clean slugs, references and email checks", () => {
    expect(slugify("Corazón & Flores!")).toBe("corazon-flores");
    expect(makeRef((n) => n - 1)).toMatch(/^SH-[A-HJ-NP-Z2-9]{6}$/);
    expect(isEmail("a@b.co")).toBe(true);
    expect(isEmail("a@b")).toBe(false);
  });
  it("fills templates, drops empty lines and keeps typos visible", () => {
    expect(render("Hi {name}\n{payment}\nBye {nope}", { name: "Ana", payment: "" })).toBe("Hi Ana\nBye {nope}");
    expect(mergeTemplate("order_paid", { subject: " ", body: "Mine" })).toMatchObject({ subject: TEMPLATES.order_paid.subject, body: "Mine" });
  });
  it("ignores saved settings of the wrong type", () => {
    const b = merge(BUSINESS_DEFAULTS, { name: "X", searchable: "yes", extra: 1 });
    expect(b.name).toBe("X");
    expect(b.searchable).toBe(false);
    expect("extra" in b).toBe(false);
  });
});

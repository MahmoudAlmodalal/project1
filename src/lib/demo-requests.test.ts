import { describe, expect, it } from "vitest";
import { DEMO_EQUIPMENT } from "./demo-data";
import {
  DemoRequestLimitError, REQUESTS_KEY, cancelDemoRequest, hasReachedDemoRequestLimit,
  readDemoLoanHistory, saveDemoRequest,
} from "./demo-requests";

function storageFixture() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
  };
}

const equipment = DEMO_EQUIPMENT.find(item => item.availableQuantity > 0)!;
const input = { equipmentId: equipment.id, durationDays: 3, academicJustification: "Demo lab exercise" };

describe("browser-only booking", () => {
  it("shows saved bookings in student history", () => {
    const storage = storageFixture();
    const request = saveDemoRequest(storage, input);
    expect(readDemoLoanHistory(storage)[0]).toMatchObject({
      id: request.id, equipment: { id: equipment.id },
      status: "PENDING_REVIEW", isLocalRequest: true,
    });
  });

  it("retains a cancelled request in history and reopens one booking slot", () => {
    const storage = storageFixture();
    const first = saveDemoRequest(storage, input);
    saveDemoRequest(storage, input);
    expect(hasReachedDemoRequestLimit(storage)).toBe(true);
    expect(() => saveDemoRequest(storage, input)).toThrow(DemoRequestLimitError);
    expect(cancelDemoRequest(storage, first.id)).toBe(true);
    expect(cancelDemoRequest(storage, first.id)).toBe(false);
    expect(hasReachedDemoRequestLimit(storage)).toBe(false);
    expect(readDemoLoanHistory(storage).find(record => record.id === first.id)?.status).toBe("CANCELLED");
  });

  it("loads old saved requests without IDs and does not cancel seeded examples", () => {
    const storage = storageFixture();
    storage.setItem(REQUESTS_KEY, JSON.stringify([{ ...input, createdAt: "2026-01-01T09:00:00.000Z" }]));
    const [legacy, seeded] = readDemoLoanHistory(storage);
    expect(legacy.isLocalRequest).toBe(true);
    expect(cancelDemoRequest(storage, seeded.id)).toBe(false);
    expect(cancelDemoRequest(storage, legacy.id)).toBe(true);
    expect(readDemoLoanHistory(storage)[0].status).toBe("CANCELLED");
  });
});

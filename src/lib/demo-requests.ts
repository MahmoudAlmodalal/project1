import { DEMO_EQUIPMENT, DEMO_STUDENT_LOANS, type DemoLoan } from "./demo-data";

export const REQUESTS_KEY = "borrowhub-demo-requests";
export const REQUEST_LIMIT = 2;
type RequestStorage = Pick<Storage, "getItem" | "setItem">;
type RequestInput = { equipmentId: string; durationDays: number; academicJustification: string };
type DemoRequest = RequestInput & {
  id: string;
  createdAt: string;
  status: "PENDING_REVIEW" | "CANCELLED";
};

export class DemoRequestLimitError extends Error {}

function readRequests(storage: RequestStorage): DemoRequest[] {
  const parsed: unknown = JSON.parse(storage.getItem(REQUESTS_KEY) ?? "[]");
  if (!Array.isArray(parsed)) throw new Error("Invalid demo loan data.");
  return parsed
    .map((candidate, index): DemoRequest | null => {
      if (!candidate || typeof candidate !== "object") return null;
      const { id, equipmentId, durationDays, academicJustification, createdAt, status } = candidate;
      if (
        typeof equipmentId !== "string" ||
        typeof durationDays !== "number" ||
        typeof academicJustification !== "string" ||
        typeof createdAt !== "string"
      ) return null;
      return {
        id: typeof id === "string" ? id : `legacy-request-${index}`,
        equipmentId,
        durationDays,
        academicJustification,
        createdAt,
        status: status === "CANCELLED" ? "CANCELLED" : "PENDING_REVIEW",
      };
    })
    .filter((request): request is DemoRequest => request !== null);
}

function pendingCount(requests: DemoRequest[]) {
  return requests.filter(request =>
    request.status === "PENDING_REVIEW" &&
    DEMO_EQUIPMENT.some(equipment => equipment.id === request.equipmentId)
  ).length;
}

export function hasReachedDemoRequestLimit(storage: RequestStorage) {
  return pendingCount(readRequests(storage)) >= REQUEST_LIMIT;
}

export function saveDemoRequest(storage: RequestStorage, input: RequestInput) {
  const requests = readRequests(storage);
  if (pendingCount(requests) >= REQUEST_LIMIT) throw new DemoRequestLimitError();
  if (
    !DEMO_EQUIPMENT.some(equipment => equipment.id === input.equipmentId && equipment.availableQuantity > 0) ||
    !Number.isInteger(input.durationDays) || input.durationDays < 1 || input.durationDays > 10 ||
    !input.academicJustification.trim()
  ) throw new Error("Invalid demo request.");
  const suffix = typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const request: DemoRequest = {
    ...input,
    academicJustification: input.academicJustification.trim(),
    id: `demo-request-${suffix}`,
    createdAt: new Date().toISOString(),
    status: "PENDING_REVIEW",
  };
  storage.setItem(REQUESTS_KEY, JSON.stringify([request, ...requests]));
  return request;
}

export type StudentDemoLoan = DemoLoan & { isLocalRequest?: boolean };

export function readDemoLoanHistory(storage: RequestStorage): StudentDemoLoan[] {
  const local = readRequests(storage).flatMap((request): StudentDemoLoan[] => {
    const equipment = DEMO_EQUIPMENT.find(item => item.id === request.equipmentId);
    if (!equipment) return [];
    return [{
      id: request.id,
      equipment,
      requestedAt: request.createdAt,
      durationDays: request.durationDays,
      academicJustification: request.academicJustification,
      status: request.status,
      isLocalRequest: true,
    }];
  });
  return [...local.sort((a, b) => b.requestedAt.localeCompare(a.requestedAt)), ...DEMO_STUDENT_LOANS];
}

export function cancelDemoRequest(storage: RequestStorage, id: string) {
  const requests = readRequests(storage);
  const target = requests.find(request => request.id === id && request.status === "PENDING_REVIEW");
  if (!target) return false;
  target.status = "CANCELLED";
  storage.setItem(REQUESTS_KEY, JSON.stringify(requests));
  return true;
}

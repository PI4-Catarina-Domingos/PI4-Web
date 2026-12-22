import { collectPages } from "./adminUsers.ts";
import { request, type ApiOrder, type ApiOrderSummary } from "./ordersApi.ts";

export type Features = { patientRecords: boolean; workflow: boolean };
export type Patient = { id: string; clinicId: string; name: string; active: boolean; revision: number };
export type Eligibility = { id: string; name: string; eligible: boolean };
export type Execution = {
  id: string; stageId: string; status: string; assigneeId: string | null;
  pauseReason: string | null; completedAt: string | null;
  startedAt: string | null; pausedAt: string | null; activeSeconds: number | null;
};
type WorkEvent = { id: string; actorId: string; operation: string; occurredAt: string; reason?: string };
type Note = { id: string; authorName: string; createdAt: string; content: string };
type Document = { id: string; authorName: string; name: string; sizeBytes: number };
const json = (method: string, data: object) => ({ method, body: JSON.stringify(data) });

export const capabilities = () => request<Features>("operations/capabilities");
export const records = (clinicId?: string) =>
  collectPages<Patient>("/api/v1/patient-records" + (clinicId ? "?active=true&clinicId=" + encodeURIComponent(clinicId) : ""));
export const patientOrders = (id: string) =>
  collectPages<ApiOrderSummary>("/api/v1/orders?patientId=" + encodeURIComponent(id));
export const register = (name: string, clinicId: string) =>
  request<Patient>("patient-records", json("POST", { name, clinicId }));
export const editRecord = (patient: Patient, patch: { name?: string; active?: boolean }) =>
  request<Patient>("patient-records/" + patient.id, json("PATCH", { ...patch, expectedRevision: patient.revision }));
export const transition = (id: string, status: "Por aceitar" | "Aceite") =>
  request<ApiOrder>("orders/" + id + "/status", json("PATCH", { status }));
export const team = () => collectPages<Eligibility>("/api/v1/admin/eligibilities");
export const setEligible = (id: string, active: boolean) =>
  request<Pick<Eligibility, "id" | "eligible">>("admin/eligibilities/" + id, json("PATCH", { active }));

export const executionsFor = (workId: string) =>
  request<Execution[]>("works/" + encodeURIComponent(workId) + "/executions");

export async function progress(workId: string) {
  const path = "works/" + workId;
  const [executions, events, notes, documents] = await Promise.all([
    executionsFor(workId),
    collectPages<WorkEvent>("/api/v1/" + path + "/events"),
    collectPages<Note>("/api/v1/" + path + "/notes"),
    collectPages<Document>("/api/v1/" + path + "/documents"),
  ]);
  return { executions, events, notes, documents };
}
export const addNote = (id: string, content: string) =>
  request<Note>("works/" + id + "/notes", json("POST", { content }));
export function upload(id: string, file: File) {
  const body = new FormData();
  body.append("file", file);
  return request<Document>("works/" + id + "/documents", { method: "POST", body });
}

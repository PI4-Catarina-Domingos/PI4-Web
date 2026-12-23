import type { ApiOrderSummary } from "./ordersApi.ts";
import { sortOrders } from "./orderSort.ts";
import { normalizeSearch } from "./textSearch.ts";

export type OrderCandidateInput = {
  clinicId: string | null; doctor: string; patientId: string; patientName: string;
};

export function findOrderCandidates(orders: ApiOrderSummary[], input: OrderCandidateInput, patientIdFiltered = false): ApiOrderSummary[] {
  const matches = orders.filter(order => {
    const samePatient = input.patientId
      ? order.patient.id ? order.patient.id === input.patientId : patientIdFiltered
      : normalizeSearch(order.patient.name) === normalizeSearch(input.patientName);
    return order.clinicId === input.clinicId && samePatient &&
      normalizeSearch(order.doctor.name) === normalizeSearch(input.doctor);
  });
  return sortOrders(matches, "newest").slice(0, 5);
}

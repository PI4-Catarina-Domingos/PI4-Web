import type { Trabalho } from "./api.ts";
import type { ApiOrderSummary } from "./ordersApi.ts";
import { matchesSearch } from "./textSearch.ts";

export function filterWorks(works: Trabalho[], orders: ReadonlyMap<string, ApiOrderSummary>, query: string, status: string): Trabalho[] {
  return works.filter(work => {
    const order = orders.get(work.orderId);
    return (!status || order?.status === status) &&
      matchesSearch(query, [work.typeName, work.id, work.orderId, order?.patient.name, order?.clinicName, order?.doctor.name]);
  });
}

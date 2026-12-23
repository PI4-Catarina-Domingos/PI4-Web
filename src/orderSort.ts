export type OrderSort = "newest" | "oldest" | "patient";

type SortableOrder = { id: string; createdAt: string; patient: { name: string } };

export function sortOrders<T extends SortableOrder>(orders: readonly T[], sort: OrderSort): T[] {
  return [...orders].sort((left, right) => {
    let comparison = 0;
    if (sort === "patient") {
      comparison = left.patient.name.localeCompare(right.patient.name, "pt-PT");
    } else {
      const a = Date.parse(left.createdAt);
      const b = Date.parse(right.createdAt);
      if (Number.isNaN(a) !== Number.isNaN(b)) return Number.isNaN(a) ? 1 : -1;
      if (!Number.isNaN(a)) comparison = sort === "oldest" ? a - b : b - a;
    }
    return comparison || left.id.localeCompare(right.id);
  });
}

import { adminRequest, collectPages } from "./adminUsers.ts";
import { addOrderWork, listWorkTypes, saveType, type ApiOrderWork, type ApiWorkType } from "./ordersApi.ts";

export type TipoTrabalho = ApiWorkType;
export type Trabalho = Omit<ApiOrderWork, "stages"> & {
  orderId: string;
  position: number;
  stageCount: number;
};

export const api = {
  listarTipos: () => listWorkTypes(true),
  guardarTipo: saveType,
  listarTrabalhos: (pesquisa = "") => {
    const params = new URLSearchParams({ q: pesquisa.trim() });
    return collectPages<Trabalho>("/api/v1/admin/works?" + params);
  },
  criarTrabalho: addOrderWork,
  etapas: async (id: string) => {
    const result = await adminRequest<{ data: NonNullable<ApiOrderWork["stages"]> }>(
      "/api/v1/works/" + encodeURIComponent(id) + "/stages",
    );
    if (!Array.isArray(result.data)) throw new Error("Não foi possível ler as etapas.");
    return result.data;
  },
};

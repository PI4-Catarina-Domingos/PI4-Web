import { useEffect } from "react";

export default function NotFoundPage() {
  useEffect(() => {
    document.title = "Página não encontrada | Catarina Domingos";
  }, []);

  return (
    <main className="route-message" aria-labelledby="route-message-title">
      <div>
        <p className="eyebrow">CATARINA DOMINGOS</p>
        <h1 id="route-message-title">Página não encontrada</h1>
        <p>O endereço não corresponde a uma área disponível.</p>
        <a className="btn btn-primary" href="/">Voltar ao website</a>
      </div>
    </main>
  );
}

export default function LaboratoryLogo({ decorative = false }: { decorative?: boolean }) {
  return (
    <img className="laboratory-logo" src="/brand/catarina-domingos.png"
      width={347} height={270} alt={decorative ? "" : "Laboratório Catarina Domingos"} />
  );
}

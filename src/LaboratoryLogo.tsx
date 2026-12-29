import darkLogo from "./website/brand/dourado-branco.svg";

export default function LaboratoryLogo({ decorative = false, dark = false }: {
  decorative?: boolean;
  dark?: boolean;
}) {
  const alt = decorative ? "" : "Laboratório Catarina Domingos";
  if (dark) {
    return <span className="laboratory-logo laboratory-logo-dark">
      <img src={darkLogo} width={595} height={420} alt={alt} />
    </span>;
  }
  return <img className="laboratory-logo" src="/brand/catarina-domingos.png"
    width={347} height={270} alt={alt} />;
}

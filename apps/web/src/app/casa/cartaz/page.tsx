import type { Metadata } from "next";
import { TelaCartaz } from "@/funcionalidades/cartaz/TelaCartaz";

export const metadata: Metadata = { title: "Cartaz para a geladeira" };

export default function Pagina() {
  return <TelaCartaz />;
}

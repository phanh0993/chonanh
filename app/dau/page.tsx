import type { Metadata } from "next";

import { PhotoDuel } from "@/components/photo-duel";

export const metadata: Metadata = {
  title: "Ấn vào tấm bạn loại",
  description:
    "Hai ảnh ngẫu nhiên. Ấn vào tấm muốn loại, tấm đó biến mất và ảnh khác lên thay, đến khi còn tấm vô địch.",
};

export default function DuelPage() {
  return <PhotoDuel />;
}

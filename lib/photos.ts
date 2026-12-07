import photosData from "@/data/photos.json";

export type Photo = {
  code: string;
  id: string;
  name: string;
  folder: string;
};

export const photos: Photo[] = photosData;

export const photoSrc = (id: string, width: number): string =>
  `https://lh3.googleusercontent.com/d/${id}=w${width}`;

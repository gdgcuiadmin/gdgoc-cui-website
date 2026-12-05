import type { Metadata } from "next";

import PageHeader from "@/components/admin/PageHeader";
import { listEventOptions, listPhotos } from "@/server/queries/content";
import { requirePageRole } from "@/server/session";

import PhotoForm from "../PhotoForm";

export const metadata: Metadata = { title: "Add photo" };

export default async function NewPhotoPage() {
  await requirePageRole("editor");
  const [events, photos] = await Promise.all([listEventOptions(), listPhotos()]);
  const nextOrder = photos.reduce((max, p) => Math.max(max, p.orderIndex + 1), 0);
  return (
    <>
      <PageHeader title="Add photo" />
      <PhotoForm photo={null} events={events} nextOrder={nextOrder} />
    </>
  );
}

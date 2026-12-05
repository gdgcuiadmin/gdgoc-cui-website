import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import PageHeader from "@/components/admin/PageHeader";
import { getPhoto, listEventOptions } from "@/server/queries/content";
import { requirePageRole } from "@/server/session";

import PhotoForm from "../PhotoForm";

export const metadata: Metadata = { title: "Edit photo" };

export default async function EditPhotoPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole("editor");
  const id = z.uuid().safeParse((await params).id);
  const [photo, events] = id.success
    ? await Promise.all([getPhoto(id.data), listEventOptions()])
    : [null, []];
  if (!photo) notFound();
  return (
    <>
      <PageHeader title={photo.title || "Edit photo"} />
      <PhotoForm photo={photo} events={events} nextOrder={photo.orderIndex} />
    </>
  );
}

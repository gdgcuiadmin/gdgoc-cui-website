import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/admin/ui/button";
import { listPhotos } from "@/server/queries/content";
import { requirePageRole } from "@/server/session";

import GalleryGrid from "./GalleryGrid";

export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryPage() {
  await requirePageRole("editor");
  const photos = await listPhotos();
  return (
    <>
      <PageHeader
        title="Gallery"
        description="Photos appear on the home page in this order. The section stays hidden until there's at least one."
        actions={
          <Button asChild>
            <Link href="/admin/gallery/new">
              <Plus /> Add photo
            </Link>
          </Button>
        }
      />
      <GalleryGrid photos={photos} />
    </>
  );
}

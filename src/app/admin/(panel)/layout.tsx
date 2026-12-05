import AdminNav from "@/components/admin/AdminNav";
import { requirePageRole } from "@/server/session";

// Convenience redirect only; every server action checks the role itself.
export default async function PanelLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { user } = await requirePageRole("editor");
  return (
    <>
      <AdminNav
        user={{ name: user.name, email: user.email, image: user.image ?? null, role: user.role }}
      />
      <div className="lg:pl-60">
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
          {children}
        </main>
      </div>
    </>
  );
}

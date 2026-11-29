import { Suspense, type ReactNode } from "react";
import { UnsavedChangesProvider } from "@/components/admin/UnsavedChangesProvider";
import AdminSessionLifecycle from "@/components/admin/AdminSessionLifecycle";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <UnsavedChangesProvider>
      <Suspense fallback={null}>
        <AdminSessionLifecycle />
      </Suspense>
      {children}
    </UnsavedChangesProvider>
  );
}

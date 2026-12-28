import { Suspense } from "react";
import type { Metadata } from "next";
import AdminInviteAcceptForm from "@/components/admin/AdminInviteAcceptForm";
import styles from "@/app/admin/admin.module.css";

export const metadata: Metadata = {
  title: "Accept Admin Invitation",
};

export default function AdminInvitePage() {
  return (
    <Suspense
      fallback={
        <main className={styles.page}>
          <section className={styles.card}>
            <p className={styles.subheading}>Loading invitation...</p>
          </section>
        </main>
      }
    >
      <AdminInviteAcceptForm />
    </Suspense>
  );
}

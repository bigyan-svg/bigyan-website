import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Admin Login | Bigyan Sanjyal",
  description: "Secure sign-in for the Bigyan Sanjyal portfolio admin area.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLoginLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children;
}

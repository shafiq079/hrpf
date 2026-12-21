"use client";

import Link from "@/components/shared/NavigationLink";
import { usePathname } from "next/navigation";

const contentLinks = [
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/blogs", label: "Blogs" },
  { href: "/admin/gallery", label: "Gallery" },
  { href: "/admin/documents", label: "Documents" },
  { href: "/admin/board", label: "Board of Directors" },
  { href: "/admin/team", label: "Operational Team" },
  { href: "/admin/membership", label: "Membership" },
];
const complaintLink = { href: "/admin/complaints", label: "Complaints" };

export default function AdminNavigation({ contentAllowed = true }: { contentAllowed?: boolean }) {
  const pathname = usePathname();
  const links = contentAllowed ? [...contentLinks, complaintLink] : [complaintLink];
  return (
    <nav aria-label="Administration" className="mb-5 border border-border bg-white p-1.5 sm:p-2">
      <ul className="grid grid-cols-2 gap-1 min-[360px]:grid-cols-3 md:flex md:flex-wrap">
        {links.map(link => {
          const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
          return <li key={link.href}>
            <Link
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center border-b-2 px-2 py-2 text-sm leading-tight font-semibold transition-colors md:px-4 ${active ? "border-teal bg-navy text-white" : "border-transparent text-navy hover:bg-soft-gray"}`}
            >{link.label}</Link>
          </li>;
        })}
      </ul>
    </nav>
  );
}

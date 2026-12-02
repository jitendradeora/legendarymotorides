import Link from "next/link"
import type { AnchorHTMLAttributes } from "react"

/** Internal paths use client-side navigation (no full page reload); external, mailto, tel and new-tab links stay plain anchors. */
export function SmartLink({ href, target, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const internal = typeof href === "string" && href.startsWith("/") && !href.startsWith("//") && target !== "_blank"
  if (internal) return <Link href={href} target={target} {...rest}>{children}</Link>
  return <a href={href} target={target} {...rest}>{children}</a>
}

import { Icon } from "../icons"
import type { SocialLink } from "../lib/types"
import { SmartLink } from "@/components/SmartLink"

export function SocialLinks({ links, className = "social-links" }: { links: SocialLink[]; className?: string }) {
  return (
    <div className={className}>
      {links.map((social) => (
        <SmartLink key={social.name} className={social.icon === "tripadvisor" ? "social-tripadvisor" : undefined} href={social.url} target="_blank" rel="noopener noreferrer" aria-label={social.name}>
          <Icon name={social.icon} size={social.icon === "tripadvisor" ? 30 : 18} />
        </SmartLink>
      ))}
    </div>
  )
}

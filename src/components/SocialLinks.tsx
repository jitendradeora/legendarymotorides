import { Icon } from "../icons"
import type { SocialLink } from "../lib/types"
import { SmartLink } from "@/components/SmartLink"

export function SocialLinks({ links, className = "social-links" }: { links: SocialLink[]; className?: string }) {
  return (
    <div className={className}>
      {links.map((social) => (
        <SmartLink key={social.name} href={social.url} target="_blank" rel="noopener noreferrer" aria-label={social.name}>
          <Icon name={social.icon} size={18} />
        </SmartLink>
      ))}
    </div>
  )
}

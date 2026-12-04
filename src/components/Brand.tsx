import type { Img } from "../lib/types"
import { SmartLink } from "@/components/SmartLink"

export function Brand({ href = "/", logo, siteName }: { href?: string; logo: Img; siteName: string }) {
  return (
    <SmartLink className="logo" href={href} aria-label={`${siteName} home`}>
      {logo ? <img className="logo-image" src={logo.sourceUrl} alt={siteName} width={320} height={240} /> : <span>{siteName}</span>}
    </SmartLink>
  )
}

import Shell from "@/components/Shell"
import { Icon } from "@/icons"
import { getSettings } from "@/lib/api"
import { SmartLink } from "@/components/SmartLink"

export default async function NotFound() {
  const { notFound } = await getSettings()
  return (
    <Shell>
      <section className="not-found section-dark">
        <div className="container">
          <span>{notFound.code}</span>
          <h1>{notFound.title}</h1>
          <p>{notFound.text}</p>
          <SmartLink className="button button-primary" href={notFound.buttonUrl}>{notFound.buttonLabel} <Icon name="arrow" /></SmartLink>
        </div>
      </section>
    </Shell>
  )
}

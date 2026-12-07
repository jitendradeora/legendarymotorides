"use client"

import { useEffect, useRef } from "react"
import { Icon } from "../icons"

/** Thank-you panel shown in place of a form once it has been sent. */
export default function FormSuccess({ message, className = "" }: { message: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "center", behavior: "smooth" })
    ref.current?.focus()
  }, [])
  return (
    <div className={`form-success ${className}`} ref={ref} role="status" tabIndex={-1}>
      <span className="form-success-icon"><Icon name="check" size={26} /></span>
      <p>{message}</p>
    </div>
  )
}

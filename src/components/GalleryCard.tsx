"use client"

import { useEffect, useRef, useState } from "react"
import { Icon } from "../icons"

type Props = { image: string; alt: string; caption: string }

/** One gallery photo with a Zoom button. The enlarged photo opens in a dialog and closes with the button, Esc or a click outside it. */
export default function GalleryCard({ image, alt, caption }: Props) {
  const [open, setOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <figure className="gallery-card">
      <div className="gallery-media">
        <img src={image} alt={alt} />
        <button aria-label={`Zoom: ${caption || alt}`} className="gallery-zoom" title="Zoom" type="button" onClick={() => setOpen(true)}>
          <Icon name="zoom" size={20} />
        </button>
      </div>
      <figcaption>{caption}</figcaption>
      <dialog
        className="gallery-lightbox"
        ref={dialogRef}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
        onClose={() => setOpen(false)}
      >
        {open ? (
          <div className="gallery-lightbox-panel">
            <button aria-label="Close" className="gallery-lightbox-close" type="button" onClick={() => dialogRef.current?.close()}>
              <Icon name="close" size={18} />
            </button>
            <img src={image} alt={alt} />
            {caption ? <p>{caption}</p> : null}
          </div>
        ) : null}
      </dialog>
    </figure>
  )
}

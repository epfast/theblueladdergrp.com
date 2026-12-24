"use client"

import { useEffect } from "react"
import Script from "next/script"

/** GoHighLevel form, built in the Lumière Pixel account. Fields, copy and the styling inside
 *  the iframe are edited there; the source of that styling is in docs/ghl-form.
 *  Its reserved height is .ghl-form-frame in app/globals.css. */
const FORM_ID = "PeEO6YvrwUSktwrmCFTZ"
const FORM_HOST = "https://hub.lumierepixel.com"
const FORM_NAME = "Contact Form (The Blue Ladder Group)"
const IFRAME_ID = `inline-${FORM_ID}`

export function LeadForm() {
  // form_embed.js turns iframe scrolling back on, which flashes scrollbars. Keep it off.
  useEffect(() => {
    const iframe = document.getElementById(IFRAME_ID)
    if (!(iframe instanceof HTMLIFrameElement)) return
    const apply = () => {
      if (iframe.getAttribute("scrolling") !== "no") iframe.setAttribute("scrolling", "no")
      if (iframe.style.overflow !== "hidden") iframe.style.overflow = "hidden"
    }
    apply()
    const observer = new MutationObserver(apply)
    observer.observe(iframe, { attributes: true, attributeFilter: ["scrolling", "style"] })
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <div className="ghl-form">
        <iframe
          src={`${FORM_HOST}/widget/form/${FORM_ID}`}
          id={IFRAME_ID}
          title={FORM_NAME}
          scrolling="no"
          className="ghl-form-frame block w-full border-0 [color-scheme:light]"
          data-layout="{'id':'INLINE'}"
          data-trigger-type="alwaysShow"
          data-trigger-value=""
          data-activation-type="alwaysActivated"
          data-activation-value=""
          data-deactivation-type="neverDeactivate"
          data-deactivation-value=""
          data-form-name={FORM_NAME}
          data-height="undefined"
          data-layout-iframe-id={IFRAME_ID}
          data-form-id={FORM_ID}
          data-cookie-consent="true"
          data-cookie-consent-provider="auto"
        />
      </div>
      <Script src={`${FORM_HOST}/js/form_embed.js`} strategy="afterInteractive" />
    </>
  )
}

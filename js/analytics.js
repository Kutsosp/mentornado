// Google Analytics 4: property "mentornado.cz" (571891777).
// Runs only on the live domain, so local previews send nothing.
// No personal data: names, emails and links from the form must never go into an event.
//
// Events (page_view, scroll and outbound click are automatic):
//   cta_clicked    a button that leads on: cta_location (section), package (essentials | peace_of_mind | authority)
//   form_started   first change in the free design form, once per page load
//   generate_lead  key event, the form was accepted by the server (sent from index.js): profession
//   email_clicked  a mailto link: cta_location
//   faq_opened     a question was opened: faq_question (q1, q2, ... in page order)
//
// OPEN: no cookie consent yet. Peter decided on 28. 12. 2026 to run without it and add it later.
;(() => {
    const ID = "G-N41TVTXR44"
    if (!/^(www\.)?mentornado\.cz$/.test(location.hostname)) return

    window.dataLayer = window.dataLayer || []
    window.gtag = function () {
        window.dataLayer.push(arguments)
    }
    window.track = (name, params = {}) => window.gtag("event", name, params)

    window.gtag("js", new Date())
    const config = { allow_google_signals: false, allow_ad_personalization_signals: false }
    // Google's DebugView: open the page with ?ga_debug
    if (new URLSearchParams(location.search).has("ga_debug")) config.debug_mode = true
    window.gtag("config", ID, config)

    const script = document.createElement("script")
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`
    document.head.append(script)

    const PACKAGES = ["essentials", "peace_of_mind", "authority"]
    const plans = [...document.querySelectorAll(".plans > *")].filter((card) => card.querySelector("h3"))

    const place = (el) => {
        if (el.closest("footer")) return "footer"
        const section = el.closest("section")
        if (!section) return "header"
        return section.id || (section.classList.contains("letter") ? "letter" : "hero")
    }

    document.addEventListener(
        "click",
        (e) => {
            const link = e.target.closest("a")
            if (!link) return
            if (link.protocol === "mailto:") return window.track("email_clicked", { cta_location: place(link) })
            if (!link.classList.contains("btn")) return
            const params = { cta_location: place(link) }
            const plan = plans.findIndex((card) => card.contains(link))
            if (plan > -1) params.package = PACKAGES[plan]
            window.track("cta_clicked", params)
        },
        true
    )

    const form = document.getElementById("preview-form")
    form.addEventListener("input", () => window.track("form_started"), { once: true })

    document.querySelectorAll("#otazky details").forEach((item, i) =>
        item.addEventListener("toggle", () => {
            if (item.open) window.track("faq_opened", { faq_question: `q${i + 1}` })
        })
    )
})()

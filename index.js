// Mobile menu. Rewritten from the Celestial SaaS template's index.js.

// The Czech page and en/index.html share this file
const isEnglish = document.documentElement.lang === "en"
const inLang = (cs, en) => (isEnglish ? en : cs)

const collapseBtn = document.getElementById("collapse-btn")
const collapseIcon = document.getElementById("collapse-icon")
const menu = document.getElementById("collapsed-header-items")

function setMenu(open) {
    menu.classList.toggle("is-open", open)
    collapseBtn.setAttribute("aria-expanded", String(open))
    collapseBtn.setAttribute("aria-label", open ? inLang("Zavřít menu", "Close menu") : inLang("Otevřít menu", "Open menu"))
    collapseBtn.classList.toggle("max-lg:tw-fixed", open)
    collapseIcon.setAttribute("href", open ? "#i-x-lg" : "#i-list")
}

collapseBtn.addEventListener("click", (e) => {
    e.stopPropagation()
    setMenu(!menu.classList.contains("is-open"))
})

// Close after a link is chosen, on a click outside, and on Escape.
menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) setMenu(false)
})

window.addEventListener("click", (e) => {
    if (menu.classList.contains("is-open") && !menu.contains(e.target)) setMenu(false)
})

window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("is-open")) {
        setMenu(false)
        collapseBtn.focus()
    }
})

window.addEventListener("resize", () => {
    if (window.innerWidth >= 1024) setMenu(false)
})

// Language switcher: the other version opens at the section being read (the ids are the same in both)
document.querySelectorAll(".lang-switch a").forEach((link) =>
    link.addEventListener("click", (e) => {
        if (link.hasAttribute("aria-current")) return e.preventDefault()
        const read = [...document.querySelectorAll("main > section[id], main .pin-spacer > section[id]")]
            .filter((section) => section.getBoundingClientRect().top < window.innerHeight / 2)
            .pop()
        link.hash = read ? read.id : ""
    })
)

// Sticky navbar gets its background once the page is scrolled
const navbar = document.querySelector("body > header")
const markScrolled = () => navbar.classList.toggle("is-stuck", window.scrollY > 8)
window.addEventListener("scroll", markScrolled, { passive: true })
markScrolled()

// Navbar button (desktop): hidden while the hero button is visible. When that one scrolls away, the links
// step aside one after another, starting from the left, and the button swings in. Scrolling back reverses it.
const heroCta = document.querySelector('main > section:first-child .btn[href="#navrh"]')
const navCta = menu.lastElementChild
const navLinks = [...menu.querySelectorAll(".header-links")]

if (window.gsap && heroCta) {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    gsap.matchMedia().add("(min-width: 1024px)", () => {
        let shown = null

        const place = (show, animate) => {
            const t = animate && !still ? 1 : 0
            const room = navCta.offsetWidth + parseFloat(getComputedStyle(menu).columnGap || 0)
            gsap.killTweensOf([navCta, ...navLinks])
            if (show) {
                navLinks.forEach((link, i) =>
                    gsap.to(link, { x: -room, duration: 0.75 * t, delay: 0.07 * i * t, ease: "back.out(1.5)", overwrite: true })
                )
                gsap.fromTo(
                    navCta,
                    { autoAlpha: 0, x: 48, rotation: 5, scale: 0.85 },
                    { autoAlpha: 1, x: 0, rotation: 0, scale: 1, duration: 0.8 * t, delay: 0.24 * t, ease: "back.out(1.6)" }
                )
            } else {
                gsap.to(navCta, { autoAlpha: 0, x: 32, scale: 0.9, duration: 0.3 * t, ease: "power2.in" })
                navLinks.forEach((link, i) =>
                    gsap.to(link, {
                        x: 0,
                        duration: 0.65 * t,
                        delay: (0.15 + 0.06 * (navLinks.length - 1 - i)) * t,
                        ease: "power3.out",
                        overwrite: true,
                    })
                )
            }
        }

        const watcher = new IntersectionObserver(
            ([entry]) => {
                const show = !entry.isIntersecting && entry.boundingClientRect.top < window.innerHeight / 2
                if (show === shown) return
                const first = shown === null
                shown = show
                if (show || !first) place(show, !first)
            },
            { rootMargin: "-60px 0px 0px 0px" }
        )
        watcher.observe(heroCta)

        const refit = () => shown && place(true, false)
        window.addEventListener("resize", refit)
        return () => {
            watcher.disconnect()
            window.removeEventListener("resize", refit)
            gsap.killTweensOf([navCta, ...navLinks])
            gsap.set([navCta, ...navLinks], { clearProps: "all" })
        }
    })
}

// Preview request form. Set data-endpoint on the form to the address that should receive the requests.
const previewForm = document.getElementById("preview-form")
let playTabIcon = () => {} // set in the motion part below
previewForm.addEventListener("submit", async (e) => {
    e.preventDefault()
    const status = previewForm.querySelector(".form-status")
    const button = previewForm.querySelector("button")
    const say = (text, state) => {
        status.textContent = text
        status.dataset.state = state
    }
    if (!previewForm.dataset.endpoint) {
        say(inLang("Formulář zatím není napojený, nic se neodeslalo.", "The form is not connected yet, so nothing was sent."), "error")
        return
    }
    button.disabled = true
    say(inLang("Odesíláme…", "Sending…"), "")
    try {
        const response = await fetch(previewForm.dataset.endpoint, { method: "POST", body: new FormData(previewForm) })
        if (!response.ok) throw new Error(response.status)
        previewForm.classList.add("is-sent")
        playTabIcon()
        say(inLang("Už to roztáčíme. Návrh vám pošleme e-mailem do 1 pracovního dne.", "We're on it. We'll email you the design within 1 working day."), "done")
    } catch {
        say(inLang("Odeslání se nepovedlo. Zkuste to prosím znovu.", "Sending failed. Please try again."), "error")
        button.disabled = false
    }
})

// Motion (GSAP + ScrollTrigger). Without JS, or with reduced motion, everything is simply visible.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

if (window.gsap && window.ScrollTrigger && !reduceMotion) {
    gsap.registerPlugin(ScrollTrigger)

    // Hero entrance
    gsap.from("[data-hero]", { opacity: 0, y: 24, duration: 0.7, ease: "power3.out", stagger: 0.09 })
    gsap.from("[data-hero-photo]", { opacity: 0, duration: 1.4, ease: "sine.out", delay: 0.1 })

    // Headline: the line under "klid" draws itself while the first row appears, then the professions follow
    const underline = document.querySelector(".calm path")
    const length = underline.getBoundingClientRect().width * 1.15
    gsap.fromTo(
        underline,
        { strokeDasharray: `${length} ${length * 2}`, strokeDashoffset: length * 1.1, opacity: 0 },
        { strokeDashoffset: 0, duration: 0.9, delay: 0.35, ease: "power2.inOut", onComplete: () => gsap.set(underline, { clearProps: "strokeDasharray,strokeDashoffset" }) }
    )
    gsap.set(underline, { opacity: 1, delay: 0.4 })

    gsap.from("[data-word]", { opacity: 0, y: 8, duration: 1, ease: "sine.out", stagger: 0.35, delay: 0.9 })

    // The shape behind the photo: with a mouse it leans, turns and bulges towards the cursor.
    // Without one (phones) it changes slowly by itself. The photo stays still.
    const blob = document.querySelector(".hero-blob")
    const hero = blob && blob.closest("section")
    if (hero && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        const at = { x: 0, y: 0 } // smoothed cursor position, -1 to 1 from the middle of the hero
        const draw = () => {
            const top = 37 - at.x * 16
            const bottom = 42 - at.x * 16
            const left = 54 - at.y * 16
            const right = 39 - at.y * 14
            blob.style.borderRadius =
                `${top}% ${100 - top}% ${100 - bottom}% ${bottom}% / ${left}% ${right}% ${100 - right}% ${100 - left}%`
            blob.style.transform =
                `translate(calc(-5% + ${at.x * 34}px), calc(6% + ${at.y * 26}px)) rotate(${-6 + at.x * 9}deg)`
        }
        let held = false // a click on the photo holds the shape where it is
        hero.addEventListener("hold", (e) => {
            held = e.detail
            if (held) gsap.killTweensOf(at)
        })
        const lean = (x, y) =>
            !held && gsap.to(at, { x, y, duration: 1.6, ease: "power3.out", overwrite: true, onUpdate: draw })

        hero.addEventListener("pointermove", (e) => {
            const r = hero.getBoundingClientRect()
            lean(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2)
        })
        hero.addEventListener("pointerleave", () => lean(0, 0))
    } else if (blob) {
        const drift = gsap.to(blob, {
            borderRadius: "58% 42% 44% 56% / 41% 57% 43% 59%",
            rotate: 5,
            duration: 9,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
        })
        hero?.addEventListener("hold", (e) => drift.paused(e.detail))
    }

    // Notifications over the photo: they come and go one after another, at most two at a time,
    // in the order of a client's path. They wait while the hero is off screen.
    const notes = gsap.utils.toArray("[data-note]")
    if (notes.length) {
        const area = notes[0].parentElement
        const EVERY = 2.8 // seconds between two notifications
        const STAY = 4 // seconds a notification stays before it fades
        const running = new Set()
        let current = 0
        let onScreen = true
        let waiting = false
        let stopped = false
        let pending = null

        const next = () => {
            if (!onScreen) {
                waiting = true
                return
            }
            const note = notes[current]
            current = (current + 1) % notes.length
            const show = gsap.timeline({ onComplete: () => running.delete(show) })
                .fromTo(note, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.9, ease: "power2.out" })
                .to(note, { opacity: 0, y: -8, duration: 0.7, ease: "sine.in" }, STAY)
            running.add(show)
            pending = gsap.delayedCall(EVERY, next)
        }

        // A click anywhere on the photo stops or plays them. It is a real button, so the keyboard works too.
        const button = document.createElement("button")
        button.type = "button"
        button.className = "notes-toggle"
        button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="is-pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/><path class="is-play" d="M8 5l11 7-11 7z"/></svg>'
        const label = () => (button.title = stopped ? inLang("Spustit oznámení", "Play notifications") : inLang("Zastavit oznámení", "Pause notifications")) && button.setAttribute("aria-label", button.title)
        label()
        button.addEventListener("click", () => {
            stopped = !stopped
            label()
            // a pause or play sign flashes in the middle, as in a video player, so the click is seen to work
            button.classList.toggle("is-stopped", stopped)
            button.dispatchEvent(new CustomEvent("hold", { bubbles: true, detail: stopped })) // the organic shape listens too
            gsap.fromTo(button.firstElementChild, { opacity: 1, scale: 0.85 }, { opacity: 0, scale: 1.1, duration: 0.6, delay: 0.45, ease: "sine.in", overwrite: true })
            pending?.paused(stopped)
            running.forEach((show) => {
                if (!stopped) show.play()
                else if (show.time() < 0.9) show.tweenTo(0.95) // finishes appearing, then holds
                else if (show.time() < STAY) show.pause() // one that is already leaving may go
            })
        })
        area.append(button)

        gsap.set(notes, { opacity: 0 })
        pending = gsap.delayedCall(2.4, next)
        area.classList.add("notes-live")
        ScrollTrigger.create({
            trigger: area,
            start: "top bottom",
            end: "bottom top",
            onToggle: (self) => {
                onScreen = self.isActive
                if (onScreen && waiting) {
                    waiting = false
                    next()
                }
            },
        })
    }

    // "Co získáte": the shape nearest to the cursor reacts like the one in the hero, the others stay at rest
    const benefits = document.querySelector("#co-ziskate")
    if (benefits && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        const shapes = [...benefits.querySelectorAll(".blob")].map((el) => {
            // resting shape as written in the CSS: top-left x, bottom-left x, top-left y, top-right y
            const r = getComputedStyle(el).getPropertyValue("--shape").match(/[\d.]+/g).map(Number)
            return { el, x: 0, y: 0, rest: { top: r[0], bottom: r[3], left: r[4], right: r[5] } }
        })
        const lean = (shape, x, y) =>
            gsap.to(shape, {
                x,
                y,
                duration: 1.1,
                ease: "power3.out",
                overwrite: true,
                onUpdate: () => {
                    const top = shape.rest.top - shape.x * 16
                    const bottom = shape.rest.bottom - shape.x * 16
                    const left = shape.rest.left - shape.y * 16
                    const right = shape.rest.right - shape.y * 14
                    shape.el.style.setProperty(
                        "--shape",
                        `${top}% ${100 - top}% ${100 - bottom}% ${bottom}% / ${left}% ${right}% ${100 - right}% ${100 - left}%`
                    )
                    shape.el.style.setProperty(
                        "--lean",
                        `translate(${shape.x * 13}%, ${shape.y * 13}%) rotate(${shape.x * 14}deg) scale(${1 + Math.hypot(shape.x, shape.y) * 0.08})`
                    )
                },
            })
        const clamp = gsap.utils.clamp(-1, 1)
        let active = null

        benefits.addEventListener("pointermove", (e) => {
            let nearest = null
            shapes.forEach((shape) => {
                const r = shape.el.getBoundingClientRect()
                const dx = e.clientX - r.left - r.width / 2
                const dy = e.clientY - r.top - r.height / 2
                const far = Math.hypot(dx, dy)
                if (!nearest || far < nearest.far) nearest = { shape, dx, dy, far }
            })
            if (active && active !== nearest.shape) lean(active, 0, 0)
            active = nearest.shape
            lean(active, clamp(nearest.dx / 140), clamp(nearest.dy / 110))
        })
        benefits.addEventListener("pointerleave", () => {
            if (active) lean(active, 0, 0)
            active = null
        })
    }

    // Cards appear as they scroll into view
    gsap.set(".reveal", { opacity: 0, y: 28 })
    ScrollTrigger.batch(".reveal", {
        start: "top 88%",
        once: true,
        onEnter: (batch) =>
            gsap.to(batch, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out", stagger: 0.08, overwrite: true }),
    })

    // Handwritten words stay hidden until their moment, then the self-writing version is loaded and shown.
    // (Showing the finished word first and swapping it made it flash.)
    document.querySelectorAll("[data-animated], [data-celebrate]").forEach((img) => img.classList.add("waits"))
    const writeByHand = (img, src) => {
        img.addEventListener("load", () => img.classList.remove("waits"), { once: true })
        img.src = src
    }

    // Handwritten "zdarma" writes itself when the preview block scrolls into view
    document.querySelectorAll("img[data-animated]").forEach((img) => {
        ScrollTrigger.create({
            trigger: img,
            start: "top 85%",
            once: true,
            onEnter: () => {
                writeByHand(img, img.dataset.animated)
            },
        })
    })

    // Tornado: a line wound around a funnel. Scrolling spins it; it rests when you stop.
    const swirlPath = (turn) => {
        const points = []
        for (let i = 0; i <= 240; i++) {
            const u = i / 240
            const width = 148 * (1 - u) ** 1.15 + 7
            const angle = 2 * Math.PI * 5.25 * u + turn + Math.PI
            const x = 170 + width * Math.cos(angle) + 16 * Math.sin(u * 4.2)
            const y = 34 + u * 286 + width * 0.17 * Math.sin(angle)
            points.push(x.toFixed(1) + " " + y.toFixed(1))
        }
        return "M" + points.join("L")
    }
    document.querySelectorAll("[data-swirl]").forEach((svg) => {
        const line = svg.querySelector("path")
        const state = { turn: 0, spin: 0 } // turn follows the scroll, spin comes from hovering
        const redraw = () => line.setAttribute("d", swirlPath(state.turn + state.spin))
        gsap.to(state, {
            turn: -Math.PI * 5,
            ease: "none",
            onUpdate: redraw,
            scrollTrigger: { trigger: svg, start: "top bottom", end: "bottom top", scrub: 1.2 },
        })

        // Hovering the button or the tornado gives it a whirl that slows down by itself
        const box = svg.closest(".submit")
        if (box && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
            const whirl = () =>
                gsap.to(state, { spin: state.spin - Math.PI * 6, duration: 2.2, ease: "power3.out", overwrite: "auto", onUpdate: redraw })
            ;[svg, box.querySelector("button")].forEach((el) => el.addEventListener("pointerenter", whirl))
        }
    })

    // The logo's own line, turned around its axis. Every point keeps its height and distance from the axis,
    // so after each full turn the line is exactly the drawn logo again.
    const logoLineTurner = (path) => {
        const total = path.getTotalLength()
        const count = 220
        const pts = Array.from({ length: count + 1 }, (_, i) => path.getPointAtLength((total * i) / count))
        // Where the line reaches its left and right edges: the outline of the funnel
        const edges = [0]
        for (let i = 1; i < count; i++) {
            if ((pts[i].x - pts[i - 1].x) * (pts[i + 1].x - pts[i].x) < 0) edges.push(i)
        }
        const outline = (side) => {
            const own = edges.filter((_, n) => n % 2 === side)
            return (i) => {
                const next = own.findIndex((e) => e >= i)
                if (next === 0) return pts[own[0]].x
                if (next < 0) return pts[own[own.length - 1]].x
                const [a, b] = [own[next - 1], own[next]]
                return pts[a].x + ((pts[b].x - pts[a].x) * (i - a)) / (b - a)
            }
        }
        const left = outline(0)
        const right = outline(1)
        const points = pts.map((p, i) => {
            const sweep = edges.filter((e) => e <= i).length - 1
            const radius = Math.max((right(i) - left(i)) / 2, 1)
            const across = Math.max(-1, Math.min(1, (p.x - (left(i) + right(i)) / 2) / radius))
            const angle = Math.PI * (sweep + 1) + Math.acos(sweep % 2 ? across : -across)
            return { x: p.x, y: p.y, radius, angle }
        })
        return (turn) =>
            "M" +
            points
                .map(({ x, y, radius, angle }) => {
                    const a = angle + turn
                    const dx = radius * (Math.cos(a) - Math.cos(angle))
                    const dy = radius * 0.17 * (Math.sin(a) - Math.sin(angle))
                    return (x + dx).toFixed(1) + " " + (y + dy).toFixed(1)
                })
                .join("L")
    }
    const spinLogoLine = (path, target) => {
        const drawn = path.getAttribute("d")
        const turned = logoLineTurner(path)
        const state = { turn: 0 }
        let goal = 0
        const redraw = () => path.setAttribute("d", turned(state.turn))
        target.addEventListener("pointerenter", () => {
            goal = Math.PI * 2 * (Math.round(state.turn / (Math.PI * 2)) - 3)
            gsap.to(state, {
                turn: goal,
                duration: 2.2,
                ease: "power3.out",
                overwrite: true,
                onUpdate: redraw,
                onComplete: () => path.setAttribute("d", drawn),
            })
        })
    }
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        document.querySelectorAll(".btn-tornado").forEach((btn) => spinLogoLine(btn.querySelector("path"), btn))

        // The header logo is an image. Its drawing goes into the page so that the line can move.
        const logo = document.querySelector("header .wordmark")
        const picture = logo && logo.querySelector("img")
        if (picture) {
            fetch(picture.src)
                .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
                .then((text) => {
                    const svg = document.importNode(new DOMParser().parseFromString(text, "image/svg+xml").documentElement, true)
                    const line = svg.querySelector("g[mask] path")
                    if (!line) return
                    svg.querySelector("title")?.remove() // the link has its own label
                    svg.setAttribute("aria-hidden", "true")
                    picture.replaceWith(svg)
                    spinLogoLine(line, logo)
                })
                .catch(() => {}) // the image stays
        }

        // Tab icon: one slow turn after the page loads and after the form is sent. Chrome repaints a tab about every 200 ms at most,
        // so the turn is 8 separate icons, 240 ms apart. The last one is the normal icon file again.
        let iconBusy = false
        const spinTabIcon = async () => {
            if (iconBusy) return
            let icon = document.querySelector('link[rel="icon"]')
            const line = document.querySelector(".btn-tornado path") // the same line as in the icon
            if (!icon || !line) return
            iconBusy = true
            const file = icon.getAttribute("href")
            const drawing = await fetch(icon.href)
                .then((r) => (r.ok ? r.text() : ""))
                .catch(() => "")
            if (!drawing) return (iconBusy = false) // the icon stays still
            const turned = logoLineTurner(line)
            const show = (href) => {
                const next = icon.cloneNode()
                next.setAttribute("href", href)
                icon.replaceWith(next)
                icon = next
            }
            let step = 0
            const timer = setInterval(() => {
                step++
                if (step < 8) {
                    const svg = drawing.replace(/ d="[^"]*"/, ` d="${turned((-Math.PI * step) / 4)}"`)
                    return show("data:image/svg+xml," + encodeURIComponent(svg))
                }
                clearInterval(timer)
                show(file)
                iconBusy = false
            }, 240)
        }
        // In a background tab it waits until the page is looked at
        playTabIcon = () => {
            if (document.hidden) document.addEventListener("visibilitychange", playTabIcon, { once: true })
            else spinTabIcon()
        }
        if (document.readyState === "complete") playTabIcon()
        else window.addEventListener("load", playTabIcon, { once: true })
    }

    // "Jak to probíhá": scrolling draws the tornado, and each deliverable appears when the line reaches its peak.
    // Desktop: the section is pinned while this happens. Phones: it draws while the tall version scrolls past.
    const timeline = document.querySelector("[data-timeline]")
    const finish = document.querySelector("[data-finish]")
    if (timeline && finish) {
        const section = timeline.closest("section")
        const peaks = [...timeline.querySelectorAll(".peak")]
        const lines = timeline.querySelectorAll("path")
        let celebrated = false
        timeline.classList.add("timeline-live")

        // "hotovo!" writes itself and confetti in the three colours bursts, once
        const celebrate = (stage) => {
            finish.classList.add("is-on")
            if (celebrated) return
            celebrated = true
            const hand = finish.querySelector("[data-celebrate]")
            writeByHand(hand, hand.dataset.celebrate)
            gsap.from(finish.querySelector("h3"), { scale: 0.8, opacity: 0, duration: 0.8, ease: "back.out(2)" })
            const reach = Math.min(360, window.innerWidth * 0.45)
            for (let i = 0; i < 46; i++) {
                const bit = document.createElement("span")
                bit.className = "confetti"
                bit.setAttribute("aria-hidden", "true")
                bit.style.backgroundColor = ["#6f75ff", "#12b5a5", "#ff7d47", "#4f55c1"][i % 4]
                bit.style.borderRadius = i % 3 ? "2px" : "50%"
                stage.append(bit)
                const time = gsap.utils.random(1.5, 2.4)
                gsap.set(bit, { scale: gsap.utils.random(0.6, 1.2) })
                gsap.to(bit, { x: gsap.utils.random(-reach, reach), rotation: gsap.utils.random(-540, 540), duration: time, ease: "power2.out" })
                gsap.timeline({ onComplete: () => bit.remove() })
                    .to(bit, { y: gsap.utils.random(-260, -80), duration: time * 0.38, ease: "power2.out" })
                    .to(bit, { y: gsap.utils.random(60, 200), duration: time * 0.62, ease: "power1.in" })
                    .to(bit, { opacity: 0, duration: time * 0.3 }, time * 0.7)
            }
        }

        const draw = (part, small) => {
            lines.forEach((line) => {
                line.style.strokeDasharray = "1000 1100"
                line.style.strokeDashoffset = 1015 * (1 - part)
            })
            peaks.forEach((peak) => {
                peak.classList.toggle("is-on", part >= Number(small ? peak.dataset.atSmall : peak.dataset.at))
            })
        }

        gsap.matchMedia().add({ wide: "(min-width: 1024px)", small: "(max-width: 1023px)" }, ({ conditions }) => {
            const { small } = conditions
            const drawn = { part: 0 }
            draw(0, small)
            if (small) {
                gsap.to(drawn, {
                    part: 1,
                    ease: "none",
                    onUpdate: () => draw(drawn.part, true),
                    scrollTrigger: { trigger: timeline, start: "top 72%", end: "bottom 78%", scrub: 0.8 },
                })
                ScrollTrigger.create({ trigger: finish, start: "top 68%", once: true, onEnter: () => celebrate(finish) })
                return
            }
            // The ending hangs below the scene, outside the pinned screen. A window too low for the tornado gets no pin.
            const scene = timeline.parentElement
            section.classList.add("story-pinned")
            const fits = section.offsetHeight <= window.innerHeight + 4
            section.classList.toggle("story-pinned", fits)
            const update = () => draw(drawn.part, false)
            if (!fits) {
                gsap.to(drawn, {
                    part: 1,
                    ease: "none",
                    onUpdate: update,
                    scrollTrigger: { trigger: timeline, start: "top 72%", end: "bottom 78%", scrub: 0.6 },
                })
                ScrollTrigger.create({ trigger: finish, start: "top 80%", once: true, onEnter: () => celebrate(timeline) })
                return
            }
            const slide = () => {
                const bottom = scene.offsetTop + scene.offsetHeight + finish.offsetHeight + 8
                return -Math.max(0, bottom + scene.offsetParent.offsetTop - window.innerHeight + 44)
            }
            gsap.timeline({
                scrollTrigger: {
                    trigger: section,
                    start: "top top",
                    end: "+=200%",
                    pin: true,
                    anticipatePin: 1,
                    scrub: 0.6,
                    refreshPriority: 1,
                    invalidateOnRefresh: true,
                },
                onUpdate() {
                    if (this.progress() > 0.78) celebrate(timeline)
                    else finish.classList.remove("is-on")
                },
            })
                .to(drawn, { part: 1, duration: 0.74, ease: "none", onUpdate: update })
                .to(scene, { y: slide, duration: 0.24, ease: "sine.inOut" }, 0.58)
                .to({}, { duration: 0.18 }) // the finished scene stays for a moment
            return () => section.classList.remove("story-pinned")
        })
        ScrollTrigger.sort()
        ScrollTrigger.refresh()
    }

    // "Klidná hlava": the meditating figure floats above its shadow. With the mouse over the card a glow breathes behind it.
    const calmIcon = document.querySelector(".plan-main .plan-icon")
    if (calmIcon) {
        const part = (name) => {
            const el = document.createElement("span")
            el.className = name
            el.setAttribute("aria-hidden", "true")
            calmIcon.prepend(el)
            return el
        }
        const shadow = part("plan-shadow")
        const glow = part("plan-glow")
        const float = gsap.timeline({ repeat: -1, yoyo: true, paused: true, defaults: { duration: 3, ease: "sine.inOut" } })
            .fromTo(calmIcon.querySelector("svg"), { y: -1 }, { y: -7 }, 0)
            .to(shadow, { scaleX: 0.6, opacity: 0.14 }, 0)
        // It rests while the card is off screen
        new IntersectionObserver(([entry]) => float.paused(!entry.isIntersecting)).observe(calmIcon)

        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
            const card = calmIcon.closest(".plan")
            card.addEventListener("pointerenter", () => {
                gsap.killTweensOf(glow)
                gsap.to(glow, { opacity: 1, scale: 1.1, duration: 1.4, ease: "sine.out" })
                gsap.to(glow, { opacity: 0.4, scale: 0.95, duration: 3, delay: 1.4, ease: "sine.inOut", repeat: -1, yoyo: true })
            })
            card.addEventListener("pointerleave", () => {
                gsap.killTweensOf(glow)
                gsap.to(glow, { opacity: 0, scale: 0.85, duration: 0.9, ease: "sine.inOut" })
            })
        }
    }

    // Opening a full feature list moves everything below it, so the scroll positions are measured again
    document.querySelectorAll(".plan-all").forEach((list) =>
        list.addEventListener("toggle", () => setTimeout(() => ScrollTrigger.refresh(), 400))
    )

    // Lenis: smooth mouse-wheel scrolling, on the same clock as GSAP. Phones keep their own scrolling.
    if (window.Lenis && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        const lenis = new Lenis({ autoRaf: false, lerp: 0.12, anchors: true })
        lenis.on("scroll", ScrollTrigger.update)
        gsap.ticker.add((time) => lenis.raf(time * 1000))
        gsap.ticker.lagSmoothing(0)
    }
}

// Terms with a definition: one card for the page, opened by hover, keyboard focus or tap
const terms = document.querySelectorAll(".term")
if (terms.length) {
    const card = document.createElement("div")
    card.className = "term-card"
    card.id = "term-card"
    card.setAttribute("role", "tooltip")
    document.body.append(card)
    let current = null
    let closing = 0
    const close = () => {
        card.classList.remove("is-open")
        current?.removeAttribute("aria-describedby")
        current = null
    }
    const closeSoon = () => (closing = setTimeout(close, 200)) // time to move the mouse onto the card
    // The card stays with its term while the page moves, and closes when the term leaves the screen or slides under the header
    const place = () => {
        if (!current) return
        const at = current.getBoundingClientRect()
        if (at.top < 50 || at.bottom > window.innerHeight) return close()
        // In the price lists the terms sit under each other, so on wide screens the card opens beside the word, not over the next one
        if (current.closest(".plan") && window.innerWidth >= 1024) {
            const right = at.right + 14
            card.style.left = `${right + card.offsetWidth > document.documentElement.clientWidth - 16 ? at.left - card.offsetWidth - 14 : right}px`
            card.style.top = `${Math.min(Math.max(70, at.top - 14), window.innerHeight - card.offsetHeight - 8)}px`
            return
        }
        const left = Math.min(Math.max(16, at.left), document.documentElement.clientWidth - card.offsetWidth - 16)
        const below = at.bottom + 10
        card.style.left = `${left}px`
        card.style.top = `${below + card.offsetHeight > window.innerHeight - 8 ? at.top - card.offsetHeight - 10 : below}px`
    }
    const open = (term) => {
        clearTimeout(closing)
        if (current === term) return
        close()
        current = term
        const name = document.createElement("strong")
        name.textContent = term.dataset.name || term.textContent
        card.replaceChildren(name, term.dataset.term)
        term.setAttribute("aria-describedby", card.id)
        place()
        card.classList.add("is-open")
    }
    terms.forEach((term) => {
        term.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && open(term))
        term.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && closeSoon())
        term.addEventListener("focus", () => open(term))
        term.addEventListener("blur", close)
        term.addEventListener("click", () => open(term))
    })
    card.addEventListener("pointerenter", () => clearTimeout(closing))
    card.addEventListener("pointerleave", closeSoon)
    document.addEventListener("pointerdown", (e) => !e.target.closest(".term, .term-card") && close())
    document.addEventListener("keydown", (e) => e.key === "Escape" && close())
    window.addEventListener("scroll", place, { passive: true })
}

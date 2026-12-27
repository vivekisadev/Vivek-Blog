"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import { CheckCircle2, AlertCircle, X } from "lucide-react"

interface StartPublishingArgs {
  title: string
  type: "post" | "note"
  isEditMode?: boolean
  redirectTo: string
  formData: FormData
  action: (formData: FormData) => Promise<{ success: boolean; message: string }>
}

interface PublishingContextValue {
  isPublishing: boolean
  startPublishing: (args: StartPublishingArgs) => void
}

const PublishingContext = createContext<PublishingContextValue>({
  isPublishing: false,
  startPublishing: () => {},
})

export function usePublishingStatus() {
  return useContext(PublishingContext)
}

const POST_STEPS = [
  "Typesetting your essay...",
  "Etching ink-sketch cover plates...",
  "Indexing topics & SEO metadata...",
  "Binding pages to the press...",
  "Refreshing the front page...",
]

const NOTE_STEPS = [
  "Jotting down your workbench log...",
  "Formatting timestamps & links...",
  "Pinning note to timeline...",
]

export function PublishingStatusProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [status, setStatus] = useState<"idle" | "working" | "done" | "error">("idle")
  const [itemTitle, setItemTitle] = useState("")
  const [itemType, setItemType] = useState<"post" | "note">("post")
  const [stepIndex, setStepIndex] = useState(0)
  const [errorMessage, setErrorMessage] = useState("")

  const steps = itemType === "post" ? POST_STEPS : NOTE_STEPS

  // Cycle through Claude-style status lines while publishing
  useEffect(() => {
    if (status !== "working") return
    const interval = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % steps.length)
    }, 1250)
    return () => clearInterval(interval)
  }, [status, steps.length])

  const startPublishing = useCallback(
    ({ title, type, isEditMode, redirectTo, formData, action }: StartPublishingArgs) => {
      setItemTitle(title || (type === "post" ? "New Essay" : "Daily Log"))
      setItemType(type)
      setStepIndex(0)
      setErrorMessage("")
      setStatus("working")

      // Redirect immediately to the landing / target page
      router.push(redirectTo)

      // Run the server publish action in the background
      ;(async () => {
        // Ensure at least ~1.4s so the reader sees the smooth status indicator on arrival
        const minDelay = new Promise((r) => setTimeout(r, 1400))
        try {
          const [res] = await Promise.all([action(formData), minDelay])
          if (res.success) {
            if (!isEditMode) {
              try {
                localStorage.removeItem("blog-draft")
              } catch {}
            }
            router.refresh()
            setStatus("done")
            setTimeout(() => {
              setStatus((cur) => (cur === "done" ? "idle" : cur))
            }, 4000)
          } else {
            setErrorMessage(res.message || "Failed to publish")
            setStatus("error")
          }
        } catch (err: any) {
          setErrorMessage(err?.message || "Unexpected error while publishing")
          setStatus("error")
        }
      })()
    },
    [router]
  )

  return (
    <PublishingContext.Provider value={{ isPublishing: status === "working", startPublishing }}>
      {children}

      <AnimatePresence>
        {status !== "idle" && (
          <div className="fixed z-50 bottom-4 inset-x-4 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-96 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-auto px-4 py-3 rounded-2xl border border-[#E5E0D5] dark:border-zinc-700 bg-[#FCFBF8]/95 dark:bg-zinc-900/95 backdrop-blur-md shadow-xl flex items-center justify-between gap-3"
            >
              {status === "working" && (
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <motion.span
                    animate={{ rotate: [0, 90, 180, 270, 360], scale: [1, 1.18, 1] }}
                    transition={{ repeat: Infinity, duration: 2.4, ease: "linear" }}
                    className="text-[#DC3B26] text-base leading-none shrink-0 select-none"
                    aria-hidden="true"
                  >
                    ✦
                  </motion.span>
                  <div className="min-w-0 flex-1">
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={stepIndex}
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        transition={{ duration: 0.18 }}
                        className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate"
                      >
                        {steps[stepIndex]}
                      </motion.p>
                    </AnimatePresence>
                    <p className="font-editorial-mono text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                      Publishing &ldquo;{itemTitle}&rdquo;
                    </p>
                  </div>
                </div>
              )}

              {status === "done" && (
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      Published &ldquo;{itemTitle}&rdquo;
                    </p>
                    <p className="font-editorial-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                      Now live on your feed
                    </p>
                  </div>
                </div>
              )}

              {status === "error" && (
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-red-600 dark:text-red-400 truncate">
                      {errorMessage}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setStatus("idle")
                        router.push("/create")
                      }}
                      className="font-editorial-mono text-[10px] underline text-zinc-600 dark:text-zinc-300"
                    >
                      Return to saved draft &rarr;
                    </button>
                  </div>
                </div>
              )}

              {status !== "working" && (
                <button
                  type="button"
                  onClick={() => setStatus("idle")}
                  aria-label="Dismiss notification"
                  className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PublishingContext.Provider>
  )
}

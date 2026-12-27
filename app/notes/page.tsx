import { Metadata } from "next"
import { Layout } from "@/components/layout"
import { NotesPagination } from "@/components/notes-pagination"
import { getPaginatedNotesAction } from "@/app/actions/notes"
import { Footer } from "@/components/footer"
import { LogsHeroIllustration } from "@/components/editorial-illustrations"
import { SITE_NAME, SITE_URL } from "@/lib/seo"

const notesOgImage = `${SITE_URL}/og/notes.jpg?v=2`

export const metadata: Metadata = {
  title: "My Logs",
  description: "Daily observations, experiments, and notes from the workbench by Vivek Verma.",
  alternates: {
    canonical: "/notes",
  },
  openGraph: {
    title: `My Logs | ${SITE_NAME}`,
    description: "Daily observations, experiments, and notes from the workbench by Vivek Verma.",
    images: [{ url: notesOgImage, secureUrl: notesOgImage, width: 1800, height: 945, alt: `My Logs | ${SITE_NAME}`, type: "image/jpeg" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@vivekisadev",
    creator: "@vivekisadev",
    title: `My Logs | ${SITE_NAME}`,
    description: "Daily observations, experiments, and notes from the workbench by Vivek Verma.",
    images: [notesOgImage],
  },
}

export const revalidate = 60

export async function generateStaticParams() {
  const { totalPages } = await getPaginatedNotesAction(1, 7)
  return Array.from({ length: totalPages }, (_, i) => ({
    page: (i + 1).toString()
  }))
}

export default async function NotesPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }>
}) {
  const resolvedParams = await searchParams
  const currentPage = Number(resolvedParams?.page) || 1
  const { notes, total, totalPages } = await getPaginatedNotesAction(currentPage, 7)

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* Editorial Header */}
        <header className="pb-8 mb-8 border-b border-[#E5E0D5] dark:border-zinc-800 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-6 space-y-2">
            <h1 className="font-editorial text-5xl sm:text-6xl font-medium tracking-tight text-zinc-900 dark:text-zinc-100 leading-none">
              My <em className="italic font-normal text-[#DC3B26] md:text-inherit">Logs</em>
              <span className="text-[#DC3B26]">.</span>
            </h1>
            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400">
              Notes from the workbench.
            </p>
          </div>
          <div className="md:col-span-6">
            <div className="rounded-xl bg-[#F8F6F1] dark:bg-[#EFECE4] p-2">
              <LogsHeroIllustration />
            </div>
          </div>
        </header>

        <main className="max-w-4xl">
          <NotesPagination 
            initialNotes={notes}
            initialTotal={total}
            initialPage={currentPage}
            totalPages={totalPages}
          />
        </main>

        <Footer />
      </div>
    </Layout>
  )
}

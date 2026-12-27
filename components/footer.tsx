import { AUTHOR_NAME } from "@/lib/seo"

export function Footer() {
  return (
    <footer className="mt-10 pt-6 border-t border-[#E5E0D5] dark:border-zinc-800 w-full text-center">
      <div className="flex justify-center items-center text-zinc-500 dark:text-zinc-400 text-xs py-2">
        <p>© {new Date().getFullYear()} {AUTHOR_NAME}. All rights reserved.</p>
      </div>
    </footer>
  )
}
/*export function Footer() {
  return (
    <footer className="mt-4 pt-4 fixed bottom-0 left-0 w-full text-center text-zinc-400 dark:text-zinc-500 text-xs py-2 bg-white dark:bg-black">
      <div className="flex justify-center gap-4 items-center">
        <p>© {new Date().getFullYear()} Designed By Vivek</p>
      </div>
    </footer>
  );
}
*/
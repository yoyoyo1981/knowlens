import { Suspense } from "react"
import { Header } from "@/components/header"
import { SearchSection } from "@/components/search-section"
import { KnowledgeList } from "@/components/knowledge-list"
import { Sidebar } from "@/components/sidebar"

function MainContent() {
  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* メインコンテンツ */}
          <div className="flex-1 min-w-0">
            <SearchSection />
            <KnowledgeList />
          </div>

          {/* サイドバー */}
          <aside className="w-full lg:w-80 shrink-0">
            <Sidebar />
          </aside>
        </div>
      </main>
    </div>
  )
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <MainContent />
    </Suspense>
  )
}

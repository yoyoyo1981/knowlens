"use client"

import { useState, useRef } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Upload,
  FileText,
  FileIcon,
  CheckCircle,
  XCircle,
  Loader2,
} from "lucide-react"
import { uploadDocument } from "@/lib/api"
import { cn } from "@/lib/utils"

export default function UploadPage() {
  const [dragging, setDragging] = useState(false)
  const [uploadResult, setUploadResult] = useState<{
    status: "success" | "error"
    message: string
  } | null>(null)
  const [loading, setLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(true)
  }

  const handleDragLeave = () => {
    setDragging(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)

    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      await handleUpload(files[0])
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      await handleUpload(files[0])
    }
  }

  const handleUpload = async (file: File) => {
    if (!file.name.match(/\.(docx|pptx)$/i)) {
      setUploadResult({
        status: "error",
        message:
          "サポートされていないファイル形式です。.docx または .pptx ファイルをアップロードしてください。",
      })
      return
    }

    setLoading(true)
    setUploadResult(null)

    try {
      const result = await uploadDocument(file)
      setUploadResult({
        status: "success",
        message: `${result.filename} をアップロードしました。${result.chunks_added} チャンクがナレッジベースに追加されました。`,
      })
    } catch (error) {
      setUploadResult({
        status: "error",
        message:
          "アップロードに失敗しました。バックエンドサーバーが起動しているか確認してください。",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">資料追加</h1>
          <p className="text-muted-foreground">
            ドキュメントをアップロードしてナレッジベースを拡充
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>ナレッジ資料をアップロード</CardTitle>
            <CardDescription>
              Word (.docx) や PowerPoint (.pptx) ファイルをアップロードすると、
              自動的に内容が解析され、ナレッジベースに追加されます。
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Upload Area */}
            <div
              className={cn(
                "border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all",
                dragging
                  ? "border-primary bg-primary/5"
                  : "border-muted hover:border-primary/50 hover:bg-muted/50"
              )}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".docx,.pptx"
                onChange={handleFileSelect}
                className="hidden"
              />
              <div className="flex flex-col items-center gap-4">
                {loading ? (
                  <>
                    <Loader2 className="h-12 w-12 text-primary animate-spin" />
                    <p className="text-lg font-medium">アップロード中...</p>
                  </>
                ) : (
                  <>
                    <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                      <Upload className="h-8 w-8 text-primary" />
                    </div>
                    <div>
                      <p className="text-lg font-medium">
                        ファイルをドラッグ＆ドロップ
                      </p>
                      <p className="text-sm text-muted-foreground">
                        またはクリックして選択
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Supported Formats */}
            <div className="mt-6 flex items-center justify-center gap-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <FileText className="h-4 w-4" />
                <span>.docx</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <FileIcon className="h-4 w-4" />
                <span>.pptx</span>
              </div>
            </div>

            {/* Result */}
            {uploadResult && (
              <div
                className={cn(
                  "mt-6 p-4 rounded-lg flex items-start gap-3",
                  uploadResult.status === "success"
                    ? "bg-green-500/10 text-green-700 dark:text-green-400"
                    : "bg-red-500/10 text-red-700 dark:text-red-400"
                )}
              >
                {uploadResult.status === "success" ? (
                  <CheckCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                )}
                <p>{uploadResult.message}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tips */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-lg">アップロードのヒント</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>
                  社内マニュアルや研修資料など、テキストが多いドキュメントが適しています
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>
                  画像のみのスライドは解析できません。テキストを含むスライドを使用してください
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>
                  機密情報を含むファイルはアップロード前に確認してください
                </span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}

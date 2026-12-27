"use client"

import { useState, useRef, useEffect } from 'react'
import { getAvailableTags, parseMarkdown } from '@/app/actions/content'
import { uploadImage, uploadSimulationToDb } from '@/app/actions/upload'
import { MarkdownContent } from '@/components/markdown-content'
import { SketchyFilterDefs, SketchyImage } from '@/components/sketchy-image'
import { TitleHighlightEditor } from '@/components/title-highlight-editor'
import { usePublishingStatus } from '@/components/publishing-status-provider'
import { inferPostTopics } from '@/lib/topics'
import type { TitleHighlight } from '@/lib/title-highlights'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { FileText, StickyNote, Send, Bold, Italic, Link as LinkIcon, Image as ImageIcon, Code, List, Video, Globe, MonitorPlay, Save, FileCode, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { useRouter } from 'next/navigation'

export interface ContentFormProps {
  initialData?: {
    id?: string;
    type?: 'post' | 'note';
    title?: string;
    titleHighlights?: TitleHighlight[];
    coverImage?: string;
    tags?: string;
    content?: string;
    date?: string;
  };
  onSubmitAction: (formData: FormData) => Promise<{ success: boolean; message: string }>;
  isEditMode?: boolean;
}

export function ContentForm({ initialData, onSubmitAction, isEditMode = false }: ContentFormProps) {
  const [type, setType] = useState<'post' | 'note'>(initialData?.type || 'post')
  const [loading, setLoading] = useState(false)
  const [isPreview, setIsPreview] = useState(false)
  const [previewHtml, setPreviewHtml] = useState('')
  const [availableTags, setAvailableTags] = useState<string[]>([])
  const [suggestedTags, setSuggestedTags] = useState<string[]>([])
  const [titleText, setTitleText] = useState(initialData?.title || '')
  const [contentText, setContentText] = useState(initialData?.content || '')
  const [tagsText, setTagsText] = useState(initialData?.tags || '')
  const { startPublishing } = usePublishingStatus()
  const [titleHighlights, setTitleHighlights] = useState<TitleHighlight[]>(
    initialData?.titleHighlights || []
  )
  const [coverImage, setCoverImage] = useState(initialData?.coverImage || '')
  const [uploadingCover, setUploadingCover] = useState(false)
  const [coverUploadProgress, setCoverUploadProgress] = useState<number | null>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const initializedKeyRef = useRef<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const tagsInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  // Media embed dialog state
  const [embedDialogOpen, setEmbedDialogOpen] = useState(false)
  const [embedType, setEmbedType] = useState<'video' | 'iframe' | 'image'>('video')
  const [embedUrl, setEmbedUrl] = useState('')
  const [embedSelection, setEmbedSelection] = useState('')

  const handlePreviewToggle = async () => {
    if (!isPreview) {
      const content = textareaRef.current?.value || ''
      setPreviewHtml('<p className="text-zinc-500">Generating preview...</p>')
      setIsPreview(true)
      const html = await parseMarkdown(content)
      setPreviewHtml(html)
    } else {
      setIsPreview(false)
    }
  }

  useEffect(() => {
    getAvailableTags().then(tags => setAvailableTags(tags))

    const initKey = isEditMode ? `edit:${initialData?.id || ''}` : 'create'
    if (initializedKeyRef.current === initKey) {
      return
    }
    initializedKeyRef.current = initKey
    
    if (initialData) {
      if (textareaRef.current) textareaRef.current.value = initialData.content || ''
      setContentText(initialData.content || '')
      if (tagsInputRef.current) tagsInputRef.current.value = initialData.tags || ''
      setTagsText(initialData.tags || '')
      setCoverImage(initialData.coverImage || '')
      setTitleText(initialData.title || '')
      setTitleHighlights(initialData.titleHighlights || [])
      const titleInput = document.getElementById('title') as HTMLInputElement
      if (titleInput && initialData.title) titleInput.value = initialData.title
    } else {
      // Load draft from localStorage only in create mode
      const savedDraft = localStorage.getItem('blog-draft')
      if (savedDraft) {
        try {
          const draft = JSON.parse(savedDraft)
          if (draft.type) setType(draft.type)
          if (draft.coverImage) setCoverImage(draft.coverImage)
          if (draft.title) setTitleText(draft.title)
          if (draft.content) setContentText(draft.content)
          if (Array.isArray(draft.titleHighlights)) setTitleHighlights(draft.titleHighlights)
          if (textareaRef.current) textareaRef.current.value = draft.content || ''
          if (tagsInputRef.current) tagsInputRef.current.value = draft.tags || ''
          if (draft.tags) setTagsText(draft.tags)
          const titleInput = document.getElementById('title') as HTMLInputElement
          if (titleInput) titleInput.value = draft.title || ''
          toast.info('Draft restored', { description: 'Your unsaved content was loaded.' })
        } catch (e) {}
      }
    }
  }, [initialData])

  const refreshSuggestedTags = () => {
    const titleInput = document.getElementById('title') as HTMLInputElement | null
    const titleText = titleInput?.value || ''
    const bodyText = textareaRef.current?.value || ''
    if (!titleText.trim() && !bodyText.trim()) {
      setSuggestedTags([])
      return
    }
    const inferred = inferPostTopics(titleText, bodyText, [], 3)
    setSuggestedTags(inferred)
  }

  const saveDraft = () => {
    setContentText(textareaRef.current?.value || '')
    setTagsText(tagsInputRef.current?.value || '')
    refreshSuggestedTags()
    if (isEditMode) return // Don't autosave draft in edit mode
    const titleInput = document.getElementById('title') as HTMLInputElement
    const draft = {
      type,
      coverImage,
      titleHighlights,
      content: textareaRef.current?.value || '',
      tags: tagsInputRef.current?.value || '',
      title: titleInput?.value || ''
    }
    localStorage.setItem('blog-draft', JSON.stringify(draft))
  }

  const appendTag = (tag: string) => {
    if (!tagsInputRef.current) return
    const currentVal = tagsInputRef.current.value
    if (currentVal.length === 0) {
      tagsInputRef.current.value = tag
    } else if (currentVal.endsWith(',')) {
      tagsInputRef.current.value = `${currentVal} ${tag}`
    } else {
      tagsInputRef.current.value = `${currentVal}, ${tag}`
    }
    saveDraft()
  }

  const insertMarkdown = (prefix: string, suffix: string = '') => {
    const textarea = textareaRef.current
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const text = textarea.value
    const before = text.substring(0, start)
    const selected = text.substring(start, end)
    const after = text.substring(end)

    textarea.value = `${before}${prefix}${selected || (suffix ? 'text' : '')}${suffix}${after}`
    textarea.focus()
    textarea.setSelectionRange(start + prefix.length, start + prefix.length + (selected ? selected.length : (suffix ? 4 : 0)))
    saveDraft()
  }

  const openEmbedDialog = (mediaType: 'video' | 'iframe' | 'image') => {
    const textarea = textareaRef.current
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selected = textarea.value.substring(start, end)

    setEmbedType(mediaType)
    setEmbedSelection(selected || '')
    setEmbedUrl('')
    setEmbedDialogOpen(true)
  }

  const handleEmbedInsert = () => {
    if (!embedUrl.trim()) {
      toast.error('Please enter a URL')
      return
    }

    const textarea = textareaRef.current
    if (!textarea) return

    const label = embedSelection.trim() || (
      embedType === 'video' ? 'Watch video' : 
      embedType === 'iframe' ? 'Open simulation' : 
      'View image'
    )

    const emoji = embedType === 'video' ? '🎬' : embedType === 'iframe' ? '🌐' : '🖼️'

    const embedHtml = `\n<div class="media-popup" data-type="${embedType}" data-src="${embedUrl.trim()}" data-title="${label}">${emoji} ${label}</div>\n`

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const text = textarea.value
    const before = text.substring(0, start)
    const after = text.substring(end)

    textarea.value = `${before}${embedHtml}${after}`
    textarea.focus()

    const newCursorPos = start + embedHtml.length
    textarea.setSelectionRange(newCursorPos, newCursorPos)

    setEmbedDialogOpen(false)
    setEmbedUrl('')
    setEmbedSelection('')
    saveDraft()
    toast.success(`${embedType === 'video' ? 'Video' : embedType === 'iframe' ? 'Embed' : 'Image'} added!`)
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pastedText = e.clipboardData.getData('text')
    const isUrl = /^https?:\/\//.test(pastedText)
    
    if (isUrl) {
      const textarea = e.currentTarget
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      
      // If text is selected, wrap it in a link instead of replacing it
      if (start !== end) {
        e.preventDefault()
        const text = textarea.value
        const selected = text.substring(start, end)
        const before = text.substring(0, start)
        const after = text.substring(end)
        
        textarea.value = `${before}[${selected}](${pastedText})${after}`
        textarea.setSelectionRange(start, start + selected.length + pastedText.length + 4)
        saveDraft()
      }
    }
  }

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [imageUploadProgress, setImageUploadProgress] = useState<number | null>(null)

  const uploadWithProgress = (
    formData: FormData,
    onProgress: (percent: number) => void
  ): Promise<{ success: boolean; url?: string; message: string }> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', '/api/upload')

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.min(99, Math.round((event.loaded / event.total) * 100))
          onProgress(percent)
        }
      }

      xhr.onload = () => {
        onProgress(100)
        try {
          const data = JSON.parse(xhr.responseText)
          resolve(data)
        } catch {
          reject(new Error('Invalid server response'))
        }
      }

      xhr.onerror = () => reject(new Error('Network error during upload'))
      xhr.send(formData)
    })
  }

  const compressImageIfNeeded = async (file: File): Promise<File> => {
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.size <= 600_000) {
      return file
    }
    try {
      const bitmap = await createImageBitmap(file)
      const maxWidth = 1600
      const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(bitmap.width * scale)
      canvas.height = Math.round(bitmap.height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) return file
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.85)
      )
      if (!blob) return file
      return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' })
    } catch {
      return file
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0]
    if (!rawFile) return

    setUploadingImage(true)
    setImageUploadProgress(0)
    const file = await compressImageIfNeeded(rawFile)
    const formData = new FormData()
    formData.append('image', file)

    try {
      const res = await uploadWithProgress(formData, setImageUploadProgress)
      if (res.success && res.url) {
        insertMarkdown(`![${file.name.split('.')[0]}](${res.url})`)
        toast.success('Image uploaded successfully')
      } else {
        toast.error(res.message)
      }
    } catch (err: any) {
      toast.error('Failed to upload image')
    } finally {
      setUploadingImage(false)
      setImageUploadProgress(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const simFileInputRef = useRef<HTMLInputElement>(null)
  const [uploadingSim, setUploadingSim] = useState(false)

  const handleSimUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingSim(true)
    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await uploadSimulationToDb(formData)
      if (res.success) {
        const url = `${window.location.origin}/api/simulations/${res.id}`
        // Copy to clipboard
        await navigator.clipboard.writeText(url)
        toast.success('Simulation uploaded! Link copied to clipboard.', {
          description: 'You can now paste this URL into the "Embed Link" popup.'
        })
      } else {
        toast.error(res.message)
      }
    } catch (err: any) {
      toast.error('Failed to upload simulation')
    } finally {
      setUploadingSim(false)
      if (simFileInputRef.current) {
        simFileInputRef.current.value = ''
      }
    }
  }

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0]
    if (!rawFile) return

    setUploadingCover(true)
    setCoverUploadProgress(0)
    const file = await compressImageIfNeeded(rawFile)
    const formData = new FormData()
    formData.append('image', file)

    try {
      const res = await uploadWithProgress(formData, setCoverUploadProgress)
      if (res.success && res.url) {
        setCoverImage(res.url)
        toast.success('Cover image uploaded!')
      } else {
        toast.error(res.message)
      }
    } catch {
      toast.error('Failed to upload cover image')
    } finally {
      setUploadingCover(false)
      setTimeout(() => setCoverUploadProgress(null), 600)
      if (coverInputRef.current) {
        coverInputRef.current.value = ''
      }
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)

    const form = e.currentTarget
    const formData = new FormData(form)
    formData.set('type', type)
    formData.set('coverImage', coverImage)
    formData.set('titleHighlights', JSON.stringify(titleHighlights))
    if (initialData?.id) {
      formData.set('id', initialData.id)
    }

    const submittedTitle =
      type === 'post'
        ? (formData.get('title') as string) || titleText
        : 'Daily Log'

    const redirectTo = isEditMode
      ? type === 'post'
        ? `/posts/${initialData?.id}`
        : '/notes'
      : type === 'post'
        ? '/'
        : '/notes'

    startPublishing({
      title: submittedTitle,
      type,
      isEditMode,
      redirectTo,
      formData,
      action: onSubmitAction,
    })
  }

  const embedTypeConfig = {
    video: {
      title: 'Embed Video',
      placeholder: 'https://www.youtube.com/watch?v=... or embed URL',
      hint: 'Paste a YouTube, Vimeo, or any video embed URL',
      icon: '🎬',
    },
    iframe: {
      title: 'Embed Link / Simulation',
      placeholder: 'https://example.com/simulation',
      hint: 'Paste any URL to embed as an interactive popup',
      icon: '🌐',
    },
    image: {
      title: 'Embed Image Popup',
      placeholder: 'https://example.com/image.png',
      hint: 'Paste an image URL to show in a popup overlay',
      icon: '🖼️',
    },
  }

  const currentEmbedConfig = embedTypeConfig[embedType]

  return (
    <>
      <header className="mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 mb-2">
          {isEditMode ? `Edit ${type === 'post' ? 'Post' : 'Note'}` : `New ${type === 'post' ? 'Post' : 'Note'}`}
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {isEditMode ? 'Update your content in the digital garden.' : 'Publish your latest thoughts to the digital garden.'}
        </p>
      </header>
      
      {!isEditMode && (
        <div className="mb-8 flex gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-px">
          <button
            type="button"
            onClick={() => setType('post')}
            className={`flex items-center pb-3 text-sm font-medium transition-colors relative ${
              type === 'post' 
                ? 'text-zinc-900 dark:text-zinc-100' 
                : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300'
            }`}
          >
            <FileText className="w-4 h-4 mr-2" />
            Blog Post
            {type === 'post' && (
              <motion.div layoutId="activeTab" className="absolute -bottom-px left-0 right-0 h-0.5 bg-zinc-900 dark:bg-zinc-100" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setType('note')}
            className={`flex items-center pb-3 text-sm font-medium transition-colors relative ${
              type === 'note' 
                ? 'text-zinc-900 dark:text-zinc-100' 
                : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300'
            }`}
          >
            <StickyNote className="w-4 h-4 mr-2" />
            Daily Note
            {type === 'note' && (
              <motion.div layoutId="activeTab" className="absolute -bottom-px left-0 right-0 h-0.5 bg-zinc-900 dark:bg-zinc-100" />
            )}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
            <AnimatePresence mode="popLayout">
              {type === 'post' && (
                <motion.div
                  key="post-fields"
                  initial={{ opacity: 0, height: 0, y: -10 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  <div className="space-y-2">
                    <Label htmlFor="title" className="text-zinc-700 dark:text-zinc-300">Title</Label>
                    <Input 
                      id="title" 
                      name="title" 
                      onChange={(e) => {
                        setTitleText(e.target.value)
                        saveDraft()
                      }}
                      placeholder="What are you writing about?"
                      required 
                      defaultValue={initialData?.title}
                      className="h-12 bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800 focus-visible:ring-1 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-600 transition-all"
                    />
                    <TitleHighlightEditor
                      title={titleText}
                      highlights={titleHighlights}
                      onChange={setTitleHighlights}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="coverImage" className="text-zinc-700 dark:text-zinc-300">
                      Cover Image <span className="text-xs font-normal text-zinc-400">(optional)</span>
                    </Label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        id="coverImage"
                        name="coverImage"
                        value={coverImage}
                        onChange={(e) => {
                          setCoverImage(e.target.value)
                          saveDraft()
                        }}
                        placeholder="https://... or upload a cover image"
                        className="flex-1 bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800 focus-visible:ring-1 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-600 transition-all"
                      />
                      <input
                        type="file"
                        ref={coverInputRef}
                        onChange={handleCoverUpload}
                        accept="image/*"
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => coverInputRef.current?.click()}
                        disabled={uploadingCover}
                        className="shrink-0 tabular-nums"
                      >
                        <ImageIcon className="w-4 h-4 mr-2" />
                        {uploadingCover
                          ? `Uploading ${coverUploadProgress ?? 0}%`
                          : 'Upload Cover'}
                      </Button>
                      {coverImage && (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => setCoverImage('')}
                          className="shrink-0 text-zinc-500"
                        >
                          Clear
                        </Button>
                      )}
                    </div>
                    {uploadingCover && coverUploadProgress !== null && (
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                          <span>Uploading cover image...</span>
                          <span className="font-medium text-zinc-900 dark:text-zinc-100">
                            {coverUploadProgress}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full bg-[#DC3B26] transition-all duration-150"
                            style={{ width: `${coverUploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <div className="pt-2">
                      <p className="font-editorial-mono text-[10px] uppercase tracking-wider text-zinc-400 mb-1.5">
                        {coverImage ? 'Custom Cover Preview' : 'Auto Tag-Matched Poster Preview'}
                      </p>
                      <SketchyImage
                        src={coverImage}
                        tags={
                          tagsText.trim()
                            ? tagsText.split(',').map((t) => t.trim()).filter(Boolean)
                            : suggestedTags
                        }
                        decorative={false}
                        alt="Cover preview"
                        variant="thumbnail"
                        className="w-56"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tags" className="text-zinc-700 dark:text-zinc-300">Tags</Label>
                    <Input 
                      id="tags" 
                      name="tags" 
                      ref={tagsInputRef}
                      onChange={saveDraft}
                      placeholder="e.g. React, WebDev, Life (comma-separated)" 
                      defaultValue={initialData?.tags}
                      className="bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800 focus-visible:ring-1 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-600 transition-all"
                    />
                    {suggestedTags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#DC3B26]">
                          <Sparkles className="w-3 h-3" />
                          Suggested:
                        </span>
                        {suggestedTags.map((tag) => (
                          <button
                            key={`suggested-${tag}`}
                            type="button"
                            onClick={() => appendTag(tag)}
                            className="text-xs bg-[#DC3B26]/10 text-[#DC3B26] border border-[#DC3B26]/30 px-2 py-1 rounded-md hover:bg-[#DC3B26]/20 transition-colors"
                          >
                            + {tag}
                          </button>
                        ))}
                      </div>
                    )}
                    {availableTags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {availableTags.map(tag => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => appendTag(tag)}
                            className="text-xs bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-2 py-1 rounded-md hover:bg-zinc-300 dark:hover:bg-zinc-700 transition-colors"
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            
            <div className="space-y-2">
              <Label htmlFor="date" className="text-zinc-700 dark:text-zinc-300">Publish Date</Label>
              <Input 
                id="date" 
                name="date" 
                type="date" 
                required 
                defaultValue={initialData?.date || new Date().toISOString().split('T')[0]} 
                className="bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800 focus-visible:ring-1 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-600 transition-all w-full sm:w-auto"
              />
            </div>
            
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center justify-between w-full sm:w-auto">
                  <Label htmlFor="content" className="text-zinc-700 dark:text-zinc-300 mr-4">Content</Label>
                  <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 rounded-md p-0.5">
                    <button
                      type="button"
                      onClick={() => isPreview && handlePreviewToggle()}
                      className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors ${!isPreview ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-sm' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'}`}
                    >
                      Write
                    </button>
                    <button
                      type="button"
                      onClick={() => !isPreview && handlePreviewToggle()}
                      className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors ${isPreview ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-sm' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'}`}
                    >
                      Preview
                    </button>
                  </div>
                </div>
                {!isPreview && (
                  <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-md overflow-x-auto overflow-y-hidden pb-1 sm:pb-1 w-full sm:w-auto justify-start sm:justify-end no-scrollbar">
                  <button type="button" onClick={() => insertMarkdown('**', '**')} className="p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded text-zinc-600 dark:text-zinc-300" title="Bold">
                    <Bold className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => insertMarkdown('_', '_')} className="p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded text-zinc-600 dark:text-zinc-300" title="Italic">
                    <Italic className="w-4 h-4" />
                  </button>
                  <div className="w-px h-4 bg-zinc-300 dark:bg-zinc-700 mx-1" />
                  <button type="button" onClick={() => insertMarkdown('[', '](url)')} className="p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded text-zinc-600 dark:text-zinc-300" title="Link">
                    <LinkIcon className="w-4 h-4" />
                  </button>
                  
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleImageUpload} 
                    accept="image/*" 
                    className="hidden" 
                  />
                  <button 
                    type="button" 
                    onClick={() => fileInputRef.current?.click()} 
                    disabled={uploadingImage}
                    className={`px-1.5 py-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1 tabular-nums ${uploadingImage ? 'opacity-70 cursor-wait' : ''}`} 
                    title="Upload Image"
                  >
                    {uploadingImage ? (
                      <span className="text-[11px] font-medium">{imageUploadProgress ?? 0}%</span>
                    ) : (
                      <ImageIcon className="w-4 h-4" />
                    )}
                  </button>
                  <input 
                    type="file" 
                    ref={simFileInputRef} 
                    onChange={handleSimUpload} 
                    accept=".html" 
                    className="hidden" 
                  />
                  <button 
                    type="button" 
                    onClick={() => simFileInputRef.current?.click()} 
                    disabled={uploadingSim}
                    className={`p-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 rounded text-zinc-600 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 ${uploadingSim ? 'opacity-50 cursor-wait' : ''}`} 
                    title="Upload HTML Simulation (to DB)"
                  >
                    {uploadingSim ? (
                      <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    ) : (
                      <FileCode className="w-4 h-4" />
                    )}
                  </button>
                  <div className="w-px h-4 bg-zinc-300 dark:bg-zinc-700 mx-1" />
                  <button type="button" onClick={() => insertMarkdown('\n- ')} className="p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded text-zinc-600 dark:text-zinc-300" title="List">
                    <List className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => insertMarkdown('\n```\n', '\n```\n')} className="p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded text-zinc-600 dark:text-zinc-300" title="Code Block">
                    <Code className="w-4 h-4" />
                  </button>

                  {/* ─── Media Embed Buttons ─── */}
                  <div className="w-px h-4 bg-zinc-300 dark:bg-zinc-700 mx-1" />
                  <button 
                    type="button" 
                    onClick={() => openEmbedDialog('video')} 
                    className="p-1.5 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded text-zinc-600 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors" 
                    title="Embed Video"
                  >
                    <Video className="w-4 h-4" />
                  </button>
                  <button 
                    type="button" 
                    onClick={() => openEmbedDialog('iframe')} 
                    className="p-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 rounded text-zinc-600 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors" 
                    title="Embed Link / Simulation"
                  >
                    <Globe className="w-4 h-4" />
                  </button>
                  <button 
                    type="button" 
                    onClick={() => openEmbedDialog('image')} 
                    className="p-1.5 hover:bg-amber-100 dark:hover:bg-amber-900/30 rounded text-zinc-600 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 transition-colors" 
                    title="Embed Image Popup"
                  >
                    <MonitorPlay className="w-4 h-4" />
                  </button>
                </div>
                )}
              </div>
              
              <div className={`min-h-[300px] bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-md p-6 overflow-x-hidden ${isPreview ? 'block' : 'hidden'}`}>
                {previewHtml ? <MarkdownContent content={previewHtml} /> : <p className="text-zinc-500 italic">No content to preview.</p>}
              </div>
              
              <Textarea 
                id="content" 
                name="content" 
                ref={textareaRef}
                onPaste={handlePaste}
                onChange={saveDraft}
                placeholder="Write your markdown content here... (Tip: Paste a URL over selected text to create a link!)"
                required={!isPreview}
                rows={12} 
                defaultValue={initialData?.content}
                className={`font-mono text-sm leading-relaxed resize-y bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800 focus-visible:ring-1 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-600 transition-all p-4 mt-2 ${isPreview ? 'hidden' : 'block'}`} 
              />
            </div>
            
            <div className="pt-6 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-editorial-mono text-zinc-500 dark:text-zinc-400">
                {(type === 'note' || titleText.trim().length > 0) && contentText.trim().length > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    All required fields filled — ready to publish
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    Fill in {type === 'post' && !titleText.trim() ? 'title & ' : ''}content to publish
                  </span>
                )}
              </div>
              <Button 
                type="submit" 
                disabled={loading || uploadingCover || uploadingImage}
                className="w-full sm:w-auto h-11 px-8 bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:hover:bg-white dark:text-zinc-900 transition-colors"
              >
                {loading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {isEditMode ? 'Updating...' : 'Publishing...'}
                  </span>
                ) : (
                  <span className="flex items-center">
                    {isEditMode ? 'Save Changes' : `Publish ${type === 'post' ? 'Post' : 'Note'}`}
                    {isEditMode ? <Save className="ml-2 w-4 h-4" /> : <Send className="ml-2 w-4 h-4" />}
                  </span>
                )}
              </Button>
            </div>
          </form>

      {/* ─── Media Embed URL Prompt Dialog ─── */}
      <Dialog open={embedDialogOpen} onOpenChange={setEmbedDialogOpen}>
        <DialogContent className="sm:max-w-md bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100">
              <span className="text-lg">{currentEmbedConfig.icon}</span>
              {currentEmbedConfig.title}
            </DialogTitle>
            <DialogDescription className="text-zinc-500 dark:text-zinc-400">
              {currentEmbedConfig.hint}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 pt-2">
            {embedSelection && (
              <div className="text-sm">
                <span className="text-zinc-500 dark:text-zinc-400">Selected text: </span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                  {embedSelection}
                </span>
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="embed-url" className="text-zinc-700 dark:text-zinc-300 text-sm">URL</Label>
              <Input
                id="embed-url"
                value={embedUrl}
                onChange={(e) => setEmbedUrl(e.target.value)}
                placeholder={currentEmbedConfig.placeholder}
                className="bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700 focus-visible:ring-1 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-600"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleEmbedInsert()
                  }
                }}
                autoFocus
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEmbedDialogOpen(false)}
                className="border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleEmbedInsert}
                className="bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:hover:bg-white dark:text-zinc-900"
              >
                Insert
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

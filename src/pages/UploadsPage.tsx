import { useState, useRef, useCallback, useEffect } from 'react'
import { Play, Square, Trash2, Music, FileAudio, Plus } from 'lucide-react'
import { clsx } from 'clsx'
import { audioEngine } from '../services/audio/AudioEngine'
import { useAudioStore } from '../store/audioStore'
import { useSettingsStore } from '../store/settingsStore'
import { Sound } from '../types/sound'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { invoke } from '@tauri-apps/api/core'
import { toast } from 'sonner'
import { useSoundsStore } from '../store/soundsStore'

// ── Persistent uploads store (survives app close) ──
interface UploadedSound {
  id: string
  title: string
  fileName: string
  filePath: string // Path on disk provided by Tauri
  size: number
  addedAt: number
}

interface UploadsStore {
  uploads: UploadedSound[]
  add: (sound: UploadedSound) => void
  remove: (id: string) => void
}

const useUploadsStore = create<UploadsStore>()(
  persist(
    (set) => ({
      uploads: [],
      add: (sound) => set((s) => ({ uploads: [sound, ...s.uploads] })),
      remove: (id) =>
        set((s) => ({ uploads: s.uploads.filter((u) => u.id !== id) })),
    }),
    { name: 'sounddock-uploads' }
  )
)

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

async function convertFileToBytes(file: File): Promise<number[]> {
  const buffer = await file.arrayBuffer()
  return Array.from(new Uint8Array(buffer))
}

export function UploadsPage() {
  const { uploads, add, remove } = useUploadsStore()
  const { registerSounds } = useSoundsStore()
  const { addPlaying, removePlaying, addToRecent } = useAudioStore()
  const { masterVolume } = useSettingsStore()

  // Register uploads in global registry for hotkeys
  useEffect(() => {
    if (uploads.length > 0) {
      const mappedSounds: Sound[] = uploads.map(u => ({
        id: u.id,
        title: u.title,
        mp3Url: u.filePath,
        pageUrl: '',
        isCached: true,
        isFavorited: false,
        isPlaying: false,
        cachedPath: u.filePath,
        source: 'upload'
      }))
      registerSounds(mappedSounds)
    }
  }, [uploads, registerSounds])

  const [playingId, setPlayingId] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const processFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('audio/')) return
      
      setIsUploading(true)
      const id = `upload_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
      
      try {
        const bytes = await convertFileToBytes(file)
        
        // Save to app data folder via Tauri
        const filePath: string = await invoke('save_upload_sound', {
          id,
          fileName: file.name,
          bytes
        })

        const uploadedSound: UploadedSound = {
          id,
          title: file.name.replace(/\.[^/.]+$/, ''), // strip extension
          fileName: file.name,
          filePath,
          size: file.size,
          addedAt: Date.now(),
        }
        
        add(uploadedSound)
        toast.success(`Uploaded ${uploadedSound.title}`)
      } catch (err) {
        console.error('Upload failed:', err)
        toast.error(`Failed to upload ${file.name}`)
      } finally {
        setIsUploading(false)
      }
    },
    [add]
  )

  const handleFiles = (files: FileList | null) => {
    if (!files) return
    Array.from(files).forEach(processFile)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    handleFiles(e.dataTransfer.files)
  }

  const togglePlay = (upload: UploadedSound) => {
    const sound: Sound = {
      id: upload.id,
      title: upload.title,
      mp3Url: upload.filePath,
      pageUrl: '',
      isCached: true,
      isFavorited: false,
      isPlaying: false,
      cachedPath: upload.filePath,
      source: 'upload',
    }

    if (playingId === upload.id) {
      audioEngine.stop(upload.id)
      removePlaying(upload.id)
      setPlayingId(null)
    } else {
      if (playingId) {
        audioEngine.stop(playingId)
        removePlaying(playingId)
      }
      setPlayingId(upload.id)
      addToRecent(sound)
      addPlaying({ soundId: upload.id, startedAt: Date.now(), volume: masterVolume, howlId: 0 })
      audioEngine.play(sound, masterVolume, () => {
        removePlaying(upload.id)
        setPlayingId(null)
      })
    }
  }

  const handleDelete = async (upload: UploadedSound) => {
    if (playingId === upload.id) {
      audioEngine.stop(upload.id)
      removePlaying(upload.id)
      setPlayingId(null)
    }
    
    try {
      await invoke('delete_upload_sound', { path: upload.filePath })
      remove(upload.id)
      toast.info(`Deleted ${upload.title}`)
    } catch (err) {
      console.error('Delete failed:', err)
      remove(upload.id) // Still remove from UI even if file delete fails
    }
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/5 shrink-0 flex items-center justify-between">
        <div>
          <h1 className="font-mono text-lg font-medium text-white flex items-center gap-2">
            <Music className="size-4 text-accent" />
            My Sounds
          </h1>
          <p className="text-sm text-[#72767d] mt-0.5">
            {uploads.length} uploaded {uploads.length === 1 ? 'sound' : 'sounds'}
          </p>
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent/80 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
        >
          {isUploading ? <Plus className="size-4 animate-spin" /> : <Plus className="size-4" />}
          Add Sound
        </button>
      </div>

      {/* Drop zone */}
      <div className="px-6 pt-4 shrink-0">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={clsx(
            'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200',
            dragging
              ? 'border-accent bg-accent/10 scale-[1.01]'
              : 'border-white/10 hover:border-accent/50 hover:bg-white/5',
            isUploading && 'opacity-50 pointer-events-none'
          )}
        >
          <FileAudio className={clsx('size-10 mx-auto mb-3', dragging ? 'text-accent' : 'text-muted')} />
          <p className="text-sm font-medium text-white">
            {dragging ? 'Drop to add sounds' : 'Drop audio files here'}
          </p>
          <p className="text-xs text-muted mt-1">or click to browse · MP3, WAV, OGG, FLAC, M4A</p>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {/* Sound list */}
      <div className="flex-1 overflow-auto px-6 py-4">
        {uploads.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted">
            <Music className="size-12 mb-4 opacity-20" />
            <p className="text-sm">No sounds uploaded yet</p>
            <p className="text-xs mt-1">Add MP3, WAV, or any audio file above</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {uploads.map((upload) => {
              const isPlaying = playingId === upload.id
              return (
                <div
                  key={upload.id}
                  className={clsx(
                    'group rounded-xl p-4 flex flex-col gap-2 transition-all duration-200 relative select-none',
                    isPlaying
                      ? 'bg-[#1a2040] border border-accent shadow-glow-playing'
                      : 'bg-[#1e2535] border border-white/5 hover:border-white/15 hover:scale-[1.02]'
                  )}
                >
                  {/* Top: icon + delete */}
                  <div className="flex items-start justify-between">
                    <button
                      onClick={() => togglePlay(upload)}
                      className={clsx(
                        'flex items-center justify-center w-10 h-10 rounded-lg transition-all',
                        isPlaying
                          ? 'bg-accent text-white'
                          : 'bg-white/5 text-muted hover:bg-accent/20 hover:text-accent'
                      )}
                    >
                      {isPlaying ? (
                        <Square className="size-4 fill-current" />
                      ) : (
                        <Play className="size-4" />
                      )}
                    </button>
                    <button
                      onClick={() => handleDelete(upload)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-muted hover:text-[#ed4245]"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>

                  {/* Title */}
                  <div className="min-w-0">
                    <p
                      className={clsx(
                        'text-sm font-semibold truncate leading-snug',
                        isPlaying ? 'text-accent' : 'text-white'
                      )}
                    >
                      {upload.title}
                    </p>
                    <p className="text-xs text-muted mt-0.5">{formatSize(upload.size)}</p>
                  </div>

                  {/* Waveform if playing */}
                  {isPlaying && (
                    <div className="flex items-end gap-[2px] h-3">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className={`w-1 bg-accent rounded-full animate-wave-${i}`} />
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

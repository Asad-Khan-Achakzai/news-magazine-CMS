'use client'

// React Imports
import { useCallback, useEffect, useRef, useState } from 'react'

// Next Imports
import { useRouter } from 'next/navigation'

// MUI Imports
import Grid from '@mui/material/Grid'
import Tab from '@mui/material/Tab'
import TabContext from '@mui/lab/TabContext'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'

// Third-party Imports
import { toast } from 'react-toastify'

// Component Imports
import TranslationEditor from '@views/stories/TranslationEditor'
import CreateTranslationPanel from '@views/stories/CreateTranslationPanel'
import SharedSettings from '@views/stories/SharedSettings'
import WorkflowPanel from '@views/stories/WorkflowPanel'

// Lib Imports
import { api } from '@/libs/api'
import { LANGUAGES, STATUS_COLORS, STATUS_LABELS } from '@/configs/editorial'

const StoryEditor = ({ storyId }) => {
  const router = useRouter()

  const [story, setStory] = useState(null)
  const [translations, setTranslations] = useState({})
  const [activeTab, setActiveTab] = useState('en')
  const [loading, setLoading] = useState(true)

  // Per-language autosave flush, registered by each TranslationEditor so the
  // Preview button can force-save pending edits first.
  const saveNowRef = useRef({})

  const load = useCallback(async () => {
    setLoading(true)

    try {
      const res = await api.get(`/stories/${storyId}`)

      setStory(res.data.story)
      setTranslations(res.data.translations)
    } catch (err) {
      if (err.response?.status === 404) {
        toast.error('Story not found')
        router.replace('/stories')

        return
      }

      toast.error('Failed to load the story')
    } finally {
      setLoading(false)
    }
  }, [storyId, router])

  useEffect(() => {
    load()
  }, [load])

  const handleTranslationCreated = translation => {
    setTranslations(current => ({ ...current, [translation.language]: translation }))
  }

  if (loading || !story) {
    return (
      <div className='flex items-center justify-center bs-[400px]'>
        <CircularProgress />
      </div>
    )
  }

  const headline = translations.en?.title || translations.ur?.title || translations.ps?.title || 'Untitled story'

  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <div className='flex items-center justify-between flex-wrap gap-4'>
          <div>
            <Typography variant='h4'>{headline}</Typography>
            <Typography variant='body2' color='text.secondary'>
              Each language publishes independently — edit and manage them from the tabs below.
            </Typography>
          </div>
          <Button variant='tonal' color='secondary' startIcon={<i className='tabler-arrow-left' />} onClick={() => router.push('/stories')}>
            All Stories
          </Button>
        </div>
      </Grid>

      <Grid size={{ xs: 12, lg: 8 }}>
        <TabContext value={activeTab}>
          <TabList onChange={(_event, value) => setActiveTab(value)} aria-label='Story languages'>
            {LANGUAGES.map(lang => {
              const translation = translations[lang.code]

              return (
                <Tab
                  key={lang.code}
                  value={lang.code}
                  label={
                    <div className='flex items-center gap-2'>
                      <span>{lang.label}</span>
                      {translation ? (
                        <Chip
                          size='small'
                          variant='tonal'
                          color={STATUS_COLORS[translation.status] || 'default'}
                          label={STATUS_LABELS[translation.status] || translation.status}
                        />
                      ) : (
                        <Chip size='small' variant='tonal' label='Not created' />
                      )}
                    </div>
                  }
                />
              )
            })}
          </TabList>
          {LANGUAGES.map(lang => (
            <TabPanel key={lang.code} value={lang.code} className='p-0 pbs-6'>
              {translations[lang.code] ? (
                <>
                  <WorkflowPanel
                    translation={translations[lang.code]}
                    onChanged={load}
                    onBeforePreview={() => saveNowRef.current[lang.code]?.()}
                  />
                  <TranslationEditor
                    translation={translations[lang.code]}
                    language={lang}
                    onTranslationChange={updated =>
                      setTranslations(current => ({ ...current, [lang.code]: { ...current[lang.code], ...updated } }))
                    }
                    onReload={load}
                    registerSaveNow={fn => {
                      saveNowRef.current[lang.code] = fn
                    }}
                  />
                </>
              ) : (
                <CreateTranslationPanel
                  storyId={story.id}
                  language={lang}
                  sourceTranslation={translations.en}
                  onCreated={handleTranslationCreated}
                />
              )}
            </TabPanel>
          ))}
        </TabContext>
      </Grid>

      <Grid size={{ xs: 12, lg: 4 }}>
        <SharedSettings story={story} onStoryChange={setStory} onReload={load} />
      </Grid>
    </Grid>
  )
}

export default StoryEditor

'use client'

// React Imports
import { useCallback, useEffect, useState } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Tab from '@mui/material/Tab'
import TabContext from '@mui/lab/TabContext'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'
import Grid from '@mui/material/Grid'

// Third-party Imports
import { toast } from 'react-toastify'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import ArticlePicker from '@views/homepage/ArticlePicker'

// Lib Imports
import { api } from '@/libs/api'
import { LANGUAGES } from '@/configs/editorial'

const SLOT_LABELS = { lead: 'Lead story', featured: 'Featured stories' }

const LanguageHomepage = ({ language }) => {
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(null)
  const [publishedAt, setPublishedAt] = useState(null)
  const [config, setConfig] = useState({ lead: null, featured: [], sections: [] })
  const [titles, setTitles] = useState({}) // translationId -> title, for display
  const [categories, setCategories] = useState([])
  const [picker, setPicker] = useState(null) // { slot: 'lead' | 'featured' | sectionIndex }
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)

  const rememberTitle = item => setTitles(current => ({ ...current, [item._id]: item.title }))

  const load = useCallback(async () => {
    setLoading(true)

    try {
      const [homepageRes, categoriesRes] = await Promise.all([
        api.get('/homepage', { params: { language: language.code } }),
        api.get('/categories')
      ])

      const draft = homepageRes.data.draft || { lead: null, featured: [], sections: [] }

      setConfig({
        lead: draft.lead || null,
        featured: draft.featured || [],
        sections: (draft.sections || []).map(section => ({
          categoryId: section.categoryId,
          mode: section.mode || 'auto',
          translationIds: section.translationIds || [],
          limit: section.limit || 4
        }))
      })
      setVersion(homepageRes.data.version)
      setPublishedAt(homepageRes.data.publishedAt)
      setCategories(categoriesRes.data.items)
      setDirty(false)

      // Resolve titles for referenced articles.
      const ids = [draft.lead, ...(draft.featured || []), ...(draft.sections || []).flatMap(s => s.translationIds || [])].filter(Boolean)

      if (ids.length > 0) {
        const res = await api.get('/translations', { params: { language: language.code, status: 'published' } })

        const map = {}

        res.data.items.forEach(item => {
          map[item._id] = item.title
        })
        setTitles(map)
      }
    } catch {
      toast.error('Failed to load homepage configuration')
    } finally {
      setLoading(false)
    }
  }, [language.code])

  useEffect(() => {
    load()
  }, [load])

  const update = updater => {
    setConfig(current => {
      const next = typeof updater === 'function' ? updater(current) : updater

      return next
    })
    setDirty(true)
  }

  const saveDraft = async ({ silent = false } = {}) => {
    setBusy(true)

    try {
      const res = await api.put('/homepage/draft', { language: language.code, version, config })

      setVersion(res.data.version)
      setDirty(false)

      if (!silent) toast.success('Draft saved')

      return res.data.version
    } catch (err) {
      if (err.response?.status === 409) {
        toast.error('Someone else edited the homepage. Reloading the latest draft.')
        load()
      } else {
        toast.error(err.response?.data?.error?.message || 'Failed to save draft')
      }

      throw err
    } finally {
      setBusy(false)
    }
  }

  const publish = async () => {
    setBusy(true)

    try {
      // Save the draft first so what you see is exactly what publishes.
      let currentVersion = version

      if (dirty) currentVersion = await saveDraft({ silent: true })

      const res = await api.post('/homepage/publish', { language: language.code, version: currentVersion })

      setVersion(res.data.version)
      setPublishedAt(new Date().toISOString())
      toast.success(`Homepage (${language.label}) published`)
    } catch (err) {
      const details = err.response?.data?.error?.details

      if (details?.invalidTranslationIds) {
        toast.error('The draft references articles that are no longer published. Remove them and retry.')
      } else if (err.response?.status !== 409) {
        toast.error(err.response?.data?.error?.message || 'Failed to publish homepage')
      }
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className='flex justify-center plb-12'>
        <CircularProgress />
      </div>
    )
  }

  const articleChip = (id, onRemove) => (
    <Chip
      key={id}
      className='max-is-full'
      label={titles[id] || `Article ${String(id).slice(-6)}`}
      onDelete={onRemove}
      variant='tonal'
      color='primary'
    />
  )

  return (
    <div className='flex flex-col gap-5'>
      <div className='flex items-center justify-between flex-wrap gap-3'>
        <div className='flex items-center gap-3'>
          {publishedAt ? (
            <Typography variant='body2' color='text.secondary'>
              Last published {new Date(publishedAt).toLocaleString()}
            </Typography>
          ) : (
            <Chip size='small' variant='tonal' color='warning' label='Never published — website falls back to latest articles' />
          )}
          {dirty && <Chip size='small' variant='tonal' color='warning' label='Unsaved changes' />}
        </div>
        <div className='flex gap-2'>
          <Button variant='tonal' disabled={busy || !dirty} onClick={() => saveDraft()}>
            Save draft
          </Button>
          <Button variant='contained' color='success' disabled={busy} onClick={publish}>
            Publish homepage
          </Button>
        </div>
      </div>

      <Grid container spacing={5}>
        {/* Lead */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardHeader title={SLOT_LABELS.lead} subheader='The main story at the top of the homepage' />
            <CardContent className='flex flex-col gap-3'>
              {config.lead ? (
                articleChip(config.lead, () => update(c => ({ ...c, lead: null })))
              ) : (
                <Typography color='text.secondary'>No lead story selected — the latest article will be used.</Typography>
              )}
              <div>
                <Button size='small' variant='tonal' onClick={() => setPicker({ slot: 'lead' })}>
                  {config.lead ? 'Replace lead' : 'Choose lead story'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </Grid>

        {/* Featured */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardHeader title={SLOT_LABELS.featured} subheader='Up to 8 stories in the featured grid' />
            <CardContent className='flex flex-col gap-3'>
              <div className='flex flex-wrap gap-2'>
                {config.featured.length === 0 && (
                  <Typography color='text.secondary'>Empty — the latest articles will be used.</Typography>
                )}
                {config.featured.map(id =>
                  articleChip(id, () => update(c => ({ ...c, featured: c.featured.filter(f => f !== id) })))
                )}
              </div>
              <div>
                <Button
                  size='small'
                  variant='tonal'
                  disabled={config.featured.length >= 8}
                  onClick={() => setPicker({ slot: 'featured' })}
                >
                  Add featured story
                </Button>
              </div>
            </CardContent>
          </Card>
        </Grid>

        {/* Sections */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardHeader
              title='Category sections'
              subheader='Each section shows a category block; auto mode always shows the latest published articles'
              action={
                <Button
                  size='small'
                  variant='tonal'
                  startIcon={<i className='tabler-plus' />}
                  disabled={config.sections.length >= 10 || categories.length === 0}
                  onClick={() =>
                    update(c => ({
                      ...c,
                      sections: [...c.sections, { categoryId: categories[0]?._id, mode: 'auto', translationIds: [], limit: 4 }]
                    }))
                  }
                >
                  Add section
                </Button>
              }
            />
            <CardContent className='flex flex-col gap-4'>
              {config.sections.length === 0 && (
                <Typography color='text.secondary'>No sections configured.</Typography>
              )}
              {config.sections.map((section, index) => (
                <div key={index} className='flex flex-col gap-3'>
                  {index > 0 && <Divider />}
                  <div className='flex items-center gap-3 flex-wrap'>
                    <CustomTextField
                      select
                      label='Category'
                      className='is-[220px]'
                      value={section.categoryId || ''}
                      onChange={e =>
                        update(c => {
                          const sections = [...c.sections]

                          sections[index] = { ...sections[index], categoryId: e.target.value }

                          return { ...c, sections }
                        })
                      }
                    >
                      {categories.map(category => (
                        <MenuItem key={category._id} value={category._id}>
                          {category.name?.en}
                        </MenuItem>
                      ))}
                    </CustomTextField>
                    <CustomTextField
                      select
                      label='Mode'
                      className='is-[140px]'
                      value={section.mode}
                      onChange={e =>
                        update(c => {
                          const sections = [...c.sections]

                          sections[index] = { ...sections[index], mode: e.target.value }

                          return { ...c, sections }
                        })
                      }
                    >
                      <MenuItem value='auto'>Auto (latest)</MenuItem>
                      <MenuItem value='manual'>Manual</MenuItem>
                    </CustomTextField>
                    <CustomTextField
                      type='number'
                      label='Articles'
                      className='is-[100px]'
                      value={section.limit}
                      onChange={e =>
                        update(c => {
                          const sections = [...c.sections]

                          sections[index] = { ...sections[index], limit: Math.max(1, Math.min(12, Number(e.target.value) || 4)) }

                          return { ...c, sections }
                        })
                      }
                    />
                    <IconButton
                      color='error'
                      onClick={() =>
                        update(c => ({ ...c, sections: c.sections.filter((_section, i) => i !== index) }))
                      }
                      aria-label='Remove section'
                    >
                      <i className='tabler-trash' />
                    </IconButton>
                  </div>
                  {section.mode === 'manual' && (
                    <div className='flex flex-wrap items-center gap-2'>
                      {section.translationIds.map(id =>
                        articleChip(id, () =>
                          update(c => {
                            const sections = [...c.sections]

                            sections[index] = {
                              ...sections[index],
                              translationIds: sections[index].translationIds.filter(t => t !== id)
                            }

                            return { ...c, sections }
                          })
                        )
                      )}
                      <Button size='small' variant='tonal' onClick={() => setPicker({ slot: index })}>
                        Add article
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <ArticlePicker
        open={Boolean(picker)}
        language={language.code}
        onClose={() => setPicker(null)}
        onSelect={item => {
          rememberTitle(item)

          if (picker.slot === 'lead') {
            update(c => ({ ...c, lead: item._id }))
          } else if (picker.slot === 'featured') {
            update(c => ({ ...c, featured: [...new Set([...c.featured, item._id])] }))
          } else {
            update(c => {
              const sections = [...c.sections]
              const section = sections[picker.slot]

              sections[picker.slot] = {
                ...section,
                translationIds: [...new Set([...section.translationIds, item._id])]
              }

              return { ...c, sections }
            })
          }
        }}
      />
    </div>
  )
}

const HomepageManager = () => {
  const [activeTab, setActiveTab] = useState('en')

  return (
    <Card>
      <CardHeader title='Homepage' subheader='Each language has its own homepage; drafts publish independently.' />
      <CardContent>
        <TabContext value={activeTab}>
          <TabList onChange={(_event, value) => setActiveTab(value)} aria-label='Homepage languages'>
            {LANGUAGES.map(lang => (
              <Tab key={lang.code} value={lang.code} label={lang.label} />
            ))}
          </TabList>
          {LANGUAGES.map(lang => (
            <TabPanel key={lang.code} value={lang.code} className='p-0 pbs-6'>
              <LanguageHomepage language={lang} />
            </TabPanel>
          ))}
        </TabContext>
      </CardContent>
    </Card>
  )
}

export default HomepageManager

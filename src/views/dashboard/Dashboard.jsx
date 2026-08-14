'use client'

// React Imports
import { useEffect, useState } from 'react'

// Next Imports
import Link from 'next/link'

// MUI Imports
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Grid from '@mui/material/Grid'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import Typography from '@mui/material/Typography'

// Lib Imports
import { api } from '@/libs/api'
import { useAuth } from '@/contexts/AuthContext'
import { LANGUAGES, STATUS_COLORS, STATUS_LABELS } from '@/configs/editorial'

const STAT_CARDS = [
  ['published', 'Published', 'success'],
  ['drafts', 'Drafts', 'secondary'],
  ['inReview', 'In review', 'warning'],
  ['scheduled', 'Scheduled', 'info']
]

const Dashboard = () => {
  const { user, hasPermission } = useAuth()
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState(null)

  const canViewAnalytics = hasPermission('analytics.view')

  useEffect(() => {
    if (!canViewAnalytics) return

    api
      .get('/analytics/summary')
      .then(res => setSummary(res.data))
      .catch(() => setError('Failed to load dashboard data'))
  }, [canViewAnalytics])

  if (!canViewAnalytics) {
    return (
      <Card>
        <CardContent>
          <Typography variant='h5' className='mbe-2'>
            Welcome{user?.name ? `, ${user.name}` : ''}
          </Typography>
          <Typography color='text.secondary'>
            Use the menu to manage stories, media and taxonomy. Analytics are not available for your role.
          </Typography>
        </CardContent>
      </Card>
    )
  }

  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <Typography variant='h4'>Newsroom dashboard</Typography>
        {error && <Typography color='error'>{error}</Typography>}
      </Grid>

      {STAT_CARDS.map(([key, label, color]) => (
        <Grid key={key} size={{ xs: 6, sm: 3 }}>
          <Card>
            <CardContent className='flex flex-col gap-1'>
              <Typography variant='h3' color={`${color}.main`}>
                {summary ? summary.totals[key] : '—'}
              </Typography>
              <Typography color='text.secondary'>{label}</Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}

      <Grid size={{ xs: 12, md: 4 }}>
        <Card className='bs-full'>
          <CardHeader title='Published per language' />
          <CardContent className='flex flex-col gap-3'>
            {LANGUAGES.map(lang => (
              <div key={lang.code} className='flex items-center justify-between'>
                <Typography>{lang.label}</Typography>
                <Chip size='small' variant='tonal' color='success' label={summary?.publishedByLanguage?.[lang.code] ?? 0} />
              </div>
            ))}
            {summary?.scheduledNext?.length > 0 && (
              <>
                <Typography variant='subtitle2' className='mbs-2'>
                  Next scheduled
                </Typography>
                {summary.scheduledNext.map(item => (
                  <Typography key={item.id} variant='body2' color='text.secondary'>
                    {new Date(item.scheduledAt).toLocaleString()} · [{item.language}] {item.title}
                  </Typography>
                ))}
              </>
            )}
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 8 }}>
        <Card className='bs-full'>
          <CardHeader title='Most read articles' />
          <CardContent>
            <List dense>
              {(summary?.topArticles ?? []).length === 0 && (
                <Typography color='text.secondary'>No view data yet.</Typography>
              )}
              {(summary?.topArticles ?? []).map((article, index) => (
                <ListItem key={article.id} divider secondaryAction={<Chip size='small' label={`${article.viewCount} views`} />}>
                  <ListItemText
                    primary={`${index + 1}. [${article.language}] ${article.title}`}
                    secondary={article.publishedAt ? new Date(article.publishedAt).toLocaleDateString() : ''}
                  />
                </ListItem>
              ))}
            </List>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12 }}>
        <Card>
          <CardHeader
            title='Recent activity'
            action={
              hasPermission('audit.view') ? (
                <Typography component={Link} href='/stories' color='primary.main' className='text-sm'>
                  Go to stories
                </Typography>
              ) : null
            }
          />
          <CardContent>
            <List dense>
              {(summary?.recentActivity ?? []).map((entry, index) => (
                <ListItem key={index} divider>
                  <ListItemText
                    primary={`${entry.user} — ${entry.action}`}
                    secondary={new Date(entry.at).toLocaleString()}
                  />
                  <Chip
                    size='small'
                    variant='tonal'
                    color={STATUS_COLORS[entry.action?.split('.').pop()] || 'default'}
                    label={STATUS_LABELS[entry.action?.split('.').pop()] || entry.entityType}
                  />
                </ListItem>
              ))}
              {(summary?.recentActivity ?? []).length === 0 && (
                <Typography color='text.secondary'>No activity yet.</Typography>
              )}
            </List>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default Dashboard

'use client'

// React Imports
import { useEffect } from 'react'

// Next Imports
import { useRouter } from 'next/navigation'

// MUI Imports
import CircularProgress from '@mui/material/CircularProgress'

// Context Imports
import { useAuth } from '@/contexts/AuthContext'

const AuthGuard = ({ children }) => {
  const { user, initializing } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!initializing && !user) {
      router.replace('/login')
    }
  }, [initializing, user, router])

  if (initializing || !user) {
    return (
      <div className='flex items-center justify-center min-bs-[100dvh]'>
        <CircularProgress />
      </div>
    )
  }

  return children
}

export default AuthGuard

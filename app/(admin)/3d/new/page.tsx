'use client'

// Amgo 3D — "สร้างโปรเจกต์ใหม่" from the menu: the create form straight away
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { TechLoader } from '@/components/shared'
import { ProjectModal } from '@/components/d3/D3Forms'
import { useAuth } from '@/hooks/useAuth'
import { listAll, type D3Folder } from '@/lib/services/d3Service'

export default function D3NewPage() {
  const router = useRouter()
  const { userData } = useAuth()
  const [folders, setFolders] = useState<D3Folder[] | null>(null)

  useEffect(() => {
    if (!userData) return
    if (!userData.canCreate3d) {
      router.push('/unauthorized')
      return
    }
    listAll()
      .then((r) => setFolders(r.folders))
      .catch(() => setFolders([]))
  }, [userData, router])

  if (!folders || !userData) return <TechLoader />
  return (
    <ProjectModal
      open
      onClose={() => router.push('/3d')}
      folders={folders}
      folderId={null}
      ownerId={userData.id ?? ''}
      onCreated={(p) => router.push(`/3d/${p.id}`)}
    />
  )
}

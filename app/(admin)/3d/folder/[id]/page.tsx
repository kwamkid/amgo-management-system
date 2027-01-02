'use client'

// Amgo 3D — inside one folder
import { useParams } from 'next/navigation'
import D3Browser from '@/components/d3/D3Browser'

export default function D3FolderPage() {
  const { id } = useParams<{ id: string }>()
  return <D3Browser folderId={id} />
}

'use client'

// Amgo 3D embed (owner 3 Jan 2027, spec §7 "Embed"): the 3D alone, for another website's iframe.
// This is the only 3D page that may be framed (next.config headers). A still poster first; the 3D
// loads on the first tap, so a page with the iframe stays light.
import { use, useEffect, useState } from 'react'
import { Box } from 'lucide-react'
import { Button } from '@/components/aoo'
import { PublicModel } from '@/components/d3/PublicModel'
import type { PublicProject } from '@/lib/services/d3ShareService'

export default function EmbedD3Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [data, setData] = useState<PublicProject | null | undefined>(undefined)
  const [go, setGo] = useState(false)

  useEffect(() => {
    fetch(`/api/d3/public?t=${encodeURIComponent(token)}&v=1`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setData(d.kind === 'project' ? d : null))
      .catch(() => setData(null))
  }, [token])

  if (data === null) return <div className="d3-embed d3-embed--poster"><p>ลิงก์นี้ถูกปิดแล้ว</p></div>
  if (!go || !data)
    return (
      <div className="d3-embed d3-embed--poster">
        <Box size={40} />
        <p>{data?.name ?? 'แบบ 3D'}</p>
        <Button icon={Box} onClick={() => setGo(true)} disabled={!data}>ดู 3D</Button>
      </div>
    )
  return <PublicModel data={data} embed className="d3-embed" />
}

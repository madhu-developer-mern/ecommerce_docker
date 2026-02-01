import React, {useEffect, useState} from 'react'

const API_BASE = 'http://localhost:3000'

export default function App(){
  const [tracks,setTracks] = useState([])
  useEffect(()=>{
    fetch(`${API_BASE}/tracking-service/trackings`).then(r=>r.json()).then(setTracks).catch(()=>{})
  },[])

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <h1 className="text-2xl font-bold">Tracking Service Frontend</h1>
      <p className="mt-2">List of trackings fetched from the tracking API.</p>
      <div className="mt-4 space-y-2">
        {tracks.length? tracks.map(t=> (
          <div key={t.id} className="p-3 bg-white rounded shadow">{t.info || JSON.stringify(t)}</div>
        )) : <div className="text-gray-500">No trackings or API unreachable.</div>}
      </div>
    </div>
  )
}

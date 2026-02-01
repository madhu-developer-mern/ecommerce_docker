import React, {useEffect, useState} from 'react'

// Use Vite env var when available. Default to the home-service port (4002).
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4002'

export default function App(){
  const [products,setProducts] = useState([])

  useEffect(()=>{
    fetch(`${API_BASE}/products`)
      .then(r=>{
        if(!r.ok){
          console.error('Failed fetching products', r.status);
          setProducts([]);
          return null;
        }
        return r.json()
      })
      .then(data=>{ if(data) setProducts(data) })
      .catch(err=>{ console.error(err); setProducts([]) })
  },[])

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <h1 className="text-2xl font-bold">Home Service Frontend</h1>
      <p className="mt-2">Minimal product listing (client-only). Update `API_BASE` in this file as needed.</p>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.length? products.map(p=> (
          <div key={p.id} className="p-4 bg-white rounded shadow">
            <h3 className="font-semibold">{p.name||p.title}</h3>
            <div className="text-sm text-gray-600">{p.description}</div>
            <div className="mt-2 font-medium">${(p.price||0).toFixed(2)}</div>
          </div>
        )) : <div className="text-gray-500">No products or API not reachable.</div>}
      </div>
    </div>
  )
}

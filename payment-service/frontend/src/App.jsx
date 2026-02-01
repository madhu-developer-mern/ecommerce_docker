import React, {useState} from 'react'

export default function App(){
  const [amount,setAmount] = useState('')

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <h1 className="text-2xl font-bold">Payment Service Frontend</h1>
      <p className="mt-4">Simple payment UI to POST to payment API.</p>
      <div className="mt-4 max-w-sm">
        <input className="w-full p-2 border rounded" placeholder="Amount" value={amount} onChange={e=>setAmount(e.target.value)} />
        <button className="mt-2 bg-blue-600 text-white px-3 py-2 rounded">Pay</button>
      </div>
    </div>
  )
}

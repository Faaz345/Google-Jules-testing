import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const CreateMatchForm = ({ onSuccess, onError }) => {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [turfType, setTurfType] = useState('full');
  const [totalPrice, setTotalPrice] = useState('');
  const { token } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:3001/api/matches', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ date, time, turfType, totalPrice: Number(totalPrice) }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Failed to create match.');
      }

      onSuccess();
    } catch (err) {
      onError(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="mb-4">
        <label htmlFor="date" className="block text-gray-700">Date</label>
        <input type="date" id="date" value={date} onChange={e => setDate(e.target.value)} required className="w-full p-2 border rounded" />
      </div>
      <div className="mb-4">
        <label htmlFor="time" className="block text-gray-700">Time</label>
        <input type="time" id="time" value={time} onChange={e => setTime(e.target.value)} required className="w-full p-2 border rounded" />
      </div>
      <div className="mb-4">
        <label htmlFor="turfType" className="block text-gray-700">Turf Type</label>
        <select id="turfType" value={turfType} onChange={e => setTurfType(e.target.value)} className="w-full p-2 border rounded">
          <option value="full">Full</option>
          <option value="half">Half</option>
        </select>
      </div>
      <div className="mb-4">
        <label htmlFor="totalPrice" className="block text-gray-700">Total Price (₹)</label>
        <input type="number" id="totalPrice" value={totalPrice} onChange={e => setTotalPrice(e.target.value)} required className="w-full p-2 border rounded" placeholder="e.g., 2000" />
      </div>
      <button type="submit" className="w-full bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded">
        Create Match
      </button>
    </form>
  );
};

export default CreateMatchForm;

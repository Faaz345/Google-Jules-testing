import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

const MatchDetailPage = () => {
  const { matchId } = useParams();
  const { user, token } = useAuth(); // Get real current user from context
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isAdmin = user && match && user.userId === match.admin?.userId;

  const fetchMatchDetails = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:3001/api/matches/${matchId}`);
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Failed to fetch match details.');
      }
      const data = await response.json();
      setMatch(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatchDetails();
  }, [matchId]);

  const handleStatusChange = async (newStatus) => {
    try {
      const response = await fetch(`http://localhost:3001/api/matches/${match._id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) throw new Error((await response.json()).message);
      setMatch(await response.json());
    } catch (err) { setError(err.message); }
  };

  const handlePlayerStatusChange = async (userId, newStatus) => {
    try {
      const response = await fetch(`http://localhost:3001/api/matches/${match._id}/players`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ userId, status: newStatus }),
      });
      if (!response.ok) throw new Error((await response.json()).message);
      setMatch(await response.json());
    } catch (err) { setError(err.message); }
  };

  const handleRemovePlayer = async (userIdToRemove) => {
    if (window.confirm('Are you sure you want to remove this player?')) {
      try {
        const response = await fetch(`http://localhost:3001/api/matches/${match._id}/players/${userIdToRemove}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!response.ok) throw new Error((await response.json()).message);
        setMatch(await response.json());
      } catch (err) { setError(err.message); }
    }
  };

  const handlePayment = async (amount) => {
    try {
      const orderResponse = await fetch(`http://localhost:3001/api/payment/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ matchId: match._id, amount }),
      });
      if (!orderResponse.ok) throw new Error('Failed to create payment order.');

      const order = await orderResponse.json();

      const options = {
        key: process.env.REACT_APP_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: 'PlaySplit',
        description: `Payment for match on ${new Date(match.date).toLocaleDateString()}`,
        order_id: order.id,
        handler: async function (response) {
          try {
            const verificationResponse = await fetch(`http://localhost:3001/api/payment/verify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                matchId: match._id,
              }),
            });

            if (!verificationResponse.ok) {
              throw new Error('Payment verification failed.');
            }

            alert('Payment successful and verified!');
            fetchMatchDetails(); // Refresh match data to show updated status
          } catch (err) {
            alert(`Payment verification failed: ${err.message}`);
          }
        },
        prefill: {
            name: user.name,
            email: user.email, // Assuming user object has email
        },
        theme: {
            color: '#3399cc'
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();

    } catch (err) {
      setError(`Payment failed: ${err.message}`);
    }
  };

  const handleManualPayment = async (paidUserId) => {
    try {
      const response = await fetch(`http://localhost:3001/api/matches/${match._id}/players/${paidUserId}/payment`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ paymentStatus: 'paid', paymentMethod: 'cash' }),
      });
      if (!response.ok) throw new Error((await response.json()).message);
      setMatch(await response.json());
    } catch (err) { setError(err.message); }
  };

  if (loading) return <div className="text-center p-4">Loading match details...</div>;
  if (error) return <div className="text-center p-4 text-red-500">Error: {error}</div>;
  if (!match) return <div className="text-center p-4">Match not found.</div>;

  return (
    <div className="container mx-auto p-4">
      <div className="bg-white shadow-lg rounded-lg p-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold mb-2">Match on {new Date(match.date).toLocaleDateString()}</h1>
            <p className="text-lg text-gray-600 mb-4">{match.time} - {match.turfType} turf</p>
          </div>
          <span className={`px-3 py-1 rounded-full text-white font-bold ${
            match.status === 'scheduled' ? 'bg-yellow-500' :
            match.status === 'active' ? 'bg-green-500' : 'bg-red-500'
          }`}>
            {match.status}
          </span>
        </div>

        {isAdmin && (
          <div className="bg-gray-100 p-4 rounded-md mb-6">
            <h2 className="text-xl font-semibold mb-3">Admin Controls</h2>
            <div className="flex space-x-2">
              {match.status === 'scheduled' && (
                <button onClick={() => handleStatusChange('active')} className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded">Start Match</button>
              )}
              {match.status === 'active' && (
                <button onClick={() => handleStatusChange('ended')} className="bg-red-500 hover:bg-red-700 text-white font-bold py-2 px-4 rounded">End Match</button>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 text-center">
          <div className="bg-blue-100 p-4 rounded-lg">
            <p className="text-sm text-gray-500">Total Price</p>
            <p className="text-2xl font-bold">₹{match.totalPrice}</p>
          </div>
          <div className="bg-green-100 p-4 rounded-lg">
            <p className="text-sm text-gray-500">Price Per Player</p>
            <p className="text-2xl font-bold">₹{match.pricePerPlayer}</p>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-3">Players ({match.players.length})</h2>
          <ul className="divide-y divide-gray-200">
            {match.players.map((player) => (
              <li key={player.user?._id || 'id'} className="py-3 flex justify-between items-center">
                <div>
                  <span className={`${player.status === 'left' ? 'line-through' : ''}`}>{player.user?.name || 'Unknown Player'}</span>
                  {player.status === 'left' && <span className="ml-2 text-xs bg-yellow-200 text-yellow-800 px-2 py-1 rounded-full">Left</span>}
                  {player.paymentStatus === 'paid' && <span className="ml-2 text-xs bg-green-200 text-green-800 px-2 py-1 rounded-full">Paid ({player.paymentMethod})</span>}
                </div>

                {/* Player View */}
                {match.status === 'ended' && player.user?.userId === user?.userId && player.paymentStatus === 'pending' && (
                  <div className="text-right">
                    <p className="font-semibold">You Owe: ₹{player.finalAmount}</p>
                    <button
                      onClick={() => handlePayment(player.finalAmount)}
                      className="mt-1 bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded">
                      Pay Now
                    </button>
                  </div>
                )}

                {/* Admin View */}
                {isAdmin && match.status !== 'ended' && (
                  <div className="flex space-x-2">
                    {player.paymentStatus === 'pending' && (
                       <button
                        onClick={() => handleManualPayment(player.user._id)}
                        className="text-xs bg-blue-500 hover:bg-blue-600 text-white font-bold py-1 px-2 rounded">
                        Paid (Cash)
                      </button>
                    )}
                    {player.status === 'playing' && (
                      <button
                        onClick={() => handlePlayerStatusChange(player.user._id, 'left')}
                        className="text-xs bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-1 px-2 rounded">
                        Mark as Left
                      </button>
                    )}
                    <button
                      onClick={() => handleRemovePlayer(player.user._id)}
                      className="text-xs bg-red-500 hover:bg-red-600 text-white font-bold py-1 px-2 rounded">
                      Remove
                    </button>
                  </div>
                )}
              </li>
            ))}
            {match.players.length === 0 && <p className="text-gray-500">No players have joined yet.</p>}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default MatchDetailPage;

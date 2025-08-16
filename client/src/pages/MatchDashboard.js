import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import Modal from '../components/Modal';
import CreateMatchForm from '../components/CreateMatchForm';

const MatchDashboard = () => {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { token } = useAuth();

  const getMatches = useCallback(async () => {
    if (!token) {
      setError("You must be logged in as an admin to view this page.");
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const response = await fetch('http://localhost:3001/api/matches', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch matches.');
      }
      const data = await response.json();
      setMatches(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    getMatches();
  }, [getMatches]);

  const handleMatchCreated = () => {
    setIsModalOpen(false);
    getMatches(); // Refresh the list after a new match is created
  };

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Match Dashboard</h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
        >
          + Create New Match
        </button>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create a New Match">
        <CreateMatchForm
          onSuccess={handleMatchCreated}
          onError={(err) => alert(`Error: ${err}`)}
        />
      </Modal>

      {loading ? (
        <p>Loading matches...</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : (
        <div className="bg-white shadow-md rounded-lg p-4">
          <h2 className="text-xl font-semibold mb-3">Your Matches</h2>
          <ul className="divide-y divide-gray-200">
            {matches.map((match) => (
              <li key={match._id} className="py-3">
                <Link to={`/match/${match.matchId}`} className="hover:underline">
                  <p className="font-medium">{new Date(match.date).toLocaleDateString()} - {match.time}</p>
                  <p className="text-sm text-gray-600">
                    ID: {match.matchId} | Type: {match.turfType} | Price: ₹{match.totalPrice} | Players: {match.players.length}
                  </p>
                </Link>
              </li>
            ))}
             {matches.length === 0 && <p className="text-gray-500">You have not created any matches yet.</p>}
          </ul>
        </div>
      )}
    </div>
  );
};

export default MatchDashboard;

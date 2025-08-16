import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

// This would be a hook that provides the auth token
const useAuth = () => ({
  token: localStorage.getItem('authToken'), // Placeholder for getting the real token
});

const JoinMatchPage = () => {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [status, setStatus] = useState('Joining match...');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('Redirecting to login...');
      // In a real app, you'd probably redirect to a login page
      // with a redirect back to this join link.
      // For now, we'll just show an error.
      setError('You must be logged in to join a match.');
      return;
    }

    const joinMatch = async () => {
      try {
        // This URL should be an environment variable in a real app
        const response = await fetch(`http://localhost:3001/api/matches/${matchId}/join`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Failed to join match.');
        }

        setStatus('Successfully joined the match! Redirecting...');
        setTimeout(() => {
          // Redirect to a match detail page (which we'll create later)
          navigate(`/match/${matchId}`);
        }, 2000);

      } catch (err) {
        setError(err.message);
        setStatus('Failed to join.');
      }
    };

    joinMatch();
  }, [matchId, token, navigate]);

  return (
    <div className="container mx-auto p-4 text-center">
      <h1 className="text-2xl font-bold mb-4">{status}</h1>
      {error && <p className="text-red-500">{error}</p>}
    </div>
  );
};

export default JoinMatchPage;

import React, { useState } from 'react';
import axios from 'axios';

const HighwayRestaurants = () => {
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHighwayRestaurants = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        s_lat: 12.9716,
        s_lng: 77.5946,
        d_lat: 12.2958,
        d_lng: 76.6394,
      };
      const res = await axios.get('http://localhost:5000/api/restaurants/route', { params });
      const fetched = res.data?.restaurants ?? res.data;
      if (Array.isArray(fetched)) {
        setRestaurants(fetched);
      } else {
        setError('Unexpected response format from API');
      }
    } catch (err) {
      console.error('Highway fetch failed', err);
      setError('Could not fetch highway restaurants. Check server status.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold">Highway Pit-Stops</h1>
      <p className="mb-4">Click the button to sync restaurants along Bangalore-Mysuru highway (AI-SYNC).</p>
      <button
        onClick={fetchHighwayRestaurants}
        className="mb-6 px-6 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition"
      >
        {loading ? 'SYNCING...' : 'AI SYNC RESTAURANTS'}
      </button>

      {error && <p className="text-red-500 mb-4">{error}</p>}

      {restaurants.length === 0 && !loading && <p>No highway restaurants found yet.</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {restaurants.map((rest: any) => (
          <div key={rest.id} className="border rounded-xl p-4 shadow-sm bg-white">
            <h2 className="font-bold text-lg mb-2">{rest.name}</h2>
            <p className="text-sm text-gray-600">{rest.cuisines?.join(', ')}</p>
            <p className="text-sm font-semibold">Rating: {rest.rating}</p>
            <p className="text-sm">Cost for two: {rest.costForTwo}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HighwayRestaurants;
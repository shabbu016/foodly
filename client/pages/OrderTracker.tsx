import { useState } from "react";
import axios from "axios";
import { Clock, MapPin, ChefHat, Navigation, Zap, ArrowLeft, Utensils, Timer, AlertCircle } from "lucide-react";
import { GoogleMap, LoadScript, Marker, DirectionsRenderer } from "@react-google-maps/api";
import Header from "@/components/Header";

const containerStyle = { width: "100%", height: "450px", borderRadius: "24px" };
const defaultCenter = { lat: 12.9716, lng: 77.5946 };

const FOOD_DATABASE: any = {
  indian: [
    { name: "Chicken Donne Biryani", prep: 25, price: "₹280" },
    { name: "Butter Kulcha & Paneer", prep: 18, price: "₹220" },
    { name: "Mutton Sukka", prep: 30, price: "₹350" }
  ],
  south: [
    { name: "Ghee Masala Dosa", prep: 12, price: "₹90" },
    { name: "Thatte Idli (2 pcs)", prep: 8, price: "₹60" },
    { name: "Maddur Vada Special", prep: 10, price: "₹45" }
  ]
};

export default function OrderTracker() {
  const [source, setSource] = useState("Bangalore");
  const [destination, setDestination] = useState("Mysore");
  const [directions, setDirections] = useState<any>(null);
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedRestaurant, setSelectedRestaurant] = useState<any>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [manualArrivalMins, setManualArrivalMins] = useState<number>(45); 
  const [orderDetails, setOrderDetails] = useState<any>(null);
  const [highwaySyncLoading, setHighwaySyncLoading] = useState(false);
  const [highwaySyncError, setHighwaySyncError] = useState<string | null>(null);

  const searchNearby = (location: any) => {
    if (!window.google) return;
    const service = new window.google.maps.places.PlacesService(document.createElement("div"));
    service.nearbySearch(
      { location, radius: 8000, type: "restaurant" },
      (results: any, status: any) => {
        if (status === "OK") {
          setRestaurants((prev) => {
            const combined = [...prev];
            results.forEach((place: any) => {
              if (!combined.find((p) => p.place_id === place.place_id)) {
                let cat = place.name.toLowerCase().includes("idli") ? "south" : "indian";
                combined.push({ ...place, menu: FOOD_DATABASE[cat] });
              }
            });
            return combined;
          });
        }
      }
    );
  };

  const handleRouteSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    setRestaurants([]);
    const directionsService = new window.google.maps.DirectionsService();
    directionsService.route(
      { origin: source, destination: destination, travelMode: window.google.maps.TravelMode.DRIVING },
      (result: any, status: any) => {
        if (status === "OK") {
          setDirections(result);
          const routePath = result.routes[0].overview_path;
          const samplingPoints = 12;
          const interval = Math.floor(routePath.length / samplingPoints);
          for (let i = 0; i < routePath.length; i += interval) {
            searchNearby(routePath[i]);
          }
        }
        setIsSearching(false);
      }
    );
  };

  const handleOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const arrivalDate = new Date(new Date().getTime() + manualArrivalMins * 60000);
    const startTimeDate = new Date(arrivalDate.getTime() - (selectedItem?.prep || 0) * 60000);

    setOrderDetails({
      food: selectedItem.name,
      arrival_time: arrivalDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      start_time: startTimeDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
    });
  };

  // 🚀 POST-ORDER DELAY FUNCTION
  const addDelay = (mins: number) => {
    const d = new Date(`2024-01-01T${orderDetails.arrival_time}`);
    d.setMinutes(d.getMinutes() + mins);
    setOrderDetails({
      ...orderDetails,
      arrival_time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
    });
  };

  const fetchHighwayRestaurants = async () => {
    setHighwaySyncLoading(true);
    setHighwaySyncError(null);

    const params = {
      s_lat: 12.9716,
      s_lng: 77.5946,
      d_lat: 12.2958,
      d_lng: 76.6394
    };

    try {
      const res = await axios.get("http://localhost:5000/api/restaurants/route", { params });
      const fetched = res.data?.restaurants ?? res.data;

      if (Array.isArray(fetched)) {
        setRestaurants(
          fetched.map((item: any) => ({
            ...item,
            geometry: item.geometry || { location: { lat: item.lat || 0, lng: item.lng || 0 } }
          }))
        );
      } else {
        setHighwaySyncError("Invalid data format received from highway sync endpoint.");
      }
    } catch (err) {
      console.error("Highway fetch failed", err);
      setHighwaySyncError("Highway fetch failed. Please ensure backend is running and try again.");
    } finally {
      setHighwaySyncLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20 font-sans text-gray-900">
      <Header />
      <main className="max-w-6xl mx-auto py-12 px-4">
        
        {/* DASHBOARD VIEW (MAP + SELECTION) */}
        <div className={orderDetails ? "hidden" : "block animate-in fade-in duration-500"}>
          <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-gray-100 mb-8 max-w-2xl mx-auto">
            <h2 className="text-xl font-black mb-6 uppercase italic tracking-tight"><Navigation className="text-red-600 inline mr-2" /> AI Dashboard</h2>
            <form onSubmit={handleRouteSearch} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input className="px-6 py-4 rounded-2xl bg-gray-50 border border-gray-200 outline-none font-bold" value={source} onChange={e => setSource(e.target.value)} />
              <input className="px-6 py-4 rounded-2xl bg-gray-50 border border-gray-200 outline-none font-bold" value={destination} onChange={e => setDestination(e.target.value)} />
              <button className="bg-red-600 text-white font-black rounded-2xl shadow-lg uppercase italic">{isSearching ? "..." : "Find Food"}</button>
            </form>
          </div>

          <div className="mb-8 rounded-[2.5rem] overflow-hidden shadow-2xl border-8 border-white bg-white">
            <LoadScript googleMapsApiKey="AIzaSyBbsBdemk-EivA4Di-07qW32xV-OHeaDME" libraries={["places"]}>
              <GoogleMap mapContainerStyle={containerStyle} center={defaultCenter} zoom={10}>
                {directions && <DirectionsRenderer directions={directions} options={{ polylineOptions: { strokeColor: "#ef4444", strokeWeight: 5 } }} />}
                {restaurants.map((res, i) => (
                  <Marker key={i} position={{ lat: res.geometry.location.lat(), lng: res.geometry.location.lng() }} 
                    onClick={() => { setSelectedRestaurant(res); setSelectedItem(null); }}
                    icon={{ url: "https://cdn-icons-png.flaticon.com/512/1147/1147805.png", scaledSize: new window.google.maps.Size(30,30) }}
                  />
                ))}
              </GoogleMap>
            </LoadScript>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-gray-100">
              <h3 className="font-black text-xl mb-6 uppercase italic flex items-center gap-2"><Utensils className="text-red-600" size={20}/> Menu: {selectedRestaurant?.name || 'Pick a Stop'}</h3>
              <div className="space-y-3">
                {(selectedRestaurant?.menu || FOOD_DATABASE.indian).map((item: any, i: number) => (
                  <div key={i} onClick={() => setSelectedItem(item)}
                    className={`p-5 rounded-2xl border-2 flex justify-between items-center cursor-pointer transition-all ${selectedItem?.name === item.name ? 'border-red-600 bg-red-50' : 'border-gray-50 bg-gray-50'}`}
                  >
                    <span className="font-black text-gray-800">{item.name}</span>
                    <span className="text-[10px] font-bold text-gray-400 uppercase">{item.prep}M PREP</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-gray-100 text-center">
              <h3 className="font-black text-xl mb-6 uppercase italic">AI Sync Engine</h3>
              <div className="space-y-6">
                <div className="p-5 bg-gray-900 text-white rounded-3xl font-bold flex items-center gap-3 justify-center"><ChefHat className="text-red-500" /><span>{selectedItem ? `Ordering: ${selectedItem.name}` : "Select a dish..."}</span></div>
                <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100">
                    <label className="text-[10px] font-black text-gray-400 uppercase block mb-4">Manual Arrival Time</label>
                    <input type="range" min="10" max="180" step="5" value={manualArrivalMins} onChange={e => setManualArrivalMins(parseInt(e.target.value))} className="w-full accent-red-600" />
                    <p className="mt-4 text-2xl font-black text-red-600 italic">{manualArrivalMins} Mins</p>
                </div>
                <button disabled={!selectedItem} onClick={handleOrder} className="w-full bg-red-600 text-white py-6 rounded-3xl font-black shadow-xl uppercase italic">ACTIVATE AI-SYNC ORDER</button>
                <button onClick={fetchHighwayRestaurants} className="w-full mt-3 bg-blue-600 text-white py-4 rounded-3xl font-bold shadow-lg uppercase italic">
                  {highwaySyncLoading ? "SYNCING HIGHWAY..." : "AI SYNC HIGHWAY RESTAURANTS"}
                </button>
                {highwaySyncError && <p className="text-sm text-red-500 mt-2">{highwaySyncError}</p>}
              </div>
            </div>
          </div>
        </div>

        {/* 🚀 STATUS VIEW (WITH DELAY BUTTONS) */}
        {orderDetails && (
          <div className="max-w-2xl mx-auto animate-in zoom-in-95 duration-300">
             <div className="bg-gray-950 rounded-[3rem] shadow-2xl p-10 text-white border-4 border-red-600 relative text-center">
               <button onClick={() => setOrderDetails(null)} className="absolute -top-4 -left-4 bg-white p-3 rounded-full text-gray-900 shadow-xl border-4 border-gray-950"><ArrowLeft size={20} /></button>
               <h2 className="text-2xl font-black italic uppercase tracking-tighter italic mb-10">AI STATUS: SCHEDULED</h2>
               
               <div className="bg-gray-900 p-6 rounded-3xl border border-gray-800 flex items-center gap-4 mb-8 text-left">
                  <ChefHat className="text-red-500" size={30} />
                  <div>
                    <p className="text-xl font-bold">{orderDetails.food}</p>
                    <p className="text-xs text-red-400 font-bold uppercase tracking-widest italic">KITCHEN STARTS AT {orderDetails.start_time}</p>
                  </div>
               </div>

               <p className="text-xs opacity-50 uppercase tracking-[0.3em] mb-2 font-black">Food will be ready at</p>
               <h1 className="text-8xl font-black text-red-500 tracking-tighter italic mb-8">{orderDetails.arrival_time}</h1>

               {/* 🚀 POST-ORDER DELAY BUTTONS */}
               <div className="bg-red-950/30 p-6 rounded-3xl border border-red-900/50">
                 <p className="text-xs font-bold text-red-400 uppercase mb-4 italic flex items-center justify-center gap-2">
                   <AlertCircle size={14}/> Running Late? Adjust Sync
                 </p>
                 <div className="flex gap-2">
                   {[5, 10, 15].map(m => (
                     <button key={m} onClick={() => addDelay(m)} className="flex-1 bg-white/10 py-3 rounded-xl font-black hover:bg-red-600">+{m}m</button>
                   ))}
                 </div>
               </div>
             </div>
          </div>
        )}
      </main>
    </div>
  );
}
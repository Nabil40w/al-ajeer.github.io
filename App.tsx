
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
// FIX: Import the new Admin interface.
import type { Worker, JobRequest, DaySchedule, DateOverride, AppSettings, Client, ChatSession, Message, Review, JobListing, PortfolioItem, Admin } from './types';
import { UserType, View, RequestStatus } from './types';
import { MOCK_WORKERS, MOCK_REQUESTS, MOCK_EARNINGS, MOCK_APP_SETTINGS, MOCK_CLIENTS, MOCK_CHATS, MOCK_JOB_LISTINGS } from './data/mockData';
import { BriefcaseIcon, CalendarIcon, CameraIcon, ChatBubbleIcon, CheckCircleIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon, DashboardIcon, DocumentReportIcon, DocumentTextIcon, ImageIcon, MapIcon, MapPinIcon, MessageIcon, PhoneIcon, PlusCircleIcon, SearchIcon, SendIcon, SettingsIcon, StarIcon, TagIcon, ToolboxIcon, TrashIcon, UsersIcon, XCircleIcon } from './components/icons';

// --- Helper Functions & UI Components ---

const getDayName = (dayIndex: number): DaySchedule['day'] => {
    const dayMap: { [key: number]: DaySchedule['day'] } = { 0: 'الأحد', 1: 'الاثنين', 2: 'الثلاثاء', 3: 'الأربعاء', 4: 'الخميس', 5: 'الجمعة', 6: 'السبت' };
    return dayMap[dayIndex];
};

const getCurrencySymbol = (currency: string): string => {
    if (currency.includes('دينار')) {
        return 'د.ج';
    }
    if (currency.includes('ريال')) {
        return 'ريال';
    }
    // Add other currencies here if needed, e.g., if (currency.includes('Dollar')) return '$';
    return currency; // fallback to the full name if no symbol is found
};

const formatPrice = (price: number, priceType: 'per_hour' | 'per_day' | 'fixed', hasAdditionalCosts: boolean, currencySymbol: string): string => {
    let typeString = '';
    switch(priceType) {
        case 'per_hour': typeString = '/ساعة'; break;
        case 'per_day': typeString = '/يوم'; break;
        case 'fixed': typeString = '/خدمة'; break;
    }
    const additionalCostString = hasAdditionalCosts ? ' (+تكاليف)' : '';
    return `${price} ${currencySymbol}${typeString}${additionalCostString}`;
};

const ClickablePhone: React.FC<{ phone: string }> = ({ phone }) => (
  <a href={`tel:${phone.replace(/\s/g, '')}`} className="flex items-center gap-2 text-gray-600 hover:text-teal-600 group">
    <PhoneIcon className="w-4 h-4 text-gray-400 group-hover:text-teal-500" />
    <span>{phone}</span>
  </a>
);


const SplashScreen: React.FC<{ onFinish: () => void }> = ({ onFinish }) => {
  useEffect(() => {
    const timer = setTimeout(() => onFinish(), 2500);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-teal-600 text-white animate-pulse">
      <h1 className="text-6xl font-bold">🧰 الأجير</h1>
      <p className="mt-4 text-xl">نجد لك الحرفي المناسب</p>
    </div>
  );
};

const UserTypeSelection: React.FC<{ onSelect: (type: UserType) => void; onLogin: () => void }> = ({ onSelect, onLogin }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <h1 className="text-5xl font-bold mb-4 text-teal-700">🧰 الأجير</h1>
      <p className="text-gray-600 mb-12 text-lg">من أنت؟</p>
      <div className="w-full max-w-sm space-y-6">
        <button onClick={() => onSelect(UserType.Client)} className="w-full flex items-center justify-center gap-4 bg-teal-600 text-white font-bold py-4 px-6 rounded-lg shadow-lg hover:bg-teal-700 transition-transform transform hover:scale-105">
          <SearchIcon className="w-8 h-8" />
          <span className="text-xl">أنا أبحث عن أجير</span>
        </button>
        <button onClick={() => onSelect(UserType.Worker)} className="w-full flex items-center justify-center gap-4 bg-white text-teal-600 border-2 border-teal-600 font-bold py-4 px-6 rounded-lg shadow-lg hover:bg-gray-50 transition-transform transform hover:scale-105">
          <ToolboxIcon className="w-8 h-8" />
          <span className="text-xl">أنا أجير أريد عرض خدماتي</span>
        </button>
      </div>
      <div className="mt-12 text-center">
         <p className="text-gray-600">
            لديك حساب بالفعل؟ <button onClick={onLogin} className="font-semibold text-teal-600 hover:text-teal-700 hover:underline">
            تسجيل الدخول
        </button>
        </p>
        <button onClick={() => onSelect(UserType.Admin)} className="block mt-4 text-xs text-gray-400 hover:text-gray-600">
            دخول المدير
        </button>
      </div>
    </div>
  );
};

const StarRating: React.FC<{ rating: number, className?: string, onRatingChange?: (rating: number) => void }> = ({ rating, className, onRatingChange }) => {
    const [hoverRating, setHoverRating] = useState(0);
    
    return (
        <div className={`flex items-center ${className}`}>
            {[...Array(5)].map((_, i) => {
                const starValue = i + 1;
                return (
                    <StarIcon 
                        key={i} 
                        filled={starValue <= (hoverRating || rating)}
                        onClick={onRatingChange ? () => onRatingChange(starValue) : undefined}
                        onMouseEnter={onRatingChange ? () => setHoverRating(starValue) : undefined}
                        onMouseLeave={onRatingChange ? () => setHoverRating(0) : undefined}
                     />
                );
            })}
             {!onRatingChange && <span className="text-gray-600 text-sm mr-1">({rating.toFixed(1)})</span>}
        </div>
    );
};

const WorkerCard: React.FC<{ worker: Worker; onSelect: (id: number) => void, currencySymbol: string }> = ({ worker, onSelect, currencySymbol }) => (
  <div onClick={() => onSelect(worker.id)} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-shadow cursor-pointer border border-gray-200">
    <div className="p-5">
      <div className="flex items-center gap-4">
        <img className="w-20 h-20 rounded-full object-cover border-2 border-teal-500" src={worker.imageUrl} alt={worker.name} />
        <div className="flex-1">
            <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-gray-800">{worker.name}</h3>
                {worker.isVerified && <CheckCircleIcon className="w-5 h-5 text-blue-500" title="عامل موثوق" />}
            </div>
          <p className="text-teal-600 font-semibold">{worker.profession}</p>
          <StarRating rating={worker.rating} className="mt-1" />
        </div>
      </div>
      <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center text-sm text-gray-600">
        <span>📍 {worker.location}</span>
        <span className="font-bold text-teal-700">{formatPrice(worker.price, worker.priceType, worker.hasAdditionalCosts, currencySymbol)}</span>
      </div>
    </div>
  </div>
);

const JobListingCard: React.FC<{ listing: JobListing; worker?: Worker; onSelect: (id: number) => void, currencySymbol: string }> = ({ listing, worker, onSelect, currencySymbol }) => {
  if (!worker) return null;

  return (
    <div onClick={() => onSelect(listing.id)} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-shadow cursor-pointer border border-gray-200">
      <div className="p-5">
        <div className="flex justify-between items-start">
            <h3 className="text-lg font-bold text-gray-800 flex-1">{listing.title}</h3>
            <span className={`flex-shrink-0 ml-4 font-bold text-teal-700`}>
                {listing.price} {currencySymbol}
                {listing.priceType === 'per_hour' && <span className="text-xs font-normal text-gray-500">/ساعة</span>}
            </span>
        </div>
        <p className="text-sm text-teal-600 font-semibold mt-1">{listing.category}</p>
        <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-3 text-sm text-gray-600">
            <img className="w-10 h-10 rounded-full object-cover" src={worker.imageUrl} alt={worker.name} />
            <div>
                <p className="font-semibold text-gray-800">{worker.name}</p>
                <p>📍 {worker.location}</p>
            </div>
        </div>
      </div>
    </div>
  );
};


const EarningsChart: React.FC<{ data: { month: string; earnings: number }[], currencySymbol: string }> = ({ data, currencySymbol }) => {
  const chartHeight = 200;
  const chartWidth = 500;
  const barMargin = 10;
  const barWidth = (chartWidth / data.length) - barMargin;
  const maxEarning = Math.ceil(Math.max(...data.map(d => d.earnings), 0) / 1000) * 1000;
  const scale = chartHeight / maxEarning;

  const yAxisLabels = [];
  const tickCount = 4;
  for (let i = 0; i <= tickCount; i++) {
    yAxisLabels.push(Math.round((maxEarning / tickCount) * i));
  }

  return (
    <div>
      <h3 className="text-xl font-bold text-gray-800 mb-4">ملخص الدخل الشهري</h3>
      <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
        <svg viewBox={`0 0 ${chartWidth + 50} ${chartHeight + 40}`} className="w-full h-auto" aria-labelledby="chart-title" role="img">
          <title id="chart-title">رسم بياني يوضح الدخل الشهري بالأشهر الستة الماضية</title>
          
          <g className="y-axis text-xs text-gray-500" transform="translate(40, 10)">
            {yAxisLabels.map((label, i) => {
              const y = chartHeight - (label * scale);
              return (
                <g key={i} className="tick">
                  <text x="-10" y={y} dy="0.32em" textAnchor="end" className="fill-current">{label}</text>
                  <line x1="0" x2={chartWidth} y1={y} y2={y} stroke="currentColor" className="text-gray-200" strokeDasharray="2" />
                </g>
              )
            })}
          </g>
          
          <g className="bars" transform="translate(40, 10)">
            {data.map((item, index) => {
              const barHeight = item.earnings * scale;
              const x = index * (barWidth + barMargin);
              const y = chartHeight - barHeight;
              return (
                <g key={item.month}>
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={barHeight}
                    rx="2"
                    className="fill-current text-teal-500 hover:text-teal-600 transition-colors"
                  >
                     <title>{item.month}: {item.earnings} {currencySymbol}</title>
                  </rect>
                   <text x={x + barWidth / 2} y={y - 8} textAnchor="middle" className="text-xs font-semibold fill-current text-gray-700">
                    {item.earnings}
                  </text>
                  <text x={x + barWidth / 2} y={chartHeight + 20} textAnchor="middle" className="text-sm fill-current text-gray-600 font-medium">
                    {item.month}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
};

// --- New Interactive Map Component ---
const InteractiveMap: React.FC<{
    workers: Worker[];
    hoveredWorkerId: number | null;
    selectedWorker: Worker | null;
    onPinClick: (worker: Worker) => void;
    onPinHover: (workerId: number | null) => void;
}> = ({ workers, hoveredWorkerId, selectedWorker, onPinClick, onPinHover }) => {
    // Bounding box for Algeria (approx)
    const minLng = -8.68;
    const maxLng = 12.0;
    const minLat = 18.9;
    const maxLat = 37.1;

    const getPosition = (coords: { lat: number; lng: number }) => {
        const x = ((coords.lng - minLng) / (maxLng - minLng)) * 100;
        const y = 100 - ((coords.lat - minLat) / (maxLat - minLat)) * 100;
        return { left: `${x}%`, top: `${y}%` };
    };

    return (
        <div className="relative w-full h-full bg-gray-200 rounded-lg overflow-hidden border">
            {/* A simple map-like background pattern */}
            <div className="absolute inset-0 bg-[radial-gradient(#d1d5db_1px,transparent_1px)] [background-size:16px_16px]"></div>
            
            {workers.map(worker => {
                const position = getPosition(worker.coordinates);
                const isHovered = worker.id === hoveredWorkerId;
                const isSelected = worker.id === selectedWorker?.id;

                return (
                    <div key={worker.id} style={position} className="absolute z-10">
                        {/* Tooltip for selected worker */}
                        {isSelected && (
                             <div className="bg-white rounded-lg shadow-lg p-2 min-w-[150px] mb-2 transform -translate-x-1/2 left-1/2 relative bottom-full z-20 text-center">
                                <p className="font-bold text-sm text-gray-800">{worker.name}</p>
                                <p className="text-xs text-teal-600">{worker.profession}</p>
                                <StarRating rating={worker.rating} className="justify-center" />
                            </div>
                        )}
                        <button
                            onClick={() => onPinClick(worker)}
                            onMouseEnter={() => onPinHover(worker.id)}
                            onMouseLeave={() => onPinHover(null)}
                            className="relative group focus:outline-none transform -translate-x-1/2 -translate-y-full"
                            aria-label={`Location of ${worker.name}`}
                        >
                            <MapPinIcon className={`w-10 h-10 transition-all duration-300 ease-in-out transform drop-shadow-lg ${isHovered || isSelected ? 'text-teal-500 scale-125 -translate-y-1' : 'text-red-500'}`} />
                            <span className={`absolute inset-0 w-full h-full bg-red-500 rounded-full animate-ping opacity-30 ${isHovered || isSelected ? 'bg-teal-500' : ''}`}></span>
                        </button>
                    </div>
                );
            })}
        </div>
    );
};


// --- Main Page Components ---

const ClientHomePage: React.FC<{ workers: Worker[]; jobListings: JobListing[], currentUser: Client, onSelectWorker: (id: number) => void, onSelectListing: (id: number) => void, onNavigate: (view: View) => void, onLogout: () => void, currencySymbol: string }> = ({ workers, jobListings, currentUser, onSelectWorker, onSelectListing, onNavigate, onLogout, currencySymbol }) => {
  const [activeTab, setActiveTab] = useState('workers'); // 'workers', 'listings', 'map'
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredWorkers, setFilteredWorkers] = useState(workers);
  const [filteredListings, setFilteredListings] = useState(jobListings);

  const [hoveredWorkerId, setHoveredWorkerId] = useState<number | null>(null);
  const [selectedWorkerOnMap, setSelectedWorkerOnMap] = useState<Worker | null>(null);
  const workerListRef = useRef<HTMLDivElement>(null);
  const workerRefs = useRef<(HTMLDivElement | null)[]>([]);


  const activeWorkers = useMemo(() => workers.filter(w => !w.isSuspended), [workers]);

  useEffect(() => {
    // Request location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          console.log("Location access granted:", position.coords.latitude, position.coords.longitude);
        },
        (error) => {
          console.warn("Location access denied:", error.message);
        }
      );
    }
  }, []);
    
  useEffect(() => {
    const results = activeWorkers.filter(worker =>
        worker.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        worker.profession.toLowerCase().includes(searchTerm.toLowerCase()) ||
        worker.location.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredWorkers(results);
    
    if (activeTab === 'listings') {
        const listingResults = jobListings.filter(listing => 
            listing.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            listing.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
            listing.category.toLowerCase().includes(searchTerm.toLowerCase())
        );
        setFilteredListings(listingResults);
    }
  }, [searchTerm, activeWorkers, jobListings, activeTab]);

  useEffect(() => {
      workerRefs.current = workerRefs.current.slice(0, filteredWorkers.length);
  }, [filteredWorkers]);
  
  // Update filtered workers when the main workers list changes (e.g., after registration)
  useEffect(() => {
    setFilteredWorkers(activeWorkers);
    setFilteredListings(jobListings);
  }, [activeWorkers, jobListings]);

  const handlePinClick = (worker: Worker) => {
    setSelectedWorkerOnMap(worker);
    const workerIndex = filteredWorkers.findIndex(w => w.id === worker.id);
    if (workerIndex !== -1 && workerRefs.current[workerIndex]) {
        workerRefs.current[workerIndex]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const renderContent = () => {
    if (activeTab === 'map') {
      return (
        <div className="flex flex-col md:flex-row gap-6 h-[calc(100vh-220px)]">
            <div className="md:w-3/5 lg:w-2/3 h-96 md:h-full rounded-lg overflow-hidden shadow-lg border">
                <InteractiveMap workers={filteredWorkers} hoveredWorkerId={hoveredWorkerId} selectedWorker={selectedWorkerOnMap} onPinClick={handlePinClick} onPinHover={setHoveredWorkerId} />
            </div>
            <div ref={workerListRef} className="md:w-2/5 lg:w-1/3 h-full overflow-y-auto space-y-4 pr-2">
                {filteredWorkers.length > 0 ? (
                    filteredWorkers.map((worker, index) => (
                        <div
                            key={worker.id}
                            // FIX: The ref callback should not return a value. Using a block body for the arrow function ensures it returns undefined.
                            ref={el => { workerRefs.current[index] = el; }}
                            onMouseEnter={() => setHoveredWorkerId(worker.id)}
                            onMouseLeave={() => setHoveredWorkerId(null)}
                            className={`transition-all rounded-lg ${selectedWorkerOnMap?.id === worker.id ? 'ring-2 ring-offset-2 ring-teal-500' : ''}`}
                        >
                            <WorkerCard worker={worker} onSelect={onSelectWorker} currencySymbol={currencySymbol} />
                        </div>
                    ))
                ) : (
                    <p className="text-center text-gray-500 mt-8">لا يوجد نتائج تطابق بحثك.</p>
                )}
            </div>
        </div>
      );
    }
    
    return (
        <div className="space-y-4">
          {activeTab === 'workers' ? (
             filteredWorkers.length > 0 ? (
                filteredWorkers.map(worker => <WorkerCard key={worker.id} worker={worker} onSelect={onSelectWorker} currencySymbol={currencySymbol} />)
              ) : (
                 <p className="text-center text-gray-500 mt-8">لا يوجد نتائج تطابق بحثك.</p>
              )
          ) : ( // listings
            filteredListings.length > 0 ? (
                filteredListings.map(listing => <JobListingCard key={listing.id} listing={listing} worker={workers.find(w => w.id === listing.workerId)} onSelect={onSelectListing} currencySymbol={currencySymbol} />)
            ) : (
                <p className="text-center text-gray-500 mt-8">لا توجد خدمات معلنة حالياً.</p>
            )
          )}
        </div>
    );
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <header className="bg-white shadow-sm sticky top-0 z-10 p-4">
        <div className="max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-4">
                <p className="text-sm text-gray-600">أهلاً بك، <span className="font-bold">{currentUser.name}</span></p>
                <div className="flex items-center gap-4">
                    <button onClick={() => onNavigate(View.ClientBookings)} className="flex items-center gap-2 text-sm font-semibold text-teal-600 hover:text-teal-800">
                        <CalendarIcon className="w-5 h-5" />
                        حجوزاتي
                    </button>
                    <button onClick={onLogout} className="text-sm font-semibold text-red-600 hover:text-red-800">
                        خروج
                    </button>
                </div>
            </div>
          <div className="relative">
            <input
              type="text"
              placeholder={activeTab === 'listings' ? 'ابحث عن خدمة معلنة...' : 'ابحث عن أجير أو مهنة...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full py-3 pr-12 pl-4 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <div className="absolute inset-y-0 right-0 flex items-center pr-4">
              <SearchIcon className="w-6 h-6 text-gray-400" />
            </div>
          </div>
          <div className="mt-4 border-b border-gray-200">
            <nav className="flex -mb-px space-x-6 space-x-reverse">
                <button onClick={() => setActiveTab('workers')} className={`flex items-center gap-2 py-3 px-1 border-b-2 font-semibold ${activeTab === 'workers' ? 'border-teal-500 text-teal-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                    <UsersIcon className="w-5 h-5" /> الأجراء
                </button>
                <button onClick={() => setActiveTab('listings')} className={`flex items-center gap-2 py-3 px-1 border-b-2 font-semibold ${activeTab === 'listings' ? 'border-teal-500 text-teal-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                    <BriefcaseIcon className="w-5 h-5" /> الخدمات المعلنة
                </button>
                <button onClick={() => setActiveTab('map')} className={`flex items-center gap-2 py-3 px-1 border-b-2 font-semibold ${activeTab === 'map' ? 'border-teal-500 text-teal-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                    <MapIcon className="w-5 h-5" /> عرض الخريطة
                </button>
            </nav>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto p-4">
        {renderContent()}
      </main>
    </div>
  );
};

// FIX: Update currentUser prop to include Admin type.
const WorkerProfile: React.FC<{ worker: Worker; reviews: JobRequest[], clients: Client[], onBack: () => void; onBook: (worker: Worker) => void; onChat: (workerId: number) => void; currentUser: Client | Worker | Admin | null, currencySymbol: string }> = ({ worker, reviews, clients, onBack, onBook, onChat, currentUser, currencySymbol }) => {
  const getClientName = (clientId: number) => clients.find(c => c.id === clientId)?.name || 'عميل';
  const [selectedPortfolioItem, setSelectedPortfolioItem] = useState<PortfolioItem | null>(null);

  const PortfolioModal: React.FC<{ item: PortfolioItem; onClose: () => void }> = ({ item, onClose }) => (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4" onClick={onClose}>
        <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-full overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <img src={item.imageUrl} alt={item.title} className="w-full h-auto object-contain rounded-t-lg" style={{ maxHeight: '70vh' }} />
            <div className="p-6">
                <h3 className="text-xl font-bold text-gray-800">{item.title}</h3>
                <p className="text-gray-600 mt-2">{item.description}</p>
            </div>
            <button onClick={onClose} className="absolute top-2 right-2 text-white bg-black bg-opacity-50 rounded-full p-2 hover:bg-opacity-75">
                <CloseIcon className="w-6 h-6" />
            </button>
        </div>
    </div>
  );

  return (
    <>
    <div className="bg-gray-50 min-h-screen">
       <header className="bg-white shadow-sm sticky top-0 z-10 p-4 flex items-center">
        <button onClick={onBack} className="text-teal-600 p-2 rounded-full hover:bg-gray-100">
          <ChevronLeftIcon className="w-8 h-8 rotate-180" />
        </button>
        <h2 className="text-xl font-bold text-gray-800 mx-auto">{worker.name}</h2>
       </header>
       <main>
          <div className="relative h-48 bg-gray-200">
            <img src={`https://picsum.photos/seed/${worker.id}/800/200`} className="w-full h-full object-cover" alt="Banner" />
            <img className="absolute bottom-0 right-1/2 translate-x-1/2 translate-y-1/2 w-32 h-32 rounded-full object-cover border-4 border-white shadow-lg" src={worker.imageUrl} alt={worker.name} />
          </div>
          <div className="pt-20 p-6 text-center">
             <div className="flex justify-center items-center gap-2">
                <h1 className="text-3xl font-bold text-gray-900">{worker.name}</h1>
                {worker.isVerified && <CheckCircleIcon className="w-7 h-7 text-blue-500" title="عامل موثوق" />}
             </div>
             <p className="text-teal-600 font-semibold text-lg mt-1">{worker.profession}</p>
             <div className="flex justify-center mt-2">
                <StarRating rating={worker.rating} />
             </div>
          </div>

          <div className="max-w-4xl mx-auto p-6 space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
              <h3 className="text-lg font-bold text-gray-800 mb-4">معلومات أساسية</h3>
              <div className="space-y-4 text-gray-700">
                <div className="flex justify-between items-center">
                  <strong>السعر:</strong>
                  <span className="font-bold text-teal-700">{formatPrice(worker.price, worker.priceType, worker.hasAdditionalCosts, currencySymbol)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <strong>الموقع:</strong>
                  <span>{worker.location}</span>
                </div>
                <div className="pt-4 border-t border-gray-100">
                  <h4 className="font-bold mb-2">أوقات العمل الأسبوعية:</h4>
                  <ul className="space-y-1 text-sm">
                    {worker.availability.weeklySchedule
                        .filter(d => d.isAvailable)
                        .map(daySchedule => (
                            <li key={daySchedule.day} className="flex justify-between">
                                <span>{daySchedule.day}</span>
                                <span className="font-mono text-gray-600">{daySchedule.hours}</span>
                            </li>
                    ))}
                    {worker.availability.weeklySchedule.filter(d => d.isAvailable).length === 0 && (
                        <li className="text-gray-500">غير متوفر حالياً.</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
                <h3 className="text-lg font-bold text-gray-800 mb-2">نبذة عني</h3>
                <p className="text-gray-600 leading-relaxed">{worker.description}</p>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
                <h3 className="text-lg font-bold text-gray-800 mb-4">الموقع على الخريطة</h3>
                <div className="h-64 rounded-lg overflow-hidden border">
                    <InteractiveMap
                        workers={[worker]}
                        hoveredWorkerId={null}
                        selectedWorker={worker}
                        onPinClick={() => {}}
                        onPinHover={() => {}}
                    />
                </div>
            </div>
            
            {worker.portfolio && worker.portfolio.length > 0 && (
                <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">معرض الأعمال</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {worker.portfolio.map(item => (
                            <div key={item.id} className="relative aspect-square cursor-pointer group" onClick={() => setSelectedPortfolioItem(item)}>
                                <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover rounded-lg"/>
                                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all flex items-center justify-center rounded-lg">
                                    <p className="text-white font-bold opacity-0 group-hover:opacity-100 transition-opacity text-center px-2">{item.title}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            
             <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
                <h3 className="text-lg font-bold text-gray-800 mb-4">التقييمات ({reviews.length})</h3>
                <div className="space-y-4">
                    {reviews.map(review => (
                        <div key={review.id} className="border-b border-gray-100 pb-4">
                           <div className="flex items-center justify-between">
                               <p className="font-bold">{getClientName(review.clientId)}</p>
                               <StarRating rating={review.review!.rating} />
                           </div>
                           <p className="text-gray-600 mt-1">{review.review!.comment}</p>
                        </div>
                    ))}
                    {reviews.length === 0 && <p className="text-center text-gray-500">لا توجد تقييمات بعد.</p>}
                </div>
            </div>
          </div>
          {currentUser?.userType === UserType.Client && (
           <div className="sticky bottom-0 bg-white p-4 shadow-[0_-2px_10px_rgba(0,0,0,0.1)] flex gap-3">
               <button onClick={() => onChat(worker.id)} className="w-1/3 flex items-center justify-center gap-3 bg-white text-teal-600 border-2 border-teal-600 font-bold py-4 px-6 rounded-lg shadow-lg hover:bg-gray-50 transition-transform transform hover:scale-105">
                <ChatBubbleIcon />
                محادثة
              </button>
              <button onClick={() => onBook(worker)} className="w-2/3 flex items-center justify-center gap-3 bg-teal-600 text-white font-bold py-4 px-6 rounded-lg shadow-lg hover:bg-teal-700 transition-transform transform hover:scale-105">
                <CalendarIcon />
                احجز موعد الآن
              </button>
           </div>
          )}
       </main>
    </div>
    {selectedPortfolioItem && (
        <PortfolioModal item={selectedPortfolioItem} onClose={() => setSelectedPortfolioItem(null)} />
    )}
    </>
  );
};

const ListingDetailPage: React.FC<{ listing: JobListing; worker: Worker; onBack: () => void; onRequestService: (listing: JobListing) => void, currencySymbol: string }> = ({ listing, worker, onBack, onRequestService, currencySymbol }) => {
    return (
        <div className="bg-gray-50 min-h-screen">
           <header className="bg-white shadow-sm sticky top-0 z-10 p-4 flex items-center">
                <button onClick={onBack} className="text-teal-600 p-2 rounded-full hover:bg-gray-100">
                  <ChevronLeftIcon className="w-8 h-8 rotate-180" />
                </button>
                <h2 className="text-xl font-bold text-gray-800 mx-auto">تفاصيل الخدمة</h2>
            </header>
            <main>
                <div className="max-w-4xl mx-auto p-6 space-y-6">
                    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
                        <span className="text-sm font-semibold bg-teal-100 text-teal-800 px-3 py-1 rounded-full">{listing.category}</span>
                        <h1 className="text-3xl font-bold text-gray-900 mt-4">{listing.title}</h1>
                        <p className="text-2xl font-bold text-teal-700 mt-2">
                            {listing.price} {currencySymbol}
                            {listing.priceType === 'per_hour' && <span className="text-lg font-normal text-gray-500">/ساعة</span>}
                        </p>
                        <div className="mt-6 pt-6 border-t">
                             <h3 className="text-lg font-bold text-gray-800 mb-2">وصف الخدمة</h3>
                             <p className="text-gray-600 leading-relaxed">{listing.description}</p>
                        </div>
                    </div>
                    
                    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">مقدم الخدمة</h3>
                        <div className="flex items-center gap-4">
                            <img className="w-16 h-16 rounded-full object-cover border-2 border-teal-500" src={worker.imageUrl} alt={worker.name} />
                            <div className="flex-1">
                                <h3 className="text-xl font-bold text-gray-800">{worker.name}</h3>
                                <p className="text-teal-600 font-semibold">{worker.profession}</p>
                                <StarRating rating={worker.rating} className="mt-1" />
                            </div>
                        </div>
                    </div>
                </div>
            </main>
            <div className="sticky bottom-0 bg-white p-4 shadow-[0_-2px_10px_rgba(0,0,0,0.1)]">
                <button onClick={() => onRequestService(listing)} className="w-full flex items-center justify-center gap-3 bg-teal-600 text-white font-bold py-4 px-6 rounded-lg shadow-lg hover:bg-teal-700 transition-transform transform hover:scale-105">
                    <CalendarIcon />
                    اطلب هذه الخدمة الآن
                </button>
            </div>
        </div>
    );
};


const Login: React.FC<{ onLogin: (phone: string, pass: string, userType: UserType) => void, onBack: () => void, onNavigateToRegister: () => void, userType: UserType }> = ({ onLogin, onBack, onNavigateToRegister, userType }) => {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(phone, password, userType);
  };
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="w-full max-w-sm bg-white p-8 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">تسجيل الدخول - {userType === UserType.Client ? 'عميل' : userType === UserType.Worker ? 'أجير' : 'مدير'}</h2>
        <form onSubmit={handleLogin}>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="phone">رقم الهاتف / اسم المستخدم</label>
            <input className="w-full py-2 px-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-500" id="phone" type="text" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05xxxxxxxx أو admin" required />
          </div>
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="password">كلمة المرور</label>
            <input className="w-full py-2 px-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-500" id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit" className="w-full bg-teal-600 text-white font-bold py-3 rounded-lg hover:bg-teal-700 transition">
            تسجيل الدخول
          </button>
        </form>
         <p className="text-center text-sm text-gray-600 mt-6">
            ليس لديك حساب؟ <button onClick={onNavigateToRegister} className="font-semibold text-teal-600 hover:underline">أنشئ حساباً جديداً</button>
        </p>
      </div>
       <button onClick={onBack} className="mt-8 text-gray-600 hover:text-teal-700 hover:underline">
          العودة للخلف
      </button>
    </div>
  );
};

const Register: React.FC<{ onRegister: (data: any, type: UserType) => void, onBack: () => void, professions: string[], currencySymbol: string }> = ({ onRegister, onBack, professions, currencySymbol }) => {
    const [userType, setUserType] = useState<UserType>(UserType.Client);
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        profession: professions[0],
        location: '',
        price: 100,
        priceType: 'per_hour' as Worker['priceType'],
        hasAdditionalCosts: false,
        description: '',
        password: ''
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        if (type === 'checkbox') {
            const { checked } = e.target as HTMLInputElement;
            setFormData(prev => ({ ...prev, [name]: checked }));
        } else {
            setFormData(prev => ({...prev, [name]: name === 'price' ? Number(value) : value}));
        }
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (password.length < 6) {
            alert('يجب أن تكون كلمة المرور 6 أحرف على الأقل');
            return;
        }
        onRegister(formData, userType);
    };
    
    const { name, phone, password, profession, location, price, priceType, hasAdditionalCosts, description } = formData;

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
            <div className="w-full max-w-lg bg-white p-8 rounded-lg shadow-lg">
                <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">إنشاء حساب جديد</h2>
                <div className="flex justify-center mb-6 border border-gray-200 rounded-lg p-1">
                    <button onClick={() => setUserType(UserType.Client)} className={`w-1/2 p-2 rounded-md font-semibold ${userType === UserType.Client ? 'bg-teal-600 text-white' : 'text-gray-600'}`}>
                        عميل
                    </button>
                    <button onClick={() => setUserType(UserType.Worker)} className={`w-1/2 p-2 rounded-md font-semibold ${userType === UserType.Worker ? 'bg-teal-600 text-white' : 'text-gray-600'}`}>
                        أجير (عامل)
                    </button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="name">الاسم الكامل</label>
                        <input className="w-full py-2 px-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-500" id="name" name="name" type="text" value={name} onChange={handleChange} required />
                    </div>
                     <div>
                        <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="phone">رقم الهاتف</label>
                        <input className="w-full py-2 px-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-500" id="phone" name="phone" type="tel" value={phone} onChange={handleChange} required />
                    </div>

                    {userType === UserType.Worker && (
                        <>
                            <div>
                                <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="profession">المهنة</label>
                                <select className="w-full py-2 px-3 border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-teal-500" id="profession" name="profession" value={profession} onChange={handleChange} required>
                                   {professions.map(p => <option key={p} value={p}>{p}</option>)}
                                </select>
                            </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                 <div>
                                    <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="location">المدينة</label>
                                    <input className="w-full py-2 px-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-500" id="location" name="location" type="text" value={location} onChange={handleChange} required />
                                </div>
                                <div>
                                    <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="price">السعر ({currencySymbol})</label>
                                    <input className="w-full py-2 px-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-500" id="price" name="price" type="number" value={price} onChange={handleChange} required />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="priceType">نوع السعر</label>
                                    <select className="w-full py-2 px-3 border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-teal-500" id="priceType" name="priceType" value={priceType} onChange={handleChange} required>
                                        <option value="per_hour">بالساعة</option>
                                        <option value="per_day">باليوم</option>
                                        <option value="fixed">مقطوع (بالخدمة)</option>
                                    </select>
                                </div>
                                <div className="flex items-end pb-1">
                                    <label className="flex items-center gap-2 text-gray-700 text-sm font-bold">
                                        <input type="checkbox" name="hasAdditionalCosts" checked={hasAdditionalCosts} onChange={handleChange} className="h-4 w-4 rounded text-teal-600 focus:ring-teal-500 border-gray-300" />
                                        توجد تكاليف إضافية
                                    </label>
                                </div>
                            </div>
                            <div>
                                <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="description">نبذة بسيطة عنك</label>
                                <textarea className="w-full py-2 px-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-500" id="description" name="description" rows={3} value={description} onChange={handleChange} />
                            </div>
                        </>
                    )}
                     <div>
                        <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="password">كلمة المرور</label>
                        <input className="w-full py-2 px-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-500" id="password" name="password" type="password" value={password} onChange={handleChange} required />
                    </div>
                    <button type="submit" className="w-full bg-teal-600 text-white font-bold py-3 rounded-lg hover:bg-teal-700 transition mt-4">
                        إنشاء الحساب
                    </button>
                </form>
            </div>
            <button onClick={onBack} className="mt-8 text-gray-600 hover:text-teal-700 hover:underline">
                العودة لتسجيل الدخول
            </button>
        </div>
    );
};


const WorkerDashboard: React.FC<{ worker: Worker, requests: JobRequest[], onNavigate: (view: View) => void, onLogout: () => void, currencySymbol: string }> = ({ worker, requests, onNavigate, onLogout, currencySymbol }) => {
    const workerRequests = requests.filter(r => r.workerId === worker.id);
    const newRequestsCount = workerRequests.filter(r => r.status === 'جديد').length;
    
    return(
        <div className="bg-gray-100 min-h-screen">
            <header className="bg-teal-600 text-white p-6 shadow-lg">
                <div className="max-w-4xl mx-auto">
                    <p className="text-lg">أهلاً بك مجدداً،</p>
                    <h1 className="text-3xl font-bold">{worker.name}</h1>
                </div>
            </header>
            <main className="max-w-4xl mx-auto p-6 space-y-6">
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-lg shadow text-center">
                        <h3 className="text-4xl font-bold text-teal-600">{newRequestsCount}</h3>
                        <p className="text-gray-600 mt-2">طلبات جديدة</p>
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow text-center">
                        <h3 className="text-4xl font-bold text-gray-800">{worker.rating > 0 ? `${worker.rating.toFixed(1)} ⭐` : 'N/A'}</h3>
                        <p className="text-gray-600 mt-2">تقييمك العام</p>
                    </div>
                     <div className="bg-white p-6 rounded-lg shadow text-center">
                        <h3 className="text-4xl font-bold text-green-600">{MOCK_EARNINGS[MOCK_EARNINGS.length - 1].earnings}</h3>
                        <p className="text-gray-600 mt-2">دخل الشهر ({currencySymbol})</p>
                    </div>
                </div>
                
                <EarningsChart data={MOCK_EARNINGS} currencySymbol={currencySymbol} />

                <div className="bg-white p-6 rounded-lg shadow space-y-4">
                     <button onClick={() => onNavigate(View.ManageRequests)} className="w-full text-right font-semibold text-gray-700 p-4 rounded-lg hover:bg-gray-100 transition flex items-center gap-3"><DocumentTextIcon/> إدارة الطلبات</button>
                     <button onClick={() => onNavigate(View.ManageListings)} className="w-full text-right font-semibold text-gray-700 p-4 rounded-lg hover:bg-gray-100 transition flex items-center gap-3"><BriefcaseIcon/> إدارة خدماتي المعلنة</button>
                     <button onClick={() => onNavigate(View.MyChats)} className="w-full text-right font-semibold text-gray-700 p-4 rounded-lg hover:bg-gray-100 transition flex items-center gap-3"><MessageIcon/> محادثاتي</button>
                     <button onClick={() => onNavigate(View.EditProfile)} className="w-full text-right font-semibold text-gray-700 p-4 rounded-lg hover:bg-gray-100 transition flex items-center gap-3"><UsersIcon/> تعديل بياناتي</button>
                     <button onClick={onLogout} className="w-full text-right font-semibold text-red-600 p-4 rounded-lg hover:bg-red-50 transition">تسجيل الخروج</button>
                </div>
            </main>
        </div>
    );
};

const EditProfile: React.FC<{ worker: Worker, onBack: () => void, onSave: (updatedWorker: Worker) => void, professions: string[], currencySymbol: string }> = ({ worker, onBack, onSave, professions, currencySymbol }) => {
    const [profile, setProfile] = useState<Worker>({ ...worker, portfolio: worker.portfolio || [] });
    const [newOverride, setNewOverride] = useState<Omit<DateOverride, 'hours'> & { hours: string }>({ date: '', isAvailable: false, hours: '09:00-17:00' });
    const [newPortfolioItem, setNewPortfolioItem] = useState({ imageUrl: '', title: '', description: '' });
    
    const handleProfileChange = (field: keyof Omit<Worker, 'availability' | 'userType' | 'portfolio'>, value: any) => {
        setProfile(p => ({ ...p, [field]: value }));
    };

    const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target;
        setProfile(p => ({ ...p, [name]: checked }));
    };

    const handleWeeklyScheduleChange = (day: DaySchedule['day'], field: 'isAvailable' | 'hours', value: string | boolean) => {
        const newSchedule = profile.availability.weeklySchedule.map(d => 
            d.day === day ? { ...d, [field]: value } : d
        );
        setProfile(p => ({ ...p, availability: { ...p.availability, weeklySchedule: newSchedule }}));
    };

    const handleAddOverride = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newOverride.date) return;
        const finalOverride: DateOverride = { ...newOverride, hours: newOverride.isAvailable ? newOverride.hours : undefined };
        const newOverrides = [...profile.availability.dateOverrides, finalOverride];
        setProfile(p => ({ ...p, availability: { ...p.availability, dateOverrides: newOverrides }}));
        setNewOverride({ date: '', isAvailable: false, hours: '09:00-17:00' }); // Reset form
    };
    
    const handleRemoveOverride = (dateToRemove: string) => {
        const newOverrides = profile.availability.dateOverrides.filter(o => o.date !== dateToRemove);
        setProfile(p => ({ ...p, availability: { ...p.availability, dateOverrides: newOverrides }}));
    };
    
    const handleAddPortfolioItem = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newPortfolioItem.imageUrl || !newPortfolioItem.title) {
            alert("الرجاء إدخال رابط الصورة وعنوان للمشروع.");
            return;
        }
        const newItem: PortfolioItem = {
            id: `portfolio-${Date.now()}`,
            ...newPortfolioItem
        };
        setProfile(p => ({ ...p, portfolio: [...(p.portfolio || []), newItem] }));
        setNewPortfolioItem({ imageUrl: '', title: '', description: '' });
    };

    const handleDeletePortfolioItem = (itemId: string) => {
        setProfile(p => ({ ...p, portfolio: (p.portfolio || []).filter(item => item.id !== itemId) }));
    };


    return (
        <div className="bg-gray-100 min-h-screen">
            <header className="bg-white shadow-sm p-4 flex items-center sticky top-0 z-10">
                <button onClick={onBack} className="text-teal-600 p-2 rounded-full hover:bg-gray-100">
                  <ChevronLeftIcon className="w-8 h-8 rotate-180" />
                </button>
                <h2 className="text-xl font-bold text-gray-800 mx-auto">تعديل الملف الشخصي</h2>
            </header>
            <main className="max-w-4xl mx-auto p-6">
                <div className="space-y-6">
                    {/* --- Basic Info --- */}
                    <div className="bg-white p-8 rounded-lg shadow space-y-6">
                         <div className="relative w-32 h-32 mx-auto">
                            <img src={profile.imageUrl} alt="Profile" className="w-32 h-32 rounded-full object-cover border-4 border-gray-200" />
                            <label htmlFor="imageUrl" className="absolute -bottom-2 -right-2 bg-teal-600 p-2 rounded-full cursor-pointer hover:bg-teal-700 text-white">
                                <CameraIcon className="w-5 h-5" />
                            </label>
                        </div>
                        <div>
                            <label className="block text-gray-700 font-bold mb-2">رابط الصورة الشخصية</label>
                            <div className="flex gap-2">
                               <input id="imageUrl" type="text" value={profile.imageUrl} onChange={(e) => handleProfileChange('imageUrl', e.target.value)} className="w-full p-3 border border-gray-300 rounded-lg"/>
                               <button onClick={() => handleProfileChange('imageUrl', `https://picsum.photos/seed/${Date.now()}/400/400`)} className="px-3 bg-gray-200 rounded-lg text-sm font-semibold hover:bg-gray-300">
                                   صورة جديدة
                                </button>
                            </div>
                        </div>
                        <div>
                            <label className="block text-gray-700 font-bold mb-2">الاسم الكامل</label>
                            <input type="text" value={profile.name} onChange={(e) => handleProfileChange('name', e.target.value)} className="w-full p-3 border border-gray-300 rounded-lg"/>
                        </div>
                        <div>
                            <label className="block text-gray-700 font-bold mb-2">المهنة</label>
                            <select value={profile.profession} onChange={(e) => handleProfileChange('profession', e.target.value)} className="w-full p-3 border border-gray-300 rounded-lg bg-white">
                                {professions.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-gray-700 font-bold mb-2">السعر ({currencySymbol})</label>
                            <input type="number" value={profile.price} onChange={(e) => handleProfileChange('price', Number(e.target.value))} className="w-full p-3 border border-gray-300 rounded-lg"/>
                        </div>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-gray-700 font-bold mb-2" htmlFor="priceType">نوع السعر</label>
                                    <select className="w-full p-3 border border-gray-300 rounded-lg bg-white" id="priceType" name="priceType" value={profile.priceType} onChange={(e) => handleProfileChange('priceType', e.target.value)}>
                                        <option value="per_hour">بالساعة</option>
                                        <option value="per_day">باليوم</option>
                                        <option value="fixed">مقطوع (بالخدمة)</option>
                                    </select>
                                </div>
                                <div className="flex items-center pt-8">
                                    <label className="flex items-center gap-2 text-gray-700 font-bold">
                                        <input type="checkbox" name="hasAdditionalCosts" checked={profile.hasAdditionalCosts} onChange={handleCheckboxChange} className="h-5 w-5 rounded text-teal-600 focus:ring-teal-500 border-gray-300" />
                                        توجد تكاليف إضافية
                                    </label>
                                </div>
                            </div>
                        <div>
                            <label className="block text-gray-700 font-bold mb-2">نبذة عني</label>
                            <textarea value={profile.description} onChange={(e) => handleProfileChange('description', e.target.value)} rows={4} className="w-full p-3 border border-gray-300 rounded-lg"/>
                        </div>
                    </div>

                    {/* --- Portfolio --- */}
                    <div className="bg-white p-8 rounded-lg shadow space-y-6">
                        <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2"><ImageIcon /> إدارة معرض أعمالي</h3>
                        <div className="space-y-4">
                            {(profile.portfolio || []).map(item => (
                                <div key={item.id} className="flex items-center gap-4 bg-gray-50 p-3 rounded-lg">
                                    <img src={item.imageUrl} alt={item.title} className="w-16 h-16 object-cover rounded-md flex-shrink-0" />
                                    <div className="flex-1">
                                        <p className="font-bold text-gray-800">{item.title}</p>
                                        <p className="text-sm text-gray-600 truncate">{item.description}</p>
                                    </div>
                                    <button type="button" onClick={() => handleDeletePortfolioItem(item.id)} className="text-red-500 hover:text-red-700 p-2 rounded-full hover:bg-red-50">
                                        <TrashIcon className="w-5 h-5"/>
                                    </button>
                                </div>
                            ))}
                        </div>
                        <form onSubmit={handleAddPortfolioItem} className="p-4 border-2 border-dashed rounded-lg space-y-4 bg-gray-50">
                            <h4 className="font-semibold text-gray-700">إضافة مشروع جديد</h4>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">رابط الصورة</label>
                                <div className="flex gap-2">
                                    <input type="text" placeholder="https://..." value={newPortfolioItem.imageUrl} onChange={e => setNewPortfolioItem(p => ({...p, imageUrl: e.target.value}))} className="w-full p-2 border border-gray-300 rounded-lg" required />
                                    <button type="button" onClick={() => setNewPortfolioItem(p => ({...p, imageUrl: `https://picsum.photos/seed/${Date.now()}/600/400`}))} className="px-3 bg-gray-200 rounded-lg text-sm font-semibold hover:bg-gray-300 flex-shrink-0">عشوائي</button>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">عنوان المشروع</label>
                                <input type="text" value={newPortfolioItem.title} onChange={e => setNewPortfolioItem(p => ({...p, title: e.target.value}))} className="w-full p-2 border border-gray-300 rounded-lg" required />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">وصف المشروع</label>
                                <textarea value={newPortfolioItem.description} onChange={e => setNewPortfolioItem(p => ({...p, description: e.target.value}))} rows={2} className="w-full p-2 border border-gray-300 rounded-lg" />
                            </div>
                            <button type="submit" className="w-full bg-teal-100 text-teal-800 font-bold py-2 rounded-lg hover:bg-teal-200 transition">إضافة للمشاريع</button>
                        </form>
                    </div>

                    {/* --- Availability --- */}
                    <div className="bg-white p-8 rounded-lg shadow space-y-6">
                        <div className="pt-4">
                          <h3 className="text-xl font-bold text-gray-800 mb-4">أوقات العمل الأسبوعية</h3>
                          <div className="space-y-3">
                              {profile.availability.weeklySchedule.map(daySchedule => (
                                  <div key={daySchedule.day} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                                      <label className="flex items-center space-x-3 space-x-reverse font-medium">
                                          <input
                                              type="checkbox"
                                              checked={daySchedule.isAvailable}
                                              onChange={(e) => handleWeeklyScheduleChange(daySchedule.day, 'isAvailable', e.target.checked)}
                                              className="h-5 w-5 rounded text-teal-600 focus:ring-teal-500 border-gray-300"
                                          />
                                          <span>{daySchedule.day}</span>
                                      </label>
                                      <input
                                          type="text"
                                          placeholder="مثال: 09:00-17:00"
                                          value={daySchedule.hours}
                                          onChange={(e) => handleWeeklyScheduleChange(daySchedule.day, 'hours', e.target.value)}
                                          disabled={!daySchedule.isAvailable}
                                          className="md:col-span-2 p-2 border border-gray-300 rounded-lg disabled:bg-gray-100 disabled:text-gray-500"
                                          aria-label={`Hours for ${daySchedule.day}`}
                                      />
                                  </div>
                              ))}
                          </div>
                        </div>

                        <div className="pt-4 border-t border-gray-200">
                          <h3 className="text-xl font-bold text-gray-800 mb-4">إدارة الاستثناءات</h3>
                          <p className="text-sm text-gray-600 mb-4">أضف أيام إجازة أو أوقات عمل خاصة لتجاوز جدولك الأسبوعي العادي.</p>
                          <div className="space-y-2 mb-4">
                              {profile.availability.dateOverrides.map(override => (
                                  <div key={override.date} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg">
                                      <div>
                                          <span className="font-mono font-semibold text-gray-700">{override.date}</span>
                                          <span className={`mr-3 px-2 py-1 text-xs font-semibold rounded-full ${override.isAvailable ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                              {override.isAvailable ? `متوفر: ${override.hours}` : 'غير متوفر'}
                                          </span>
                                      </div>
                                      <button type="button" onClick={() => handleRemoveOverride(override.date)} className="text-gray-500 hover:text-red-600 font-medium text-sm">
                                          إزالة
                                      </button>
                                  </div>
                              ))}
                              {profile.availability.dateOverrides.length === 0 && <p className="text-center text-gray-500 text-sm py-2">لا توجد استثناءات حالياً.</p>}
                          </div>

                          <form onSubmit={handleAddOverride} className="p-4 border-2 border-dashed rounded-lg space-y-3 bg-gray-50">
                              <h4 className="font-semibold text-gray-700">إضافة استثناء جديد</h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  <input
                                      type="date"
                                      value={newOverride.date}
                                      onChange={e => setNewOverride(o => ({ ...o, date: e.target.value }))}
                                      className="p-2 border border-gray-300 rounded-lg"
                                      required
                                  />
                                  <select
                                      value={String(newOverride.isAvailable)}
                                      onChange={e => setNewOverride(o => ({ ...o, isAvailable: e.target.value === 'true' }))}
                                      className="p-2 border border-gray-300 rounded-lg bg-white"
                                  >
                                      <option value="false">غير متوفر</option>
                                      <option value="true">متوفر</option>
                                  </select>
                              </div>
                              {newOverride.isAvailable && (
                                  <input
                                      type="text"
                                      placeholder="مثال: 10:00-14:00"
                                      value={newOverride.hours}
                                      onChange={e => setNewOverride(o => ({ ...o, hours: e.target.value }))}
                                      className="w-full p-2 border border-gray-300 rounded-lg"
                                      required
                                  />
                              )}
                              <button type="submit" className="w-full bg-teal-100 text-teal-800 font-bold py-2 rounded-lg hover:bg-teal-200 transition">
                                  إضافة استثناء
                              </button>
                          </form>
                        </div>
                    </div>

                    <div className="pt-4">
                        <button type="button" onClick={() => onSave(profile)} className="w-full bg-teal-600 text-white font-bold py-3 rounded-lg hover:bg-teal-700 transition">
                            حفظ التغييرات
                        </button>
                    </div>
                </div>
            </main>
        </div>
    );
};

const ManageRequests: React.FC<{ requests: JobRequest[]; clients: Client[], onBack: () => void, onUpdateStatus: (id: number, status: RequestStatus) => void, onOpenCompleteModal: (request: JobRequest) => void }> = ({ requests, clients, onBack, onUpdateStatus, onOpenCompleteModal }) => {
    const [activeTab, setActiveTab] = useState<RequestStatus>(RequestStatus.New);
    const tabs = [RequestStatus.New, RequestStatus.InProgress, RequestStatus.PendingCompletion, RequestStatus.Completed, RequestStatus.Cancelled];

    const filteredRequests = requests.filter(r => r.status === activeTab);
    const getClient = (id: number) => clients.find(c => c.id === id);

    const getStatusColor = (status: RequestStatus) => {
        switch (status) {
            case RequestStatus.New: return 'bg-blue-100 text-blue-800';
            case RequestStatus.InProgress: return 'bg-yellow-100 text-yellow-800';
            case RequestStatus.PendingCompletion: return 'bg-orange-100 text-orange-800';
            case RequestStatus.Completed: return 'bg-green-100 text-green-800';
            case RequestStatus.Cancelled: return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };
    
    return (
        <div className="bg-gray-100 min-h-screen">
            <header className="bg-white shadow-sm p-4 flex items-center sticky top-0 z-10">
                <button onClick={onBack} className="text-teal-600 p-2 rounded-full hover:bg-gray-100">
                  <ChevronLeftIcon className="w-8 h-8 rotate-180" />
                </button>
                <h2 className="text-xl font-bold text-gray-800 mx-auto">إدارة الطلبات</h2>
            </header>
            <div className="border-b border-gray-200 bg-white overflow-x-auto">
                <nav className="flex -mb-px max-w-4xl mx-auto">
                    {tabs.map(tab => (
                        <button key={tab} onClick={() => setActiveTab(tab)} className={`flex-shrink-0 py-4 px-4 text-center border-b-2 font-medium text-sm ${activeTab === tab ? 'border-teal-500 text-teal-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                            {tab}
                        </button>
                    ))}
                </nav>
            </div>
            <main className="max-w-4xl mx-auto p-6 space-y-4">
                {filteredRequests.length > 0 ? (
                    filteredRequests.map(req => {
                        const client = getClient(req.clientId);
                        return (
                        <div key={req.id} className="bg-white p-5 rounded-lg shadow border border-gray-200">
                            <div className="flex justify-between items-start">
                               <div className="flex-1">
                                  <h3 className="font-bold text-lg text-gray-800">{client?.name || 'عميل غير معروف'}</h3>
                                  {client?.phone && <ClickablePhone phone={client.phone} />}
                                  <p className="text-sm text-gray-500 mt-2 font-semibold">{req.date} - {req.time}</p>
                                  <div className="mt-3 pt-3 border-t border-gray-100">
                                    <h4 className="text-sm font-bold text-gray-800 mb-1">تفاصيل الخدمة:</h4>
                                    <p className="text-gray-600 text-sm leading-relaxed">{req.serviceDetails}</p>
                                  </div>
                               </div>
                               <span className={`ml-3 flex-shrink-0 px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(req.status)}`}>{req.status}</span>
                            </div>
                            {req.status === RequestStatus.New && (
                                <div className="mt-4 pt-4 border-t flex gap-3">
                                    <button onClick={() => onUpdateStatus(req.id, RequestStatus.InProgress)} className="flex-1 bg-teal-600 text-white font-bold py-2 rounded-lg hover:bg-teal-700 transition-colors">قبول</button>
                                    <button onClick={() => onUpdateStatus(req.id, RequestStatus.Cancelled)} className="flex-1 bg-gray-200 text-gray-800 font-bold py-2 rounded-lg hover:bg-gray-300 transition-colors">رفض</button>
                                </div>
                            )}
                            {req.status === RequestStatus.InProgress && (
                                <div className="mt-4 pt-4 border-t flex gap-3">
                                    <button onClick={() => onOpenCompleteModal(req)} className="flex-1 bg-green-600 text-white font-bold py-2 rounded-lg hover:bg-green-700 transition-colors">إكمال الطلب</button>
                                </div>
                            )}
                             {req.status === RequestStatus.PendingCompletion && (
                                <div className="mt-4 pt-4 border-t">
                                    <p className="text-center text-sm font-semibold text-orange-800">بانتظار تأكيد العميل</p>
                                </div>
                            )}
                        </div>
                    )})
                ) : (
                    <p className="text-center text-gray-500 mt-8">لا توجد طلبات في هذا القسم.</p>
                )}
            </main>
        </div>
    );
};

const ClientBookings: React.FC<{ requests: JobRequest[], workers: Worker[], onBack: () => void, onSelectBooking: (request: JobRequest) => void }> = ({ requests, workers, onBack, onSelectBooking }) => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    
    const upcomingRequests = requests
        .filter(r => new Date(r.date) >= today && r.status !== RequestStatus.Completed && r.status !== RequestStatus.Cancelled)
        .sort((a, b) => a.date.localeCompare(b.date));
        
    const pastRequests = requests
        .filter(r => new Date(r.date) < today || r.status === RequestStatus.Completed || r.status === RequestStatus.Cancelled)
        .sort((a, b) => b.date.localeCompare(a.date));

    const getWorkerForRequest = (workerId: number) => workers.find(w => w.id === workerId);

    const BookingCard: React.FC<{ request: JobRequest }> = ({ request }) => {
        const worker = getWorkerForRequest(request.workerId);
        if (!worker) return null;
        
        return (
            <div onClick={() => onSelectBooking(request)} className="bg-white p-4 rounded-lg shadow border flex flex-col sm:flex-row gap-4 cursor-pointer hover:shadow-lg transition-shadow">
                <img src={worker.imageUrl} alt={worker.name} className="w-16 h-16 rounded-full object-cover self-center sm:self-start" />
                <div className="flex-1 text-center sm:text-right">
                    <p className="font-bold text-gray-800">{worker.name} <span className="text-sm font-normal text-gray-500">({worker.profession})</span></p>
                    <p className="text-sm text-gray-600">{request.serviceDetails || "موعد محجوز"}</p>
                    <p className="text-sm font-semibold text-teal-600 mt-1">{new Date(request.date).toLocaleDateString('ar-DZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} at {request.time}</p>
                    <div className="mt-2 text-center sm:text-right">
                         {request.status === RequestStatus.PendingCompletion && (
                            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-orange-100 text-orange-800">
                                بانتظار تأكيدك
                            </span>
                        )}
                        {request.status === RequestStatus.Completed && !request.review && (
                            <span className="text-sm font-bold text-teal-600 hover:underline">
                                أضف تقييمك
                            </span>
                        )}
                         {request.status === RequestStatus.Completed && request.review && (
                            <StarRating rating={request.review.rating} />
                        )}
                    </div>
                </div>
            </div>
        );
    };

    return (
         <>
         <div className="bg-gray-100 min-h-screen">
            <header className="bg-white shadow-sm p-4 flex items-center sticky top-0 z-10">
                <button onClick={onBack} className="text-teal-600 p-2 rounded-full hover:bg-gray-100">
                  <ChevronLeftIcon className="w-8 h-8 rotate-180" />
                </button>
                <h2 className="text-xl font-bold text-gray-800 mx-auto">حجوزاتي</h2>
            </header>
            <main className="max-w-4xl mx-auto p-6 space-y-8">
                <div>
                    <h3 className="text-lg font-bold text-gray-800 mb-4">المواعيد القادمة</h3>
                    <div className="space-y-4">
                        {upcomingRequests.length > 0 ? (
                            upcomingRequests.map(req => <BookingCard key={req.id} request={req} />)
                        ) : (
                            <p className="text-center text-gray-500 py-4">لا توجد لديك مواعيد قادمة.</p>
                        )}
                    </div>
                </div>
                <div>
                    <h3 className="text-lg font-bold text-gray-800 mb-4">المواعيد السابقة</h3>
                    <div className="space-y-4">
                        {pastRequests.length > 0 ? (
                            pastRequests.map(req => <BookingCard key={req.id} request={req} />)
                        ) : (
                            <p className="text-center text-gray-500 py-4">لا توجد لديك مواعيد سابقة.</p>
                        )}
                    </div>
                </div>
            </main>
        </div>
        </>
    );
};

const BookingModal: React.FC<{ worker: Worker; client: Client; existingBookings: JobRequest[], onClose: () => void, onConfirm: (booking: Omit<JobRequest, 'id' | 'status' | 'review'>) => void, listing?: JobListing }> = ({ worker, client, existingBookings, onClose, onConfirm, listing }) => {
    const [step, setStep] = useState(1); // 1: Date, 2: Time, 3: Confirm
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [selectedTime, setSelectedTime] = useState<string | null>(null);
    const [serviceDetails, setServiceDetails] = useState(listing?.description || '');
    const [availableSlots, setAvailableSlots] = useState<string[]>([]);
    const [isAvailable, setIsAvailable] = useState(false);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const getAvailabilityForDate = useCallback((date: Date) => {
        const dateString = date.toISOString().split('T')[0];
        const override = worker.availability.dateOverrides.find(o => o.date === dateString);

        if (override) {
            return { isAvailable: override.isAvailable, hours: override.hours || '' };
        }

        const dayName = getDayName(date.getDay());
        const weekly = worker.availability.weeklySchedule.find(d => d.day === dayName);
        return { isAvailable: weekly?.isAvailable || false, hours: weekly?.hours || '' };
    }, [worker.availability]);

    const generateTimeSlots = useCallback((hours: string, date: Date) => {
        const slots: string[] = [];
        const [startStr, endStr] = hours.split('-');
        if (!startStr || !endStr) return slots;
    
        const [startHour] = startStr.split(':').map(Number);
        const [endHour] = endStr.split(':').map(Number);
        const dateString = date.toISOString().split('T')[0];

        const bookedSlots = existingBookings
            .filter(b => b.workerId === worker.id && b.date === dateString)
            .map(b => b.time);
    
        for (let i = startHour; i < endHour; i++) {
            const time = `${String(i).padStart(2, '0')}:00`;
            if (!bookedSlots.includes(time)) {
               slots.push(time);
            }
        }
        return slots;
    }, [worker.id, existingBookings]);
    
    useEffect(() => {
        if (selectedDate) {
            const { isAvailable, hours } = getAvailabilityForDate(selectedDate);
            setIsAvailable(isAvailable);
            if (isAvailable && hours) {
                setAvailableSlots(generateTimeSlots(hours, selectedDate));
            } else {
                setAvailableSlots([]);
            }
        }
    }, [selectedDate, getAvailabilityForDate, generateTimeSlots]);


    const handleDateSelect = (day: number) => {
        const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
        const { isAvailable } = getAvailabilityForDate(date);
        if (date >= today && isAvailable) {
            setSelectedDate(date);
            setStep(2);
        }
    };
    
    const changeMonth = (amount: number) => {
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + amount, 1));
    };

    const renderCalendar = () => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
        const blanks = Array.from({ length: firstDay }, (_, i) => i);
        
        return (
            <div>
                 <div className="flex justify-between items-center mb-4">
                    <button onClick={() => changeMonth(-1)}><ChevronRightIcon className="w-6 h-6 text-gray-600" /></button>
                    <h3 className="font-bold">{new Intl.DateTimeFormat('ar-DZ', { month: 'long', year: 'numeric' }).format(currentDate)}</h3>
                    <button onClick={() => changeMonth(1)}><ChevronLeftIcon className="w-6 h-6 text-gray-600 rotate-180" /></button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-sm">
                    {['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'].map(d => <div key={d} className="font-semibold text-gray-500">{d}</div>)}
                    {blanks.map(b => <div key={`b-${b}`}></div>)}
                    {days.map(day => {
                        const date = new Date(year, month, day);
                        const { isAvailable } = getAvailabilityForDate(date);
                        const isPast = date < today;
                        const isDisabled = isPast || !isAvailable;
                        return (
                            <button
                                key={day}
                                onClick={() => handleDateSelect(day)}
                                disabled={isDisabled}
                                className={`p-2 rounded-full w-10 h-10 mx-auto flex items-center justify-center ${isDisabled ? 'text-gray-300' : 'bg-teal-100 text-teal-800 hover:bg-teal-500 hover:text-white'}`}
                            >{day}</button>
                        );
                    })}
                </div>
            </div>
        )
    };
    
     return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                <header className="p-4 border-b flex justify-between items-center">
                    <h2 className="font-bold text-lg">{listing ? `طلب خدمة: ${listing.title}` : 'حجز موعد'}</h2>
                    <button onClick={onClose}><CloseIcon className="w-6 h-6 text-gray-500" /></button>
                </header>
                <main className="p-6">
                    {step === 1 && renderCalendar()}
                    {step === 2 && selectedDate && (
                        <div>
                            <button onClick={() => { setStep(1); setSelectedTime(null); }} className="text-sm text-teal-600 mb-4">&lt; تغيير اليوم</button>
                             <p className="font-semibold mb-4 text-center">{selectedDate.toLocaleDateString('ar-DZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                             <div className="grid grid-cols-3 gap-3">
                                {availableSlots.length > 0 ? availableSlots.map(time => (
                                    <button 
                                        key={time}
                                        onClick={() => { setSelectedTime(time); setStep(3); }}
                                        className="p-2 border rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-500 hover:text-white"
                                    >{time}</button>
                                )) : <p className="col-span-3 text-center text-gray-500">لا توجد أوقات متاحة في هذا اليوم.</p>}
                             </div>
                        </div>
                    )}
                    {step === 3 && selectedDate && selectedTime && (
                         <div>
                            <p className="text-center mb-2">هل تؤكد حجزك مع</p>
                            <p className="text-center font-bold text-xl text-teal-700">{worker.name}</p>
                            <p className="text-center my-4 bg-gray-100 p-3 rounded-lg">
                                 {selectedDate.toLocaleDateString('ar-DZ', { weekday: 'long', day: 'numeric', month: 'long' })}
                                 <br/>
                                 الساعة: <span className="font-bold">{selectedTime}</span>
                            </p>
                             <div className="my-4">
                                <label htmlFor="serviceDetails" className="block text-sm font-medium text-gray-700 text-right mb-1">
                                    تفاصيل الخدمة
                                </label>
                                <textarea
                                    id="serviceDetails"
                                    rows={2}
                                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                                    value={serviceDetails}
                                    onChange={(e) => setServiceDetails(e.target.value)}
                                    placeholder="مثال: إصلاح تسريب في المطبخ..."
                                ></textarea>
                            </div>
                            <button 
                                onClick={() => onConfirm({ listingId: listing?.id, workerId: worker.id, clientId: client.id, date: selectedDate.toISOString().split('T')[0], time: selectedTime, serviceDetails: serviceDetails || listing?.title || `موعد محجوز مع ${worker.name}` })}
                                className="w-full bg-teal-600 text-white font-bold py-3 rounded-lg hover:bg-teal-700"
                            >تأكيد الحجز</button>
                             <button onClick={() => setStep(2)} className="w-full text-center text-sm text-gray-600 mt-3">العودة لاختيار الوقت</button>
                         </div>
                    )}
                </main>
            </div>
        </div>
    );
};

const WorkerCompleteRequestModal: React.FC<{ request: JobRequest, onClose: () => void, onSubmit: (cost: number) => void, currencySymbol: string }> = ({ request, onClose, onSubmit, currencySymbol }) => {
    const [cost, setCost] = useState<string>('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const finalCost = parseFloat(cost);
        if (!isNaN(finalCost) && finalCost >= 0) {
            onSubmit(finalCost);
        } else {
            alert('الرجاء إدخال مبلغ صحيح.');
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                <header className="p-4 border-b flex justify-between items-center">
                    <h2 className="font-bold text-lg">إكمال الطلب</h2>
                    <button onClick={onClose}><CloseIcon className="w-6 h-6 text-gray-500" /></button>
                </header>
                <form onSubmit={handleSubmit}>
                    <main className="p-6">
                        <p className="mb-4">الرجاء إدخال التكلفة الإجمالية النهائية للخدمة المقدمة.</p>
                        <label htmlFor="finalCost" className="block text-gray-700 font-bold mb-2">المبلغ الإجمالي ({currencySymbol})</label>
                        <input
                            id="finalCost"
                            type="number"
                            value={cost}
                            onChange={(e) => setCost(e.target.value)}
                            className="w-full p-3 border border-gray-300 rounded-lg"
                            placeholder="مثال: 500"
                            required
                            min="0"
                            step="0.01"
                        />
                    </main>
                    <footer className="p-4 border-t">
                        <button type="submit" className="w-full bg-teal-600 text-white font-bold py-3 rounded-lg hover:bg-teal-700">
                            تأكيد وإرسال للعميل
                        </button>
                    </footer>
                </form>
            </div>
        </div>
    );
};

const ClientBookingDetailModal: React.FC<{
    request: JobRequest;
    worker: Worker | undefined;
    onClose: () => void;
    onConfirm: (reqId: number, review: Review, notes: string) => void;
    onViewInvoice: (request: JobRequest) => void;
    currencySymbol: string;
}> = ({ request, worker, onClose, onConfirm, onViewInvoice, currencySymbol }) => {
    const [rating, setRating] = useState(request.review?.rating || 0);
    const [comment, setComment] = useState(request.review?.comment || '');
    const [notes, setNotes] = useState(request.clientCompletionNotes || '');

    if (!worker) return null;

    const handleConfirm = () => {
        if (request.status === RequestStatus.PendingCompletion && rating === 0) {
            alert('الرجاء تقييم الخدمة قبل تأكيد الإكمال.');
            return;
        }
        onConfirm(request.id, { rating, comment }, notes);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
                <header className="p-4 border-b flex justify-between items-center flex-shrink-0">
                    <h2 className="font-bold text-lg">تفاصيل الحجز</h2>
                    <button onClick={onClose}><CloseIcon className="w-6 h-6 text-gray-500" /></button>
                </header>
                <main className="p-6 overflow-y-auto space-y-6">
                    <div className="flex items-center gap-4">
                        <img src={worker.imageUrl} alt={worker.name} className="w-16 h-16 rounded-full object-cover" />
                        <div>
                            <p className="font-bold text-xl text-gray-800">{worker.name}</p>
                            <p className="text-gray-600">{worker.profession}</p>
                        </div>
                    </div>

                    <div className="space-y-3 bg-gray-50 p-4 rounded-lg">
                        <div>
                            <h4 className="font-semibold text-gray-700">الخدمة المطلوبة</h4>
                            <p className="text-gray-600">{request.serviceDetails}</p>
                        </div>
                        <div>
                            <h4 className="font-semibold text-gray-700">الموعد</h4>
                            <p className="text-gray-600">{new Date(request.date).toLocaleDateString('ar-DZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} - الساعة {request.time}</p>
                        </div>
                        {request.finalCost !== undefined && (
                             <div>
                                <h4 className="font-semibold text-gray-700">التكلفة النهائية المدفوعة</h4>
                                <p className="text-teal-600 font-bold text-lg">{request.finalCost} {currencySymbol}</p>
                            </div>
                        )}
                    </div>

                    {(request.status === RequestStatus.PendingCompletion || request.status === RequestStatus.Completed) && (
                        <div className="space-y-4">
                            <div>
                                <h4 className="font-semibold text-gray-700 mb-2">تقييمك للخدمة</h4>
                                <div className="flex justify-center">
                                    <StarRating rating={rating} onRatingChange={setRating} className="gap-2" />
                                </div>
                            </div>
                             <div>
                                <label className="font-semibold text-gray-700 mb-2 block">ملاحظاتك على التقييم</label>
                                <textarea
                                    rows={2}
                                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    placeholder="أخبرنا المزيد عن تجربتك (اختياري)"
                                    disabled={request.status === RequestStatus.Completed}
                                />
                            </div>
                             <div>
                                <label className="font-semibold text-gray-700 mb-2 block">ملاحظات إضافية على الطلب</label>
                                <textarea
                                    rows={2}
                                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="ملاحظات..."
                                    disabled={request.status === RequestStatus.Completed}
                                />
                            </div>
                        </div>
                    )}
                </main>
                <footer className="p-4 border-t flex-shrink-0 space-y-2">
                    {request.status === RequestStatus.PendingCompletion && (
                        <button onClick={handleConfirm} className="w-full bg-green-600 text-white font-bold py-3 rounded-lg hover:bg-green-700">
                            تأكيد إكمال الطلب
                        </button>
                    )}
                     {request.status === RequestStatus.Completed && (
                        <div className="text-center">
                           <p className="text-green-700 font-semibold mb-3">تم إكمال هذا الطلب بنجاح.</p>
                           <button 
                                onClick={() => onViewInvoice(request)}
                                className="w-full bg-gray-200 text-gray-800 font-bold py-2 rounded-lg hover:bg-gray-300"
                            >
                                عرض الفاتورة
                            </button>
                        </div>
                    )}
                     {(request.status === RequestStatus.New || request.status === RequestStatus.InProgress) && (
                        <p className="text-center text-yellow-700 font-semibold">الطلب ما زال قيد التنفيذ.</p>
                    )}
                     {request.status === RequestStatus.Cancelled && (
                        <p className="text-center text-red-700 font-semibold">تم إلغاء هذا الطلب.</p>
                    )}
                </footer>
            </div>
        </div>
    );
};

const ServiceInvoice: React.FC<{
    request: JobRequest;
    worker: Worker;
    client: Client;
    currencySymbol: string;
    onClose: () => void;
}> = ({ request, worker, client, currencySymbol, onClose }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
                <header className="p-4 border-b flex justify-between items-center bg-gray-50 rounded-t-lg">
                    <h2 className="font-bold text-xl text-gray-800">فاتورة خدمة</h2>
                    <button onClick={onClose}><CloseIcon className="w-6 h-6 text-gray-500" /></button>
                </header>
                <main className="p-8 overflow-y-auto" id="invoice-content">
                    <div className="flex justify-between items-start mb-8">
                        <div>
                            <h1 className="text-3xl font-bold text-teal-600">🧰 الأجير</h1>
                            <p className="text-gray-500">منصة الخدمات الحرفية</p>
                        </div>
                        <div className="text-left">
                            <h3 className="text-lg font-semibold text-gray-800">فاتورة #{request.id}</h3>
                            <p className="text-gray-500">تاريخ الإنجاز: {new Date(request.date).toLocaleDateString('ar-DZ')}</p>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-8 mb-8 border-y py-4">
                        <div>
                            <h4 className="font-semibold text-gray-500 mb-2">من:</h4>
                            <p className="font-bold text-gray-800">{worker.name}</p>
                            <p className="text-gray-600">{worker.profession}</p>
                        </div>
                        <div className="text-left">
                            <h4 className="font-semibold text-gray-500 mb-2">إلى:</h4>
                            <p className="font-bold text-gray-800">{client.name}</p>
                            <p className="text-gray-600">{client.phone}</p>
                        </div>
                    </div>

                    <div>
                        <table className="w-full text-right mb-8">
                            <thead className="border-b-2 border-gray-200">
                                <tr>
                                    <th className="py-2 font-semibold text-gray-600">الخدمة</th>
                                    <th className="py-2 font-semibold text-gray-600 text-left">التكلفة</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className="py-4 text-gray-800">{request.serviceDetails}</td>
                                    <td className="py-4 text-gray-800 font-mono text-left">{request.finalCost?.toFixed(2)} {currencySymbol}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div className="flex justify-end mt-8">
                        <div className="w-full max-w-xs text-left">
                            <div className="flex justify-between items-center bg-gray-100 p-4 rounded-lg">
                                <span className="font-bold text-lg text-gray-800">الإجمالي</span>
                                <span className="font-bold text-xl text-teal-600">{request.finalCost?.toFixed(2)} {currencySymbol}</span>
                            </div>
                        </div>
                    </div>

                </main>
                <footer className="p-4 border-t text-center text-gray-500 text-sm">
                    <p>شكراً لتعاملكم مع الأجير.</p>
                </footer>
            </div>
        </div>
    );
};


// --- Admin Components ---
const AdminDashboard: React.FC<{
    workers: Worker[],
    requests: JobRequest[],
    clients: Client[],
    settings: AppSettings,
    professions: string[],
    onNavigate: (view: View) => void,
    onUpdateWorker: (workers: Worker[]) => void,
    onUpdateClients: (clients: Client[]) => void,
    onUpdateRequests: (requests: JobRequest[]) => void,
    onUpdateSettings: (settings: AppSettings) => void,
    onUpdateProfessions: (professions: string[]) => void,
    onSelectUser: (user: Client | Worker) => void;
    onViewInvoice: (request: JobRequest) => void;
    currencySymbol: string;
}> = (props) => {
    const { workers, requests, clients, settings, professions, onNavigate, onUpdateWorker, onUpdateClients, onUpdateRequests, onUpdateSettings, onUpdateProfessions, onSelectUser, onViewInvoice, currencySymbol } = props;
    const [adminView, setAdminView] = useState('overview');
    const [userManagementView, setUserManagementView] = useState('workers');

    const handleVerifyWorker = (workerId: number) => {
        const updatedWorkers = workers.map(w => w.id === workerId ? { ...w, isVerified: true } : w);
        onUpdateWorker(updatedWorkers);
    };

    const handleToggleSuspendWorker = (workerId: number) => {
        const updatedWorkers = workers.map(w => w.id === workerId ? { ...w, isSuspended: !w.isSuspended } : w);
        onUpdateWorker(updatedWorkers);
    };

    const handleDeleteWorker = (workerId: number) => {
        if (window.confirm('هل أنت متأكد من حذف هذا العامل؟ لا يمكن التراجع عن هذا الإجراء.')) {
            const updatedWorkers = workers.filter(w => w.id !== workerId);
            onUpdateWorker(updatedWorkers);
        }
    };
    
    const handleToggleSuspendClient = (clientId: number) => {
        const updatedClients = clients.map(c => c.id === clientId ? { ...c, isSuspended: !c.isSuspended } : c);
        onUpdateClients(updatedClients);
    };

    const handleDeleteClient = (clientId: number) => {
        if (window.confirm('هل أنت متأكد من حذف هذا العميل؟ لا يمكن التراجع عن هذا الإجراء.')) {
            const updatedClients = clients.filter(c => c.id !== clientId);
            onUpdateClients(updatedClients);
        }
    };

    const totalRevenue = useMemo(() => {
        return requests
            .filter(r => r.status === RequestStatus.Completed && r.finalCost)
            .reduce((acc, req) => acc + (req.finalCost! * (settings.commissionRate / 100)), 0);
    }, [requests, settings.commissionRate]);

    const topEarners = useMemo(() => {
        const earningsByWorker: { [key: number]: number } = {};
    
        requests
            .filter(r => r.status === RequestStatus.Completed && r.finalCost)
            .forEach(req => {
                earningsByWorker[req.workerId] = (earningsByWorker[req.workerId] || 0) + req.finalCost!;
            });
    
        return Object.entries(earningsByWorker)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 3) // Get top 3
            .map(([workerId, earnings]) => {
                const worker = workers.find(w => w.id === parseInt(workerId));
                return {
                    name: worker?.name || 'غير معروف',
                    earnings: earnings,
                };
            });
    }, [requests, workers]);


    const renderAdminContent = () => {
        switch (adminView) {
            case 'users':
                if (userManagementView === 'workers') {
                    return <AdminManageWorkers workers={workers} onVerify={handleVerifyWorker} onToggleSuspend={handleToggleSuspendWorker} onDelete={handleDeleteWorker} />;
                }
                return <AdminManageClients clients={clients} onToggleSuspend={handleToggleSuspendClient} onDelete={handleDeleteClient} />;
            case 'requests':
                return <AdminManageRequests requests={requests} workers={workers} clients={clients} onUpdateRequests={onUpdateRequests} onSelectUser={onSelectUser} currencySymbol={currencySymbol} />;
            case 'financialLog':
                return <AdminFinancialLog requests={requests} workers={workers} clients={clients} settings={settings} currencySymbol={currencySymbol} onViewInvoice={onViewInvoice} />;
            case 'professions':
                return <AdminManageProfessions professions={professions} onUpdate={onUpdateProfessions} />;
            case 'settings':
                return <AdminSettings settings={settings} onSave={onUpdateSettings} />;
            case 'overview':
            default:
                return <AdminOverviewStats
                    workersCount={workers.length}
                    clientsCount={clients.length}
                    requestsCount={requests.length}
                    pendingVerificationCount={workers.filter(w => !w.isVerified).length}
                    totalRevenue={totalRevenue}
                    currencySymbol={currencySymbol}
                    topEarners={topEarners}
                />;
        }
    };

    return (
        <div className="flex min-h-screen bg-gray-100">
            <aside className="w-64 bg-gray-800 text-white flex flex-col p-4">
                <h1 className="text-2xl font-bold mb-8 text-center">🧰 لوحة التحكم</h1>
                <nav className="flex flex-col space-y-2">
                    <button onClick={() => setAdminView('overview')} className={`flex items-center gap-3 p-3 rounded-lg text-right ${adminView === 'overview' ? 'bg-teal-600' : 'hover:bg-gray-700'}`}>
                        <DashboardIcon /> نظرة عامة
                    </button>
                    <div className={`rounded-lg ${adminView === 'users' ? 'bg-gray-900' : ''}`}>
                        <button onClick={() => setAdminView('users')} className={`flex items-center gap-3 p-3 w-full text-right rounded-lg ${adminView === 'users' ? 'text-white' : 'hover:bg-gray-700'}`}>
                            <UsersIcon /> إدارة المستخدمين
                        </button>
                        {adminView === 'users' && (
                            <div className="mr-6 my-2 space-y-1 border-r-2 border-gray-600 pr-4">
                                <button onClick={() => setUserManagementView('workers')} className={`w-full text-right p-2 rounded ${userManagementView === 'workers' ? 'bg-teal-600 text-white' : 'text-gray-400 hover:bg-gray-700 hover:text-white'}`}>
                                    الأجراء
                                </button>
                                <button onClick={() => setUserManagementView('clients')} className={`w-full text-right p-2 rounded ${userManagementView === 'clients' ? 'bg-teal-600 text-white' : 'text-gray-400 hover:bg-gray-700 hover:text-white'}`}>
                                    العملاء
                                </button>
                            </div>
                        )}
                    </div>
                    <button onClick={() => setAdminView('requests')} className={`flex items-center gap-3 p-3 rounded-lg text-right ${adminView === 'requests' ? 'bg-teal-600' : 'hover:bg-gray-700'}`}>
                        <DocumentTextIcon /> إدارة الطلبات
                    </button>
                    <button onClick={() => setAdminView('financialLog')} className={`flex items-center gap-3 p-3 rounded-lg text-right ${adminView === 'financialLog' ? 'bg-teal-600' : 'hover:bg-gray-700'}`}>
                        <DocumentReportIcon /> السجل المالي
                    </button>
                     <button onClick={() => setAdminView('professions')} className={`flex items-center gap-3 p-3 rounded-lg text-right ${adminView === 'professions' ? 'bg-teal-600' : 'hover:bg-gray-700'}`}>
                        <TagIcon /> إدارة المهن
                    </button>
                    <button onClick={() => setAdminView('settings')} className={`flex items-center gap-3 p-3 rounded-lg text-right ${adminView === 'settings' ? 'bg-teal-600' : 'hover:bg-gray-700'}`}>
                        <SettingsIcon /> الإعدادات
                    </button>
                </nav>
                <button onClick={() => onNavigate(View.UserTypeSelection)} className="mt-auto flex items-center gap-3 p-3 rounded-lg text-right bg-red-600 hover:bg-red-700">
                    تسجيل الخروج
                </button>
            </aside>
            <main className="flex-1 p-8">
                {renderAdminContent()}
            </main>
        </div>
    );
};

interface TopEarner {
    name: string;
    earnings: number;
}

const AdminOverviewStats: React.FC<{
    workersCount: number;
    clientsCount: number;
    requestsCount: number;
    pendingVerificationCount: number;
    totalRevenue: number;
    currencySymbol: string;
    topEarners: TopEarner[];
}> = ({ workersCount, clientsCount, requestsCount, pendingVerificationCount, totalRevenue, currencySymbol, topEarners }) => (
    <div>
        <h2 className="text-3xl font-bold text-gray-800 mb-6">نظرة عامة</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-lg shadow border-l-4 border-blue-500">
                <h3 className="text-gray-500 text-sm font-bold uppercase">إجمالي العملاء</h3>
                <p className="text-3xl font-bold text-gray-800 mt-2">{clientsCount}</p>
            </div>
             <div className="bg-white p-6 rounded-lg shadow border-l-4 border-indigo-500">
                <h3 className="text-gray-500 text-sm font-bold uppercase">إجمالي الأجراء</h3>
                <p className="text-3xl font-bold text-gray-800 mt-2">{workersCount}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow border-l-4 border-green-500">
                <h3 className="text-gray-500 text-sm font-bold uppercase">إجمالي الطلبات</h3>
                <p className="text-3xl font-bold text-gray-800 mt-2">{requestsCount}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow border-l-4 border-yellow-500">
                <h3 className="text-gray-500 text-sm font-bold uppercase">عمال بانتظار التوثيق</h3>
                <p className="text-3xl font-bold text-gray-800 mt-2">{pendingVerificationCount}</p>
            </div>
             <div className="bg-white p-6 rounded-lg shadow border-l-4 border-teal-500 md:col-span-2 lg:col-span-2">
                <h3 className="text-gray-500 text-sm font-bold uppercase">إجمالي أرباح المنصة</h3>
                <p className="text-3xl font-bold text-gray-800 mt-2">{totalRevenue.toFixed(2)} <span className="text-lg font-normal">{currencySymbol}</span></p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow border-l-4 border-purple-500 md:col-span-2 lg:col-span-2">
                <h3 className="text-gray-500 text-sm font-bold uppercase">أعلى الأجراء دخلاً</h3>
                <ul className="mt-4 space-y-3">
                    {topEarners.length > 0 ? topEarners.map((earner, index) => (
                        <li key={index} className="flex justify-between items-center text-gray-800">
                            <span className="font-semibold">{index + 1}. {earner.name}</span>
                            <span className="font-bold text-green-600">{earner.earnings.toFixed(2)} {currencySymbol}</span>
                        </li>
                    )) : <p className="text-gray-500">لا توجد بيانات كافية.</p>}
                </ul>
            </div>
        </div>
    </div>
);

const AdminManageWorkers: React.FC<{ workers: Worker[], onVerify: (id: number) => void, onToggleSuspend: (id: number) => void, onDelete: (id: number) => void }> =
 ({ workers, onVerify, onToggleSuspend, onDelete }) => (
    <div>
        <h2 className="text-3xl font-bold text-gray-800 mb-6">إدارة الأجراء</h2>
        <div className="bg-white rounded-lg shadow overflow-x-auto">
            <table className="w-full text-sm text-right text-gray-500">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                    <tr>
                        <th scope="col" className="px-6 py-3">الاسم</th>
                        <th scope="col" className="px-6 py-3">المهنة</th>
                        <th scope="col" className="px-6 py-3">الحالة</th>
                        <th scope="col" className="px-6 py-3">الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    {workers.map(worker => (
                        <tr key={worker.id} className="bg-white border-b hover:bg-gray-50">
                            <td className="px-6 py-4 font-medium text-gray-900">{worker.name}</td>
                            <td className="px-6 py-4">{worker.profession}</td>
                            <td className="px-6 py-4">
                                <div className="flex items-center gap-2">
                                    {worker.isVerified ? 
                                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">موثق</span> : 
                                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">غير موثق</span>
                                    }
                                    {worker.isSuspended && <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">معلق</span>}
                                </div>
                            </td>
                            <td className="px-6 py-4">
                                <div className="flex items-center gap-2">
                                    {!worker.isVerified && (
                                        <button onClick={() => onVerify(worker.id)} className="font-medium text-blue-600 hover:underline">توثيق</button>
                                    )}
                                    <button onClick={() => onToggleSuspend(worker.id)} className={`font-medium ${worker.isSuspended ? 'text-green-600' : 'text-yellow-600'} hover:underline`}>
                                        {worker.isSuspended ? 'إلغاء التعليق' : 'تعليق'}
                                    </button>
                                    <button onClick={() => onDelete(worker.id)} className="font-medium text-red-600 hover:underline">حذف</button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
);

const AdminManageClients: React.FC<{ clients: Client[], onToggleSuspend: (id: number) => void, onDelete: (id: number) => void }> =
 ({ clients, onToggleSuspend, onDelete }) => (
    <div>
        <h2 className="text-3xl font-bold text-gray-800 mb-6">إدارة العملاء</h2>
        <div className="bg-white rounded-lg shadow overflow-x-auto">
            <table className="w-full text-sm text-right text-gray-500">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                    <tr>
                        <th scope="col" className="px-6 py-3">الاسم</th>
                        <th scope="col" className="px-6 py-3">الهاتف</th>
                        <th scope="col" className="px-6 py-3">الحالة</th>
                        <th scope="col" className="px-6 py-3">الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    {clients.map(client => (
                        <tr key={client.id} className="bg-white border-b hover:bg-gray-50">
                            <td className="px-6 py-4 font-medium text-gray-900">{client.name}</td>
                            <td className="px-6 py-4">{client.phone}</td>
                            <td className="px-6 py-4">
                                {client.isSuspended ?
                                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">معلق</span> :
                                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">نشط</span>
                                }
                            </td>
                            <td className="px-6 py-4">
                                <div className="flex items-center gap-2">
                                    <button onClick={() => onToggleSuspend(client.id)} className={`font-medium ${client.isSuspended ? 'text-green-600' : 'text-yellow-600'} hover:underline`}>
                                        {client.isSuspended ? 'إلغاء التعليق' : 'تعليق'}
                                    </button>
                                    <button onClick={() => onDelete(client.id)} className="font-medium text-red-600 hover:underline">حذف</button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
);

const AdminManageProfessions: React.FC<{ professions: string[], onUpdate: (professions: string[]) => void }> = ({ professions, onUpdate }) => {
    const [newProfession, setNewProfession] = useState('');

    const handleAdd = (e: React.FormEvent) => {
        e.preventDefault();
        if (newProfession && !professions.includes(newProfession)) {
            onUpdate([...professions, newProfession].sort());
            setNewProfession('');
        }
    };
    
    const handleDelete = (profToDelete: string) => {
        if (window.confirm(`هل أنت متأكد من حذف مهنة "${profToDelete}"؟`)) {
            onUpdate(professions.filter(p => p !== profToDelete));
        }
    };
    
    return (
        <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-6">إدارة المهن</h2>
            <div className="bg-white rounded-lg shadow p-8 max-w-2xl mx-auto">
                <form onSubmit={handleAdd} className="flex gap-4 mb-6">
                    <input 
                        type="text"
                        value={newProfession}
                        onChange={(e) => setNewProfession(e.target.value)}
                        placeholder="أدخل اسم مهنة جديدة..."
                        className="flex-grow p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    <button type="submit" className="bg-teal-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-teal-700">
                        إضافة
                    </button>
                </form>
                <div className="space-y-3">
                    {professions.map(prof => (
                        <div key={prof} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg">
                            <span className="font-semibold text-gray-800">{prof}</span>
                            <button onClick={() => handleDelete(prof)} className="text-red-500 hover:text-red-700">
                                <TrashIcon className="w-5 h-5" />
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};


const AdminManageRequests: React.FC<{
    requests: JobRequest[];
    workers: Worker[];
    clients: Client[];
    onUpdateRequests: (requests: JobRequest[]) => void;
    onSelectUser: (user: Client | Worker) => void;
    currencySymbol: string;
}> = ({ requests, workers, clients, onUpdateRequests, onSelectUser, currencySymbol }) => {
    const getWorker = (id: number) => workers.find(w => w.id === id);
    const getClient = (id: number) => clients.find(c => c.id === id);

    const handleCancelRequest = (reqId: number) => {
        if(window.confirm('هل أنت متأكد من إلغاء هذا الطلب؟')) {
            const updatedRequests = requests.map(r => r.id === reqId ? {...r, status: RequestStatus.Cancelled} : r);
            onUpdateRequests(updatedRequests);
        }
    }

    return (
        <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-6">إدارة الطلبات</h2>
            <div className="bg-white rounded-lg shadow overflow-x-auto">
                <table className="w-full text-sm text-right text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                        <tr>
                            <th scope="col" className="px-6 py-3">العميل</th>
                            <th scope="col" className="px-6 py-3">هاتف العميل</th>
                            <th scope="col" className="px-6 py-3">الأجير</th>
                            <th scope="col" className="px-6 py-3">هاتف الأجير</th>
                            <th scope="col" className="px-6 py-3">التاريخ</th>
                            <th scope="col" className="px-6 py-3">الحالة</th>
                            <th scope="col" className="px-6 py-3">التكلفة</th>
                            <th scope="col" className="px-6 py-3">إجراء</th>
                        </tr>
                    </thead>
                    <tbody>
                        {requests.map(req => {
                            const client = getClient(req.clientId);
                            const worker = getWorker(req.workerId);
                            if (!client || !worker) return null;
                            return (
                                <tr key={req.id} className="bg-white border-b hover:bg-gray-50">
                                    <td className="px-6 py-4 font-medium text-gray-900">
                                        <button onClick={() => onSelectUser(client)} className="hover:underline text-blue-600">{client.name}</button>
                                    </td>
                                    <td className="px-6 py-4">
                                        <a href={`tel:${client.phone}`} className="hover:text-teal-600">{client.phone}</a>
                                    </td>
                                    <td className="px-6 py-4">
                                        <button onClick={() => onSelectUser(worker)} className="hover:underline text-blue-600">{worker.name}</button>
                                    </td>
                                     <td className="px-6 py-4">
                                        <a href={`tel:${worker.phone}`} className="hover:text-teal-600">{worker.phone}</a>
                                    </td>
                                    <td className="px-6 py-4">{req.date}</td>
                                    <td className="px-6 py-4">{req.status}</td>
                                    <td className="px-6 py-4">{req.finalCost ? `${req.finalCost} ${currencySymbol}` : '-'}</td>
                                    <td className="px-6 py-4">
                                        {req.status !== RequestStatus.Completed && req.status !== RequestStatus.Cancelled && (
                                            <button onClick={() => handleCancelRequest(req.id)} className="font-medium text-red-600 hover:underline">إلغاء</button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const AdminFinancialLog: React.FC<{
    requests: JobRequest[];
    workers: Worker[];
    clients: Client[];
    settings: AppSettings;
    currencySymbol: string;
    onViewInvoice: (request: JobRequest) => void;
}> = ({ requests, workers, clients, settings, currencySymbol, onViewInvoice }) => {
    const [filterDate, setFilterDate] = useState('');
    const [filterWorkerId, setFilterWorkerId] = useState('');

    const completedTransactions = useMemo(() => {
        return requests
            .filter(r => r.status === RequestStatus.Completed && r.finalCost)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [requests]);

    const filteredTransactions = useMemo(() => {
        return completedTransactions.filter(transaction => {
            const dateMatch = !filterDate || transaction.date === filterDate;
            const workerMatch = !filterWorkerId || transaction.workerId === parseInt(filterWorkerId);
            return dateMatch && workerMatch;
        });
    }, [completedTransactions, filterDate, filterWorkerId]);

    const totalCommission = useMemo(() => {
        return filteredTransactions.reduce((acc, req) => acc + (req.finalCost! * (settings.commissionRate / 100)), 0);
    }, [filteredTransactions, settings.commissionRate]);
    
    const getWorkerName = (id: number) => workers.find(w => w.id === id)?.name || 'غير معروف';
    const getClientName = (id: number) => clients.find(c => c.id === id)?.name || 'غير معروف';

    return (
        <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-6">السجل المالي</h2>

            <div className="bg-white rounded-lg shadow p-6 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div>
                        <label htmlFor="filter-date" className="block text-sm font-medium text-gray-700 mb-1">فلترة حسب التاريخ</label>
                        <input
                            type="date"
                            id="filter-date"
                            value={filterDate}
                            onChange={e => setFilterDate(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                    </div>
                    <div>
                         <label htmlFor="filter-worker" className="block text-sm font-medium text-gray-700 mb-1">فلترة حسب الأجير</label>
                         <select
                            id="filter-worker"
                            value={filterWorkerId}
                            onChange={e => setFilterWorkerId(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                         >
                            <option value="">كل الأجراء</option>
                            {workers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                         </select>
                    </div>
                    <button
                        onClick={() => { setFilterDate(''); setFilterWorkerId(''); }}
                        className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors h-10"
                    >
                        مسح الفلاتر
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h3 className="text-gray-500 text-sm font-bold uppercase">إجمالي عمولة المنصة (للنتائج المعروضة)</h3>
                <p className="text-3xl font-bold text-teal-600 mt-2">{totalCommission.toFixed(2)} <span className="text-lg font-normal">{currencySymbol}</span></p>
            </div>
            
            <div className="bg-white rounded-lg shadow overflow-x-auto">
                <table className="w-full text-sm text-right text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                        <tr>
                            <th scope="col" className="px-6 py-3">التاريخ</th>
                            <th scope="col" className="px-6 py-3">الأجير</th>
                            <th scope="col" className="px-6 py-3">العميل</th>
                            <th scope="col" className="px-6 py-3">التكلفة النهائية</th>
                            <th scope="col" className="px-6 py-3">عمولة المنصة</th>
                            <th scope="col" className="px-6 py-3">الفاتورة</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredTransactions.map(req => {
                            const commission = req.finalCost! * (settings.commissionRate / 100);
                            return (
                                <tr key={req.id} className="bg-white border-b hover:bg-gray-50">
                                    <td className="px-6 py-4">{req.date}</td>
                                    <td className="px-6 py-4 font-medium text-gray-900">{getWorkerName(req.workerId)}</td>
                                    <td className="px-6 py-4">{getClientName(req.clientId)}</td>
                                    <td className="px-6 py-4 font-semibold text-gray-800">{req.finalCost?.toFixed(2)} {currencySymbol}</td>
                                    <td className="px-6 py-4 font-semibold text-green-600">{commission.toFixed(2)} {currencySymbol}</td>
                                    <td className="px-6 py-4">
                                        <button onClick={() => onViewInvoice(req)} className="font-medium text-blue-600 hover:underline">
                                            عرض
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                        {filteredTransactions.length === 0 && (
                            <tr>
                                <td colSpan={6} className="text-center py-8 text-gray-500">لا توجد معاملات تطابق الفلاتر المحددة.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};


const AdminSettings: React.FC<{ settings: AppSettings, onSave: (settings: AppSettings) => void }> = ({ settings, onSave }) => {
    const [localSettings, setLocalSettings] = useState(settings);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setLocalSettings(prev => ({ ...prev, [name]: name === 'commissionRate' ? parseFloat(value) : value }));
    };

    const handlePaymentMethodsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { value } = e.target;
        setLocalSettings(prev => ({...prev, paymentMethods: value.split(',').map(m => m.trim())}));
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(localSettings);
        alert('تم حفظ الإعدادات بنجاح!');
    };

    return (
        <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-6">إعدادات التطبيق</h2>
            <div className="bg-white rounded-lg shadow p-8 max-w-2xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-gray-700 font-bold mb-2" htmlFor="currency">العملة</label>
                        <input id="currency" name="currency" type="text" value={localSettings.currency} onChange={handleChange} className="w-full p-3 border border-gray-300 rounded-lg" />
                    </div>
                    <div>
                        <label className="block text-gray-700 font-bold mb-2" htmlFor="commissionRate">نسبة العمولة (%)</label>
                        <input id="commissionRate" name="commissionRate" type="number" step="0.1" value={localSettings.commissionRate} onChange={handleChange} className="w-full p-3 border border-gray-300 rounded-lg" />
                    </div>
                    <div>
                        <label className="block text-gray-700 font-bold mb-2" htmlFor="paymentMethods">طرق الدفع (مفصولة بفاصلة)</label>
                        <input id="paymentMethods" name="paymentMethods" type="text" value={localSettings.paymentMethods.join(', ')} onChange={handlePaymentMethodsChange} className="w-full p-3 border border-gray-300 rounded-lg" />
                    </div>
                    <button type="submit" className="w-full bg-teal-600 text-white font-bold py-3 rounded-lg hover:bg-teal-700">
                        حفظ الإعدادات
                    </button>
                </form>
            </div>
        </div>
    );
};

const AdminUserDetailModal: React.FC<{
    user: Client | Worker;
    requests: JobRequest[];
    workers: Worker[];
    clients: Client[];
    onClose: () => void;
    currencySymbol: string;
}> = ({ user, requests, workers, clients, onClose, currencySymbol }) => {
    const isWorker = user.userType === UserType.Worker;
    const userRequests = requests.filter(r => isWorker ? r.workerId === user.id : r.clientId === user.id);
    
    const getOtherParty = (req: JobRequest) => {
        if(isWorker) return clients.find(c => c.id === req.clientId)?.name;
        return workers.find(w => w.id === req.workerId)?.name;
    }

    return (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
                <header className="p-4 border-b flex justify-between items-center flex-shrink-0">
                    <h2 className="font-bold text-lg">ملف المستخدم: {user.name}</h2>
                    <button onClick={onClose}><CloseIcon className="w-6 h-6 text-gray-500" /></button>
                </header>
                <main className="p-6 overflow-y-auto space-y-6">
                    <div className="bg-gray-50 p-4 rounded-lg">
                        <p><strong>الاسم:</strong> {user.name}</p>
                        <p><strong>الهاتف:</strong> <a href={`tel:${user.phone}`} className="hover:text-teal-600">{user.phone}</a></p>
                        {isWorker && 'profession' in user && (
                            <>
                            <p><strong>المهنة:</strong> {user.profession}</p>
                            <p><strong>التقييم:</strong> <StarRating rating={user.rating} /></p>
                            </>
                        )}
                    </div>
                    <div>
                        <h3 className="font-bold text-gray-800 mb-2">
                            {isWorker ? 'سجل الأعمال' : 'تاريخ الطلبات'} ({userRequests.length})
                        </h3>
                        <div className="space-y-2">
                           {userRequests.map(req => (
                               <div key={req.id} className="bg-white border rounded-lg p-3 text-sm">
                                   <p><strong>{isWorker ? 'العميل' : 'الأجير'}:</strong> {getOtherParty(req)}</p>
                                   <p><strong>التاريخ:</strong> {req.date}</p>
                                   <p><strong>الحالة:</strong> {req.status}</p>
                                   <p><strong>التكلفة:</strong> {req.finalCost ? `${req.finalCost} ${currencySymbol}` : 'N/A'}</p>
                               </div>
                           ))}
                           {userRequests.length === 0 && <p className="text-gray-500">لا يوجد سجل.</p>}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
};

const MyChats: React.FC<{ chats: ChatSession[], currentUser: Client | Worker, clients: Client[], workers: Worker[], onSelectChat: (chatId: number) => void, onBack: () => void }> = ({ chats, currentUser, clients, workers, onSelectChat, onBack }) => {
    const getOtherUser = (chat: ChatSession) => {
        if (currentUser.userType === UserType.Client) {
            return workers.find(w => w.id === chat.workerId);
        }
        return clients.find(c => c.id === chat.clientId);
    };

    return (
        <div className="bg-gray-100 min-h-screen">
            <header className="bg-white shadow-sm p-4 flex items-center sticky top-0 z-10">
                <button onClick={onBack} className="text-teal-600 p-2 rounded-full hover:bg-gray-100">
                    <ChevronLeftIcon className="w-8 h-8 rotate-180" />
                </button>
                <h2 className="text-xl font-bold text-gray-800 mx-auto">محادثاتي</h2>
            </header>
            <main className="max-w-2xl mx-auto p-4 space-y-3">
                {chats.length > 0 ? chats.map(chat => {
                    const otherUser = getOtherUser(chat);
                    if (!otherUser) return null;
                    const lastMessage = chat.messages[chat.messages.length - 1];
                    return (
                        <div key={chat.id} onClick={() => onSelectChat(chat.id)} className="bg-white p-4 rounded-lg shadow border flex gap-4 cursor-pointer hover:bg-gray-50">
                            <img src={(otherUser as Worker).imageUrl || `https://i.pravatar.cc/150?u=${otherUser.id}`} alt={otherUser.name} className="w-14 h-14 rounded-full object-cover"/>
                            <div className="flex-1">
                                <p className="font-bold text-gray-800">{otherUser.name}</p>
                                <p className="text-sm text-gray-500 truncate">{lastMessage?.text || 'لا توجد رسائل بعد'}</p>
                            </div>
                        </div>
                    );
                }) : <p className="text-center text-gray-500 mt-8">لا توجد لديك محادثات.</p>}
            </main>
        </div>
    );
};

const ChatPage: React.FC<{ chatSession: ChatSession, currentUser: Client | Worker, otherUser: Client | Worker, onSendMessage: (chatId: number, message: Message) => void, onBack: () => void }> = ({ chatSession, currentUser, otherUser, onSendMessage, onBack }) => {
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatSession.messages]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (newMessage.trim()) {
            const message: Message = {
                id: `msg-${Date.now()}`,
                senderId: currentUser.id,
                text: newMessage,
                timestamp: new Date().toISOString()
            };
            onSendMessage(chatSession.id, message);
            setNewMessage('');
        }
    };

    return (
        <div className="flex flex-col h-screen bg-gray-100">
            <header className="bg-white shadow-sm p-3 flex items-center sticky top-0 z-10 flex-shrink-0">
                <button onClick={onBack} className="text-teal-600 p-2 rounded-full hover:bg-gray-100">
                    <ChevronLeftIcon className="w-7 h-7 rotate-180" />
                </button>
                <div className="flex items-center gap-3 mx-auto">
                    <img src={(otherUser as Worker).imageUrl || `https://i.pravatar.cc/150?u=${otherUser.id}`} alt={otherUser.name} className="w-10 h-10 rounded-full object-cover"/>
                    <h2 className="text-lg font-bold text-gray-800">{otherUser.name}</h2>
                </div>
            </header>
            <main className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatSession.messages.map(msg => {
                    const isSender = msg.senderId === currentUser.id;
                    return (
                        <div key={msg.id} className={`flex ${isSender ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-xs md:max-w-md p-3 rounded-2xl ${isSender ? 'bg-teal-600 text-white rounded-br-lg' : 'bg-white text-gray-800 rounded-bl-lg'}`}>
                                <p>{msg.text}</p>
                                <p className={`text-xs mt-1 ${isSender ? 'text-teal-200' : 'text-gray-400'}`}>{new Date(msg.timestamp).toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })}</p>
                            </div>
                        </div>
                    );
                })}
                 <div ref={messagesEndRef} />
            </main>
            <footer className="bg-white p-3 flex-shrink-0 border-t">
                <form onSubmit={handleSend} className="flex items-center gap-3">
                    <input type="text" value={newMessage} onChange={e => setNewMessage(e.target.value)} placeholder="اكتب رسالتك..." className="w-full py-2 px-4 border border-gray-300 rounded-full focus:outline-none focus:ring-1 focus:ring-teal-500" />
                    <button type="submit" className="bg-teal-600 text-white p-3 rounded-full hover:bg-teal-700">
                        <SendIcon className="w-6 h-6 transform -rotate-45"/>
                    </button>
                </form>
            </footer>
        </div>
    );
};

const ManageListings: React.FC<{
    listings: JobListing[],
    workerId: number,
    onBack: () => void,
    onCreate: () => void,
    onEdit: (listing: JobListing) => void,
    onDelete: (listingId: number) => void,
    currencySymbol: string
}> = ({ listings, workerId, onBack, onCreate, onEdit, onDelete, currencySymbol }) => {
    const workerListings = listings.filter(l => l.workerId === workerId);

    return (
        <div className="bg-gray-100 min-h-screen">
            <header className="bg-white shadow-sm p-4 flex items-center sticky top-0 z-10">
                <button onClick={onBack} className="text-teal-600 p-2 rounded-full hover:bg-gray-100">
                    <ChevronLeftIcon className="w-8 h-8 rotate-180" />
                </button>
                <h2 className="text-xl font-bold text-gray-800 mx-auto">إدارة خدماتي المعلنة</h2>
                <button onClick={onCreate} className="text-teal-600 p-2 rounded-full hover:bg-gray-100">
                    <PlusCircleIcon className="w-8 h-8" />
                </button>
            </header>
            <main className="max-w-4xl mx-auto p-6 space-y-4">
                {workerListings.length > 0 ? workerListings.map(listing => (
                    <div key={listing.id} className="bg-white p-5 rounded-lg shadow border border-gray-200">
                        <h3 className="font-bold text-lg text-gray-800">{listing.title}</h3>
                        <p className="text-sm text-gray-600 mt-1 truncate">{listing.description}</p>
                        <p className="font-bold text-teal-600 mt-2">{listing.price} {currencySymbol} {listing.priceType === 'per_hour' && '/ساعة'}</p>
                        <div className="mt-4 pt-4 border-t flex gap-3">
                            <button onClick={() => onEdit(listing)} className="flex-1 bg-gray-200 text-gray-800 font-bold py-2 rounded-lg hover:bg-gray-300">تعديل</button>
                            <button onClick={() => onDelete(listing.id)} className="flex-1 bg-red-100 text-red-800 font-bold py-2 rounded-lg hover:bg-red-200">حذف</button>
                        </div>
                    </div>
                )) : (
                    <div className="text-center py-16">
                        <p className="text-gray-500 mb-4">ليس لديك أي خدمات معلنة بعد.</p>
                        <button onClick={onCreate} className="bg-teal-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-teal-700">
                            أضف خدمتك الأولى
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
};

const CreateListingModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (listing: Omit<JobListing, 'id' | 'createdAt'>) => void;
    workerId: number;
    professions: string[];
    existingListing?: JobListing | null;
    currencySymbol: string;
}> = ({ isOpen, onClose, onSave, workerId, professions, existingListing, currencySymbol }) => {
    const [listingData, setListingData] = useState({
        title: '',
        description: '',
        price: 100,
        priceType: 'fixed' as 'fixed' | 'per_hour',
        category: professions[0],
    });

    useEffect(() => {
        if (existingListing) {
            setListingData({
                title: existingListing.title,
                description: existingListing.description,
                price: existingListing.price,
                priceType: existingListing.priceType,
                category: existingListing.category,
            });
        } else {
             setListingData({ title: '', description: '', price: 100, priceType: 'fixed', category: professions[0] });
        }
    }, [existingListing, isOpen, professions]);

    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setListingData(prev => ({ ...prev, [name]: name === 'price' ? Number(value) : value }));
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ ...listingData, workerId });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg">
                 <header className="p-4 border-b flex justify-between items-center">
                    <h2 className="font-bold text-lg">{existingListing ? 'تعديل الخدمة' : 'إضافة خدمة جديدة'}</h2>
                    <button onClick={onClose}><CloseIcon className="w-6 h-6 text-gray-500" /></button>
                </header>
                <form onSubmit={handleSubmit}>
                    <main className="p-6 space-y-4">
                         <div>
                            <label className="block text-gray-700 font-bold mb-2" htmlFor="title">عنوان الخدمة</label>
                            <input id="title" name="title" type="text" value={listingData.title} onChange={handleChange} className="w-full p-3 border border-gray-300 rounded-lg" required />
                        </div>
                        <div>
                            <label className="block text-gray-700 font-bold mb-2" htmlFor="category">التصنيف</label>
                            <select id="category" name="category" value={listingData.category} onChange={handleChange} className="w-full p-3 border border-gray-300 rounded-lg bg-white" required>
                                {professions.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                        </div>
                         <div className="grid grid-cols-2 gap-4">
                             <div>
                                <label className="block text-gray-700 font-bold mb-2" htmlFor="price">السعر ({currencySymbol})</label>
                                <input id="price" name="price" type="number" value={listingData.price} onChange={handleChange} className="w-full p-3 border border-gray-300 rounded-lg" required />
                            </div>
                            <div>
                                <label className="block text-gray-700 font-bold mb-2" htmlFor="priceType">نوع السعر</label>
                                <select id="priceType" name="priceType" value={listingData.priceType} onChange={handleChange} className="w-full p-3 border border-gray-300 rounded-lg bg-white" required>
                                    <option value="fixed">مقطوع</option>
                                    <option value="per_hour">بالساعة</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="block text-gray-700 font-bold mb-2" htmlFor="description">وصف الخدمة</label>
                            <textarea id="description" name="description" value={listingData.description} onChange={handleChange} rows={4} className="w-full p-3 border border-gray-300 rounded-lg" required/>
                        </div>
                    </main>
                    <footer className="p-4 border-t">
                        <button type="submit" className="w-full bg-teal-600 text-white font-bold py-3 rounded-lg hover:bg-teal-700">
                            {existingListing ? 'حفظ التعديلات' : 'إضافة الخدمة'}
                        </button>
                    </footer>
                </form>
            </div>
        </div>
    )
};

// --- Main App Component ---
const App: React.FC = () => {
    const PROFESSIONS_INITIAL = ["سباك", "كهربائي", "نجار", "دهان", "عامل نظافة", "مصلح أجهزة"];
    const [view, setView] = useState<View>(View.Splash);
    const [userType, setUserType] = useState<UserType | null>(null);
    // FIX: Update currentUser state to include Admin type. This resolves type errors during admin login and usage.
    const [currentUser, setCurrentUser] = useState<Client | Worker | Admin | null>(null);
    const [workers, setWorkers] = useState<Worker[]>(MOCK_WORKERS);
    const [clients, setClients] = useState<Client[]>(MOCK_CLIENTS);
    const [requests, setRequests] = useState<JobRequest[]>(MOCK_REQUESTS);
    const [jobListings, setJobListings] = useState<JobListing[]>(MOCK_JOB_LISTINGS);
    const [chats, setChats] = useState<ChatSession[]>(MOCK_CHATS);
    const [appSettings, setAppSettings] = useState<AppSettings>(MOCK_APP_SETTINGS);
    const [professions, setProfessions] = useState<string[]>(PROFESSIONS_INITIAL);
    
    const [selectedWorkerId, setSelectedWorkerId] = useState<number | null>(null);
    const [selectedListingId, setSelectedListingId] = useState<number | null>(null);
    
    const [bookingWorker, setBookingWorker] = useState<Worker | null>(null);
    const [bookingListing, setBookingListing] = useState<JobListing | null>(null);
    const [completingRequest, setCompletingRequest] = useState<JobRequest | null>(null);
    const [viewingBookingDetail, setViewingBookingDetail] = useState<JobRequest | null>(null);
    const [viewingInvoice, setViewingInvoice] = useState<JobRequest | null>(null);

    const [adminSelectedUser, setAdminSelectedUser] = useState<Client | Worker | null>(null);
    
    const [activeChatSessionId, setActiveChatSessionId] = useState<number | null>(null);

    const [editingListing, setEditingListing] = useState<JobListing | null>(null);
    const [isCreateListingModalOpen, setIsCreateListingModalOpen] = useState(false);
    
    const currencySymbol = useMemo(() => getCurrencySymbol(appSettings.currency), [appSettings.currency]);

    // Navigation
    const handleNavigate = (newView: View) => setView(newView);

    // Authentication
    const handleLogin = (identifier: string, pass: string, type: UserType) => {
        if (type === UserType.Admin && identifier === 'admin' && pass === 'admin') {
            setCurrentUser({ id: 999, name: 'Admin', phone: '', userType: UserType.Admin });
            setView(View.AdminDashboard);
            return;
        }
        
        const userPool = type === UserType.Client ? clients : workers;
        const user = userPool.find(u => u.phone === identifier);
        
        if (user && !(user as Client).isSuspended) {
            setCurrentUser(user);
            if (type === UserType.Client) setView(View.ClientHome);
            else if (type === UserType.Worker) setView(View.WorkerDashboard);
        } else if (user && (user as Client).isSuspended) {
            alert('تم تعليق هذا الحساب. الرجاء التواصل مع الإدارة.');
        } else {
            alert('بيانات الدخول غير صحيحة');
        }
    };
    
    const handleLogout = () => {
        setCurrentUser(null);
        setUserType(null);
        setView(View.UserTypeSelection);
    };

    const handleRegister = (data: any, type: UserType) => {
        if (type === UserType.Client) {
            const newClient: Client = {
                id: Date.now(),
                name: data.name,
                phone: data.phone,
                userType: UserType.Client,
                isSuspended: false,
            };
            setClients(prev => [...prev, newClient]);
            setCurrentUser(newClient);
            setView(View.ClientHome);
        } else { // Worker
            const newWorker: Worker = {
                id: Date.now(),
                name: data.name,
                phone: data.phone,
                profession: data.profession,
                price: data.price,
                priceType: data.priceType,
                hasAdditionalCosts: data.hasAdditionalCosts,
                location: data.location,
                rating: 0,
                description: data.description,
                availability: {
                    weeklySchedule: [
                        { day: 'الأحد', isAvailable: true, hours: '09:00-17:00' },
                        { day: 'الاثنين', isAvailable: true, hours: '09:00-17:00' },
                        { day: 'الثلاثاء', isAvailable: true, hours: '09:00-17:00' },
                        { day: 'الأربعاء', isAvailable: true, hours: '09:00-17:00' },
                        { day: 'الخميس', isAvailable: true, hours: '09:00-17:00' },
                        { day: 'الجمعة', isAvailable: false, hours: '' },
                        { day: 'السبت', isAvailable: false, hours: '' },
                    ],
                    dateOverrides: []
                },
                imageUrl: `https://picsum.photos/seed/${Date.now()}/400/400`,
                isVerified: false,
                isSuspended: false,
                userType: UserType.Worker,
                portfolio: [],
                coordinates: { lat: 36.775362, lng: 3.060188 } // Default to Algiers
            };
            setWorkers(prev => [...prev, newWorker]);
            setCurrentUser(newWorker);
            setView(View.WorkerDashboard);
        }
    };
    
    // Booking Flow
    const handleBook = (worker: Worker) => {
        setBookingWorker(worker);
        setBookingListing(null);
    }
    const handleRequestService = (listing: JobListing) => {
        const worker = workers.find(w => w.id === listing.workerId);
        if (worker) {
            setBookingWorker(worker);
            setBookingListing(listing);
        }
    };
    const handleConfirmBooking = (bookingData: Omit<JobRequest, 'id' | 'status' | 'review'>) => {
        const newRequest: JobRequest = {
            ...bookingData,
            id: Date.now(),
            status: RequestStatus.New
        };
        setRequests(prev => [...prev, newRequest]);
        setBookingWorker(null);
        setBookingListing(null);
        alert('تم إرسال طلبك بنجاح!');
        setView(View.ClientBookings);
    };

    // Request Management
    const handleUpdateWorkerRequestStatus = (id: number, status: RequestStatus) => {
        setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
    };
    
    const handleCompleteRequest = (cost: number) => {
        if(completingRequest) {
             setRequests(prev => prev.map(r => r.id === completingRequest.id ? { ...r, status: RequestStatus.PendingCompletion, finalCost: cost } : r));
             setCompletingRequest(null);
        }
    }
    
    const handleClientConfirmCompletion = (reqId: number, review: Review, notes: string) => {
        setRequests(prev => prev.map(r => {
            if (r.id === reqId) {
                const updatedRequest = { ...r, status: RequestStatus.Completed, review, clientCompletionNotes: notes };
                // Update worker's rating
                const worker = workers.find(w => w.id === r.workerId);
                if (worker) {
                    const workerReviews = [...requests.filter(rev => rev.workerId === worker.id && rev.review), updatedRequest];
                    const totalRating = workerReviews.reduce((acc, cur) => acc + (cur.review?.rating || 0), 0);
                    const newRating = totalRating / workerReviews.length;
                    setWorkers(currentWorkers => currentWorkers.map(w => w.id === worker.id ? {...w, rating: newRating} : w));
                }
                return updatedRequest;
            }
            return r;
        }));
        setViewingBookingDetail(null);
    }

    // Worker Profile Management
    const handleSaveProfile = (updatedWorker: Worker) => {
        setWorkers(prev => prev.map(w => w.id === updatedWorker.id ? updatedWorker : w));
        setCurrentUser(updatedWorker);
        alert("تم حفظ التغييرات بنجاح!");
        setView(View.WorkerDashboard);
    };

    // Chat Management
    const handleStartChat = (workerId: number) => {
        if (!currentUser || currentUser.userType !== UserType.Client) return;
        const existingChat = chats.find(c => c.workerId === workerId && c.clientId === currentUser.id);
        if(existingChat) {
            setActiveChatSessionId(existingChat.id);
        } else {
            const newChat: ChatSession = {
                id: Date.now(),
                clientId: currentUser.id,
                workerId,
                messages: []
            };
            setChats(prev => [...prev, newChat]);
            setActiveChatSessionId(newChat.id);
        }
        setView(View.Chat);
    };
    
    const handleSendMessage = (chatId: number, message: Message) => {
        setChats(prev => prev.map(c => c.id === chatId ? {...c, messages: [...c.messages, message]} : c));
    };
    
    // Listing Management
    const handleSaveListing = (listingData: Omit<JobListing, 'id' | 'createdAt'>) => {
        if (editingListing) {
            // Update
            const updatedListing = { ...editingListing, ...listingData };
            setJobListings(prev => prev.map(l => l.id === editingListing.id ? updatedListing : l));
        } else {
            // Create
            const newListing: JobListing = {
                id: Date.now(),
                ...listingData,
                createdAt: new Date().toISOString()
            };
            setJobListings(prev => [...prev, newListing]);
        }
        setIsCreateListingModalOpen(false);
        setEditingListing(null);
    };
    
    const handleDeleteListing = (listingId: number) => {
        if (window.confirm('هل أنت متأكد من حذف هذه الخدمة؟')) {
            setJobListings(prev => prev.filter(l => l.id !== listingId));
        }
    };


    const renderView = () => {
        switch (view) {
            case View.Splash:
                return <SplashScreen onFinish={() => setView(View.UserTypeSelection)} />;
            case View.UserTypeSelection:
                return <UserTypeSelection onSelect={(type) => { setUserType(type); if(type === UserType.Admin) { handleLogin('admin', 'admin', type); } else { setView(View.Login); } }} onLogin={() => setView(View.Login)} />;
            case View.Login:
                return <Login userType={userType!} onLogin={handleLogin} onBack={() => setView(View.UserTypeSelection)} onNavigateToRegister={() => setView(View.Register)} />;
            case View.Register:
                return <Register onRegister={handleRegister} onBack={() => setView(View.Login)} professions={professions} currencySymbol={currencySymbol} />;
            case View.ClientHome:
                return <ClientHomePage workers={workers} jobListings={jobListings} currentUser={currentUser as Client} onSelectWorker={(id) => { setSelectedWorkerId(id); setView(View.WorkerProfile); }} onSelectListing={(id) => { setSelectedListingId(id); setView(View.ListingDetail); }} onNavigate={handleNavigate} onLogout={handleLogout} currencySymbol={currencySymbol} />;
            case View.WorkerProfile:
                const worker = workers.find(w => w.id === selectedWorkerId);
                const reviews = requests.filter(r => r.workerId === selectedWorkerId && r.review && r.status === RequestStatus.Completed);
                if (worker) {
                    return <WorkerProfile worker={worker} reviews={reviews} clients={clients} onBack={() => setView(View.ClientHome)} onBook={handleBook} onChat={handleStartChat} currentUser={currentUser} currencySymbol={currencySymbol} />;
                }
                return <div>Worker not found</div>;
            case View.ListingDetail:
                const listing = jobListings.find(l => l.id === selectedListingId);
                const listingWorker = listing ? workers.find(w => w.id === listing.workerId) : undefined;
                if (listing && listingWorker) {
                    return <ListingDetailPage listing={listing} worker={listingWorker} onBack={() => setView(View.ClientHome)} onRequestService={handleRequestService} currencySymbol={currencySymbol} />
                }
                return <div>Listing not found</div>;
            case View.WorkerDashboard:
                return <WorkerDashboard worker={currentUser as Worker} requests={requests} onNavigate={handleNavigate} onLogout={handleLogout} currencySymbol={currencySymbol} />;
            case View.EditProfile:
                return <EditProfile worker={currentUser as Worker} onBack={() => setView(View.WorkerDashboard)} onSave={handleSaveProfile} professions={professions} currencySymbol={currencySymbol} />;
            case View.ManageRequests:
                const workerRequests = requests.filter(r => r.workerId === currentUser!.id);
                return <ManageRequests requests={workerRequests} clients={clients} onBack={() => setView(View.WorkerDashboard)} onUpdateStatus={handleUpdateWorkerRequestStatus} onOpenCompleteModal={setCompletingRequest} />;
            case View.ClientBookings:
                const clientRequests = requests.filter(r => r.clientId === currentUser!.id);
                return <ClientBookings requests={clientRequests} workers={workers} onBack={() => setView(View.ClientHome)} onSelectBooking={setViewingBookingDetail} />;
            case View.AdminDashboard:
                return <AdminDashboard workers={workers} requests={requests} clients={clients} settings={appSettings} professions={professions} onNavigate={handleNavigate} onUpdateWorker={setWorkers} onUpdateClients={setClients} onUpdateRequests={setRequests} onUpdateSettings={setAppSettings} onUpdateProfessions={setProfessions} onSelectUser={setAdminSelectedUser} onViewInvoice={setViewingInvoice} currencySymbol={currencySymbol} />;
            case View.Chat:
                const chat = chats.find(c => c.id === activeChatSessionId);
                // FIX: Add type guard to ensure currentUser is a Client or Worker before rendering ChatPage.
                if (chat && currentUser && (currentUser.userType === UserType.Client || currentUser.userType === UserType.Worker)) {
                     const otherUserId = currentUser.userType === UserType.Client ? chat.workerId : chat.clientId;
                     const otherUser = currentUser.userType === UserType.Client ? workers.find(u => u.id === otherUserId) : clients.find(u => u.id === otherUserId);
                     if (otherUser) {
                        return <ChatPage chatSession={chat} currentUser={currentUser} otherUser={otherUser} onSendMessage={handleSendMessage} onBack={() => setView(View.MyChats)} />;
                     }
                }
                return <div>Chat not found</div>;
            case View.MyChats:
                // FIX: Add type guard to ensure currentUser is a Client or Worker before rendering MyChats.
                if (currentUser && (currentUser.userType === UserType.Client || currentUser.userType === UserType.Worker)) {
                    const userChats = chats.filter(c => c.clientId === currentUser.id || c.workerId === currentUser.id);
                    return <MyChats chats={userChats} currentUser={currentUser} clients={clients} workers={workers} onSelectChat={(id) => { setActiveChatSessionId(id); setView(View.Chat); }} onBack={() => setView(View.WorkerDashboard)} />;
                }
                return <div>Not logged in</div>;
            case View.ManageListings:
                if(currentUser?.userType === UserType.Worker) {
                    return <ManageListings
                        listings={jobListings}
                        workerId={currentUser.id}
                        onBack={() => setView(View.WorkerDashboard)}
                        onCreate={() => { setEditingListing(null); setIsCreateListingModalOpen(true); }}
                        onEdit={(l) => { setEditingListing(l); setIsCreateListingModalOpen(true); }}
                        onDelete={handleDeleteListing}
                        currencySymbol={currencySymbol}
                    />
                }
                return <div>Access Denied</div>
            default:
                return <SplashScreen onFinish={() => setView(View.UserTypeSelection)} />;
        }
    };
    
    return (
        <div dir="rtl">
            {renderView()}

            {/* Modals */}
            {bookingWorker && currentUser?.userType === UserType.Client && (
                <BookingModal
                    worker={bookingWorker}
                    client={currentUser as Client}
                    existingBookings={requests}
                    onClose={() => { setBookingWorker(null); setBookingListing(null); }}
                    onConfirm={handleConfirmBooking}
                    listing={bookingListing || undefined}
                />
            )}
            
            {completingRequest && (
                <WorkerCompleteRequestModal request={completingRequest} onClose={() => setCompletingRequest(null)} onSubmit={handleCompleteRequest} currencySymbol={currencySymbol} />
            )}
            
            {viewingBookingDetail && (
                <ClientBookingDetailModal request={viewingBookingDetail} worker={workers.find(w => w.id === viewingBookingDetail.workerId)} onClose={() => setViewingBookingDetail(null)} onConfirm={handleClientConfirmCompletion} onViewInvoice={setViewingInvoice} currencySymbol={currencySymbol} />
            )}
            
            {(() => {
                if (!viewingInvoice) return null;
                const worker = workers.find(w => w.id === viewingInvoice.workerId);
                const client = clients.find(c => c.id === viewingInvoice.clientId);
                if (!worker || !client) return null;
                
                return (
                    <ServiceInvoice
                        request={viewingInvoice}
                        worker={worker}
                        client={client}
                        currencySymbol={currencySymbol}
                        onClose={() => setViewingInvoice(null)}
                    />
                );
            })()}

            {adminSelectedUser && currentUser?.userType === UserType.Admin && (
                <AdminUserDetailModal user={adminSelectedUser} requests={requests} workers={workers} clients={clients} onClose={() => setAdminSelectedUser(null)} currencySymbol={currencySymbol} />
            )}

            {currentUser?.userType === UserType.Worker && (
                <CreateListingModal
                    isOpen={isCreateListingModalOpen}
                    onClose={() => { setIsCreateListingModalOpen(false); setEditingListing(null); }}
                    onSave={handleSaveListing}
                    workerId={currentUser.id}
                    professions={professions}
                    existingListing={editingListing}
                    currencySymbol={currencySymbol}
                />
            )}
        </div>
    );
};

export default App;

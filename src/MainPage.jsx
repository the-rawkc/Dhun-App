import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import MobileNav from './components/MobileNav';
import MusicPlayer from './components/MusicPlayer/MusicPlayer';
import AddToPlaylistModal from './components/AddToPlaylistModal';
import EqualizerModal from './components/EqualizerModal';
import AuthLandingModal from './components/Auth/AuthLandingModal';
import { getActiveSession, fetchCloudProfile } from './services/authService';
import {
  loadCloudUserData,
  toggleMobilePlayer,
  setIsEqualizerModalOpen,
  closeAddToPlaylistModal,
} from './redux/features/playerSlice';
import {
  Home,
  Search,
  Explore,
  Charts,
  Artists,
  SingerDetails,
  AlbumDetails,
  PlaylistDetails,
  Library,
  Recent,
  Podcast,
  Settings,
  Profile,
  AdminPortal,
} from './pages';

const MainPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    activeSong,
    isMobilePlayerOpen,
    isEqualizerModalOpen,
    isAddToPlaylistModalOpen,
  } = useSelector((state) => state.player);
  const [session, setSession] = useState(getActiveSession());
  const [showAuthLanding, setShowAuthLanding] = useState(!getActiveSession());

  useEffect(() => {
    window.__dhunHandleBack = () => {
      if (isMobilePlayerOpen) {
        dispatch(toggleMobilePlayer(false));
        return true;
      }
      if (isEqualizerModalOpen) {
        dispatch(setIsEqualizerModalOpen(false));
        return true;
      }
      if (isAddToPlaylistModalOpen) {
        dispatch(closeAddToPlaylistModal());
        return true;
      }
      if (window.history.state?.idx > 0) {
        navigate(-1);
        return true;
      }
      if (location.pathname !== '/') {
        navigate('/');
        return true;
      }
      return false;
    };
    return () => {
      delete window.__dhunHandleBack;
    };
  }, [
    isMobilePlayerOpen,
    isEqualizerModalOpen,
    isAddToPlaylistModalOpen,
    location.pathname,
    navigate,
    dispatch,
  ]);

  useEffect(() => {
    const syncLatestFromCloud = () => {
      const active = getActiveSession();
      if (active?.phone && active?.pin) {
        fetchCloudProfile()
          .then((data) => {
            if (data && data.success) {
              dispatch(loadCloudUserData(data));
            }
          })
          .catch(() => {});
      }
    };

    // 1. Sync on mount / session change
    syncLatestFromCloud();

    // 2. Auto-sync when user returns or focuses the app (ensures cross-device uniformity in real-time)
    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        syncLatestFromCloud();
      }
    };
    window.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', syncLatestFromCloud);

    return () => {
      window.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', syncLatestFromCloud);
    };
  }, [session, dispatch]);

  return (
    <div className="relative flex h-[100dvh] w-screen overflow-hidden theme-bg-main theme-text-main font-sans">
      {/* Desktop Left Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden theme-bg-main">
        {/* Sticky Top Header / Search */}
        <TopBar />

        {/* Scrollable Viewport */}
        <main
          className={`flex-1 overflow-y-auto custom-scrollbar px-4 md:px-8 pt-6 ${
            activeSong?.title
              ? 'pb-[calc(9rem+env(safe-area-inset-bottom,0px))] lg:pb-28'
              : 'pb-[calc(5rem+env(safe-area-inset-bottom,0px))] lg:pb-8'
          }`}
        >
          <div className="max-w-7xl mx-auto min-h-full flex flex-col">
            <div className="flex-1">
              <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/search" element={<Search />} />
              <Route path="/search/:searchTerm" element={<Search />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/charts" element={<Charts />} />
              <Route path="/artists" element={<Artists />} />
              <Route path="/artists/:id" element={<SingerDetails />} />
              <Route path="/album/:id" element={<AlbumDetails />} />
              <Route path="/playlist/:id" element={<PlaylistDetails />} />
              <Route path="/library" element={<Library />} />
              <Route path="/recent" element={<Recent />} />
              <Route path="/podcast" element={<Podcast />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/admin" element={<AdminPortal />} />
              <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
            <footer className="mt-10 pt-5 pb-2 border-t theme-border text-center text-xs theme-text-muted select-none">
              made with <span className="text-rose-500">❤️</span> by The-Rawkc
            </footer>
          </div>
        </main>
      </div>

      {/* Floating Bottom Music Player */}
      <MusicPlayer />

      {/* Mobile Bottom Navigation Bar */}
      <MobileNav />

      {/* Global Add to Playlist Modal */}
      <AddToPlaylistModal />

      {/* Global Equalizer & Audio DSP Modal */}
      <EqualizerModal />

      {/* First-Time Landing & Auth Modal */}
      <AuthLandingModal
        isOpen={showAuthLanding}
        onClose={(user) => {
          setSession(user || getActiveSession());
          setShowAuthLanding(false);
        }}
      />
    </div>
  );
};

export default MainPage;

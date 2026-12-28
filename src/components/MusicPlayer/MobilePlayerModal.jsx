import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  nextSong,
  prevSong,
  playNextTrackNow,
  playPrevTrackNow,
  togglePlayPauseNow,
  toggleRepeat,
  toggleShuffle,
  toggleFavorite,
  toggleMobilePlayer,
  openAddToPlaylistModal,
  addToQueue,
} from '../../redux/features/playerSlice';
import { playerEngine } from '../../services/playerEngine';
import {
  FaPlay,
  FaPause,
  FaStepForward,
  FaStepBackward,
  FaRandom,
  FaRedo,
  FaHeart,
  FaRegHeart,
  FaArrowLeft,
  FaListUl,
  FaFolderPlus,
  FaMicrophoneAlt,
  FaEllipsisV,
  FaUser,
  FaCompactDisc,
  FaPlus,
  FaDownload,
  FaCheck,
  FaInfoCircle,
  FaTimes,
} from 'react-icons/fa';
import { saveTrackOffline, getOfflineTrack, isTrackDownloadedSync } from '../../services/offlineStorage';
import SyncedLyrics from '../SyncedLyrics';

const formatTime = (secs) => {
  if (isNaN(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

const MobilePlayerModal = ({ onOpenQueue }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleArtistClick = (artistName, e) => {
    e?.stopPropagation?.();
    if (!artistName) return;
    dispatch(toggleMobilePlayer());
    const clean = artistName.trim();
    navigate(`/artists/${encodeURIComponent(clean)}?name=${encodeURIComponent(clean)}`);
  };

  const renderArtistLinks = (artistString, customClass = '') => {
    if (!artistString) return null;
    const parts = artistString.split(/,\s*|\s+&\s+/).map((p) => p.trim()).filter(Boolean);
    if (parts.length === 0) return <span>{artistString}</span>;
    return (
      <span>
        {parts.map((art, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <span className="text-white/60">, </span>}
            <span
              onClick={(e) => handleArtistClick(art, e)}
              className={`hover:underline cursor-pointer transition-colors ${customClass}`}
              title={`View all songs by ${art}`}
            >
              {art}
            </span>
          </React.Fragment>
        ))}
      </span>
    );
  };
  const {
    activeSong,
    isPlaying,
    currentTime,
    duration,
    repeatMode,
    shuffle,
    favorites,
    isMobilePlayerOpen,
  } = useSelector((state) => state.player);

  const [activeTab, setActiveTab] = useState('art'); // 'art' | 'lyrics'
  const [menuOpen, setMenuOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState('idle');
  const menuRef = useRef(null);

  useEffect(() => {
    const vId = activeSong?.videoId || activeSong?.id;
    if (!vId) {
      setDownloadStatus('idle');
      return;
    }
    if (isTrackDownloadedSync(vId)) {
      setDownloadStatus('downloaded');
      return;
    }
    setDownloadStatus('idle');
    getOfflineTrack(vId)
      .then((item) => {
        if (item) setDownloadStatus('downloaded');
      })
      .catch(() => {});
  }, [activeSong?.videoId, activeSong?.id]);

  const handleDownloadTrack = async () => {
    if (!activeSong || downloadStatus === 'downloaded' || downloadStatus === 'downloading') return;
    setDownloadStatus('downloading');
    try {
      await saveTrackOffline(activeSong);
      setDownloadStatus('downloaded');
    } catch (e) {
      setDownloadStatus('idle');
    }
  };

  // Always reset to Poster View and close 3-dot menu whenever the playing window closes
  useEffect(() => {
    if (!isMobilePlayerOpen) {
      setActiveTab('art');
      setMenuOpen(false);
      setInfoOpen(false);
    }
  }, [isMobilePlayerOpen]);

  // Close 3-dot menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [menuOpen]);

  // Handle mobile phone physical/gesture Back button via history popstate
  useEffect(() => {
    if (!isMobilePlayerOpen) return;

    // Push history entry so phone Back button closes the player modal
    window.history.pushState({ modal: 'mobile-player' }, '');

    const handlePopState = () => {
      dispatch(toggleMobilePlayer(false));
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isMobilePlayerOpen, dispatch]);

  const handleClose = () => {
    setActiveTab('art');
    setMenuOpen(false);
    if (window.history.state?.modal === 'mobile-player') {
      window.history.back();
    } else {
      dispatch(toggleMobilePlayer(false));
    }
  };

  if (!isMobilePlayerOpen || !activeSong) return null;

  const isFav = favorites.some((f) => f.videoId === activeSong?.videoId);

  const handleSeek = (e) => {
    const time = parseFloat(e.target.value);
    playerEngine.seekTo(time);
  };

  const handleTogglePlay = () => {
    dispatch(togglePlayPauseNow());
  };

  const primaryArtist = (activeSong.artist || '').split(/,\s*|\s+&\s+/)[0]?.trim();

  const handleViewAlbum = () => {
    setMenuOpen(false);
    const albumBrowseId = activeSong.albumId || (typeof activeSong.browseId === 'string' && activeSong.browseId.startsWith('MPRE') ? activeSong.browseId : null);
    dispatch(toggleMobilePlayer(false));
    if (albumBrowseId) {
      navigate(`/album/${encodeURIComponent(albumBrowseId)}`);
    } else {
      navigate(`/search/${encodeURIComponent(activeSong.album || activeSong.title || '')}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-neutral-950 text-white animate-slide-up select-none overflow-hidden"
    >
      {/* Full-Screen Song Poster Background (Edge-to-Edge) */}
      <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
        <img
          src={activeSong.thumbnail}
          alt={activeSong.title}
          className={`w-full h-full object-cover object-center transition-transform duration-1000 ${
            isPlaying ? 'scale-105' : 'scale-100'
          }`}
          onError={(e) => {
            if (activeSong.videoId) {
              e.currentTarget.src = `https://i.ytimg.com/vi/${activeSong.videoId}/hqdefault.jpg`;
            }
          }}
        />
        {/* Cinematic gradient overlay ensuring top header and bottom controls are crystal clear */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/25 to-black/90" />
      </div>

      {/* Top Header */}
      <div className="flex items-center justify-between px-5 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-1 shrink-0">
        {/* Prominent Icon-Only Back Button */}
        <button
          onClick={handleClose}
          className="p-2.5 -ml-1 rounded-full text-white/90 bg-black/40 backdrop-blur-md hover:bg-black/60 active:scale-95 transition-all border border-white/15 shadow-lg"
          title="Back"
          aria-label="Back"
        >
          <FaArrowLeft className="text-sm text-rose-400" />
        </button>

        <div className="flex flex-col items-center">
          <span className="text-[10px] font-bold uppercase tracking-widest text-rose-400 drop-shadow-md">
            Now Playing
          </span>
          <span className="text-xs font-medium text-white/90 truncate max-w-[170px] drop-shadow-sm">
            {activeSong.artist}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              handleClose();
              if (onOpenQueue) onOpenQueue();
            }}
            className="p-2.5 rounded-full text-white/90 hover:text-white bg-black/40 backdrop-blur-md border border-white/15 active:scale-95 transition-all shadow-lg"
            title="Queue"
            aria-label="Queue"
          >
            <FaListUl className="text-sm" />
          </button>

          {/* 3-Dot Song Options Menu */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((prev) => !prev)}
              className="p-2.5 -mr-1 rounded-full text-white/90 hover:text-white bg-black/40 backdrop-blur-md border border-white/15 active:scale-95 transition-all shadow-lg"
              title="Song Options"
              aria-label="Song Options"
            >
              <FaEllipsisV className="text-sm" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full mt-2 w-52 py-1.5 rounded-2xl bg-neutral-900/95 backdrop-blur-xl border border-white/15 shadow-2xl z-50 animate-fade-in text-white">
                {primaryArtist && (
                  <button
                    onClick={(e) => {
                      setMenuOpen(false);
                      handleArtistClick(primaryArtist, e);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold hover:bg-rose-500/20 hover:text-rose-400 transition-colors text-left"
                  >
                    <FaUser className="text-xs text-rose-400 shrink-0" />
                    <span className="truncate">View Artist</span>
                  </button>
                )}

                <button
                  onClick={handleViewAlbum}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold hover:bg-rose-500/20 hover:text-rose-400 transition-colors text-left"
                >
                  <FaCompactDisc className="text-xs text-rose-400 shrink-0" />
                  <span>View Album</span>
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    dispatch(openAddToPlaylistModal(activeSong));
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold hover:bg-rose-500/20 hover:text-rose-400 transition-colors text-left"
                >
                  <FaFolderPlus className="text-xs text-rose-400 shrink-0" />
                  <span>Add to Playlist</span>
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    dispatch(addToQueue(activeSong));
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold hover:bg-rose-500/20 hover:text-rose-400 transition-colors text-left"
                >
                  <FaPlus className="text-xs text-rose-400 shrink-0" />
                  <span>Add to Queue</span>
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    dispatch(toggleFavorite(activeSong));
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold hover:bg-rose-500/20 hover:text-rose-400 transition-colors text-left"
                >
                  {isFav ? <FaHeart className="text-xs text-rose-500 shrink-0" /> : <FaRegHeart className="text-xs text-rose-400 shrink-0" />}
                  <span>{isFav ? 'Remove from Liked' : 'Add to Liked'}</span>
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    handleDownloadTrack();
                  }}
                  disabled={downloadStatus === 'downloading'}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold hover:bg-rose-500/20 hover:text-rose-400 transition-colors text-left disabled:opacity-60"
                >
                  {downloadStatus === 'downloaded' ? (
                    <>
                      <FaCheck className="text-xs text-emerald-400 shrink-0" />
                      <span className="text-emerald-400">Downloaded Offline</span>
                    </>
                  ) : downloadStatus === 'downloading' ? (
                    <>
                      <span className="w-3 h-3 border-2 border-rose-400/30 border-t-rose-400 rounded-full animate-spin shrink-0" />
                      <span>Downloading...</span>
                    </>
                  ) : (
                    <>
                      <FaDownload className="text-xs text-rose-400 shrink-0" />
                      <span>Download Offline</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setActiveTab('lyrics');
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold hover:bg-rose-500/20 hover:text-rose-400 transition-colors text-left border-t border-white/10"
                >
                  <FaMicrophoneAlt className="text-xs text-rose-400 shrink-0" />
                  <span>Live Lyrics</span>
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setInfoOpen(true);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold hover:bg-rose-500/20 hover:text-rose-400 transition-colors text-left border-t border-white/10"
                >
                  <FaInfoCircle className="text-xs text-rose-400 shrink-0" />
                  <span>Song Info</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Switcher Pill: Poster View vs Live Lyrics */}
      <div className="flex justify-center my-1.5 shrink-0">
        <div className="flex items-center p-1 rounded-full bg-black/50 backdrop-blur-md border border-white/15 shadow-xl">
          <button
            onClick={() => setActiveTab('art')}
            className={`px-4 py-1 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'art'
                ? 'bg-rose-600 text-white shadow-lg'
                : 'text-white/70 hover:text-white'
            }`}
          >
            Poster View
          </button>
          <button
            onClick={() => setActiveTab('lyrics')}
            className={`flex items-center gap-1.5 px-4 py-1 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'lyrics'
                ? 'bg-rose-600 text-white shadow-lg'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <FaMicrophoneAlt className="text-xs" />
            <span>Live Lyrics</span>
          </button>
        </div>
      </div>

      {/* Main Center Area: Open Full Screen Poster Canvas */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-2 min-h-0">
        <div className="flex-1 w-full" />
      </div>

      {/* Button to View Lyrics (Visible in Poster View) */}
      {activeTab !== 'lyrics' && (
        <button
          type="button"
          onClick={() => setActiveTab('lyrics')}
          className="flex items-center justify-center gap-2 py-2 px-5 mx-auto mb-2.5 rounded-full bg-rose-600 hover:bg-rose-700 active:scale-95 text-white text-xs font-bold shadow-lg shadow-rose-600/30 transition-all shrink-0 cursor-pointer"
        >
          <FaMicrophoneAlt className="text-xs" />
          <span>View Live Lyrics</span>
        </button>
      )}

      {/* Live Lyrics View (Button Triggered Only) */}
      {activeTab === 'lyrics' && (
        <div className="absolute inset-x-0 bottom-0 top-14 z-40 flex flex-col rounded-t-3xl bg-[#0e0e12] border-t border-white/15 shadow-2xl overflow-hidden animate-fade-in">
          <div className="flex-1 overflow-hidden">
            <SyncedLyrics onClose={() => setActiveTab('art')} />
          </div>
        </div>
      )}

      {/* Song Info Modal */}
      {infoOpen && (
        <div
          onClick={() => setInfoOpen(false)}
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-neutral-900 border border-white/15 p-5 text-white shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <FaInfoCircle className="text-rose-500 text-sm" />
                <h3 className="text-sm font-bold tracking-wide">Song Information</h3>
              </div>
              <button
                onClick={() => setInfoOpen(false)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80"
                aria-label="Close info"
              >
                <FaTimes className="text-xs" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <img
                src={activeSong.thumbnail}
                alt={activeSong.title}
                className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-base font-extrabold text-white truncate">{activeSong.title}</p>
                <p className="text-xs text-rose-400 mt-0.5 line-clamp-2">{activeSong.artist}</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs bg-white/5 rounded-2xl p-3.5 border border-white/10">
              <div className="flex justify-between gap-3">
                <span className="text-white/50 shrink-0">Artists</span>
                <span className="text-right font-medium text-white">
                  {renderArtistLinks(activeSong.artist, 'text-rose-400 hover:text-white')}
                </span>
              </div>
              {activeSong.album && (
                <div className="flex justify-between gap-3">
                  <span className="text-white/50 shrink-0">Album</span>
                  <span className="text-right font-medium text-white truncate">{activeSong.album}</span>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <span className="text-white/50 shrink-0">Duration</span>
                <span className="text-right font-medium text-white">
                  {duration > 0 ? formatTime(duration) : (activeSong.duration || '—')}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-white/50 shrink-0">Track ID</span>
                <span className="text-right font-mono text-[11px] text-white/80 truncate">
                  {activeSong.videoId || activeSong.id || '—'}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-white/50 shrink-0">Offline Status</span>
                <span className={`text-right font-semibold ${downloadStatus === 'downloaded' ? 'text-emerald-400' : 'text-white/80'}`}>
                  {downloadStatus === 'downloaded' ? 'Downloaded Offline' : 'Online Streaming'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Track Info & Action Buttons (Shifted upwards) */}
      <div className="px-6 pt-1 pb-1 flex items-center justify-between shrink-0">
        <div className="flex flex-col min-w-0 pr-4">
          <h2 className="text-xl sm:text-2xl font-black text-white truncate drop-shadow-lg">
            {activeSong.title}
          </h2>
          <div className="text-sm font-semibold text-white/80 line-clamp-2 leading-snug mt-0.5 drop-shadow-sm">
            {renderArtistLinks(activeSong.artist, 'text-rose-400 hover:text-white')}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {/* Add to playlist */}
          <button
            onClick={() => dispatch(openAddToPlaylistModal(activeSong))}
            className="p-2.5 rounded-full text-white/90 hover:text-rose-400 bg-black/30 backdrop-blur-md border border-white/10 active:scale-95 transition-all shadow-md"
            title="Add to Playlist"
          >
            <FaFolderPlus className="text-lg" />
          </button>

          {/* Like */}
          <button
            onClick={() => dispatch(toggleFavorite(activeSong))}
            className={`p-2.5 rounded-full transition-transform active:scale-125 bg-black/30 backdrop-blur-md border border-white/10 shadow-md ${
              isFav ? 'text-rose-500' : 'text-white/90 hover:text-white'
            }`}
          >
            {isFav ? <FaHeart className="text-xl" /> : <FaRegHeart className="text-xl" />}
          </button>
        </div>
      </div>

      {/* Seekbar (Shifted upwards) */}
      <div className="px-6 py-1 shrink-0">
        <input
          type="range"
          min="0"
          max={duration || 100}
          value={currentTime || 0}
          onChange={handleSeek}
          className="progress-slider w-full"
          style={{
            background: `linear-gradient(to right, #f43f5e ${
              duration > 0 ? (currentTime / duration) * 100 : 0
            }%, rgba(255, 255, 255, 0.25) ${
              duration > 0 ? (currentTime / duration) * 100 : 0
            }%)`,
          }}
        />
        <div className="flex justify-between items-center text-xs font-mono text-white/60 mt-1">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Playback Controls (Shifted upwards with generous bottom clearance) */}
      <div className="flex items-center justify-between px-6 pt-2 pb-[calc(3rem+env(safe-area-inset-bottom,0px))] sm:pb-[calc(4rem+env(safe-area-inset-bottom,0px))] shrink-0">
        {/* Shuffle Button with active indicator */}
        <button
          onClick={() => dispatch(toggleShuffle())}
          className={`relative p-3 rounded-full transition-colors ${
            shuffle ? 'text-rose-500 font-bold' : 'text-white/70 hover:text-white'
          }`}
          title="Shuffle"
        >
          <FaRandom className="text-lg" />
          {shuffle && (
            <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-rose-500" />
          )}
        </button>

        {/* Previous */}
        <button
          onClick={() => {
            dispatch(playPrevTrackNow());
          }}
          className="p-3 text-white hover:text-rose-400 transition-transform active:scale-90"
        >
          <FaStepBackward className="text-2xl" />
        </button>

        {/* Play/Pause Main Button */}
        <button
          onClick={handleTogglePlay}
          className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-2xl shadow-rose-600/50 transition-transform active:scale-95"
        >
          {isPlaying ? (
            <FaPause className="text-2xl" />
          ) : (
            <FaPlay className="text-2xl translate-x-0.5" />
          )}
        </button>

        {/* Next */}
        <button
          onClick={() => {
            dispatch(playNextTrackNow());
          }}
          className="p-3 text-white hover:text-rose-400 transition-transform active:scale-90"
        >
          <FaStepForward className="text-2xl" />
        </button>

        {/* Repeat */}
        <button
          onClick={() => dispatch(toggleRepeat())}
          className={`relative p-3 rounded-full transition-colors ${
            repeatMode !== 'off' ? 'text-rose-500' : 'text-white/70 hover:text-white'
          }`}
        >
          <FaRedo className="text-lg" />
          {repeatMode === 'one' && (
            <span className="absolute top-1.5 right-1.5 text-[9px] font-bold bg-rose-500 text-white w-3.5 h-3.5 rounded-full flex items-center justify-center">
              1
            </span>
          )}
        </button>
      </div>
    </div>
  );
};

export default MobilePlayerModal;

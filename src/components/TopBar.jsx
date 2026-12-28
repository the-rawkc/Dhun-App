import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { setThemeMode } from '../redux/features/playerSlice';
import { getActiveSession } from '../services/authService';
import { API_BASE } from '../services/apiConfig';
import {
  FaSearch,
  FaTimes,
  FaUser,
  FaArrowLeft,
} from 'react-icons/fa';

const TopBar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { themeMode } = useSelector((state) => state.player);

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [user, setUser] = useState(getActiveSession());
  const containerRef = useRef(null);

  useEffect(() => {
    if (location.pathname.startsWith('/search/')) {
      const term = decodeURIComponent(location.pathname.replace('/search/', ''));
      setQuery(term);
    } else {
      setQuery('');
      setSuggestions([]);
      setIsFocused(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    setUser(getActiveSession());
  }, [location.pathname]);

  // Fast music-only auto-complete suggestions
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) {
      setSuggestions([]);
      setIsLoadingSuggestions(false);
      return;
    }

    setIsLoadingSuggestions(true);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`${API_BASE}/api/search/suggestions?q=${encodeURIComponent(trimmed)}&music=1`, {
        signal: controller.signal,
      })
        .then((res) => res.json())
        .then((data) => {
          if (data?.suggestions) {
            setSuggestions(data.suggestions.slice(0, 6));
          } else {
            setSuggestions([]);
          }
        })
        .catch((err) => {
          if (err?.name !== 'AbortError') setSuggestions([]);
        })
        .finally(() => setIsLoadingSuggestions(false));
    }, 140);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSuggestions([]);
    setIsFocused(false);
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    navigate(`/search/${encodeURIComponent(query.trim())}`);
  };

  const handleSuggestionClick = (suggestion) => {
    setQuery(suggestion);
    setSuggestions([]);
    setIsFocused(false);
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    navigate(`/search/${encodeURIComponent(suggestion)}`);
  };

  const handleToggleTheme = () => {
    dispatch(setThemeMode(themeMode === 'dark' ? 'light' : 'dark'));
  };

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 px-4 md:px-8 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] pb-3.5 theme-bg-main/90 backdrop-blur-md border-b theme-border">
      {/* Universal Icon-Only Back Button on every sub-page */}
      {location.pathname !== '/' && (
        <button
          type="button"
          onClick={() => {
            if (window.history.state?.idx > 0) {
              navigate(-1);
            } else {
              navigate('/');
            }
          }}
          className="shrink-0 p-2.5 rounded-full bg-slate-500/10 hover:bg-slate-500/20 theme-text-main transition-all active:scale-95"
          title="Back"
          aria-label="Back"
        >
          <FaArrowLeft className="text-xs" />
        </button>
      )}

      {/* Profile Icon shifted to the LEFT (Icon only, no text) */}
      <button
        onClick={() => navigate('/profile')}
        className="shrink-0 p-0.5 rounded-full ring-2 ring-rose-500/30 hover:ring-rose-500 transition-all cursor-pointer active:scale-95 shadow-md shadow-rose-600/10"
        title={user?.name ? `${user.name} - Profile` : 'Your Profile'}
        aria-label="Profile"
      >
        {user?.avatar ? (
          <img
            src={user.avatar}
            alt="avatar"
            className="w-9 h-9 rounded-full object-cover border-2 border-rose-500 shadow-sm"
          />
        ) : (
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-rose-600 to-red-500 flex items-center justify-center text-white text-xs shadow-sm">
            <FaUser />
          </div>
        )}
      </button>

      {/* Search Bar Container */}
      <div ref={containerRef} className="relative flex-1 max-w-xl">
        <form onSubmit={handleSearchSubmit} className="relative flex items-center group">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setIsFocused(false);
                e.currentTarget.blur();
              }
            }}
            placeholder="Search songs, artists, or albums..."
            className="w-full pl-4 pr-16 py-2.5 rounded-full bg-slate-500/10 border theme-border theme-text-main placeholder-slate-400 text-xs md:text-sm focus:outline-none focus:bg-slate-500/15 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/25 transition-all duration-200"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSuggestions([]);
              }}
              className="absolute right-10 p-1.5 rounded-full theme-text-muted hover:theme-text-main hover:bg-slate-500/15 transition-colors"
              aria-label="Clear search"
            >
              <FaTimes className="text-xs" />
            </button>
          )}
          {/* Search Icon on the RIGHT */}
          <button
            type="submit"
            className="absolute right-2.5 p-1.5 rounded-full theme-text-muted hover:text-rose-500 hover:bg-rose-500/10 transition-all"
            title="Search"
            aria-label="Search"
          >
            {isLoadingSuggestions ? (
              <span className="block w-3.5 h-3.5 border-2 border-rose-500/30 border-t-rose-500 rounded-full animate-spin" />
            ) : (
              <FaSearch className="text-sm" />
            )}
          </button>
        </form>

        {/* Smooth Music-Only Autocomplete Dropdown */}
        {isFocused && query.trim().length >= 2 && (suggestions.length > 0 || !isLoadingSuggestions) && (
          <div className="absolute top-full left-0 right-0 mt-2 py-2 rounded-2xl theme-bg-card/95 border theme-border shadow-2xl backdrop-blur-xl z-50 overflow-hidden animate-fade-in transition-all duration-200">
            {suggestions.length > 0 && (
              <>
                <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-rose-500/90">
                  Music Suggestions
                </div>
                {suggestions.map((item, idx) => (
                  <button
                    type="button"
                    key={idx}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSuggestionClick(item);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-rose-500/10 active:bg-rose-500/15 cursor-pointer text-xs md:text-sm theme-text-main hover:text-rose-500 transition-colors text-left"
                  >
                    <FaSearch className="text-[11px] theme-text-muted shrink-0" />
                    <span className="truncate font-medium">{item}</span>
                  </button>
                ))}
              </>
            )}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSuggestionClick(query.trim());
              }}
              className="w-full flex items-center justify-between px-4 py-2.5 border-t theme-border hover:bg-rose-500/10 text-xs font-semibold text-rose-500 transition-colors text-left"
            >
              <span className="truncate">Search for &ldquo;{query.trim()}&rdquo;</span>
              <span className="text-[10px] uppercase tracking-wider opacity-80 shrink-0 ml-2">Go →</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default TopBar;

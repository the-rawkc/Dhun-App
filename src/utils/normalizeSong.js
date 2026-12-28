// Transliterate Devanagari script to English (Latin)
const devanagariMap = {
  'अ':'a','आ':'aa','इ':'i','ई':'ee','उ':'u','ऊ':'oo','ऋ':'ri','ए':'e','ऐ':'ai','ओ':'o','औ':'au',
  'क':'k','ख':'kh','ग':'g','घ':'gh','ङ':'ng','च':'ch','छ':'chh','ज':'j','झ':'jh','ञ':'ny',
  'ट':'t','ठ':'th','ड':'d','ढ':'dh','ण':'n','त':'t','थ':'th','द':'d','ध':'dh','न':'n',
  'प':'p','फ':'ph','ब':'b','भ':'bh','म':'m','य':'y','र':'r','ल':'l','व':'v','श':'sh','ष':'sh','स':'s','ह':'h',
  'ा':'a','ि':'i','ी':'ee','ु':'u','ू':'oo','ृ':'ri','े':'e','ै':'ai','ो':'o','ौ':'au','्':'',
  'ं':'n','ँ':'n','ः':'h','़':''
};

// Transliterate Gurmukhi (Punjabi) script to English (Latin)
const gurmukhiMap = {
  'ੳ':'u','ਅ':'a','ੲ':'e','ਸ':'s','ਹ':'h','ਕ':'k','ਖ':'kh','ਗ':'g','ਘ':'gh','ਙ':'ng',
  'ਚ':'ch','ਛ':'chh','ਜ':'j','ਝ':'jh','ਞ':'ny','ਟ':'t','ਠ':'th','ਡ':'d','ਢ':'dh','ਣ':'n',
  'ਤ':'t','ਥ':'th','ਦ':'d','ਧ':'dh','ਨ':'n','ਪ':'p','ਫ':'ph','ਬ':'b','ਭ':'bh','ਮ':'m',
  'ਯ':'y','ਰ':'r','ਲ':'l','ਵ':'v','ੜ':'r','ਾ':'a','ਿ':'i','ੀ':'ee','ੁ':'u','ੂ':'oo',
  'ੇ':'e','ੈ':'ai','ੋ':'o','ੌ':'au','ਂ':'n','ੰ':'n','ੱ':''
};

export const transliterateToEnglish = (text) => {
  if (!text || typeof text !== 'string') return '';
  let res = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1] || '';
    if (ch === '्' || ch === '੍') {
      continue; // halant / virama
    }
    if (devanagariMap[ch]) {
      res += devanagariMap[ch];
      if (/[\u0915-\u0939]/.test(ch)) {
        if (next === '्' || /[\u093E-\u094D]/.test(next) || !next || next === ' ') {
          // No inherent 'a' before halant, matra, or word boundary
        } else {
          res += 'a';
        }
      }
    } else if (gurmukhiMap[ch]) {
      res += gurmukhiMap[ch];
      if (/[\u0A15-\u0A39]/.test(ch)) {
        if (next === '੍' || /[\u0A3E-\u0A4D]/.test(next) || !next || next === ' ') {
          // No inherent 'a'
        } else {
          res += 'a';
        }
      }
    } else {
      res += ch;
    }
  }
  return res.replace(/a([aeiou])/gi, '$1').replace(/\s+/g, ' ').trim();
};

export const cleanSongTitle = (rawTitle, artist = '') => {
  if (!rawTitle || typeof rawTitle !== 'string') return 'Unknown Track';

  let clean = rawTitle.trim();

  // Clean unicode replacement character artifacts
  clean = clean.replace(/\uFFFD/g, '').replace(/\?{2,}/g, '').trim();

  // Remove common video/audio descriptors
  clean = clean.replace(
    /\s*[\(\[](?:Official\s*(?:Music\s*)?Video|Full\s*Video|Official\s*Audio|Lyric\s*Video|Lyrical\s*Video|Lyrical|Audio|Video|4K|8K|HD|HQ|Visualizer|Teaser|Promo|Special\s*Version|Audio\s*Track)[\)\]]/gi,
    ''
  );

  // If title has pipe | (e.g. "Chaleya | Jawan | Shah Rukh Khan | Nayanthara")
  // The first segment is the actual song title!
  if (clean.includes('|')) {
    const segments = clean.split('|').map((s) => s.trim()).filter(Boolean);
    if (segments.length > 0 && segments[0].length >= 2) {
      clean = segments[0];
    }
  }

  // If title has " / " or " // "
  if (clean.includes(' / ') || clean.includes(' // ')) {
    const segments = clean.split(/\s*\/+\s*/).map((s) => s.trim()).filter(Boolean);
    if (segments.length > 0 && segments[0].length >= 2) {
      clean = segments[0];
    }
  }

  // If title is "Artist - Song Title", extract the actual song title
  if (clean.includes(' - ')) {
    const parts = clean.split(' - ').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const artLower = (artist || '').toLowerCase().trim();
      const firstLower = parts[0].toLowerCase().trim();
      if (artLower && (firstLower === artLower || artLower.includes(firstLower) || firstLower.includes(artLower))) {
        clean = parts.slice(1).join(' - ');
      }
    }
  }

  // Remove redundant non-Latin brackets if Latin text exists e.g. "52 Gaj Ka Daman (52 गज का दामन)"
  if (/[a-zA-Z]/.test(clean)) {
    clean = clean.replace(/\s*[\(\[][^\x00-\x7F]+[\)\]]/g, '');
  }

  // Clean leading and trailing punctuation and spaces
  clean = clean.replace(/^[\s\-\|\/:]+|[\s\-\|\/:]+$/g, '').replace(/\s{2,}/g, ' ').trim();

  return clean || rawTitle;
};

export const toEnglishText = (raw, artist = '') => {
  if (!raw || typeof raw !== 'string') return '';
  return cleanSongTitle(raw, artist);
};

export const getHighResArtwork = (url, videoId) => {
  if (typeof url === 'string' && url.trim()) {
    let clean = url.trim();

    // If Google CDN / yt3 / lh3
    if (clean.includes('googleusercontent.com') || clean.includes('ggpht.com')) {
      if (clean.includes('=w') || clean.includes('=s')) {
        clean = clean.replace(/=w\d+-h\d+[^"]*/g, '=w512-h512-l90-rj');
        clean = clean.replace(/=s\d+[^"]*/g, '=s512');
      }
      return clean;
    }

    // If ytimg thumbnail, cleanly replace filename without creating invalid names like mqhqdefault
    if (clean.includes('ytimg.com')) {
      clean = clean.replace(/\/(?:default|mqdefault|sddefault)\.jpg/g, '/hqdefault.jpg');
      return clean;
    }

    return clean;
  }

  if (videoId) {
    return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  }

  return 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=512&auto=format&fit=crop&q=80';
};

export const normalizeSong = (song, fallbackArtist = '') => {
  if (!song) return null;

  const videoId = song.videoId || song.id || (typeof song.url === 'string' && song.url.match(/v=([^&]+)/)?.[1]) || '';
  const rawTitle = song.title || song.name || 'Unknown Title';

  let artist = '';
  const artistsArrayStr = Array.isArray(song.artists) && song.artists.length > 0
    ? song.artists
        .map((a) => (typeof a === 'string' ? a : a?.name || ''))
        .filter((a) => a && a !== 'Unknown Artist')
        .join(', ')
    : '';

  if (typeof song.artist === 'string' && song.artist.trim() && song.artist !== 'Unknown Artist') {
    const rawStr = song.artist.trim();
    artist = (artistsArrayStr && artistsArrayStr.length > rawStr.length) ? artistsArrayStr : rawStr;
  } else if (artistsArrayStr) {
    artist = artistsArrayStr;
  } else if (typeof song.author === 'string' && song.author.trim()) {
    artist = song.author.trim();
  } else if (typeof song.uploader === 'string' && song.uploader.trim()) {
    artist = song.uploader.trim();
  } else if (typeof song.channelTitle === 'string' && song.channelTitle.trim()) {
    artist = song.channelTitle.trim();
  } else if (typeof song.channel === 'string' && song.channel.trim()) {
    artist = song.channel.trim();
  } else if (typeof song.subtitle === 'string' && song.subtitle.trim() && !song.subtitle.includes('•')) {
    artist = song.subtitle.trim();
  }

  // If still empty, use fallbackArtist
  if (!artist && fallbackArtist && typeof fallbackArtist === 'string') {
    artist = fallbackArtist.trim();
  }

  // If still empty, extract artist from title (e.g. "Artist - Track" or "Track | Film | Artist")
  if (!artist && rawTitle.includes(' - ')) {
    const parts = rawTitle.split(' - ');
    if (parts.length >= 2) {
      artist = parts[0].trim();
    }
  } else if (!artist && rawTitle.includes(' | ')) {
    const parts = rawTitle.split(' | ');
    if (parts.length >= 2) {
      artist = parts[parts.length - 1].trim();
    }
  }

  // Final fallback
  if (!artist) {
    artist = 'Indian Artist';
  }

  // Clean title if title was "Artist - Song Title"
  let cleanTitle = rawTitle;
  if (rawTitle.includes(' - ') && artist && rawTitle.startsWith(artist)) {
    cleanTitle = rawTitle.replace(new RegExp(`^${artist}\\s*-\\s*`, 'i'), '').trim();
  }

  // Clean title using cleanSongTitle
  const title = cleanSongTitle(cleanTitle || rawTitle, artist);
  const finalArtist = artist && artist !== 'Unknown Artist' ? artist : 'Indian Artist';

  let rawThumbnail = '';
  if (Array.isArray(song.thumbnails) && song.thumbnails.length > 0) {
    rawThumbnail = song.thumbnails[song.thumbnails.length - 1]?.url || song.thumbnails[0]?.url;
  } else if (song.thumbnail) {
    rawThumbnail = song.thumbnail;
  } else if (song.image) {
    rawThumbnail = song.image;
  }

  const thumbnail = getHighResArtwork(rawThumbnail, videoId);

  const finalVideoId = videoId || (title ? `tr_${title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16)}` : '');

  return {
    videoId: finalVideoId,
    id: finalVideoId || song.browseId || String(Math.random()),
    title,
    name: title,
    artist: finalArtist,
    artists: Array.isArray(song.artists) ? song.artists : undefined,
    album: typeof song.album === 'string' ? song.album : (song.album?.name || ''),
    thumbnail,
    duration: song.duration || song.length || '',
    browseId: song.browseId,
    resultType: song.resultType || 'song',
  };
};

export const isValidVideoId = (vid) => {
  if (!vid || typeof vid !== 'string') return false;
  const v = vid.trim();
  if (v.length < 6 || v.length > 64) return false;
  if (v === 'undefined' || v === 'null' || v === 'none') return false;
  if (v.startsWith('tr_') || v.startsWith('0.') || v.startsWith('UC') || v.startsWith('MPRE') || v.startsWith('VL') || v.startsWith('FEmusic')) return false;
  return true;
};

export const isValidSongId = (id) => {
  if (!id || typeof id !== 'string') return false;
  const clean = id.trim();
  if (clean.length < 5 || clean.length > 64) return false;
  if (clean === 'undefined' || clean === 'null' || clean === 'none') return false;
  if (clean.startsWith('0.') || clean.startsWith('UC') || clean.startsWith('MPRE') || clean.startsWith('VL') || clean.startsWith('FEmusic')) return false;
  return true;
};

export const isSameSong = (songA, songB) => {
  if (!songA || !songB) return false;
  if (songA === songB) return true;

  const v1 = (songA.videoId || songA.id || '').trim();
  const v2 = (songB.videoId || songB.id || '').trim();
  if (v1 && v2 && v1 === v2) {
    return true;
  }

  const id1 = (songA.id || songA.videoId || '').trim();
  const id2 = (songB.id || songB.videoId || '').trim();
  if (id1 && id2 && id1 === id2) {
    return true;
  }

  const t1 = (songA.title || songA.name || '').trim().toLowerCase();
  const t2 = (songB.title || songB.name || '').trim().toLowerCase();
  const a1 = (songA.artist || songA.artists || songA.subtitle || '').trim().toLowerCase();
  const a2 = (songB.artist || songB.artists || songB.subtitle || '').trim().toLowerCase();

  const isGenericA = !a1 || a1 === 'indian artist' || a1 === 'unknown artist' || a1 === 'various artists';
  const isGenericB = !a2 || a2 === 'indian artist' || a2 === 'unknown artist' || a2 === 'various artists';
  const isGenericT = (t) => !t || t.length < 3 || t === 'unknown title' || t === 'untitled' || t.startsWith('track ');

  if (!isGenericT(t1) && !isGenericT(t2) && t1 === t2) {
    if (isGenericA || isGenericB || a1 === a2 || a1.includes(a2) || a2.includes(a1)) {
      return true;
    }
  }

  return false;
};

export const parseLRC = (lrcString) => {
  if (!lrcString || typeof lrcString !== 'string') return [];
  const lines = lrcString.split('\n');
  const result = [];
  const timeRegex = /\[(\d{2}):(\d{2})\.?(\d{2,3})?\]/;

  for (const line of lines) {
    const match = timeRegex.exec(line);
    if (match) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const fraction = match[3] ? parseInt(match[3].padEnd(3, '0').slice(0, 3), 10) / 1000 : 0;
      const totalSeconds = minutes * 60 + seconds + fraction;
      const text = line.replace(timeRegex, '').trim();
      if (text) {
        result.push({ time: totalSeconds, text });
      }
    }
  }

  return result.sort((a, b) => a.time - b.time);
};

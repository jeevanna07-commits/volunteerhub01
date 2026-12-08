/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  BookmarkCheck,
  Calendar,
  ExternalLink,
  Globe,
  MapPin,
  Newspaper,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  DetectedLocation,
  NewsAnnouncement,
  UserProfile,
} from '../types/volunteer';

interface VolunteerNewsViewProps {
  userProfile: UserProfile | null;
  currentLocation: DetectedLocation;
  newsArticles: NewsAnnouncement[];
  savedNewsArticles: NewsAnnouncement[];
  loadingNews: boolean;
  onSearchNews: (topic?: string) => Promise<void>;
  onSaveArticle: (article: NewsAnnouncement) => Promise<void>;
  onChangeCity: (city: string) => Promise<void>;
}

const NEWS_TOPICS = [
  { label: 'All Civic News', query: '' },
  { label: 'Tree Plantation Drives', query: 'tree plantation drive saplings volunteers' },
  { label: 'Cleanliness & Lake Drives', query: 'cleanliness drive lake cleaning Swachhata volunteers' },
  { label: 'Blood Donation Camps', query: 'blood donation camp Red Cross NSS volunteers' },
  { label: 'Youth & NSS Service', query: 'NSS youth volunteering community service camp' },
  { label: 'Animal Rescue & Welfare', query: 'animal rescue stray vaccination camp volunteers' },
];

export const VolunteerNewsView: React.FC<VolunteerNewsViewProps> = ({
  userProfile,
  currentLocation,
  newsArticles,
  savedNewsArticles,
  loadingNews,
  onSearchNews,
  onSaveArticle,
  onChangeCity,
}) => {
  const [selectedTopic, setSelectedTopic] = useState('');
  const [customSearchInput, setCustomSearchInput] = useState('');

  const combinedArticles =
    newsArticles.length > 0 ? newsArticles : savedNewsArticles;

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Header */}
      <div className="bg-white border border-[#E2DEC9] rounded-2xl p-6 md:p-8 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
              <Newspaper className="w-3.5 h-3.5" />
              <span>Local Newspaper & Regional Press Discovery · Google Search Grounded</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-[#14261C] tracking-tight">
              Volunteer News & Civic Announcements · {currentLocation.city}
            </h1>
            <p className="text-xs text-[#47594E] leading-relaxed">
              Discover publicly accessible local newspaper reports, municipal cleanliness calls,
              tree plantation drives, and blood donation announcements in{' '}
              <strong>
                {currentLocation.city}, {currentLocation.district}, {currentLocation.state}
              </strong>
              . Every article links directly to its original web publisher.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={loadingNews}
              onClick={() => onSearchNews(selectedTopic)}
              className="px-4 py-2.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingNews ? 'animate-spin' : ''}`} />
              <span>
                {loadingNews
                  ? `Searching Press in ${currentLocation.city}...`
                  : `Fetch Live News for ${currentLocation.city}`}
              </span>
            </button>
          </div>
        </div>

        {/* Topic Filter + Custom Keyword Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-4 border-t border-[#EFECE2]">
          <div className="flex flex-wrap items-center gap-1.5">
            {NEWS_TOPICS.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => {
                  setSelectedTopic(t.query);
                  onSearchNews(t.query);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  selectedTopic === t.query
                    ? 'bg-[#15803D] text-white'
                    : 'bg-[#F4F1E8] text-[#36493E] hover:bg-[#E7E2D4]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchNews(customSearchInput);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#5C7065] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={customSearchInput}
                onChange={(e) => setCustomSearchInput(e.target.value)}
                placeholder="Search local press keywords..."
                className="pl-8 pr-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              />
            </div>
            <button
              type="submit"
              disabled={loadingNews}
              className="px-3 py-1.5 text-xs font-semibold text-[#14261C] bg-[#EAE6D7] hover:bg-[#DDD8C4] rounded-lg cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      {/* News Articles Feed */}
      {loadingNews ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-white border border-[#E2DEC9] rounded-2xl p-6 space-y-3 animate-pulse"
            >
              <div className="h-3 w-40 bg-[#EAE6D7] rounded" />
              <div className="h-5 w-3/4 bg-[#EAE6D7] rounded" />
              <div className="h-12 w-full bg-[#F4F1E8] rounded" />
              <div className="h-4 w-32 bg-[#EAE6D7] rounded" />
            </div>
          ))}
        </div>
      ) : combinedArticles.length === 0 ? (
        <div className="bg-white border border-[#E2DEC9] rounded-2xl p-12 text-center space-y-3">
          <h3 className="text-base font-bold text-[#14261C]">
            Discover Local Newspaper Volunteering Announcements in {currentLocation.city}
          </h3>
          <p className="text-xs text-[#5C7065] max-w-md mx-auto">
            Click below to run a live Google Search across regional newspapers and civic portals for
            upcoming volunteer calls and environmental drives in {currentLocation.city}.
          </p>
          <button
            type="button"
            onClick={() => onSearchNews('')}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg cursor-pointer"
          >
            Search Local Newspapers Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {combinedArticles.map((art) => (
            <article
              key={art.id}
              className="bg-white border border-[#E2DEC9] rounded-2xl p-6 flex flex-col justify-between space-y-4 hover:border-[#15803D] transition-colors"
            >
              <div className="space-y-2.5">
                {/* Unboxed metadata line */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#4A6353]">
                  <span className="font-semibold text-[#15803D]">{art.publisherName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{art.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{art.publishedDate}</span>
                </div>

                <h2 className="text-lg font-bold text-[#14261C] leading-snug">
                  {art.headline}
                </h2>

                <p className="text-xs text-[#36493E] leading-relaxed">{art.summary}</p>
              </div>

              <div className="pt-3 border-t border-[#EFECE2] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-1.5 text-[#5C7065]">
                  <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>{art.location}</span>
                </div>

                <div className="flex items-center gap-3">
                  {userProfile && (
                    <button
                      type="button"
                      onClick={() => onSaveArticle(art)}
                      className="text-[#36493E] hover:text-[#15803D] font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <BookmarkCheck className="w-3.5 h-3.5" />
                      <span>Bookmark to Community Feed</span>
                    </button>
                  )}

                  <a
                    href={art.articleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg inline-flex items-center gap-1.5"
                  >
                    <span>Read Original Article</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

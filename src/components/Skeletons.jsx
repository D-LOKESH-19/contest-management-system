// src/components/Skeletons.jsx
import React from 'react';

// Base Shimmer block
export const SkeletonBlock = ({ className = '' }) => (
  <div className={`bg-gray-200 animate-pulse rounded-lg ${className}`} />
);

// Event Card Skeleton
export const EventCardSkeleton = () => (
  <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-gray-100 flex flex-col">
    {/* Header */}
    <div className="bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 animate-pulse p-5">
      <div className="flex justify-between items-start gap-2">
        <SkeletonBlock className="h-6 w-3/5 bg-gray-300" />
        <SkeletonBlock className="h-5 w-20 rounded-full bg-gray-300" />
      </div>
    </div>

    {/* Body */}
    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <SkeletonBlock className="h-4 w-4 rounded-full" />
          <SkeletonBlock className="h-4 w-40" />
        </div>
        <div className="flex items-center gap-2">
          <SkeletonBlock className="h-4 w-4 rounded-full" />
          <SkeletonBlock className="h-4 w-32" />
        </div>
        <div className="flex items-center gap-2">
          <SkeletonBlock className="h-4 w-4 rounded-full" />
          <SkeletonBlock className="h-4 w-28" />
        </div>

        {/* Rounds pills skeleton */}
        <div className="pt-2 border-t border-gray-100 space-y-2">
          <SkeletonBlock className="h-3 w-24" />
          <div className="flex gap-1.5 flex-wrap">
            <SkeletonBlock className="h-6 w-20 rounded-lg" />
            <SkeletonBlock className="h-6 w-24 rounded-lg" />
            <SkeletonBlock className="h-6 w-28 rounded-lg" />
          </div>
        </div>

        {/* Description skeleton */}
        <div className="space-y-1.5 pt-2">
          <SkeletonBlock className="h-3.5 w-full" />
          <SkeletonBlock className="h-3.5 w-4/5" />
        </div>
      </div>

      {/* Buttons */}
      <div className="flex gap-2 pt-4 border-t border-gray-100">
        <SkeletonBlock className="h-10 flex-1 rounded-xl" />
        <SkeletonBlock className="h-10 w-12 rounded-xl" />
      </div>
    </div>
  </div>
);

// Team Card Skeleton
export const TeamCardSkeleton = () => (
  <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-gray-100">
    <div className="bg-gradient-to-r from-purple-200 via-indigo-200 to-purple-200 animate-pulse p-4">
      <SkeletonBlock className="h-6 w-1/2 bg-purple-300" />
    </div>
    <div className="p-5 space-y-4">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <SkeletonBlock className="h-4 w-4 rounded-full" />
          <SkeletonBlock className="h-4 w-36" />
        </div>
        <div className="flex items-center gap-2">
          <SkeletonBlock className="h-4 w-4 rounded-full" />
          <SkeletonBlock className="h-4 w-28" />
        </div>
      </div>

      {/* Members tags */}
      <div className="space-y-2">
        <SkeletonBlock className="h-3 w-24" />
        <div className="flex gap-1.5 flex-wrap">
          <SkeletonBlock className="h-6 w-20 rounded-lg" />
          <SkeletonBlock className="h-6 w-24 rounded-lg" />
          <SkeletonBlock className="h-6 w-16 rounded-lg" />
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-2 border-t border-gray-100">
        <SkeletonBlock className="h-9 flex-1 rounded-xl" />
        <SkeletonBlock className="h-9 flex-1 rounded-xl" />
      </div>
    </div>
  </div>
);

// Score Card Skeleton
export const ScoreCardSkeleton = () => (
  <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-gray-100">
    {/* Header */}
    <div className="p-6 bg-gradient-to-r from-gray-50 via-white to-gray-50 border-b border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div className="flex items-center gap-3.5 flex-1">
        <SkeletonBlock className="h-6 w-28 rounded-full" />
        <div className="space-y-1.5 flex-1">
          <SkeletonBlock className="h-6 w-44" />
          <SkeletonBlock className="h-3.5 w-32" />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="space-y-1 text-right">
          <SkeletonBlock className="h-8 w-20 ml-auto" />
          <SkeletonBlock className="h-3 w-28" />
        </div>
        <SkeletonBlock className="h-10 w-28 rounded-xl" />
      </div>
    </div>

    {/* Body with Round Inputs */}
    <div className="p-6 space-y-4">
      <SkeletonBlock className="h-4 w-48" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {[1, 2, 3].map((r) => (
          <div key={r} className="bg-gray-50 border border-gray-200/80 rounded-xl p-3.5 space-y-2">
            <div className="flex justify-between items-center">
              <SkeletonBlock className="h-4 w-20" />
              <SkeletonBlock className="h-4 w-8 rounded" />
            </div>
            <SkeletonBlock className="h-11 w-full rounded-lg" />
          </div>
        ))}
      </div>
      <SkeletonBlock className="h-2 w-full rounded-full" />
    </div>
  </div>
);

// Top Standings Podium Skeleton
export const TopStandingsSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
    {[1, 2, 3].map((i) => (
      <div key={i} className="bg-white rounded-2xl p-5 shadow-md border border-gray-100 space-y-3">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-3 flex-1">
            <SkeletonBlock className="h-10 w-10 rounded-full" />
            <div className="space-y-1.5 flex-1">
              <SkeletonBlock className="h-3.5 w-24" />
              <SkeletonBlock className="h-5 w-36" />
            </div>
          </div>
          <SkeletonBlock className="h-8 w-14" />
        </div>
        <div className="pt-3 border-t border-gray-100 flex gap-2">
          <SkeletonBlock className="h-5 w-16 rounded" />
          <SkeletonBlock className="h-5 w-16 rounded" />
          <SkeletonBlock className="h-5 w-16 rounded" />
        </div>
      </div>
    ))}
  </div>
);

// Dashboard Skeleton
export const DashboardSkeleton = () => (
  <div className="space-y-8">
    {/* 4 Stats Cards */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-white rounded-2xl shadow-md p-6 space-y-4 border border-gray-100">
          <div className="flex justify-between items-center">
            <SkeletonBlock className="h-12 w-12 rounded-xl" />
            <SkeletonBlock className="h-4 w-12" />
          </div>
          <div className="space-y-1">
            <SkeletonBlock className="h-8 w-24" />
            <SkeletonBlock className="h-4 w-28" />
          </div>
        </div>
      ))}
    </div>

    {/* Top Performer Banner */}
    <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <SkeletonBlock className="h-14 w-14 rounded-xl" />
        <div className="space-y-2">
          <SkeletonBlock className="h-4 w-32" />
          <SkeletonBlock className="h-7 w-48" />
        </div>
      </div>
      <SkeletonBlock className="h-10 w-24" />
    </div>

    {/* Table Skeleton */}
    <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-gray-100">
      <div className="p-4 bg-gray-50 border-b border-gray-200">
        <SkeletonBlock className="h-6 w-44" />
      </div>
      <div className="p-6 space-y-4">
        {[1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-none">
            <SkeletonBlock className="h-5 w-40" />
            <SkeletonBlock className="h-5 w-20" />
            <SkeletonBlock className="h-5 w-16" />
            <SkeletonBlock className="h-5 w-16" />
            <SkeletonBlock className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

// Leaderboard White & Blue Glassmorphism Skeleton
export const LeaderboardSkeleton = () => (
  <div className="w-full max-w-5xl mx-auto space-y-3">
    {/* Table Header Bar Skeleton */}
    <div className="h-11 bg-white/40 backdrop-blur-md rounded-2xl animate-pulse border border-white/60 shadow-xs" />
    {/* 5 Horizontal Strip Skeletons */}
    {[1, 2, 3, 4, 5].map((i) => (
      <div
        key={i}
        className="h-16 bg-white/60 backdrop-blur-xl rounded-2xl shadow-[0_8px_24px_rgba(37,99,235,0.06)] border border-white/80 animate-pulse flex items-center justify-between px-6"
      >
        <div className="flex items-center gap-6 flex-1">
          <div className="w-8 h-8 rounded-xl bg-blue-100" />
          <div className="h-5 w-44 rounded-lg bg-slate-200" />
        </div>
        <div className="flex items-center gap-8">
          <div className="h-5 w-12 rounded-lg bg-blue-50" />
          <div className="h-5 w-12 rounded-lg bg-blue-50" />
          <div className="h-7 w-20 rounded-xl bg-blue-100" />
        </div>
      </div>
    ))}
  </div>
);

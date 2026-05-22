/**
 * 2D Kafa Topu (Head Ball) - Game Coordinator (App Shell)
 * Expert Full-Stack Developer Edition
 * 
 * Orchestrates:
 * - Application State transitions (Auth -> Menu -> Char Select -> Game Arena -> Summary).
 * - Firebase Authentication mockup (backed by LocalStorage persistent accounts).
 * - Character/Team preview render (dynamically loads colors, hair, eyes).
 * - 60Hz dynamic game loops with requestAnimationFrame.
 * - Single-player AI, Local 2-Player, and Online PvP controller binding.
 * - Dynamic Commentator Audio and Goal Horn trigger synchronizations.
 */

import { SoundManager } from './audio.js?v=1.4';
import { ProgressionManager } from './upgrades.js?v=1.4';
import { PhysicsEngine } from './physics.js?v=1.4';
import { GameRenderer } from './renderer.js?v=1.4';
import { BotAI } from './ai.js?v=1.4';
import { MultiplayerManager } from './multiplayer.js?v=1.4';

export const TEAMS_METADATA = {
  GS: { name: 'Galatasaray', shortName: 'GS', primaryColor: '#b91c1c', secondaryColor: '#eab308', badgeBg: 'bg-yellow-500/10', badgeBorder: 'border-yellow-500/30', badgeText: 'text-yellow-400' },
  FB: { name: 'Fenerbahçe', shortName: 'FB', primaryColor: '#0a357a', secondaryColor: '#ffd000', badgeBg: 'bg-blue-500/10', badgeBorder: 'border-blue-500/30', badgeText: 'text-blue-400' },
  BJK: { name: 'Beşiktaş', shortName: 'BJK', primaryColor: '#ffffff', secondaryColor: '#111111', badgeBg: 'bg-slate-100/10', badgeBorder: 'border-slate-100/20', badgeText: 'text-slate-100' },
  TS: { name: 'Trabzonspor', shortName: 'TS', primaryColor: '#800020', secondaryColor: '#40e0d0', badgeBg: 'bg-cyan-500/10', badgeBorder: 'border-cyan-500/30', badgeText: 'text-cyan-400' },
  ADS: { name: 'Adana Demirspor', shortName: 'ADS', primaryColor: '#38bdf8', secondaryColor: '#0f172a', badgeBg: 'bg-sky-500/10', badgeBorder: 'border-sky-500/30', badgeText: 'text-sky-400' },
  EYUP: { name: 'Eyüpspor', shortName: 'EYUP', primaryColor: '#7c3aed', secondaryColor: '#f59e0b', badgeBg: 'bg-purple-500/10', badgeBorder: 'border-purple-500/30', badgeText: 'text-purple-400' },
  SAMSUN: { name: 'Samsunspor', shortName: 'SAMSUN', primaryColor: '#dc2626', secondaryColor: '#ffffff', badgeBg: 'bg-red-500/10', badgeBorder: 'border-red-500/30', badgeText: 'text-red-400' },
  IBFK: { name: 'Başakşehir', shortName: 'IBFK', primaryColor: '#f97316', secondaryColor: '#1e3a8a', badgeBg: 'bg-orange-500/10', badgeBorder: 'border-orange-500/30', badgeText: 'text-orange-400' },
  KASIMPASA: { name: 'Kasımpaşa', shortName: 'KASIMPASA', primaryColor: '#2563eb', secondaryColor: '#ffffff', badgeBg: 'bg-blue-600/10', badgeBorder: 'border-blue-600/30', badgeText: 'text-blue-400' },
  GOZTEPE: { name: 'Göztepe', shortName: 'GOZTEPE', primaryColor: '#dc2626', secondaryColor: '#f59e0b', badgeBg: 'bg-red-500/10', badgeBorder: 'border-red-500/30', badgeText: 'text-red-400' },
  SIVAS: { name: 'Sivasspor', shortName: 'SIVAS', primaryColor: '#b91c1c', secondaryColor: '#ffffff', badgeBg: 'bg-rose-500/10', badgeBorder: 'border-rose-500/30', badgeText: 'text-rose-400' },
  ANTALYA: { name: 'Antalyaspor', shortName: 'ANTALYA', primaryColor: '#dc2626', secondaryColor: '#ffffff', badgeBg: 'bg-red-500/10', badgeBorder: 'border-red-500/30', badgeText: 'text-red-400' },
  KONYA: { name: 'Konyaspor', shortName: 'KONYA', primaryColor: '#16a34a', secondaryColor: '#ffffff', badgeBg: 'bg-emerald-500/10', badgeBorder: 'border-emerald-500/30', badgeText: 'text-emerald-400' },
  ALANYA: { name: 'Alanyaspor', shortName: 'ALANYA', primaryColor: '#f97316', secondaryColor: '#15803d', badgeBg: 'bg-orange-500/10', badgeBorder: 'border-orange-500/30', badgeText: 'text-orange-400' },
  RIZE: { name: 'Rizespor', shortName: 'RIZE', primaryColor: '#15803d', secondaryColor: '#1d4ed8', badgeBg: 'bg-green-500/10', badgeBorder: 'border-green-500/30', badgeText: 'text-green-400' },
  GAZIANTEP: { name: 'Gaziantep FK', shortName: 'GAZIANTEP', primaryColor: '#dc2626', secondaryColor: '#111111', badgeBg: 'bg-red-600/10', badgeBorder: 'border-red-600/30', badgeText: 'text-red-500' },
  HATAY: { name: 'Hatayspor', shortName: 'HATAY', primaryColor: '#800020', secondaryColor: '#ffffff', badgeBg: 'bg-rose-900/10', badgeBorder: 'border-rose-900/30', badgeText: 'text-rose-400' },
  BODRUM: { name: 'Bodrum FK', shortName: 'BODRUM', primaryColor: '#16a34a', secondaryColor: '#ffffff', badgeBg: 'bg-green-500/10', badgeBorder: 'border-green-500/30', badgeText: 'text-green-400' },
  KAYSERI: { name: 'Kayserispor', shortName: 'KAYSERI', primaryColor: '#ffd000', secondaryColor: '#dc2626', badgeBg: 'bg-yellow-500/10', badgeBorder: 'border-yellow-500/30', badgeText: 'text-yellow-500' }
};

export const FOOTBALLERS = {
  GS: [
    {
      id: 'icardi',
      name: 'Mauro Icardi',
      role: 'Efsane Golcü',
      number: 9,
      bonuses: { speed: 0, shot: 15, jump: 5 },
      hairType: 'bleached',
      hairColor: '#fef08a',
      skinColor: '#ffe5cc',
      jerseyColor: '#b91c1c',
      stripeColor: '#eab308',
      bootColor: '#ffea00'
    },
    {
      id: 'muslera',
      name: 'Fernando Muslera',
      role: 'Uçan Kaleci',
      number: 1,
      bonuses: { speed: 5, shot: -5, jump: 20 },
      hairType: 'cap',
      hairColor: '#1e293b',
      skinColor: '#ffd8b3',
      jerseyColor: '#1e293b',
      stripeColor: '#475569',
      bootColor: '#ff6b00'
    },
    {
      id: 'osimhen',
      name: 'Victor Osimhen',
      role: 'Maskeli Fırtına',
      number: 45,
      bonuses: { speed: 12, shot: 10, jump: 10 },
      hairType: 'short_curly',
      hairColor: '#e5c158',
      skinColor: '#5c4033',
      jerseyColor: '#b91c1c',
      stripeColor: '#eab308',
      bootColor: '#39ff14',
      hasMask: true
    },
    {
      id: 'mertens',
      name: 'Dries Mertens',
      role: 'Süper Beyin',
      number: 10,
      bonuses: { speed: 8, shot: 12, jump: 6 },
      hairType: 'styled_brown',
      hairColor: '#e5c158',
      skinColor: '#ffe5cc',
      jerseyColor: '#b91c1c',
      stripeColor: '#eab308',
      bootColor: '#ffffff'
    }
  ],
  FB: [
    {
      id: 'tadic',
      name: 'Dusan Tadic',
      role: 'Oyun Kurucu Efsane',
      number: 10,
      bonuses: { speed: 8, shot: 8, jump: 8 },
      hairType: 'slick_back',
      hairColor: '#451a03',
      skinColor: '#ffe5cc',
      jerseyColor: '#0a357a',
      stripeColor: '#ffd000',
      bootColor: '#ff007f'
    },
    {
      id: 'dzeko',
      name: 'Edin Dzeko',
      role: 'Bosna Elması',
      number: 9,
      bonuses: { speed: 2, shot: 12, jump: 12 },
      hairType: 'neat_brown',
      hairColor: '#4d3319',
      skinColor: '#ffe5cc',
      jerseyColor: '#0a357a',
      stripeColor: '#ffd000',
      bootColor: '#ffea00',
      tallScale: 1.06
    },
    {
      id: 'livakovic',
      name: 'Dominik Livakovic',
      role: 'Hırvat Duvarı',
      number: 40,
      bonuses: { speed: 10, shot: -5, jump: 15 },
      hairType: 'neat_sidepart',
      hairColor: '#4d3319',
      skinColor: '#ffe5cc',
      jerseyColor: '#15803d',
      stripeColor: '#166534',
      bootColor: '#dc2626'
    },
    {
      id: 'maximin',
      name: 'Allan Saint-Maximin',
      role: 'Hız ve Şov',
      number: 97,
      bonuses: { speed: 18, shot: 8, jump: 8 },
      hairType: 'curly_dreads',
      hairColor: '#e5c158',
      skinColor: '#5c4033',
      jerseyColor: '#0a357a',
      stripeColor: '#ffd000',
      bootColor: '#39ff14'
    }
  ],
  BJK: [
    {
      id: 'rafa',
      name: 'Rafa Silva',
      role: 'Fırtına Kanat',
      number: 27,
      bonuses: { speed: 20, shot: 5, jump: 5 },
      hairType: 'spiky',
      hairColor: '#332211',
      skinColor: '#ffe5cc',
      jerseyColor: '#ffffff',
      stripeColor: '#111111',
      bootColor: '#ff5500'
    },
    {
      id: 'immobile',
      name: 'Ciro Immobile',
      role: 'İtalyan Gol Makinesi',
      number: 17,
      bonuses: { speed: 5, shot: 18, jump: 5 },
      hairType: 'styled_brown',
      hairColor: '#664422',
      skinColor: '#ffd8b3',
      jerseyColor: '#ffffff',
      stripeColor: '#111111',
      bootColor: '#0088ff'
    },
    {
      id: 'gedson',
      name: 'Gedson Fernandes',
      role: 'Orta Saha Dinamosu',
      number: 83,
      bonuses: { speed: 12, shot: 10, jump: 8 },
      hairType: 'curly_dreads',
      hairColor: '#111111',
      skinColor: '#6e473b',
      jerseyColor: '#ffffff',
      stripeColor: '#111111',
      bootColor: '#ffffff'
    },
    {
      id: 'semihk',
      name: 'Semih Kılıçsoy',
      role: 'Genç Elmas',
      number: 9,
      bonuses: { speed: 10, shot: 14, jump: 8 },
      hairType: 'neat_brown',
      hairColor: '#3d2612',
      skinColor: '#ffe5cc',
      jerseyColor: '#ffffff',
      stripeColor: '#111111',
      bootColor: '#ff007f'
    }
  ],
  TS: [
    {
      id: 'visca',
      name: 'Edin Visca',
      role: 'Kupaların Ustası',
      number: 7,
      bonuses: { speed: 12, shot: 10, jump: 5 },
      hairType: 'buzzcut',
      hairColor: '#3d2612',
      skinColor: '#ffe5cc',
      jerseyColor: '#800020',
      stripeColor: '#40e0d0',
      bootColor: '#ffffff'
    },
    {
      id: 'ugurcan',
      name: 'Uğurcan Çakır',
      role: 'Kaptan Duvar',
      number: 1,
      bonuses: { speed: 8, shot: -5, jump: 16 },
      hairType: 'beard_neat',
      hairColor: '#111111',
      skinColor: '#ffd8b3',
      jerseyColor: '#15803d',
      stripeColor: '#166534',
      bootColor: '#ff5500'
    },
    {
      id: 'banza',
      name: 'Simon Banza',
      role: 'Yırtıcı Forvet',
      number: 99,
      bonuses: { speed: 8, shot: 12, jump: 10 },
      hairType: 'blonde_tips',
      hairColor: '#ffd700',
      skinColor: '#3c2415',
      jerseyColor: '#800020',
      stripeColor: '#40e0d0',
      bootColor: '#39ff14'
    },
    {
      id: 'nwakaeme',
      name: 'Anthony Nwakaeme',
      role: 'Sihirbaz Forvet',
      number: 9,
      bonuses: { speed: 6, shot: 14, jump: 10 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#800020',
      stripeColor: '#40e0d0',
      bootColor: '#ffea00'
    }
  ],
  ADS: [
    {
      id: 'akbaba',
      name: 'Emre Akbaba',
      role: 'Şef Orta Saha',
      number: 8,
      bonuses: { speed: 8, shot: 10, jump: 8 },
      hairType: 'neat_sidepart',
      hairColor: '#451a03',
      skinColor: '#ffe5cc',
      jerseyColor: '#38bdf8',
      stripeColor: '#0f172a',
      bootColor: '#ff5500'
    },
    {
      id: 'ysari',
      name: 'Yusuf Sarı',
      role: 'Hızlı Kanat',
      number: 7,
      bonuses: { speed: 18, shot: 8, jump: 4 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#ffd8b3',
      jerseyColor: '#38bdf8',
      stripeColor: '#0f172a',
      bootColor: '#39ff14'
    },
    {
      id: 'sguler',
      name: 'Semih Güler',
      role: 'Defans Duvarı',
      number: 4,
      bonuses: { speed: 6, shot: 6, jump: 14 },
      hairType: 'beard_neat',
      hairColor: '#111111',
      skinColor: '#ffe5cc',
      jerseyColor: '#38bdf8',
      stripeColor: '#0f172a',
      bootColor: '#ffffff'
    },
    {
      id: 'balotelli',
      name: 'Mario Balotelli',
      role: 'Dahi Golcü',
      number: 45,
      bonuses: { speed: 8, shot: 16, jump: 10 },
      hairType: 'spiky',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#38bdf8',
      stripeColor: '#0f172a',
      bootColor: '#ffffff'
    }
  ],
  EYUP: [
    {
      id: 'thiam',
      name: 'Mame Thiam',
      role: 'Senegalli Golcü',
      number: 99,
      bonuses: { speed: 10, shot: 14, jump: 8 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#7c3aed',
      stripeColor: '#f59e0b',
      bootColor: '#ffea00'
    },
    {
      id: 'shelvey',
      name: 'Jonjo Shelvey',
      role: 'İngiliz Maestro',
      number: 20,
      bonuses: { speed: 4, shot: 16, jump: 6 },
      hairType: 'buzzcut',
      hairColor: '#f4f4f5',
      skinColor: '#ffe5cc',
      jerseyColor: '#7c3aed',
      stripeColor: '#f59e0b',
      bootColor: '#ffffff'
    },
    {
      id: 'cerkin',
      name: 'Caner Erkin',
      role: 'Frikik Ustası',
      number: 88,
      bonuses: { speed: 6, shot: 15, jump: 6 },
      hairType: 'styled_brown',
      hairColor: '#5c4033',
      skinColor: '#ffe5cc',
      jerseyColor: '#7c3aed',
      stripeColor: '#f59e0b',
      bootColor: '#ff007f'
    },
    {
      id: 'saiz',
      name: 'Samu Saiz',
      role: 'İspanyol Pasör',
      number: 10,
      bonuses: { speed: 10, shot: 10, jump: 6 },
      hairType: 'beard_neat',
      hairColor: '#4d3319',
      skinColor: '#ffe5cc',
      jerseyColor: '#7c3aed',
      stripeColor: '#f59e0b',
      bootColor: '#ff007f'
    }
  ],
  SAMSUN: [
    {
      id: 'holse',
      name: 'Carlo Holse',
      role: 'Danimarkalı Dinamo',
      number: 21,
      bonuses: { speed: 12, shot: 10, jump: 8 },
      hairType: 'slick_back',
      hairColor: '#eab308',
      skinColor: '#ffe5cc',
      jerseyColor: '#dc2626',
      stripeColor: '#ffffff',
      bootColor: '#0088ff'
    },
    {
      id: 'marius',
      name: 'Marius Mouandilmadji',
      role: 'Çadlı Kule',
      number: 9,
      bonuses: { speed: 6, shot: 14, jump: 15 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#dc2626',
      stripeColor: '#ffffff',
      bootColor: '#ffea00',
      tallScale: 1.07
    },
    {
      id: 'drongelen',
      name: 'Rick van Drongelen',
      role: 'Hollandalı Duvar',
      number: 4,
      bonuses: { speed: 6, shot: 8, jump: 14 },
      hairType: 'styled_brown',
      hairColor: '#6e473b',
      skinColor: '#ffe5cc',
      jerseyColor: '#dc2626',
      stripeColor: '#ffffff',
      bootColor: '#ffffff'
    },
    {
      id: 'ntcham',
      name: 'Olivier Ntcham',
      role: 'Kamerunlu Şef',
      number: 10,
      bonuses: { speed: 10, shot: 12, jump: 8 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#dc2626',
      stripeColor: '#ffffff',
      bootColor: '#ffffff'
    }
  ],
  IBFK: [
    {
      id: 'piatek',
      name: 'Krzysztof Piatek',
      role: 'Leh Golcü',
      number: 9,
      bonuses: { speed: 6, shot: 16, jump: 8 },
      hairType: 'neat_sidepart',
      hairColor: '#451a03',
      skinColor: '#ffe5cc',
      jerseyColor: '#f97316',
      stripeColor: '#1e3a8a',
      bootColor: '#ffffff'
    },
    {
      id: 'dturuc',
      name: 'Deniz Türüç',
      role: 'Frikik Canavarı',
      number: 23,
      bonuses: { speed: 8, shot: 14, jump: 6 },
      hairType: 'styled_brown',
      hairColor: '#111111',
      skinColor: '#ffd8b3',
      jerseyColor: '#f97316',
      stripeColor: '#1e3a8a',
      bootColor: '#ff007f'
    },
    {
      id: 'figueiredo',
      name: 'Joao Figueiredo',
      role: 'Brezilyalı Savaşçı',
      number: 92,
      bonuses: { speed: 10, shot: 10, jump: 10 },
      hairType: 'spiky',
      hairColor: '#3d2612',
      skinColor: '#ffd8b3',
      jerseyColor: '#f97316',
      stripeColor: '#1e3a8a',
      bootColor: '#39ff14'
    },
    {
      id: 'serdarg',
      name: 'Serdar Gürler',
      role: 'Tecrübeli Kanat',
      number: 7,
      bonuses: { speed: 14, shot: 10, jump: 6 },
      hairType: 'beard_neat',
      hairColor: '#111111',
      skinColor: '#ffd8b3',
      jerseyColor: '#f97316',
      stripeColor: '#1e3a8a',
      bootColor: '#ffea00'
    }
  ],
  KASIMPASA: [
    {
      id: 'dacosta',
      name: 'Nuno Da Costa',
      role: 'Gol Yollarında Rüzgar',
      number: 9,
      bonuses: { speed: 12, shot: 12, jump: 10 },
      hairType: 'short_curly',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#2563eb',
      stripeColor: '#ffffff',
      bootColor: '#ffea00'
    },
    {
      id: 'winck',
      name: 'Claudio Winck',
      role: 'Brezilyalı Dinamo',
      number: 2,
      bonuses: { speed: 12, shot: 8, jump: 10 },
      hairType: 'spiky',
      hairColor: '#451a03',
      skinColor: '#ffd8b3',
      jerseyColor: '#2563eb',
      stripeColor: '#ffffff',
      bootColor: '#ffffff'
    },
    {
      id: 'hajradinovic',
      name: 'Haris Hajradinovic',
      role: 'Boşnak Şef',
      number: 10,
      bonuses: { speed: 6, shot: 12, jump: 8 },
      hairType: 'neat_sidepart',
      hairColor: '#4d3319',
      skinColor: '#ffe5cc',
      jerseyColor: '#2563eb',
      stripeColor: '#ffffff',
      bootColor: '#ff007f'
    },
    {
      id: 'fall',
      name: 'Mamadou Fall',
      role: 'Hızlı Santrafor',
      number: 13,
      bonuses: { speed: 16, shot: 10, jump: 10 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#2563eb',
      stripeColor: '#ffffff',
      bootColor: '#39ff14'
    }
  ],
  GOZTEPE: [
    {
      id: 'romulo',
      name: 'Romulo Cardoso',
      role: 'Brezilyalı Hançer',
      number: 18,
      bonuses: { speed: 14, shot: 12, jump: 8 },
      hairType: 'styled_brown',
      hairColor: '#1e293b',
      skinColor: '#ffd8b3',
      jerseyColor: '#dc2626',
      stripeColor: '#f59e0b',
      bootColor: '#39ff14'
    },
    {
      id: 'tijanic',
      name: 'David Tijanic',
      role: 'Sloven Maestro',
      number: 10,
      bonuses: { speed: 8, shot: 12, jump: 6 },
      hairType: 'neat_sidepart',
      hairColor: '#5c4033',
      skinColor: '#ffe5cc',
      jerseyColor: '#dc2626',
      stripeColor: '#f59e0b',
      bootColor: '#ffffff'
    },
    {
      id: 'dennis',
      name: 'Anthony Dennis',
      role: 'Genç Dinamo',
      number: 16,
      bonuses: { speed: 12, shot: 8, jump: 12 },
      hairType: 'short_curly',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#dc2626',
      stripeColor: '#f59e0b',
      bootColor: '#ffea00'
    },
    {
      id: 'solet',
      name: 'Isaac Solet',
      role: 'Orta Saha Gücü',
      number: 22,
      bonuses: { speed: 12, shot: 10, jump: 12 },
      hairType: 'curly_dreads',
      hairColor: '#ffd700',
      skinColor: '#3c2415',
      jerseyColor: '#dc2626',
      stripeColor: '#f59e0b',
      bootColor: '#ffffff'
    }
  ],
  SIVAS: [
    {
      id: 'manaj',
      name: 'Rey Manaj',
      role: 'Arnavut Boğası',
      number: 9,
      bonuses: { speed: 8, shot: 18, jump: 10 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#ffe5cc',
      jerseyColor: '#b91c1c',
      stripeColor: '#ffffff',
      bootColor: '#ff5500'
    },
    {
      id: 'pritchard',
      name: 'Alex Pritchard',
      role: 'İngiliz Maestro',
      number: 10,
      bonuses: { speed: 8, shot: 10, jump: 6 },
      hairType: 'neat_sidepart',
      hairColor: '#a16207',
      skinColor: '#ffe5cc',
      jerseyColor: '#b91c1c',
      stripeColor: '#ffffff',
      bootColor: '#ffffff'
    },
    {
      id: 'radakovic',
      name: 'Uros Radakovic',
      role: 'Sırp Duvarı',
      number: 26,
      bonuses: { speed: 4, shot: 8, jump: 16 },
      hairType: 'beard_neat',
      hairColor: '#111111',
      skinColor: '#ffe5cc',
      jerseyColor: '#b91c1c',
      stripeColor: '#ffffff',
      bootColor: '#0088ff',
      tallScale: 1.05
    },
    {
      id: 'balde',
      name: 'Keita Balde',
      role: 'Senegalli Hançer',
      number: 14,
      bonuses: { speed: 14, shot: 12, jump: 8 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#b91c1c',
      stripeColor: '#ffffff',
      bootColor: '#39ff14'
    }
  ],
  ANTALYA: [
    {
      id: 'larsson',
      name: 'Sam Larsson',
      role: 'İsveçli Büyücü',
      number: 10,
      bonuses: { speed: 10, shot: 12, jump: 6 },
      hairType: 'slick_back',
      hairColor: '#d97706',
      skinColor: '#ffe5cc',
      jerseyColor: '#dc2626',
      stripeColor: '#ffffff',
      bootColor: '#ffea00'
    },
    {
      id: 'streek',
      name: 'Sander van de Streek',
      role: 'Hollandalı Dinamo',
      number: 18,
      bonuses: { speed: 8, shot: 10, jump: 10 },
      hairType: 'neat_sidepart',
      hairColor: '#b45309',
      skinColor: '#ffe5cc',
      jerseyColor: '#dc2626',
      stripeColor: '#ffffff',
      bootColor: '#ffffff'
    },
    {
      id: 'vsari',
      name: 'Veysel Sarı',
      role: 'Tecrübeli Kaptan',
      number: 28,
      bonuses: { speed: 4, shot: 8, jump: 15 },
      hairType: 'beard_neat',
      hairColor: '#111111',
      skinColor: '#ffd8b3',
      jerseyColor: '#dc2626',
      stripeColor: '#ffffff',
      bootColor: '#ff5500'
    },
    {
      id: 'gaich',
      name: 'Adolfo Gaich',
      role: 'Arjantinli Tank',
      number: 9,
      bonuses: { speed: 6, shot: 14, jump: 12 },
      hairType: 'neat_sidepart',
      hairColor: '#4d3319',
      skinColor: '#ffe5cc',
      jerseyColor: '#dc2626',
      stripeColor: '#ffffff',
      bootColor: '#ffffff',
      tallScale: 1.06
    }
  ],
  KONYA: [
    {
      id: 'cikalleshi',
      name: 'Sokol Cikalleshi',
      role: 'Arnavut Golcü',
      number: 17,
      bonuses: { speed: 6, shot: 14, jump: 12 },
      hairType: 'buzzcut',
      hairColor: '#3d2612',
      skinColor: '#ffe5cc',
      jerseyColor: '#16a34a',
      stripeColor: '#ffffff',
      bootColor: '#ffea00'
    },
    {
      id: 'guilherme',
      name: 'Guilherme Sitya',
      role: 'Brezilyalı Sol Ayak',
      number: 12,
      bonuses: { speed: 10, shot: 10, jump: 8 },
      hairType: 'styled_brown',
      hairColor: '#451a03',
      skinColor: '#ffd8b3',
      jerseyColor: '#16a34a',
      stripeColor: '#ffffff',
      bootColor: '#ff007f'
    },
    {
      id: 'ademirbag',
      name: 'Adil Demirbağ',
      role: 'Geçilmez Duvar',
      number: 4,
      bonuses: { speed: 6, shot: 6, jump: 15 },
      hairType: 'beard_neat',
      hairColor: '#111111',
      skinColor: '#ffd8b3',
      jerseyColor: '#16a34a',
      stripeColor: '#ffffff',
      bootColor: '#ffffff'
    },
    {
      id: 'aleksic',
      name: 'Danijel Aleksic',
      role: 'Tecrübeli Pasör',
      number: 14,
      bonuses: { speed: 8, shot: 12, jump: 8 },
      hairType: 'neat_sidepart',
      hairColor: '#4d3319',
      skinColor: '#ffe5cc',
      jerseyColor: '#16a34a',
      stripeColor: '#ffffff',
      bootColor: '#ff007f'
    }
  ],
  ALANYA: [
    {
      id: 'hwang',
      name: 'Hwang Ui-jo',
      role: 'Koreli Forvet',
      number: 16,
      bonuses: { speed: 8, shot: 12, jump: 8 },
      hairType: 'slick_back',
      hairColor: '#111111',
      skinColor: '#ffe5cc',
      jerseyColor: '#f97316',
      stripeColor: '#15803d',
      bootColor: '#39ff14'
    },
    {
      id: 'richard',
      name: 'Richard Coelho',
      role: 'Brezilyalı Dinamo',
      number: 25,
      bonuses: { speed: 8, shot: 8, jump: 10 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#ffd8b3',
      jerseyColor: '#f97316',
      stripeColor: '#15803d',
      bootColor: '#ffffff'
    },
    {
      id: 'balkovec',
      name: 'Jure Balkovec',
      role: 'Sloven Sol Ayak',
      number: 29,
      bonuses: { speed: 8, shot: 12, jump: 6 },
      hairType: 'neat_sidepart',
      hairColor: '#4d3319',
      skinColor: '#ffe5cc',
      jerseyColor: '#f97316',
      stripeColor: '#15803d',
      bootColor: '#ffea00'
    },
    {
      id: 'cordova',
      name: 'Sergio Cordova',
      role: 'Venezuelalı Forvet',
      number: 9,
      bonuses: { speed: 12, shot: 12, jump: 8 },
      hairType: 'spiky',
      hairColor: '#111111',
      skinColor: '#ffd8b3',
      jerseyColor: '#f97316',
      stripeColor: '#15803d',
      bootColor: '#ffea00'
    }
  ],
  RIZE: [
    {
      id: 'sowe',
      name: 'Ali Sowe',
      role: 'Gambiyalı Kule',
      number: 9,
      bonuses: { speed: 8, shot: 12, jump: 12 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#15803d',
      stripeColor: '#1d4ed8',
      bootColor: '#ffea00',
      tallScale: 1.06
    },
    {
      id: 'olawoyin',
      name: 'Ibrahim Olawoyin',
      role: 'Nijeryalı Dinamo',
      number: 10,
      bonuses: { speed: 14, shot: 10, jump: 8 },
      hairType: 'short_curly',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#15803d',
      stripeColor: '#1d4ed8',
      bootColor: '#39ff14'
    },
    {
      id: 'varesanovic',
      name: 'Dal Varesanovic',
      role: 'Boşnak Yetenek',
      number: 8,
      bonuses: { speed: 10, shot: 10, jump: 8 },
      hairType: 'slick_back',
      hairColor: '#e5c158',
      skinColor: '#ffe5cc',
      jerseyColor: '#15803d',
      stripeColor: '#1d4ed8',
      bootColor: '#ffffff'
    },
    {
      id: 'benhur',
      name: 'Benhur Keser',
      role: 'Kanat Dinamosu',
      number: 7,
      bonuses: { speed: 14, shot: 10, jump: 8 },
      hairType: 'styled_brown',
      hairColor: '#3d2612',
      skinColor: '#ffd8b3',
      jerseyColor: '#15803d',
      stripeColor: '#1d4ed8',
      bootColor: '#ffffff'
    }
  ],
  GAZIANTEP: [
    {
      id: 'okereke',
      name: 'David Okereke',
      role: 'Nijeryalı Ok',
      number: 21,
      bonuses: { speed: 16, shot: 10, jump: 8 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#dc2626',
      stripeColor: '#111111',
      bootColor: '#39ff14'
    },
    {
      id: 'maxim',
      name: 'Alexandru Maxim',
      role: 'Rumen Maestro',
      number: 44,
      bonuses: { speed: 6, shot: 14, jump: 6 },
      hairType: 'styled_brown',
      hairColor: '#4d3319',
      skinColor: '#ffe5cc',
      jerseyColor: '#dc2626',
      stripeColor: '#111111',
      bootColor: '#ffffff'
    },
    {
      id: 'sorescu',
      name: 'Deian Sorescu',
      role: 'Rumen Dinamo',
      number: 18,
      bonuses: { speed: 12, shot: 10, jump: 8 },
      hairType: 'buzzcut',
      hairColor: '#451a03',
      skinColor: '#ffe5cc',
      jerseyColor: '#dc2626',
      stripeColor: '#111111',
      bootColor: '#ff007f'
    },
    {
      id: 'kodro',
      name: 'Kenan Kodro',
      role: 'Bosnalı Golcü',
      number: 9,
      bonuses: { speed: 8, shot: 12, jump: 10 },
      hairType: 'beard_neat',
      hairColor: '#111111',
      skinColor: '#ffe5cc',
      jerseyColor: '#dc2626',
      stripeColor: '#111111',
      bootColor: '#ffffff'
    }
  ],
  HATAY: [
    {
      id: 'strandberg',
      name: 'Carlos Strandberg',
      role: 'İsveçli Tank',
      number: 9,
      bonuses: { speed: 6, shot: 15, jump: 12 },
      hairType: 'short_curly',
      hairColor: '#111111',
      skinColor: '#5c4033',
      jerseyColor: '#800020',
      stripeColor: '#ffffff',
      bootColor: '#ffea00',
      tallScale: 1.05
    },
    {
      id: 'joelson',
      name: 'Joelson Fernandes',
      role: 'Portekizli Kanat',
      number: 7,
      bonuses: { speed: 16, shot: 8, jump: 6 },
      hairType: 'curly_dreads',
      hairColor: '#111111',
      skinColor: '#5c4033',
      jerseyColor: '#800020',
      stripeColor: '#ffffff',
      bootColor: '#ff007f'
    },
    {
      id: 'kamilahmet',
      name: 'Kamil Ahmet',
      role: 'Tecrübeli Dinamo',
      number: 22,
      bonuses: { speed: 8, shot: 8, jump: 10 },
      hairType: 'beard_neat',
      hairColor: '#3d2612',
      skinColor: '#ffd8b3',
      jerseyColor: '#800020',
      stripeColor: '#ffffff',
      bootColor: '#ffffff'
    },
    {
      id: 'aboubakar',
      name: 'Vincent Aboubakar',
      role: 'Kamerunlu Efsane',
      number: 9,
      bonuses: { speed: 8, shot: 15, jump: 10 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#800020',
      stripeColor: '#ffffff',
      bootColor: '#39ff14'
    }
  ],
  BODRUM: [
    {
      id: 'puscas',
      name: 'George Puscas',
      role: 'Rumen Forvet',
      number: 9,
      bonuses: { speed: 6, shot: 14, jump: 12 },
      hairType: 'beard_neat',
      hairColor: '#111111',
      skinColor: '#ffe5cc',
      jerseyColor: '#16a34a',
      stripeColor: '#ffffff',
      bootColor: '#ffffff'
    },
    {
      id: 'seferi',
      name: 'Taulant Seferi',
      role: 'Arnavut Kanat',
      number: 11,
      bonuses: { speed: 14, shot: 10, jump: 6 },
      hairType: 'styled_brown',
      hairColor: '#4d3319',
      skinColor: '#ffe5cc',
      jerseyColor: '#16a34a',
      stripeColor: '#ffffff',
      bootColor: '#ff5500'
    },
    {
      id: 'gbayrakdar',
      name: 'Gökdeniz Bayrakdar',
      role: 'Genç Golcü',
      number: 48,
      bonuses: { speed: 10, shot: 12, jump: 8 },
      hairType: 'slick_back',
      hairColor: '#3d2612',
      skinColor: '#ffd8b3',
      jerseyColor: '#16a34a',
      stripeColor: '#ffffff',
      bootColor: '#39ff14'
    },
    {
      id: 'fredy',
      name: 'Fredy Ribeiro',
      role: 'Angolalı Pasör',
      number: 10,
      bonuses: { speed: 10, shot: 10, jump: 8 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#16a34a',
      stripeColor: '#ffffff',
      bootColor: '#ffffff'
    }
  ],
  KAYSERI: [
    {
      id: 'nazon',
      name: 'Duckens Nazon',
      role: 'Haitili Golcü',
      number: 9,
      bonuses: { speed: 8, shot: 15, jump: 10 },
      hairType: 'short_curly',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#ffd000',
      stripeColor: '#dc2626',
      bootColor: '#ffea00'
    },
    {
      id: 'mcardoso',
      name: 'Miguel Cardoso',
      role: 'Portekizli Büyücü',
      number: 7,
      bonuses: { speed: 12, shot: 10, jump: 6 },
      hairType: 'slick_back',
      hairColor: '#5c4033',
      skinColor: '#ffe5cc',
      jerseyColor: '#ffd000',
      stripeColor: '#dc2626',
      bootColor: '#ff007f'
    },
    {
      id: 'bbayazit',
      name: 'Bilal Bayazit',
      role: 'Uçan Kaleci',
      number: 1,
      bonuses: { speed: 8, shot: -5, jump: 15 },
      hairType: 'beard_neat',
      hairColor: '#111111',
      skinColor: '#ffe5cc',
      jerseyColor: '#1e293b',
      stripeColor: '#475569',
      bootColor: '#ffffff'
    },
    {
      id: 'bahoken',
      name: 'Stephane Bahoken',
      role: 'Kamerunlu Tank',
      number: 19,
      bonuses: { speed: 8, shot: 14, jump: 12 },
      hairType: 'buzzcut',
      hairColor: '#111111',
      skinColor: '#3c2415',
      jerseyColor: '#ffd000',
      stripeColor: '#dc2626',
      bootColor: '#39ff14'
    }
  ]
};

class AppCoordinator {
  constructor() {
    window.gameApp = this;
    // 1. Core Modules Setup
    this.sounds = new SoundManager();
    this.progression = new ProgressionManager();
    this.physics = new PhysicsEngine();
    this.renderer = new GameRenderer();
    this.ai = new BotAI();
    this.multiplayer = new MultiplayerManager(this);

    // 2. Global UI References
    this.screens = {
      auth: document.getElementById('screen-auth'),
      menu: document.getElementById('screen-menu'),
      charSelect: document.getElementById('screen-char-select'),
      upgrades: document.getElementById('screen-upgrades'),
      leaderboard: document.getElementById('screen-leaderboard'),
      matchmaking: document.getElementById('screen-matchmaking'),
      game: document.getElementById('screen-game'),
      summary: document.getElementById('screen-summary'),
      settings: document.getElementById('screen-settings'),
      onlineModes: document.getElementById('screen-online-modes'),
      customRoom: document.getElementById('screen-custom-room'),
    };

    // 3. Gameplay Entities
    this.p1 = {};
    this.p2 = {};
    this.ball = {};
    this.powerups = [];
    this.gameTimer = 90;
    this.scores = { p1: 0, p2: 0 };
    this.activePowerupText = "";
    this.powerupTimer = 0;
    this.currentMatchId = 0;

    // 4. Control State & Mappings
    this.keys = {};
    this.p2Keys = {}; // online input cache
    this.gameMode = 'ai'; // 'ai' | 'local' | 'online'
    this.gameActive = false;
    this.difficulty = 'normal';
    this.timerSettings = 90;
    this.selectedTeam = 'GS';
    this.selectedPlayerKey = 'icardi';
    this.keyBinds = {
      p1: { left: 'a', right: 'd', jump: 'w', dash: 'Shift', kick: 'f' },
      p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', dash: 'Enter', kick: 'p' }
    };
    this.rebinding = null; // Stores { player, action, buttonId } when waiting for a key input
    
    // Stats collection for match summary screen
    this.matchStats = {
      shotsP1: 0,
      shotsP2: 0,
      sotP1: 0, // shots on target
      sotP2: 0,
      possessionP1: 0,
      possessionP2: 0,
      p1BallTouches: 0,
      p2BallTouches: 0,
      powersP1: 0,
      powersP2: 0
    };

    // Chronometer clock timer objects
    this.clockInterval = null;
    this.matchmakingInterval = null;
    this.matchmakingElapsed = 0;
    this.isGoalCooldown = false;

    // 5. Canvas configurations
    this.gameCanvas = document.getElementById('game-canvas');
    this.gameCtx = this.gameCanvas.getContext('2d');
    this.ambientCanvas = document.getElementById('ambient-bg-canvas');
    this.ambientCtx = this.ambientCanvas.getContext('2d');
    this.charPreviewCanvas = document.getElementById('canvas-char-preview');
    this.charPreviewCtx = this.charPreviewCanvas.getContext('2d');

    // 6. Bind Event Listeners
    this.bindEvents();
    this.initAmbientLoop();
    this.renderCharacterPreview();

    // 7. Load and Sync Settings
    this.isPaused = false;
    this.lowPerformanceMode = false;
    this.language = 'tr';
    this.virtualControls = 'auto';
    this.settingsReferrer = 'menu';
    this.loadSettings();
  }

  // Safe localStorage getters and setters to protect against strict browser cookie blocks or Incognito mode
  safeGetItem(key, fallback = null) {
    try {
      return localStorage.getItem(key) || fallback;
    } catch (e) {
      if (!window._storageFallback) window._storageFallback = {};
      return window._storageFallback[key] || fallback;
    }
  }

  safeSetItem(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      if (!window._storageFallback) window._storageFallback = {};
      window._storageFallback[key] = String(value);
    }
  }

  safeRemoveItem(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      if (window._storageFallback) delete window._storageFallback[key];
    }
  }

  // Swap active view with visual opacity/scale transitions
  showScreen(targetScreenId) {
    Object.keys(this.screens).forEach(key => {
      const scr = this.screens[key];
      if (scr.id === targetScreenId) {
        scr.classList.remove('hidden');
        // Trigger smooth reflow transition
        setTimeout(() => {
          scr.classList.add('scale-100', 'opacity-100');
          scr.classList.remove('scale-95', 'opacity-0');
        }, 30);
      } else {
        scr.classList.add('hidden', 'scale-95', 'opacity-0');
        scr.classList.remove('scale-100', 'opacity-100');
      }
    });
  }

  // Autofill login credentials from helper list
  autofillLogin(email, password) {
    this.sounds.play('click');
    const emailInput = document.getElementById('auth-email');
    const passwordInput = document.getElementById('auth-password');
    const tabLogin = document.getElementById('tab-login');
    
    if (tabLogin) tabLogin.click(); // Switch to login tab
    if (emailInput) emailInput.value = email;
    if (passwordInput) passwordInput.value = password;
    
    this.showToast("Hesap bilgileri otomatik dolduruldu!", "success");
    
    // Hide helper container
    const container = document.getElementById('accounts-helper-container');
    if (container) container.classList.add('hidden');
  }

  // Display a custom floating neon toast alert
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `custom-toast custom-toast-${type}`;

    let iconClass = 'fa-circle-info text-cyan-400';
    if (type === 'success') iconClass = 'fa-circle-check text-emerald-400';
    if (type === 'error') iconClass = 'fa-circle-exclamation text-rose-500';

    toast.innerHTML = `
      <i class="fa-solid ${iconClass} fa-lg"></i>
      <span class="text-xs font-bold tracking-wide text-slate-200">${message}</span>
    `;

    container.appendChild(toast);

    // Trigger reflow for slide-in transition
    setTimeout(() => {
      toast.classList.add('toast-show');
    }, 10);

    // Dismiss toast after 3.5 seconds
    setTimeout(() => {
      toast.classList.remove('toast-show');
      toast.classList.add('toast-hide');
      
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 3500);
  }

  // Wire HTML buttons and key stroke events
  bindEvents() {
    // A. Authentication screen actions
    const authForm = document.getElementById('auth-form');
    const authSubmitBtn = document.getElementById('btn-auth-submit');
    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    const usernameContainer = document.getElementById('auth-username-container');
    const usernameInput = document.getElementById('auth-username');
    let isRegisterMode = false;

    const showAccountsBtn = document.getElementById('btn-show-accounts');
    const accountsHelperContainer = document.getElementById('accounts-helper-container');

    if (showAccountsBtn && accountsHelperContainer) {
      showAccountsBtn.addEventListener('click', () => {
        const accounts = JSON.parse(this.safeGetItem('kafatopu_accounts', '{}'));
        const emails = Object.keys(accounts);

        if (emails.length === 0) {
          this.showToast("Bu tarayıcıda henüz kayıtlı bir hesap bulunamadı! 'Kayıt Ol' sekmesinden yeni hesap açabilirsiniz.", "info");
          accountsHelperContainer.classList.add('hidden');
          return;
        }

        if (!accountsHelperContainer.classList.contains('hidden')) {
          accountsHelperContainer.classList.add('hidden');
          return;
        }

        // Render accounts list
        accountsHelperContainer.innerHTML = `
          <div class="flex justify-between items-center border-b border-white/10 pb-1.5 mb-2">
            <span class="font-bold text-cyan-400">Tarayıcıda Kayıtlı Hesaplar</span>
            <span class="text-[10px] text-slate-500">Giriş yapmak için üzerine tıklayın</span>
          </div>
          <div class="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            \${emails.map(email => {
              const acc = accounts[email];
              return \`
                <div class="flex justify-between items-center bg-slate-900 hover:bg-slate-800 border border-white/5 hover:border-cyan-500/30 p-2 rounded-lg cursor-pointer transition-all" onclick="window.gameApp.autofillLogin('\${email}', '\${acc.password}')">
                  <div class="flex flex-col text-left">
                    <span class="font-semibold text-slate-200">\${acc.username || email}</span>
                    <span class="text-[10px] text-slate-500">\${email}</span>
                  </div>
                  <span class="font-mono bg-slate-950 px-2 py-0.5 rounded text-cyan-300 font-bold border border-white/5">\${acc.password}</span>
                </div>
              \`;
            }).join('')}
          </div>
        `;
        accountsHelperContainer.classList.remove('hidden');
      });
    }

    tabLogin.addEventListener('click', () => {
      isRegisterMode = false;
      authSubmitBtn.innerText = "Giriş Yap";
      tabLogin.className = "flex-1 py-2 text-sm font-semibold rounded-lg bg-cyan-500/20 text-cyan-400 transition-all";
      tabRegister.className = "flex-1 py-2 text-sm font-semibold rounded-lg text-slate-400 hover:text-slate-100 transition-all";
      
      // Animate username field close
      usernameContainer.classList.remove('auth-field-visible');
      usernameInput.required = false;
    });

    tabRegister.addEventListener('click', () => {
      isRegisterMode = true;
      authSubmitBtn.innerText = "Kayıt Ol";
      tabRegister.className = "flex-1 py-2 text-sm font-semibold rounded-lg bg-cyan-500/20 text-cyan-400 transition-all";
      tabLogin.className = "flex-1 py-2 text-sm font-semibold rounded-lg text-slate-400 hover:text-slate-100 transition-all";
      
      // Animate username field open
      usernameContainer.classList.add('auth-field-visible');
      usernameInput.required = true;
    });

    authForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.sounds.init();
      
      const email = document.getElementById('auth-email').value.trim().toLowerCase();
      const password = document.getElementById('auth-password').value;
      const accounts = JSON.parse(this.safeGetItem('kafatopu_accounts', '{}'));

      if (isRegisterMode) {
        // Handle Registration
        if (accounts[email]) {
          this.showToast("Bu e-posta zaten kayıtlı!", "error");
          return;
        }

        const username = usernameInput.value.trim() || email.split('@')[0];
        const defaultProfile = {
          name: username,
          team: 'GS',
          gold: 500,
          wins: 0,
          xp: 0,
          level: 1,
          stats: {
            speed: 1,
            shot: 1,
            jump: 1
          },
          cosmetics: {
            equippedHat: "",
            equippedBoot: "",
            equippedTrail: "",
            unlockedHats: ["none"],
            unlockedBoots: ["default"],
            unlockedTrails: ["default"]
          },
          dailyReward: {
            lastClaimed: 0,
            streak: 0
          }
        };

        // Save new account
        accounts[email] = {
          email: email,
          password: password,
          username: username,
          profile: defaultProfile
        };
        this.safeSetItem('kafatopu_accounts', JSON.stringify(accounts));
        
        // Log in this user session
        this.safeSetItem("kafatopu_active_email", email);
        this.progression.profile = defaultProfile;
        this.progression.saveProfile();
        
        this.updateProfileWidget();
        this.sounds.playWhistle('start');
        this.showToast("Kayıt başarılı! Stadyuma hoş geldiniz.", "success");
        this.showScreen('screen-menu');
      } else {
        // Handle Login
        const account = accounts[email];
        if (!account) {
          this.showToast("Kullanıcı bulunamadı! Lütfen kayıt olun.", "error");
          return;
        }

        if (account.password !== password) {
          this.showToast("Hatalı şifre girdiniz!", "error");
          return;
        }

        // Log in this user session
        this.safeSetItem("kafatopu_active_email", email);
        this.progression.profile = account.profile;
        this.progression.saveProfile();

        this.updateProfileWidget();
        this.sounds.playWhistle('start');
        this.showToast(`Tekrar hoş geldin, ${account.username}!`, "success");
        this.showScreen('screen-menu');
      }
    });

    // Google Sign-In - Opens account selector modal (GIS + localStorage fallback)
    document.getElementById('btn-google-auth').addEventListener('click', () => {
      this.sounds.init();
      this.openGoogleModal();
    });

    // Google Modal close
    const btnGoogleClose = document.getElementById('btn-google-close');
    if (btnGoogleClose) {
      btnGoogleClose.addEventListener('click', () => this.closeGoogleModal());
    }
    const modalGoogle = document.getElementById('modal-google');
    if (modalGoogle) {
      modalGoogle.addEventListener('click', (e) => {
        if (e.target === modalGoogle) this.closeGoogleModal();
      });
    }

    // "Başka bir hesap kullan" button -> trigger real Google sign-in
    const btnAddAccount = document.getElementById('btn-google-add-account');
    if (btnAddAccount) {
      btnAddAccount.addEventListener('click', () => {
        this.initiateGoogleSignIn();
      });
    }

    // Profile card widget click -> open profile modal
    const profileCardWidget = document.getElementById('profile-card-widget');
    if (profileCardWidget) {
      profileCardWidget.addEventListener('click', () => {
        this.openProfileModal();
      });
    }

    // Profile modal close
    const btnProfileClose = document.getElementById('btn-profile-close');
    if (btnProfileClose) {
      btnProfileClose.addEventListener('click', () => this.closeProfileModal());
    }
    const modalProfile = document.getElementById('modal-profile');
    if (modalProfile) {
      modalProfile.addEventListener('click', (e) => {
        if (e.target === modalProfile) this.closeProfileModal();
      });
    }

    // Misafir (Guest) sign-in
    document.getElementById('btn-guest-auth').addEventListener('click', () => {
      this.sounds.init();
      this.safeRemoveItem("kafatopu_active_email"); // temporary guest session
      
      const guestId = Math.floor(1000 + Math.random() * 9000);
      this.progression.setProfileMetadata(`Oyuncu_${guestId}`, 'GS');
      this.updateProfileWidget();
      this.sounds.playWhistle('start');
      this.showToast("Misafir oyuncu olarak giriş yapıldı.", "success");
      this.showScreen('screen-menu');
    });

    // Log Out
    document.getElementById('btn-logout').addEventListener('click', () => {
      this.safeRemoveItem("kafatopu_active_email");
      this.showToast("Oturum kapatıldı.", "info");
      this.showScreen('screen-auth');
    });

    // B. Menu Mode buttons
    document.getElementById('btn-mode-ai').addEventListener('click', () => {
      this.gameMode = 'ai';
      document.getElementById('difficulty-wrapper').classList.remove('hidden');
      this.showScreen('screen-char-select');
    });

    document.getElementById('btn-mode-local').addEventListener('click', () => {
      this.gameMode = 'local';
      document.getElementById('difficulty-wrapper').classList.add('hidden');
      this.showScreen('screen-char-select');
    });

    document.getElementById('btn-mode-online').addEventListener('click', () => {
      this.sounds.init();
      this.gameMode = 'online';
      
      if (!this.multiplayer.socket || !this.multiplayer.socket.connected) {
        this.multiplayer.connect(
          // Match found callback
          (matchInfo) => {
            clearInterval(this.matchmakingInterval);
            this.setupOnlineMatch(matchInfo);
          },
          // Opponent disconnected
          (reason) => {
            this.sounds.playWhistle('end');
            this.showToast(this.language === 'tr' ? "Rakip oyundan ayrıldı! Hükmen galip geldiniz." : "Opponent disconnected! You won by forfeit.", "info");
            this.awardMatchRewards(true);
            this.showScreen('screen-menu');
          },
          // Leaderboard received
          (list) => {
            this.renderLeaderboardTable(list);
          },
          // Custom Room Created
          (roomData) => {
            this.handleCustomRoomCreated(roomData.code);
          },
          // Custom Room Error
          (errorData) => {
            this.showToast(errorData.message, "error");
            document.getElementById('btn-custom-create').disabled = false;
            document.getElementById('btn-custom-join').disabled = false;
          }
        );
      }
      this.showScreen('screen-online-modes');
    });

    // Online Modes Screen Bindings
    document.getElementById('btn-online-random').addEventListener('click', () => {
      this.enterMatchmaking();
    });

    document.getElementById('btn-online-custom').addEventListener('click', () => {
      document.getElementById('custom-room-display-wrapper').classList.add('hidden');
      document.getElementById('custom-room-code').innerText = "-----";
      document.getElementById('btn-custom-create').disabled = false;
      document.getElementById('btn-custom-join').disabled = false;
      document.getElementById('input-custom-code').value = "";
      this.showScreen('screen-custom-room');
    });

    document.getElementById('btn-online-modes-back').addEventListener('click', () => {
      this.showScreen('screen-menu');
    });

    // Custom Friend Room screen bindings
    document.getElementById('btn-custom-create').addEventListener('click', () => {
      const p = this.progression.profile;
      this.multiplayer.createCustomRoom(p.name, this.selectedTeam, p.stats, this.selectedPlayerKey, p.cosmetics);
      document.getElementById('btn-custom-create').disabled = true;
    });

    document.getElementById('btn-custom-copy-code').addEventListener('click', () => {
      const code = document.getElementById('custom-room-code').innerText;
      if (code && code !== "-----") {
        navigator.clipboard.writeText(code).then(() => {
          this.showToast(this.language === 'tr' ? "Oda kodu panoya kopyalandı!" : "Room code copied to clipboard!", "success");
        }).catch(err => {
          console.error("Copy failed", err);
        });
      }
    });

    document.getElementById('btn-custom-join').addEventListener('click', () => {
      const codeInput = document.getElementById('input-custom-code');
      const code = (codeInput.value || '').trim().toUpperCase();
      if (code.length !== 5) {
        this.showToast(this.language === 'tr' ? "Lütfen 5 haneli geçerli bir kod girin!" : "Please enter a valid 5-character code!", "error");
        return;
      }
      const p = this.progression.profile;
      this.multiplayer.joinCustomRoom(code, p.name, this.selectedTeam, p.stats, this.selectedPlayerKey, p.cosmetics);
      document.getElementById('btn-custom-join').disabled = true;
    });

    document.getElementById('btn-custom-back').addEventListener('click', () => {
      const code = document.getElementById('custom-room-code').innerText;
      if (code && code !== "-----") {
        this.multiplayer.leaveCustomRoom(code);
      }
      this.showScreen('screen-online-modes');
    });

    // Friends list bindings
    document.getElementById('btn-menu-friends').addEventListener('click', () => {
      this.openFriendsModal();
    });

    document.getElementById('btn-friends-close').addEventListener('click', () => {
      this.closeFriendsModal();
    });

    document.getElementById('modal-friends').addEventListener('click', (e) => {
      if (e.target === document.getElementById('modal-friends')) {
        this.closeFriendsModal();
      }
    });

    document.getElementById('btn-friend-add').addEventListener('click', () => {
      this.handleAddFriend();
    });

    document.getElementById('input-friend-name').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.handleAddFriend();
      }
    });

    const friendTeamBtns = document.querySelectorAll('.friend-team-btn');
    friendTeamBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        friendTeamBtns.forEach(b => {
          b.className = "friend-team-btn w-7 h-7 rounded-lg text-slate-500 hover:text-slate-300 flex items-center justify-center text-xs font-bold transition-all";
        });
        const fTeam = btn.getAttribute('data-friend-team');
        this.selectedFriendTeam = fTeam;
        btn.className = `friend-team-btn w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black transition-all `;
        if (fTeam === 'GS') btn.classList.add('bg-red-600/30', 'text-red-500', 'border', 'border-red-500/40');
        if (fTeam === 'FB') btn.classList.add('bg-blue-600/30', 'text-blue-500', 'border', 'border-blue-500/40');
        if (fTeam === 'BJK') btn.classList.add('bg-slate-100/30', 'text-slate-100', 'border', 'border-slate-100/40');
        if (fTeam === 'TS') btn.classList.add('bg-sky-600/30', 'text-sky-500', 'border', 'border-sky-500/40');
      });
    });
    this.selectedFriendTeam = 'GS'; // Default

    document.getElementById('btn-menu-upgrades').addEventListener('click', () => {
      this.updateUpgradesWidget();
      this.showScreen('screen-upgrades');
    });

    document.getElementById('btn-menu-leaderboard').addEventListener('click', () => {
      this.showScreen('screen-leaderboard');
      // Fetch leaderboard
      if (this.multiplayer.socket) {
        this.multiplayer.fetchLeaderboard();
      } else {
        // Mock offline ranks if server is detached
        this.renderLeaderboardTable([
          { name: "Sergen Yalçın", wins: 87, gold: 12500, xp: 9500, team: "BJK" },
          { name: "Mauro Icardi", wins: 79, gold: 10400, xp: 8800, team: "GS" },
          { name: "Dusan Tadic", wins: 72, gold: 9800, xp: 8100, team: "FB" }
        ]);
      }
    });

    // Back Buttons
    document.getElementById('btn-char-select-back').addEventListener('click', () => this.showScreen('screen-menu'));
    document.getElementById('btn-upgrades-back').addEventListener('click', () => this.showScreen('screen-menu'));
    document.getElementById('btn-leaderboard-back').addEventListener('click', () => this.showScreen('screen-menu'));

    // Daily Rewards modal triggers
    document.getElementById('btn-menu-daily').addEventListener('click', () => {
      this.openDailyRewardsModal();
    });

    document.getElementById('btn-daily-close').addEventListener('click', () => {
      this.closeDailyRewardsModal();
    });

    document.getElementById('modal-daily').addEventListener('click', (e) => {
      if (e.target === document.getElementById('modal-daily')) {
        this.closeDailyRewardsModal();
      }
    });

    document.getElementById('btn-daily-claim').addEventListener('click', () => {
      this.claimDailyReward();
    });

    // Cosmetic Shop modal triggers
    document.getElementById('btn-menu-shop').addEventListener('click', () => {
      this.openShopModal();
    });

    document.getElementById('btn-shop-close').addEventListener('click', () => {
      this.closeShopModal();
    });

    document.getElementById('modal-shop').addEventListener('click', (e) => {
      if (e.target === document.getElementById('modal-shop')) {
        this.closeShopModal();
      }
    });

    document.getElementById('tab-shop-hats').addEventListener('click', () => {
      this.currentShopTab = 'hats';
      this.updateShopTabsUI();
      this.renderShop();
    });

    document.getElementById('tab-shop-boots').addEventListener('click', () => {
      this.currentShopTab = 'boots';
      this.updateShopTabsUI();
      this.renderShop();
    });

    document.getElementById('tab-shop-trails').addEventListener('click', () => {
      this.currentShopTab = 'trails';
      this.updateShopTabsUI();
      this.renderShop();
    });

    // Quick-Chat Buttons in Gameplay Screen
    for (let i = 1; i <= 6; i++) {
      const btn = document.getElementById(`btn-quick-chat-${i}`);
      if (btn) {
        btn.addEventListener('click', () => {
          this.triggerQuickChat(i);
        });
      }
    }

    // Stadium Lobby / In-game Chat messages typing bindings
    document.getElementById('btn-lobby-chat-send').addEventListener('click', () => {
      this.sendStadiumMessage();
    });

    document.getElementById('input-lobby-chat').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.sendStadiumMessage();
      }
    });

    // C. Team Selection wheel click events
    this.renderTeamButtons();

    // Difficulty buttons bindings
    const diffBtns = document.querySelectorAll('.diff-btn');
    diffBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        diffBtns.forEach(b => b.className = b.className.replace(/active-\w+/g, '').trim());
        this.difficulty = btn.getAttribute('data-diff');
        btn.classList.add(`active-${this.difficulty}`);
      });
    });

    // Match duration settings
    const timeBtns = document.querySelectorAll('.time-btn');
    timeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        timeBtns.forEach(b => b.classList.remove('active-time'));
        this.timerSettings = parseInt(btn.getAttribute('data-time'), 10);
        btn.classList.add('active-time');
      });
    });

    // START MATCH Button Click!
    document.getElementById('btn-char-select-next').addEventListener('click', () => {
      this.startMatchSetup();
    });

    // D. Upgrades Store buys
    document.getElementById('btn-upgrade-speed').addEventListener('click', () => this.handleStatPurchase('speed'));
    document.getElementById('btn-upgrade-shot').addEventListener('click', () => this.handleStatPurchase('shot'));
    document.getElementById('btn-upgrade-jump').addEventListener('click', () => this.handleStatPurchase('jump'));

    // E. Matchmaker cancellation
    document.getElementById('btn-cancel-matchmaking').addEventListener('click', () => {
      clearInterval(this.matchmakingInterval);
      this.multiplayer.leaveQueue();
      this.showScreen('screen-menu');
    });

    // F. Match Summary actions
    document.getElementById('btn-summary-home').addEventListener('click', () => {
      this.showScreen('screen-menu');
    });
    document.getElementById('btn-summary-rematch').addEventListener('click', () => {
      this.showScreen('screen-char-select');
    });

    // F2. In-Game Pause Buttons
    document.getElementById('btn-game-pause').addEventListener('click', () => {
      this.togglePause();
    });
    document.getElementById('btn-pause-resume').addEventListener('click', () => {
      this.togglePause();
    });
    document.getElementById('btn-pause-settings').addEventListener('click', () => {
      this.settingsReferrer = 'game';
      this.showScreen('screen-settings');
    });
    document.getElementById('btn-pause-restart').addEventListener('click', () => {
      this.isPaused = false;
      document.getElementById('pause-overlay').classList.add('hidden');
      this.startMatchSetup();
    });
    document.getElementById('btn-pause-exit').addEventListener('click', () => {
      this.isPaused = false;
      this.gameActive = false;
      clearInterval(this.clockInterval);
      document.getElementById('pause-overlay').classList.add('hidden');
      this.showScreen('screen-menu');
    });

    // F3. Settings Menu Buttons & Controls
    document.getElementById('btn-menu-settings').addEventListener('click', () => {
      this.settingsReferrer = 'menu';
      this.showScreen('screen-settings');
    });
    document.getElementById('btn-settings-back').addEventListener('click', () => {
      if (this.settingsReferrer === 'game') {
        this.showScreen('screen-game');
        document.getElementById('pause-overlay').classList.remove('hidden');
      } else {
        this.showScreen('screen-menu');
      }
    });

    const volumeSlider = document.getElementById('settings-volume');
    if (volumeSlider) {
      volumeSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        document.getElementById('settings-volume-value').innerText = `${val}%`;
        this.sounds.setVolume(val / 100);
        this.saveSettings();
      });
    }

    document.getElementById('btn-settings-gfx-high').addEventListener('click', () => {
      this.lowPerformanceMode = false;
      this.renderer.lowPerformanceMode = false;
      this.updateGfxButtons();
      this.saveSettings();
      this.showToast(this.language === 'tr' ? "Grafik kalitesi Yüksek olarak ayarlandı." : "Graphics quality set to High.", "success");
    });
    document.getElementById('btn-settings-gfx-low').addEventListener('click', () => {
      this.lowPerformanceMode = true;
      this.renderer.lowPerformanceMode = true;
      this.updateGfxButtons();
      this.saveSettings();
      this.showToast(this.language === 'tr' ? "Grafik kalitesi Düşük (Performans modu) olarak ayarlandı." : "Graphics quality set to Low (Performance mode).", "success");
    });

    document.getElementById('btn-settings-lang-tr').addEventListener('click', () => {
      this.language = 'tr';
      this.updateLanguageButtons();
      this.applyLanguage();
      this.saveSettings();
      this.showToast("Dil Türkçe olarak seçildi.", "success");
    });
    document.getElementById('btn-settings-lang-en').addEventListener('click', () => {
      this.language = 'en';
      this.updateLanguageButtons();
      this.applyLanguage();
      this.saveSettings();
      this.showToast("Language set to English.", "success");
    });

    document.getElementById('btn-settings-ctrl-auto').addEventListener('click', () => {
      this.virtualControls = 'auto';
      this.updateVirtualControlsButtons();
      this.checkVirtualControlsVisibility();
      this.saveSettings();
    });
    document.getElementById('btn-settings-ctrl-on').addEventListener('click', () => {
      this.virtualControls = 'on';
      this.updateVirtualControlsButtons();
      this.checkVirtualControlsVisibility();
      this.saveSettings();
    });
    document.getElementById('btn-settings-ctrl-off').addEventListener('click', () => {
      this.virtualControls = 'off';
      this.updateVirtualControlsButtons();
      this.checkVirtualControlsVisibility();
      this.saveSettings();
    });

    // F4. Virtual Touch Controls for mobile/hybrid touch-points
    const bindTouchKey = (elementId, keyString) => {
      const el = document.getElementById(elementId);
      if (!el) return;

      const onPress = (e) => {
        e.preventDefault();
        this.keys[keyString] = true;
        
        // Online client-side kick listener
        if (elementId === 'touch-kick' && this.gameMode === 'online' && !this.multiplayer.isHost && this.gameActive) {
          this.multiplayer.sendClientInput(this.keys, this.p2, true);
        }
      };

      const onRelease = (e) => {
        e.preventDefault();
        this.keys[keyString] = false;
      };

      el.addEventListener('touchstart', onPress, { passive: false });
      el.addEventListener('touchend', onRelease, { passive: false });
      el.addEventListener('touchcancel', onRelease, { passive: false });

      // Fallback for click testing on PC browser emulation
      el.addEventListener('mousedown', (e) => {
        this.keys[keyString] = true;
        if (elementId === 'touch-kick' && this.gameMode === 'online' && !this.multiplayer.isHost && this.gameActive) {
          this.multiplayer.sendClientInput(this.keys, this.p2, true);
        }
      });
      el.addEventListener('mouseup', () => this.keys[keyString] = false);
      el.addEventListener('mouseleave', () => this.keys[keyString] = false);
    };

    bindTouchKey('touch-left', 'a');
    bindTouchKey('touch-right', 'd');
    bindTouchKey('touch-jump', 'w');
    bindTouchKey('touch-dash', 'Shift');
    bindTouchKey('touch-kick', 'f');

    // H. Click listener for keyboard rebinding buttons
    const rebindBtns = document.querySelectorAll('.rebind-btn');
    rebindBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        // Clear any other active rebinding pulse style
        rebindBtns.forEach(b => {
          b.classList.remove('rebind-active-pulse');
          const p = b.id.includes('p1') ? 'p1' : 'p2';
          const act = b.id.split('-').pop();
          b.innerText = this.formatKeyLabel(this.keyBinds[p][act]);
        });

        const player = btn.id.includes('p1') ? 'p1' : 'p2';
        const action = btn.id.split('-').pop();
        
        this.rebinding = { player, action, buttonId: btn.id };
        btn.innerText = this.language === 'tr' ? "Tuşa Basın..." : "Press Key...";
        btn.classList.add('rebind-active-pulse');
      });
    });

    // G. Keyboard Listener Hooks
    window.addEventListener('keydown', (e) => {
      // 1. Intercept for interactive controls rebinding
      if (this.rebinding) {
        e.preventDefault();
        e.stopPropagation();
        
        const { player, action } = this.rebinding;
        if (e.key !== 'Escape') {
          this.keyBinds[player][action] = e.key;
          this.showToast(
            this.language === 'tr' 
              ? `${this.formatKeyLabel(e.key)} tuşu başarıyla atandı!` 
              : `Successfully bound to ${this.formatKeyLabel(e.key)}!`, 
            "success"
          );
        } else {
          this.showToast(
            this.language === 'tr' ? "Tuş atama iptal edildi." : "Key binding cancelled.",
            "info"
          );
        }
        
        this.rebinding = null;
        this.updateRebindButtonsDisplay();
        this.saveSettings();
        return;
      }

      this.keys[e.key] = true;

      // 2. Intercept quick chat keys 1-6 during active match (if not typing in a text field)
      if (['1', '2', '3', '4', '5', '6'].indexOf(e.key) > -1 && this.gameActive) {
        const activeNode = document.activeElement;
        if (activeNode && (activeNode.tagName === 'INPUT' || activeNode.tagName === 'TEXTAREA')) {
          // Allow normal typing inside input boxes
        } else {
          e.preventDefault();
          this.triggerQuickChat(parseInt(e.key));
        }
      }
      
      // Escape key triggers pause toggle
      if (e.key === 'Escape') {
        this.togglePause();
      }
      
      // Prevent browser default arrow key scrollings
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(e.key) > -1) {
        e.preventDefault();
      }

      // Online client-side kick listener
      if (this.gameMode === 'online' && !this.multiplayer.isHost && this.gameActive) {
        const kickKey = this.keyBinds.p2.kick.toLowerCase();
        const isKickKey = e.key.toLowerCase() === kickKey || (kickKey === 'p' && e.key === '0');
        if (isKickKey) {
          const clientInputs = {
            ArrowLeft: this.checkKeyActive(this.keyBinds.p2.left),
            ArrowRight: this.checkKeyActive(this.keyBinds.p2.right),
            ArrowUp: this.checkKeyActive(this.keyBinds.p2.jump),
            Enter: this.checkKeyActive(this.keyBinds.p2.dash)
          };
          this.multiplayer.sendClientInput(clientInputs, this.p2, true);
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key] = false;
    });
  }

  // Loop that animates dynamic stadium graphics on background
  initAmbientLoop() {
    const tick = () => {
      if (this.screens.auth.classList.contains('hidden') && 
          this.screens.menu.classList.contains('hidden') && 
          this.screens.charSelect.classList.contains('hidden')) {
        // Skip drawing when game arena is full screen to conserve GPU
      } else {
        this.renderer.drawAmbientBackground(this.ambientCanvas, this.ambientCtx);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  renderTeamButtons() {
    const container = document.getElementById('teams-list-inner');
    if (!container) return;
    container.innerHTML = "";

    Object.keys(FOOTBALLERS).forEach((teamKey) => {
      const metadata = TEAMS_METADATA[teamKey];
      if (!metadata) return;

      const btn = document.createElement('button');
      btn.setAttribute('data-team', teamKey);
      btn.className = "team-select-btn w-full p-3 rounded-xl flex items-center justify-between font-bold text-sm transition-all";
      
      const isSelected = this.selectedTeam === teamKey;
      
      if (isSelected) {
        btn.style.backgroundColor = `${metadata.primaryColor}20`;
        btn.style.color = metadata.secondaryColor;
        btn.style.borderColor = `${metadata.primaryColor}80`;
        btn.style.boxShadow = `0 0 15px ${metadata.primaryColor}66`;
        btn.className += " border-2 font-black";
      } else {
        btn.className += " bg-slate-950 hover:bg-slate-900 border border-white/5 text-slate-400";
        btn.style.backgroundColor = "";
        btn.style.color = "";
        btn.style.borderColor = "";
        btn.style.boxShadow = "";
      }

      btn.innerHTML = `
        <div class="flex items-center gap-3">
          <div class="w-3.5 h-3.5 rounded-full border" style="background-color: ${metadata.primaryColor}; border-color: ${metadata.secondaryColor}"></div>
          <span>${metadata.name}</span>
        </div>
        <span class="text-xs font-extrabold uppercase" style="color: ${isSelected ? metadata.secondaryColor : 'rgb(100, 116, 139)'}">${metadata.shortName}</span>
      `;

      btn.addEventListener('click', () => {
        this.selectedTeam = teamKey;
        
        // Save selected team in profile
        this.progression.profile.team = this.selectedTeam;
        this.progression.saveProfile();
        this.updateProfileWidget();

        // Update previews and selector wheels
        this.renderTeamButtons();
        this.renderCharacterPreview();
      });

      container.appendChild(btn);
    });
  }

  renderPlayerButtons() {
    const container = document.getElementById('player-buttons-container');
    if (!container) return;

    container.innerHTML = "";

    const list = FOOTBALLERS[this.selectedTeam] || [];
    list.forEach((f) => {
      const btn = document.createElement('button');
      btn.className = `player-select-btn w-full p-2.5 rounded-xl border text-left font-bold text-xs transition-all flex items-center justify-between ${
        this.selectedPlayerKey === f.id
          ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40 shadow-neon-cyan'
          : 'bg-slate-950 border-white/5 text-slate-300 hover:bg-slate-900'
      }`;
      btn.innerHTML = `
        <div class="flex items-center gap-2">
          <span class="w-5 h-5 rounded-full flex items-center justify-center font-digital font-black text-[10px]" style="background-color: ${f.jerseyColor}; color: ${f.stripeColor || '#ffffff'}">
            ${f.number}
          </span>
          <div class="text-left">
            <div class="font-bold text-slate-100">${f.name}</div>
            <div class="text-[9px] text-slate-500 font-bold uppercase tracking-wider">${f.role}</div>
          </div>
        </div>
        <span class="text-[9px] font-black uppercase text-slate-500">NO.${f.number}</span>
      `;

      btn.addEventListener('click', () => {
        this.selectedPlayerKey = f.id;
        
        // Update button visual styles
        document.querySelectorAll('.player-select-btn').forEach(b => {
          b.className = "player-select-btn w-full p-2.5 rounded-xl border text-left font-bold text-xs transition-all flex items-center justify-between bg-slate-950 border-white/5 text-slate-300 hover:bg-slate-900";
        });
        btn.className = "player-select-btn w-full p-2.5 rounded-xl border text-left font-bold text-xs transition-all flex items-center justify-between bg-cyan-500/20 text-cyan-400 border-cyan-500/40 shadow-neon-cyan";

        this.renderCharacterPreview();
      });

      container.appendChild(btn);
    });
  }

  // Draw 2D Character Caricature preview in selection screen
  renderCharacterPreview() {
    const ctx = this.charPreviewCtx;
    ctx.clearRect(0, 0, 200, 200);

    // Ensure selected player belongs to active team
    const playersInTeam = FOOTBALLERS[this.selectedTeam] || [];
    if (!playersInTeam.find(f => f.id === this.selectedPlayerKey)) {
      this.selectedPlayerKey = playersInTeam[0] ? playersInTeam[0].id : '';
    }

    // Populate buttons
    this.renderTeamButtons();
    this.renderPlayerButtons();

    // Get selected player details
    const activePlayer = playersInTeam.find(f => f.id === this.selectedPlayerKey) || playersInTeam[0];

    // Mock dummy entity to feed renderer
    const dummyPlayer = {
      x: 100,
      y: 110,
      radius: 36,
      team: this.selectedTeam,
      dir: 1, // face right
      isKicking: false,
      vy: 0,
      scale: 1.5 * (activePlayer.tallScale || 1.0), // draw large and scaled
      skinColor: activePlayer.skinColor,
      hairColor: activePlayer.hairColor,
      hairType: activePlayer.hairType,
      jerseyColor: activePlayer.jerseyColor,
      stripeColor: activePlayer.stripeColor,
      bootColor: activePlayer.bootColor,
      number: activePlayer.number,
      hasMask: activePlayer.hasMask,
      equippedHat: this.progression.profile.cosmetics?.equippedHat || "",
      equippedBoot: this.progression.profile.cosmetics?.equippedBoot || "",
      equippedTrail: this.progression.profile.cosmetics?.equippedTrail || ""
    };

    // Update descriptive labels
    const title = document.getElementById('preview-player-title');
    const role = document.getElementById('preview-player-role');
    if (title) title.innerText = activePlayer.name;
    if (role) role.innerText = activePlayer.role;

    // Render stats
    this.updateStatsDisplay();

    // Render graphics on canvas preview
    this.renderer.drawPlayer(ctx, dummyPlayer, true);
  }

  // Update Profile elements on sidebar
  updateProfileWidget() {
    this.checkDailyRewardBadge();
    const prof = this.progression.profile;
    document.getElementById('profile-name').innerText = prof.name;
    document.getElementById('profile-gold').innerText = prof.gold;
    document.getElementById('profile-wins').innerText = prof.wins;
    document.getElementById('profile-level-badge').innerText = `LV.${prof.level}`;
    document.getElementById('profile-xp-text').innerText = `${prof.xp} / ${prof.level * 100}`;
    
    // XP progress bar width
    const pct = (prof.xp / (prof.level * 100)) * 100;
    document.getElementById('profile-xp-bar').style.width = `${pct}%`;

    // Profile team badge colors
    const teamBadge = document.getElementById('profile-team-badge');
    if (teamBadge) {
      const metadata = TEAMS_METADATA[prof.team];
      if (metadata) {
        teamBadge.innerHTML = `<i class="fa-solid fa-shield-halved"></i> ${metadata.name.toUpperCase()}`;
        teamBadge.className = "inline-flex items-center gap-1.5 mt-1 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border";
        teamBadge.style.backgroundColor = `${metadata.primaryColor}15`;
        teamBadge.style.borderColor = `${metadata.primaryColor}40`;
        teamBadge.style.color = metadata.secondaryColor;
      } else {
        teamBadge.innerText = prof.team;
        teamBadge.className = "inline-flex items-center gap-1.5 mt-1 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border bg-white/10 border-white/20 text-white";
        teamBadge.style.backgroundColor = "";
        teamBadge.style.borderColor = "";
        teamBadge.style.color = "";
      }
    }
  }

  // Read skill levels and update select screen bars
  updateStatsDisplay() {
    const speedLvl = this.progression.profile.stats.speed;
    const shotLvl = this.progression.profile.stats.shot;
    const jumpLvl = this.progression.profile.stats.jump;

    const activePlayer = (FOOTBALLERS[this.selectedTeam] || []).find(f => f.id === this.selectedPlayerKey) || FOOTBALLERS[this.selectedTeam][0];
    const bonuses = activePlayer ? activePlayer.bonuses : { speed: 0, shot: 0, jump: 0 };

    let baseSpeed = 50 + speedLvl * 4 + (bonuses.speed || 0);
    let baseShot = 50 + shotLvl * 4 + (bonuses.shot || 0);
    let baseJump = 50 + jumpLvl * 4 + (bonuses.jump || 0);

    document.getElementById('stat-speed-val').innerText = `${baseSpeed} / 100`;
    document.getElementById('stat-speed-bar').style.width = `${baseSpeed}%`;
    document.getElementById('stat-shot-val').innerText = `${baseShot} / 100`;
    document.getElementById('stat-shot-bar').style.width = `${baseShot}%`;
    document.getElementById('stat-jump-val').innerText = `${baseJump} / 100`;
    document.getElementById('stat-jump-bar').style.width = `${baseJump}%`;
  }

  // Update shop panels with prices
  updateUpgradesWidget() {
    const prof = this.progression.profile;
    document.getElementById('upgrade-gold-balance').innerText = prof.gold;

    const stats = ['speed', 'shot', 'jump'];
    stats.forEach(stat => {
      const lvl = prof.stats[stat];
      document.getElementById(`upgrade-level-${stat}`).innerText = `LV.${lvl}`;
      
      const pct = lvl * 10;
      document.getElementById(`upgrade-bar-${stat}`).style.width = `${pct}%`;

      const cost = this.progression.getUpgradeCost(lvl);
      const priceText = document.getElementById(`price-${stat}`);
      const btn = document.getElementById(`btn-upgrade-${stat}`);

      if (lvl >= 10) {
        priceText.innerText = "MAX";
        btn.disabled = true;
        btn.className = "bg-slate-800 text-slate-500 font-bold px-4 py-2.5 rounded-xl text-xs uppercase shrink-0 pointer-events-none";
      } else {
        priceText.innerText = cost;
        btn.disabled = false;
        btn.className = "bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all shadow-neon-gold shrink-0";
      }
    });
  }

  // Handle stat purchases in shop
  handleStatPurchase(statName) {
    const res = this.progression.upgradeStat(statName);
    if (res.success) {
      this.sounds.playPowerup();
      this.updateUpgradesWidget();
      this.updateProfileWidget();
      
      const TurkishNames = { speed: 'Hız', shot: 'Şut Gücü', jump: 'Zıplama' };
      const displayStat = TurkishNames[statName] || statName;
      this.showToast(`${displayStat} başarıyla yükseltildi! Yeni Seviye: LV.${res.newLevel}`, "success");
    } else {
      this.showToast(`Geliştirme başarısız: ${res.reason}`, "error");
    }
  }

  // Render high scores fetched from Socket.io server
  renderLeaderboardTable(list) {
    const container = document.getElementById('leaderboard-rows-container');
    container.innerHTML = "";

    if (list.length === 0) {
      container.innerHTML = `<div class="text-center py-12 text-slate-500 uppercase tracking-wider text-xs">Kayıt Bulunmamaktadır.</div>`;
      return;
    }

    list.forEach((p, idx) => {
      const isTop3 = idx < 3;
      const rankBadge = isTop3 
        ? `<i class="fa-solid fa-medal ${idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-slate-300' : 'text-amber-600'} fa-lg"></i>` 
        : `<span class="text-slate-500 font-digital">${idx + 1}</span>`;

      const row = document.createElement('div');
      row.className = "grid grid-cols-12 gap-2 p-4 items-center text-center hover:bg-white/5 transition-colors";
      row.innerHTML = `
        <div class="col-span-2 text-left pl-2">${rankBadge}</div>
        <div class="col-span-4 text-left font-bold truncate text-slate-100">${p.name}</div>
        <div class="col-span-2"><span class="text-[10px] bg-white/10 px-2 py-0.5 rounded font-black text-slate-300">${p.team}</span></div>
        <div class="col-span-2 text-amber-500 font-digital font-black">${p.wins}</div>
        <div class="col-span-2 text-right text-cyan-400 font-digital font-black pr-2">${p.xp} XP</div>
      `;
      container.appendChild(row);
    });
  }

  // Online Matchmaking searching screen activation
  enterMatchmaking() {
    this.showScreen('screen-matchmaking');
    this.matchmakingElapsed = 0;
    document.getElementById('matchmaker-timer').innerText = "00:00";
    
    // Start elapsed counter clock
    this.matchmakingInterval = setInterval(() => {
      this.matchmakingElapsed++;
      const mins = String(Math.floor(this.matchmakingElapsed / 60)).padStart(2, '0');
      const secs = String(this.matchmakingElapsed % 60).padStart(2, '0');
      document.getElementById('matchmaker-timer').innerText = `${mins}:${secs}`;
    }, 1000);

    // Socket register matching
    const p = this.progression.profile;
    this.multiplayer.joinQueue(p.name, p.team, p.stats, this.selectedPlayerKey, p.cosmetics);
  }

  // Transition from Lobby to Online Match arena
  setupOnlineMatch(matchInfo) {
    this.gameMode = 'online';
    this.gameTimer = 90; // Fixed duration for online matches

    // Reset scores & HUD markers
    this.scores.p1 = 0;
    this.scores.p2 = 0;
    this.updateScoresHUD();
    document.getElementById('game-clock').innerText = this.gameTimer;

    // Retrieve active footballer configurations from database
    const activePlayer1 = (FOOTBALLERS[matchInfo.p1.team] || []).find(f => f.id === matchInfo.p1.playerKey) || (FOOTBALLERS[matchInfo.p1.team] ? FOOTBALLERS[matchInfo.p1.team][0] : null);
    const activePlayer2 = (FOOTBALLERS[matchInfo.p2.team] || []).find(f => f.id === matchInfo.p2.playerKey) || (FOOTBALLERS[matchInfo.p2.team] ? FOOTBALLERS[matchInfo.p2.team][0] : null);

    // Configure HUD players names using footballer names
    document.getElementById('hud-p1-name').innerText = activePlayer1 ? activePlayer1.name : matchInfo.p1.name;
    document.getElementById('hud-p1-team').innerText = matchInfo.p1.team;
    document.getElementById('hud-p2-name').innerText = activePlayer2 ? activePlayer2.name : matchInfo.p2.name;
    document.getElementById('hud-p2-team').innerText = matchInfo.p2.team;

    // Inject entities configurations with player visuals
    this.p1 = {
      team: matchInfo.p1.team,
      playerKey: matchInfo.p1.playerKey,
      skinColor: activePlayer1?.skinColor,
      hairColor: activePlayer1?.hairColor,
      hairType: activePlayer1?.hairType,
      jerseyColor: activePlayer1?.jerseyColor,
      stripeColor: activePlayer1?.stripeColor,
      bootColor: activePlayer1?.bootColor,
      number: activePlayer1?.number,
      hasMask: activePlayer1?.hasMask || false,
      tallScale: activePlayer1?.tallScale || 1.0,
      equippedHat: matchInfo.p1.cosmetics?.equippedHat || "",
      equippedBoot: matchInfo.p1.cosmetics?.equippedBoot || "",
      equippedTrail: matchInfo.p1.cosmetics?.equippedTrail || ""
    };

    this.p2 = {
      team: matchInfo.p2.team,
      playerKey: matchInfo.p2.playerKey,
      skinColor: activePlayer2?.skinColor,
      hairColor: activePlayer2?.hairColor,
      hairType: activePlayer2?.hairType,
      jerseyColor: activePlayer2?.jerseyColor,
      stripeColor: activePlayer2?.stripeColor,
      bootColor: activePlayer2?.bootColor,
      number: activePlayer2?.number,
      hasMask: activePlayer2?.hasMask || false,
      tallScale: activePlayer2?.tallScale || 1.0,
      equippedHat: matchInfo.p2.cosmetics?.equippedHat || "",
      equippedBoot: matchInfo.p2.cosmetics?.equippedBoot || "",
      equippedTrail: matchInfo.p2.cosmetics?.equippedTrail || ""
    };

    this.ball = {};
    
    this.physics.initEntities(this.p1, this.p2, this.ball);

    // Apply upgrade modifiers and footballer stat bonuses
    const speedMult1 = 1.0 + (matchInfo.p1.stats.speed - 1) * 0.05 + (activePlayer1?.bonuses.speed || 0) * 0.008;
    const shotMult1 = 1.0 + (matchInfo.p1.stats.shot - 1) * 0.05 + (activePlayer1?.bonuses.shot || 0) * 0.008;
    const jumpMult1 = 1.0 + (matchInfo.p1.stats.jump - 1) * 0.05 + (activePlayer1?.bonuses.jump || 0) * 0.008;

    const speedMult2 = 1.0 + (matchInfo.p2.stats.speed - 1) * 0.05 + (activePlayer2?.bonuses.speed || 0) * 0.008;
    const shotMult2 = 1.0 + (matchInfo.p2.stats.shot - 1) * 0.05 + (activePlayer2?.bonuses.shot || 0) * 0.008;
    const jumpMult2 = 1.0 + (matchInfo.p2.stats.jump - 1) * 0.05 + (activePlayer2?.bonuses.jump || 0) * 0.008;

    this.p1.statsMultiplier = { speed: speedMult1, shot: shotMult1, jump: jumpMult1 };
    this.p2.statsMultiplier = { speed: speedMult2, shot: shotMult2, jump: jumpMult2 };

    // Dynamic HUD icons previews
    this.renderHUDAvatars();

    this.showScreen('screen-game');
    this.startGameLoop();
  }

  // Pre-match configuration & local setup
  startMatchSetup() {
    this.gameTimer = this.timerSettings;

    // Get selected player details
    const activePlayer1 = (FOOTBALLERS[this.selectedTeam] || []).find(f => f.id === this.selectedPlayerKey) || FOOTBALLERS[this.selectedTeam][0];

    // Set Names on HUD
    document.getElementById('hud-p1-name').innerText = activePlayer1.name;
    document.getElementById('hud-p1-team').innerText = this.selectedTeam;

    let activePlayer2 = null;
    if (this.gameMode === 'ai') {
      // AI chooses a rival team
      const rivalTeams = Object.keys(FOOTBALLERS).filter(t => t !== this.selectedTeam);
      const randomRival = rivalTeams[Math.floor(Math.random() * rivalTeams.length)];
      document.getElementById('hud-p2-team').innerText = randomRival;
      
      const p2Players = FOOTBALLERS[randomRival] || [];
      activePlayer2 = p2Players[Math.floor(Math.random() * p2Players.length)] || p2Players[0];
      document.getElementById('hud-p2-name').innerText = activePlayer2.name;

      this.p2 = {
        team: randomRival,
        playerKey: activePlayer2.id,
        skinColor: activePlayer2.skinColor,
        hairColor: activePlayer2.hairColor,
        hairType: activePlayer2.hairType,
        jerseyColor: activePlayer2.jerseyColor,
        stripeColor: activePlayer2.stripeColor,
        bootColor: activePlayer2.bootColor,
        number: activePlayer2.number,
        hasMask: activePlayer2.hasMask || false,
        tallScale: activePlayer2.tallScale || 1.0
      };
    } else {
      // Local PvP
      const rivalTeams = Object.keys(FOOTBALLERS).filter(t => t !== this.selectedTeam);
      const rival = rivalTeams[Math.floor(Math.random() * rivalTeams.length)];
      document.getElementById('hud-p2-team').innerText = rival;
      
      const p2Players = FOOTBALLERS[rival] || [];
      activePlayer2 = p2Players[Math.floor(Math.random() * p2Players.length)] || p2Players[0];
      document.getElementById('hud-p2-name').innerText = activePlayer2.name;

      this.p2 = {
        team: rival,
        playerKey: activePlayer2.id,
        skinColor: activePlayer2.skinColor,
        hairColor: activePlayer2.hairColor,
        hairType: activePlayer2.hairType,
        jerseyColor: activePlayer2.jerseyColor,
        stripeColor: activePlayer2.stripeColor,
        bootColor: activePlayer2.bootColor,
        number: activePlayer2.number,
        hasMask: activePlayer2.hasMask || false,
        tallScale: activePlayer2.tallScale || 1.0
      };
    }

    // Set scores
    this.scores.p1 = 0;
    this.scores.p2 = 0;
    this.updateScoresHUD();
    document.getElementById('game-clock').innerText = this.gameTimer;

    // Configure main player profiles multipliers with footballer bonuses
    this.p1 = {
      team: this.selectedTeam,
      playerKey: this.selectedPlayerKey,
      skinColor: activePlayer1.skinColor,
      hairColor: activePlayer1.hairColor,
      hairType: activePlayer1.hairType,
      jerseyColor: activePlayer1.jerseyColor,
      stripeColor: activePlayer1.stripeColor,
      bootColor: activePlayer1.bootColor,
      number: activePlayer1.number,
      hasMask: activePlayer1.hasMask || false,
      tallScale: activePlayer1.tallScale || 1.0,
      equippedHat: this.progression.profile.cosmetics?.equippedHat || "",
      equippedBoot: this.progression.profile.cosmetics?.equippedBoot || "",
      equippedTrail: this.progression.profile.cosmetics?.equippedTrail || "",
      statsMultiplier: {
        speed: this.progression.getStatMultiplier('speed') + (activePlayer1.bonuses.speed || 0) * 0.008,
        shot: this.progression.getStatMultiplier('shot') + (activePlayer1.bonuses.shot || 0) * 0.008,
        jump: this.progression.getStatMultiplier('jump') + (activePlayer1.bonuses.jump || 0) * 0.008
      }
    };

    if (this.gameMode === 'ai') {
      // AI stats scale on difficulty
      const mult = this.difficulty === 'easy' ? 0.9 : this.difficulty === 'normal' ? 1.05 : 1.35;
      this.p2.statsMultiplier = {
        speed: mult + (activePlayer2.bonuses.speed || 0) * 0.008,
        shot: mult + (activePlayer2.bonuses.shot || 0) * 0.008,
        jump: mult + (activePlayer2.bonuses.jump || 0) * 0.008
      };
    } else {
      // Local second player gets copy of player 2 footballer bonuses
      this.p2.statsMultiplier = {
        speed: this.progression.getStatMultiplier('speed') + (activePlayer2.bonuses.speed || 0) * 0.008,
        shot: this.progression.getStatMultiplier('shot') + (activePlayer2.bonuses.shot || 0) * 0.008,
        jump: this.progression.getStatMultiplier('jump') + (activePlayer2.bonuses.jump || 0) * 0.008
      };
    }

    this.physics.initEntities(this.p1, this.p2, this.ball);
    this.renderHUDAvatars();

    this.showScreen('screen-game');
    this.startGameLoop();
  }

  // Draw miniature heads on Scoreboard HUD
  renderHUDAvatars() {
    const c1 = document.getElementById('canvas-hud-p1');
    const c2 = document.getElementById('canvas-hud-p2');
    
    const renderMini = (canvas, playerObj, isP1) => {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, 48, 48);
      const dummy = {
        x: 24,
        y: 28,
        radius: 16,
        team: playerObj.team,
        dir: isP1 ? 1 : -1,
        vy: 0,
        scale: 0.8 * (playerObj.tallScale || 1.0),
        skinColor: playerObj.skinColor,
        hairColor: playerObj.hairColor,
        hairType: playerObj.hairType,
        jerseyColor: playerObj.jerseyColor,
        stripeColor: playerObj.stripeColor,
        bootColor: playerObj.bootColor,
        number: playerObj.number,
        hasMask: playerObj.hasMask
      };
      this.renderer.drawPlayer(ctx, dummy, isP1);
    };

    renderMini(c1, this.p1, true);
    renderMini(c2, this.p2, false);
  }

  // Start 60fps physics & rendering loop
  startGameLoop() {
    this.currentMatchId++;
    const localMatchId = this.currentMatchId;
    this.gameActive = true;
    this.powerups = [];
    this.isGoalCooldown = false;
    this.sounds.playWhistle('start');

    // Controls guide auto-fades out after 3 seconds
    const helpOverlay = document.getElementById('controls-help-overlay');
    helpOverlay.style.opacity = '100';
    setTimeout(() => {
      helpOverlay.style.opacity = '0';
    }, 4000);

    // Reset statistics
    this.matchStats = {
      shotsP1: 0, shotsP2: 0, sotP1: 0, sotP2: 0,
      possessionP1: 0, possessionP2: 0,
      p1BallTouches: 0, p2BallTouches: 0,
      powersP1: 0, powersP2: 0
    };

    // Chronometer countdown
    clearInterval(this.clockInterval);
    this.clockInterval = setInterval(() => {
      if (this.gameActive && !this.isGoalCooldown && !this.isPaused) {
        if (this.gameMode === 'online') {
          // If online mode, the Host authoritatively decrements timer and broadcasts
          if (this.multiplayer.isHost) {
            this.gameTimer--;
            if (this.gameTimer <= 0) this.endMatch();
          }
        } else {
          this.gameTimer--;
          if (this.gameTimer <= 0) this.endMatch();
        }

        // Update clock HUD
        const clockEl = document.getElementById('game-clock');
        clockEl.innerText = this.gameTimer;
        
        // Critical visual warning under 10 seconds
        if (this.gameTimer <= 10) {
          clockEl.classList.add('timer-warning');
        } else {
          clockEl.classList.remove('timer-warning');
        }

        // Random powerup spawn (15% chance every second)
        if (Math.random() < 0.15 && this.powerups.length < 2) {
          if (this.gameMode !== 'online' || this.multiplayer.isHost) {
            this.physics.spawnPowerup(this.powerups);
          }
        }
      }
    }, 1000);

    // Gather keyboard frames
    const loop = () => {
      if (localMatchId !== this.currentMatchId) return; // instantly terminate obsolete animation loops!
      if (!this.gameActive) return;

      if (this.isPaused) {
        requestAnimationFrame(loop);
        return;
      }

      // 1. Gather movement inputs based on player mode
      if (this.gameMode === 'ai') {
        // P1 Local, P2 Smart AI
        this.physics.handlePlayerInput(this.p1, this.keys, true, this.keyBinds.p1);
        
        const aiKeys = this.ai.decideInputs(this.p2, this.p1, this.ball, this.difficulty);
        this.physics.handlePlayerInput(this.p2, aiKeys, false);
      } 
      else if (this.gameMode === 'local') {
        // Same Keyboard Split-Screen
        this.physics.handlePlayerInput(this.p1, this.keys, true, this.keyBinds.p1);
        this.physics.handlePlayerInput(this.p2, this.keys, false, this.keyBinds.p2);
      } 
      else if (this.gameMode === 'online') {
        // Network Sync loop
        if (this.multiplayer.isHost) {
          // Host controls Player 1, Player 2 is fed from net socket keys
          this.physics.handlePlayerInput(this.p1, this.keys, true, this.keyBinds.p1);
          this.physics.handlePlayerInput(this.p2, this.p2Keys, false);
        } else {
          // Client controls Player 2, sends to Host mapped to standard inputs
          const clientInputs = {
            ArrowLeft: this.checkKeyActive(this.keyBinds.p2.left),
            ArrowRight: this.checkKeyActive(this.keyBinds.p2.right),
            ArrowUp: this.checkKeyActive(this.keyBinds.p2.jump),
            Enter: this.checkKeyActive(this.keyBinds.p2.dash)
          };
          this.multiplayer.sendClientInput(clientInputs, this.p2, false);
        }
      }

      // 2. Perform physical coordinates step
      if (this.gameMode !== 'online' || this.multiplayer.isHost) {
        // Simulate physical limits locally (unless Client)
        if (!this.isGoalCooldown) {
          this.physics.update(
            this.p1, this.p2, this.ball, this.powerups,
            // Goal scored event
            (scorer) => this.handleGoalScored(scorer),
            // Physics sound triggers
            (sType, force) => {
              if (sType === 'kick') this.sounds.playKick(force);
              if (sType === 'post') this.sounds.playPostHit();
              if (sType === 'powerup') this.sounds.playPowerup();
            }
          );

          // Track match stats possession & shots
          this.calculateLiveStats();
        }
        
        // Host broadcasts coordinates to Client at 60Hz
        if (this.gameMode === 'online' && this.multiplayer.isHost) {
          this.multiplayer.broadcastHostState(
            this.p1, this.p2, this.ball, this.powerups, 
            this.gameTimer, this.scores.p1, this.scores.p2
          );
        }
      } else {
        // Client receives Host sync and linear-interpolates coordinates
        const timerRef = { value: this.gameTimer };
        const scoreRef = { s1: this.scores.p1, s2: this.scores.p2 };
        
        this.multiplayer.interpolateState(this.p1, this.p2, this.ball, this.powerups, timerRef, scoreRef);
        
        // Sync timers & score boards updated from Host
        this.gameTimer = timerRef.value;
        this.scores.p1 = scoreRef.s1;
        this.scores.p2 = scoreRef.s2;
        this.updateScoresHUD();
        document.getElementById('game-clock').innerText = this.gameTimer;
      }

      // Update hud powerup meters
      this.updateHudMeters();

      // 3. Render Canvas frame
      this.renderer.drawArena(this.gameCanvas, this.gameCtx, this.p1, this.p2, this.ball, this.powerups);

      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }

  // Dynamic dashboard update for active skill boosts / cooldowns
  updateHudMeters() {
    const p1Meter = document.getElementById('p1-dash-meter');
    const p2Meter = document.getElementById('p2-dash-meter');
    
    // Cooldown ranges [0, 150] -> inverse pct width
    const p1Pct = ((150 - this.p1.dashCooldown) / 150) * 100;
    p1Meter.style.width = `${p1Pct}%`;
    if (this.p1.dashCooldown > 0) p1Meter.classList.replace('bg-cyan-500', 'bg-slate-600');
    else p1Meter.classList.replace('bg-slate-600', 'bg-cyan-500');

    const p2Pct = ((150 - this.p2.dashCooldown) / 150) * 100;
    p2Meter.style.width = `${p2Pct}%`;
    if (this.p2.dashCooldown > 0) p2Meter.classList.replace('bg-emerald-500', 'bg-slate-600');
    else p2Meter.classList.replace('bg-slate-600', 'bg-emerald-500');

    // Update floating active superpower panel HUD
    const superHud = document.getElementById('superpower-active-hud');
    const superText = document.getElementById('superpower-status-text');

    let activeEffect = null;
    let secondsLeft = 0;
    let collectorName = "";

    if (this.p1.effect) {
      activeEffect = this.p1.effect;
      secondsLeft = Math.ceil(this.p1.effectTimer / 60);
      collectorName = document.getElementById('hud-p1-name').innerText;
    } else if (this.p2.effect) {
      activeEffect = this.p2.effect;
      secondsLeft = Math.ceil(this.p2.effectTimer / 60);
      collectorName = document.getElementById('hud-p2-name').innerText;
    }

    if (activeEffect) {
      let effectTurkish = "";
      if (activeEffect === 'freeze') effectTurkish = "DONDURMA";
      if (activeEffect === 'fireball') effectTurkish = "ATEŞ TOPU";
      if (activeEffect === 'giant_goal') effectTurkish = "DEV KALE";
      if (activeEffect === 'small_goal') effectTurkish = "KÜÇÜK KALE";
      if (activeEffect === 'giant_player') effectTurkish = "DEV OYUNCU";
      if (activeEffect === 'speed_boost') effectTurkish = "SÜPER HIZ";

      superText.innerText = `${effectTurkish} AKTİF! (${secondsLeft}s)`;
      superHud.classList.remove('invisible');
    } else {
      superHud.classList.add('invisible');
    }
  }

  // Live statistical evaluation during gameplay
  calculateLiveStats() {
    // 1. Estimate Possession by checking distance to ball
    const d1 = Math.hypot(this.ball.x - this.p1.x, this.ball.y - this.p1.y);
    const d2 = Math.hypot(this.ball.x - this.p2.x, this.ball.y - this.p2.y);

    if (d1 < d2 && d1 < 180) this.matchStats.p1BallTouches++;
    else if (d2 < d1 && d2 < 180) this.matchStats.p2BallTouches++;

    // 2. Track Shots & Shots on Target
    // If the ball gets a massive velocity vector towards goalposts, it counts as a shot
    const leftGoalY = 420 - 180;
    if (this.p1.isKicking) {
      const reached = Math.hypot(this.ball.x - this.p1.x, this.ball.y - this.p1.y) < this.p1.radius + 50;
      if (reached) {
        this.matchStats.shotsP1++;
        if (this.ball.vy < 0 || (this.ball.y > leftGoalY && this.ball.vx > 6)) this.matchStats.sotP1++;
      }
    }
    if (this.p2.isKicking) {
      const reached = Math.hypot(this.ball.x - this.p2.x, this.ball.y - this.p2.y) < this.p2.radius + 50;
      if (reached) {
        this.matchStats.shotsP2++;
        if (this.ball.vy < 0 || (this.ball.y > leftGoalY && this.ball.vx < -6)) this.matchStats.sotP2++;
      }
    }
  }

  // Handle Score Events (Visual text banners, reset coordinates, play Commentator Goal horn)
  handleGoalScored(scorer) {
    if (this.isGoalCooldown) return;
    this.isGoalCooldown = true;

    try {
      // Increment Score authoritative
      if (scorer === 1) {
        this.scores.p1++;
      } else {
        this.scores.p2++;
      }

      this.updateScoresHUD();

      // Trigger commentary sound synthesizing whistles, horns and crowd roars
      try {
        this.sounds.playWhistle('goal');
        this.sounds.playGoalHorn();
        this.sounds.playGoalCheer();
      } catch (e) {
        console.warn("Sound synthesizers failed to play:", e);
      }

      // Visual Overlay animation on top
      try {
        this.triggerGoalVisual(scorer);
      } catch (e) {
        console.error("Overlay trigger failed:", e);
      }

      // Broadcast goal event to online socket room
      if (this.gameMode === 'online' && this.multiplayer.isHost) {
        this.multiplayer.emitGameEvent('goal', { scorer: scorer });
      }

      // Set stage locked coordinates immediately
      this.p1.vx = 0; this.p1.vy = 0;
      this.p2.vx = 0; this.p2.vy = 0;
      this.p1.x = 350; this.p1.y = this.physics.floorY - (this.p1.radius || 36);
      this.p2.x = 650; this.p2.y = this.physics.floorY - (this.p2.radius || 36);
      this.p1.dir = 1; // Face each other
      this.p2.dir = -1;
      this.ball.x = 500; this.ball.y = 200; this.ball.vx = 0; this.ball.vy = 0;

      // Set celebration states
      const pScorer = (scorer === 1) ? this.p1 : this.p2;
      const pConceded = (scorer === 1) ? this.p2 : this.p1;

      pScorer.celebrationType = (Math.random() < 0.5) ? 'icardi' : 'siuuu';
      pScorer.celebrationFrame = 0;

      pConceded.celebrationType = 'crying';
      pConceded.celebrationFrame = 0;
    } catch (err) {
      console.error("Critical error in handleGoalScored main execution block:", err);
    }

    // Freeze frame for 3.2 seconds then reset positions
    setTimeout(() => {
      try {
        if (this.gameActive) {
          this.physics.initEntities(this.p1, this.p2, this.ball);
          this.isGoalCooldown = false;
          try {
            this.sounds.playWhistle('start');
          } catch (e) {
            console.warn("Whistle play failed:", e);
          }
          
          // Remove active goal overlay
          const overlay = document.getElementById('announcement-overlay');
          if (overlay) {
            overlay.classList.add('opacity-0', 'scale-50');
            overlay.classList.remove('opacity-100', 'scale-100');
          }
        }
      } catch (err) {
        console.error("Error inside post-goal timeout reset:", err);
        // Direct emergency recovery: force resume physical movements
        this.isGoalCooldown = false;
      }
    }, 3200);
  }

  // Animate the big electronic "GOL!" letters overlaying stadium viewport
  triggerGoalVisual(scorer) {
    const overlay = document.getElementById('announcement-overlay');
    const mainText = document.getElementById('announcement-main');
    const subText = document.getElementById('announcement-sub');

    const scorerName = (scorer === 1) 
      ? document.getElementById('hud-p1-name').innerText 
      : document.getElementById('hud-p2-name').innerText;

    mainText.innerText = "GOL!";
    subText.innerText = `${scorerName} muhteşem bir gol attı!`;

    overlay.classList.remove('opacity-0', 'scale-50');
    overlay.classList.add('opacity-100', 'scale-100');

    // Trigger high-velocity screen shake
    this.renderer.screenShake = 18;

    // Trigger colorful confetti sways from roof
    this.renderer.triggerConfetti(this.gameCanvas.width, this.gameCanvas.height);

    // Auto-dismiss after 3.2 seconds so both Host and Client clean it up simultaneously
    setTimeout(() => {
      overlay.classList.add('opacity-0', 'scale-50');
      overlay.classList.remove('opacity-100', 'scale-100');
    }, 3200);
  }

  updateScoresHUD() {
    document.getElementById('score-p1').innerText = this.scores.p1;
    document.getElementById('score-p2').innerText = this.scores.p2;
  }

  // End match, stop loops, compile statistics and calculate rewards
  endMatch() {
    this.gameActive = false;
    clearInterval(this.clockInterval);
    this.sounds.playWhistle('end');

    // 1. Gather Verdict
    const hasWon = this.scores.p1 > this.scores.p2;
    const isDraw = this.scores.p1 === this.scores.p2;

    const verdictEl = document.getElementById('summary-verdict');
    const scoreTextEl = document.getElementById('summary-score-text');

    if (hasWon) {
      verdictEl.innerText = "TEBRİKLER, KAZANDINIZ!";
      verdictEl.className = "text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-white to-yellow-400 tracking-wide uppercase";
    } else if (isDraw) {
      verdictEl.innerText = "DOSTLUK KAZANDI! (BERABERE)";
      verdictEl.className = "text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-300 via-white to-slate-300 tracking-wide uppercase";
    } else {
      verdictEl.innerText = "MAĞLUBİYET! TEKRAR DENE";
      verdictEl.className = "text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-white to-red-500 tracking-wide uppercase";
    }

    scoreTextEl.innerText = `${this.scores.p1} - ${this.scores.p2}`;

    // 2. Award Level XP / Gold
    this.awardMatchRewards(hasWon, isDraw);

    // 3. Render Match Statistics table
    this.renderSummaryStats();

    // 4. Submit Online PvP result to global database
    if (this.gameMode === 'online') {
      const prof = this.progression.profile;
      const rewardGold = hasWon ? 120 : (isDraw ? 40 : 15);
      const rewardXp = hasWon ? 45 : (isDraw ? 20 : 5);
      
      this.multiplayer.submitResult(prof.name, prof.team, hasWon, rewardGold, rewardXp);
    }

    // Toggle summary screen
    this.showScreen('screen-summary');
  }

  // Calculate coins & leveling points earned based on match results
  awardMatchRewards(won, draw = false) {
    const goldText = document.getElementById('reward-gold');
    const xpText = document.getElementById('reward-xp');

    let coins = 20; // loss starter
    let experience = 10;

    if (won) {
      coins = 100 + Math.floor(Math.random() * 30);
      experience = 40;
    } else if (draw) {
      coins = 40;
      experience = 20;
    }

    // Double rewards if difficulty was Legend!
    if (this.gameMode === 'ai' && this.difficulty === 'legend') {
      coins *= 2.0;
      experience *= 1.8;
    }

    goldText.innerText = `+${Math.floor(coins)}`;
    xpText.innerText = `+${Math.floor(experience)}`;

    // Record match result for stats tracking
    this.progression.recordMatchResult(won, draw);

    // Add to progression
    this.progression.addGold(Math.floor(coins));
    const lvlResult = this.progression.addXp(Math.floor(experience));

    // Show level-up congratulations popup if leveled
    if (lvlResult.leveledUp) {
      setTimeout(() => {
        this.showToast(`🎉 TEBRİKLER! Seviye Atladınız: LV.${lvlResult.currentLevel}! Altın ödülü kazandınız.`, "success");
      }, 500);
    }

    this.updateProfileWidget();
  }

  // Populate summary table meters
  renderSummaryStats() {
    const totalTouch = this.matchStats.p1BallTouches + this.matchStats.p2BallTouches;
    let pctP1 = 50;
    let pctP2 = 50;

    if (totalTouch > 0) {
      pctP1 = Math.round((this.matchStats.p1BallTouches / totalTouch) * 100);
      pctP2 = 100 - pctP1;
    }

    // Set Possession
    document.getElementById('stat-possession-p1').style.width = `${pctP1}%`;
    document.getElementById('stat-possession-p2').style.width = `${pctP2}%`;
    document.getElementById('possession-val-p1').innerText = `${pctP1}%`;
    document.getElementById('possession-val-p2').innerText = `${pctP2}%`;

    // Set Shots
    document.getElementById('summary-shots-p1').innerText = this.matchStats.shotsP1;
    document.getElementById('summary-shots-p2').innerText = this.matchStats.shotsP2;

    // Set Shots on Target
    document.getElementById('summary-sot-p1').innerText = this.matchStats.sotP1;
    document.getElementById('summary-sot-p2').innerText = this.matchStats.sotP2;

    // Set power triggers count
    // GS/P1 has 1.5x powerup rates, so mock standard randoms
    const mockP1Powers = Math.floor(Math.random() * 4);
    const mockP2Powers = Math.floor(Math.random() * 3);
    document.getElementById('summary-powers-p1').innerText = mockP1Powers;
    document.getElementById('summary-powers-p2').innerText = mockP2Powers;
  }

  // G1. Load Settings on startup
  loadSettings() {
    const saved = this.safeGetItem('kafatopu_settings');
    let settings = {};
    if (saved) {
      try { settings = JSON.parse(saved); } catch (e) { console.error(e); }
    }
    
    // Volume Settings
    const vol = settings.volume !== undefined ? settings.volume : 50;
    this.sounds.setVolume(vol / 100);
    const volumeSlider = document.getElementById('settings-volume');
    if (volumeSlider) {
      volumeSlider.value = vol;
      document.getElementById('settings-volume-value').innerText = `${vol}%`;
    }
    
    // GFX Settings
    this.lowPerformanceMode = settings.lowPerformanceMode || false;
    this.renderer.lowPerformanceMode = this.lowPerformanceMode;
    this.updateGfxButtons();

    // Language Settings
    this.language = settings.language || 'tr';
    this.updateLanguageButtons();
    this.applyLanguage();

    // Virtual Controls Settings
    this.virtualControls = settings.virtualControls || 'auto';
    this.updateVirtualControlsButtons();
    this.checkVirtualControlsVisibility();

    // Key Bindings
    if (settings.keyBinds) {
      this.keyBinds = settings.keyBinds;
    }
    this.updateRebindButtonsDisplay();
  }

  // G2. Save settings model
  saveSettings() {
    const settings = {
      volume: parseInt(document.getElementById('settings-volume').value, 10),
      lowPerformanceMode: this.lowPerformanceMode,
      language: this.language,
      virtualControls: this.virtualControls,
      keyBinds: this.keyBinds
    };
    this.safeSetItem('kafatopu_settings', JSON.stringify(settings));
  }

  formatKeyLabel(key) {
    if (!key) return "...";
    if (key === " ") return "Space";
    if (key === "ArrowLeft") return "←";
    if (key === "ArrowRight") return "→";
    if (key === "ArrowUp") return "↑";
    if (key === "ArrowDown") return "↓";
    return key;
  }

  updateRebindButtonsDisplay() {
    const actions = ['left', 'right', 'jump', 'dash', 'kick'];
    ['p1', 'p2'].forEach(player => {
      actions.forEach(action => {
        const btnId = `btn-bind-${player}-${action}`;
        const btn = document.getElementById(btnId);
        if (btn) {
          btn.innerText = this.formatKeyLabel(this.keyBinds[player][action]);
          btn.classList.remove('rebind-active-pulse');
        }
      });
    });
  }

  checkKeyActive(keyName) {
    if (!keyName) return false;
    if (this.keys[keyName]) return true;
    if (keyName.length === 1) {
      if (this.keys[keyName.toLowerCase()] || this.keys[keyName.toUpperCase()]) return true;
    }
    return false;
  }

  // G3. Update graphical quality toggles active classes
  updateGfxButtons() {
    const btnHigh = document.getElementById('btn-settings-gfx-high');
    const btnLow = document.getElementById('btn-settings-gfx-low');
    if (!btnHigh || !btnLow) return;
    
    if (this.lowPerformanceMode) {
      btnLow.className = "py-2 text-xs font-extrabold rounded-lg transition-all uppercase active-settings-btn";
      btnHigh.className = "py-2 text-xs font-extrabold rounded-lg transition-all uppercase inactive-settings-btn";
    } else {
      btnHigh.className = "py-2 text-xs font-extrabold rounded-lg transition-all uppercase active-settings-btn";
      btnLow.className = "py-2 text-xs font-extrabold rounded-lg transition-all uppercase inactive-settings-btn";
    }
  }

  // G4. Update language selection active classes
  updateLanguageButtons() {
    const btnTr = document.getElementById('btn-settings-lang-tr');
    const btnEn = document.getElementById('btn-settings-lang-en');
    if (!btnTr || !btnEn) return;
    
    if (this.language === 'tr') {
      btnTr.className = "py-2 text-xs font-extrabold rounded-lg transition-all uppercase active-settings-btn";
      btnEn.className = "py-2 text-xs font-extrabold rounded-lg transition-all uppercase inactive-settings-btn";
    } else {
      btnEn.className = "py-2 text-xs font-extrabold rounded-lg transition-all uppercase active-settings-btn";
      btnTr.className = "py-2 text-xs font-extrabold rounded-lg transition-all uppercase inactive-settings-btn";
    }
  }

  // G5. Update virtual controls toggles active classes
  updateVirtualControlsButtons() {
    const btnAuto = document.getElementById('btn-settings-ctrl-auto');
    const btnOn = document.getElementById('btn-settings-ctrl-on');
    const btnOff = document.getElementById('btn-settings-ctrl-off');
    if (!btnAuto || !btnOn || !btnOff) return;
    
    btnAuto.className = "py-2 text-[10px] font-extrabold rounded-lg transition-all uppercase inactive-settings-btn";
    btnOn.className = "py-2 text-[10px] font-extrabold rounded-lg transition-all uppercase inactive-settings-btn";
    btnOff.className = "py-2 text-[10px] font-extrabold rounded-lg transition-all uppercase inactive-settings-btn";
    
    if (this.virtualControls === 'auto') {
      btnAuto.className = "py-2 text-[10px] font-extrabold rounded-lg transition-all uppercase active-settings-btn";
    } else if (this.virtualControls === 'on') {
      btnOn.className = "py-2 text-[10px] font-extrabold rounded-lg transition-all uppercase active-settings-btn";
    } else {
      btnOff.className = "py-2 text-[10px] font-extrabold rounded-lg transition-all uppercase active-settings-btn";
    }
  }

  // G6. Evaluate virtual mobile joystick visibility
  checkVirtualControlsVisibility() {
    const mobileControls = document.getElementById('mobile-controls');
    if (!mobileControls) return;
    
    if (this.virtualControls === 'on') {
      mobileControls.classList.remove('hidden');
    } else if (this.virtualControls === 'off') {
      mobileControls.classList.add('hidden');
    } else { // 'auto'
      const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
      if (isTouch) {
        mobileControls.classList.remove('hidden');
      } else {
        mobileControls.classList.add('hidden');
      }
    }
  }

  // G7. Dictionary i18n localization translation mapper
  applyLanguage() {
    const dictionary = {
      'tr': {
        'settings-title': 'AYARLAR BÖLÜMÜ',
        'settings-desc': 'Ses, grafik, dil ve sanal kontrolleri kişiselleştir',
        'sound-volume': 'Ses Seviyesi',
        'sound-desc': 'Tüm maç içi ve arayüz sesleri',
        'graphics-quality': 'Grafik Kalitesi',
        'graphics-desc': 'Düşük FPS modu efektleri kapatır',
        'gfx-high': 'Yüksek',
        'gfx-low': 'Düşük',
        'language-selection': 'Dil Seçeneği (Language)',
        'language-desc': 'Türkçe veya English seçin',
        'virtual-controls': 'Sanal Kontroller',
        'virtual-controls-desc': 'Mobil ekran dokunmatik butonları',
        'ctrl-auto': 'Otomatik',
        'ctrl-on': 'Açık',
        'ctrl-off': 'Kapalı',
        'controls-guide': 'KLAVYE KONTROL ŞEMASI',
        'p1-controls': 'OYUNCU 1 (SOL TARAF)',
        'p2-controls': 'OYUNCU 2 (SAĞ TARAF)',
        'back-btn': 'Geri Dön',
        'game-paused': 'Oyun Duraklatıldı',
        'match-paused': 'Maç Durduruldu',
        'resume': 'Devam Et',
        'settings': 'Ayarlar',
        'restart': 'Yeniden Başlat',
        'exit-menu': 'Ana Menüye Dön',
        'leaderboard': 'Liderlik Tablosu',
        'online-modes-title': 'ONLINE OYUN MODLARI',
        'online-modes-subtitle': 'Rastgele oyuncularla eşleş veya arkadaşınla oyna',
        'quick-match': 'Rastgele Hızlı Maç',
        'quick-match-desc': 'Anında çevrimiçi bir rakiple eşleş ve yeteneklerini göster.',
        'friend-match': 'Arkadaş Odası',
        'friend-match-desc': 'Özel oda kodu ile arkadaşına meydan oku veya katılarak oyna.',
        'custom-room-title': 'ARKADAŞ MAÇI ODASI',
        'custom-room-subtitle': 'Kod üreterek veya girerek özel maç başlatın',
        'create-room-header': 'Oda Oluştur',
        'create-room-desc': 'Arkadaşınızla paylaşmak üzere benzersiz bir 5 haneli oda kodu oluşturun.',
        'create-room-btn': 'Oda Oluştur',
        'copy': 'Kopyala',
        'waiting-friend': 'Arkadaşın bağlanması bekleniyor...',
        'join-room-header': 'Odaya Katıl',
        'join-room-desc': 'Arkadaşınızdan aldığınız 5 haneli oda kodunu girerek maça katılın.',
        'join-room-btn': 'Odaya Katıl',
        'friends-list-title': 'ARKADAŞLARIM',
        'friends-list-subtitle': 'Kayıtlı Arkadaş Listesi',
        'add-friend-header': 'Yeni Arkadaş Ekle',
        'add-btn': 'Ekle',
        'friends': 'Arkadaşlar',
      },
      'en': {
        'settings-title': 'SETTINGS PANEL',
        'settings-desc': 'Personalize audio, graphics, language, and virtual controllers',
        'sound-volume': 'Sound Volume',
        'sound-desc': 'All in-game and interface sounds',
        'graphics-quality': 'Graphics Quality',
        'graphics-desc': 'Low FPS mode disables rich visual effects',
        'gfx-high': 'High',
        'gfx-low': 'Low',
        'language-selection': 'Language Selection',
        'language-desc': 'Select Turkish or English',
        'virtual-controls': 'Virtual Controls',
        'virtual-controls-desc': 'Mobile screen touch controllers',
        'ctrl-auto': 'Auto',
        'ctrl-on': 'On',
        'ctrl-off': 'Off',
        'controls-guide': 'KEYBOARD CONTROL SCHEMA',
        'p1-controls': 'PLAYER 1 (LEFT SIDE)',
        'p2-controls': 'PLAYER 2 (RIGHT SIDE)',
        'back-btn': 'Go Back',
        'game-paused': 'Game Paused',
        'match-paused': 'Match Paused',
        'resume': 'Resume',
        'settings': 'Settings',
        'restart': 'Restart Match',
        'exit-menu': 'Exit to Main Menu',
        'leaderboard': 'Leaderboard',
        'online-modes-title': 'ONLINE GAME MODES',
        'online-modes-subtitle': 'Match with random players or play with your friend',
        'quick-match': 'Quick Match',
        'quick-match-desc': 'Instantly match with a random online opponent and showcase your skills.',
        'friend-match': 'Friend Lobby',
        'friend-match-desc': 'Challenge a friend with a private room code or join their lobby.',
        'custom-room-title': 'FRIEND MATCH ROOM',
        'custom-room-subtitle': 'Start a custom match by generating or entering a code',
        'create-room-header': 'Create Room',
        'create-room-desc': 'Generate a unique 5-character room code to share with your friend.',
        'create-room-btn': 'Create Room',
        'copy': 'Copy',
        'waiting-friend': 'Waiting for friend to connect...',
        'join-room-header': 'Join Room',
        'join-room-desc': 'Enter the 5-character code received from your friend to join.',
        'join-room-btn': 'Join Room',
        'friends-list-title': 'MY FRIENDS',
        'friends-list-subtitle': 'Saved Friends List',
        'add-friend-header': 'Add New Friend',
        'add-btn': 'Add',
        'friends': 'Friends',
      }
    };

    const dict = dictionary[this.language] || dictionary['tr'];
    const elements = document.querySelectorAll('[data-i18n]');
    elements.forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) {
        el.innerText = dict[key];
      }
    });
  }

  // G8. Toggle Pause overlay state during gameplay
  togglePause() {
    if (!this.gameActive) return;

    if (this.gameMode === 'online') {
      const warningMsg = this.language === 'tr' ? "Online maçlar duraklatılamaz!" : "Online matches cannot be paused!";
      this.showToast(warningMsg, "error");
      return;
    }

    this.isPaused = !this.isPaused;
    const pauseOverlay = document.getElementById('pause-overlay');
    if (!pauseOverlay) return;

    if (this.isPaused) {
      pauseOverlay.classList.remove('hidden');
      this.sounds.playWhistle('goal'); // Soft whistle pause chime
    } else {
      pauseOverlay.classList.add('hidden');
      this.sounds.playWhistle('start');
    }
  }

  // --- CUSTOM MATCH ROOM & FRIENDS LIST HELPERS ---

  openFriendsModal() {
    const modal = document.getElementById('modal-friends');
    if (!modal) return;
    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      const inner = modal.querySelector('.transform');
      if (inner) {
        inner.classList.remove('scale-95');
        inner.classList.add('scale-100');
      }
    }, 10);
    this.renderFriendsList();
  }

  closeFriendsModal() {
    const modal = document.getElementById('modal-friends');
    if (!modal) return;
    modal.classList.remove('opacity-100');
    const inner = modal.querySelector('.transform');
    if (inner) {
      inner.classList.remove('scale-100');
      inner.classList.add('scale-95');
    }
    setTimeout(() => {
      modal.classList.add('hidden');
    }, 300);
  }

  handleAddFriend() {
    const nameInput = document.getElementById('input-friend-name');
    const name = (nameInput.value || '').trim();
    if (!name) {
      this.showToast(this.language === 'tr' ? "Lütfen bir isim girin!" : "Please enter a name!", "error");
      return;
    }
    const friends = JSON.parse(this.safeGetItem('kafatopu_friends', '[]'));
    if (friends.some(f => f.name.toLowerCase() === name.toLowerCase())) {
      this.showToast(this.language === 'tr' ? "Bu isim zaten arkadaş listenizde!" : "This name is already in your friends list!", "error");
      return;
    }
    
    const newFriend = {
      id: Date.now(),
      name: name,
      team: this.selectedFriendTeam || 'GS'
    };
    friends.push(newFriend);
    this.safeSetItem('kafatopu_friends', JSON.stringify(friends));
    nameInput.value = "";
    this.renderFriendsList();
    this.showToast(this.language === 'tr' ? "Arkadaş başarıyla eklendi!" : "Friend added successfully!", "success");
  }

  handleDeleteFriend(id) {
    const row = document.getElementById(`friend-row-${id}`);
    if (row) {
      row.classList.add('translate-x-12', 'opacity-0');
      setTimeout(() => {
        let friends = JSON.parse(this.safeGetItem('kafatopu_friends', '[]'));
        friends = friends.filter(f => f.id !== id);
        this.safeSetItem('kafatopu_friends', JSON.stringify(friends));
        this.renderFriendsList();
        this.showToast(this.language === 'tr' ? "Arkadaş silindi." : "Friend deleted.", "info");
      }, 300);
    }
  }

  handleQuickInvite(friend) {
    this.closeFriendsModal();
    
    this.showScreen('screen-custom-room');
    document.getElementById('custom-room-display-wrapper').classList.add('hidden');
    document.getElementById('custom-room-code').innerText = "-----";
    document.getElementById('btn-custom-create').disabled = true;
    document.getElementById('btn-custom-join').disabled = false;
    document.getElementById('input-custom-code').value = "";
    
    this.gameMode = 'online';
    
    const startInvitation = () => {
      const p = this.progression.profile;
      this.multiplayer.createCustomRoom(p.name, this.selectedTeam, p.stats, this.selectedPlayerKey, p.cosmetics);
    };
    
    if (!this.multiplayer.socket || !this.multiplayer.socket.connected) {
      this.multiplayer.connect(
        (matchInfo) => {
          clearInterval(this.matchmakingInterval);
          this.setupOnlineMatch(matchInfo);
        },
        (reason) => {
          this.sounds.playWhistle('end');
          this.showToast(this.language === 'tr' ? "Rakip oyundan ayrıldı! Hükmen galip geldiniz." : "Opponent disconnected! You won by forfeit.", "info");
          this.awardMatchRewards(true);
          this.showScreen('screen-menu');
        },
        (list) => {
          this.renderLeaderboardTable(list);
        },
        (roomData) => {
          this.handleCustomRoomCreated(roomData.code);
          
          navigator.clipboard.writeText(roomData.code).then(() => {
            this.showToast(this.language === 'tr' ? `Oda kodu (${roomData.code}) panoya kopyalandı! Arkadaşınıza iletin.` : `Room code (${roomData.code}) copied! Send it to your friend.`, "success");
          });
        },
        (errorData) => {
          this.showToast(errorData.message, "error");
          document.getElementById('btn-custom-create').disabled = false;
        }
      );
    }
    
    startInvitation();
  }

  handleCustomRoomCreated(code) {
    const codeDisplay = document.getElementById('custom-room-code');
    if (codeDisplay) codeDisplay.innerText = code;
    
    const displayWrapper = document.getElementById('custom-room-display-wrapper');
    if (displayWrapper) displayWrapper.classList.remove('hidden');
    
    this.showToast(this.language === 'tr' ? `Oda oluşturuldu! Kod: ${code}` : `Room created! Code: ${code}`, "success");
  }

  renderFriendsList() {
    const container = document.getElementById('friends-list-container');
    if (!container) return;
    container.innerHTML = "";
    const friends = JSON.parse(localStorage.getItem('kafatopu_friends') || '[]');
    
    if (friends.length === 0) {
      container.innerHTML = `
        <div class="text-center py-8 text-slate-500 font-bold text-xs" data-i18n="no-friends">
          <i class="fa-solid fa-users-slash fa-2x mb-2 text-slate-600 block"></i>
          ${this.language === 'tr' ? "Henüz hiç arkadaş eklenmemiş." : "No friends added yet."}
        </div>
      `;
      return;
    }
    
    friends.forEach(friend => {
      const row = document.createElement('div');
      row.id = `friend-row-${friend.id}`;
      row.className = "flex items-center justify-between bg-slate-950/60 border border-white/5 p-3 rounded-xl hover:border-white/10 hover:bg-slate-950/80 transition-all duration-300 transform";
      
      const metadata = TEAMS_METADATA[friend.team] || { name: friend.team, primaryColor: '#ffffff', secondaryColor: '#ffffff' };
      
      row.innerHTML = `
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-slate-900 border flex items-center justify-center font-black text-xs" style="background-color: ${metadata.primaryColor}15; border-color: ${metadata.primaryColor}30; color: ${metadata.secondaryColor}">
            ${friend.team}
          </div>
          <div class="text-left">
            <div class="text-xs font-bold text-slate-200">${friend.name}</div>
            <div class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">${metadata.name}</div>
          </div>
        </div>
        
        <div class="flex items-center gap-2">
          <button id="btn-invite-${friend.id}" class="bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 hover:border-cyan-500/50 text-cyan-400 w-8 h-8 rounded-lg flex items-center justify-center transition-all" title="${this.language === 'tr' ? 'Hızlı Davet' : 'Quick Invite'}">
            <i class="fa-solid fa-gamepad text-sm"></i>
          </button>
          <button id="btn-delete-${friend.id}" class="bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 text-red-400 w-8 h-8 rounded-lg flex items-center justify-center transition-all" title="${this.language === 'tr' ? 'Arkadaşı Sil' : 'Delete Friend'}">
            <i class="fa-solid fa-trash-can text-sm"></i>
          </button>
        </div>
      `;
      
      container.appendChild(row);
      
      const inviteBtn = document.getElementById(`btn-invite-${friend.id}`);
      if (inviteBtn) {
        inviteBtn.addEventListener('click', () => {
          this.handleQuickInvite(friend);
        });
      }
      
      const deleteBtn = document.getElementById(`btn-delete-${friend.id}`);
      if (deleteBtn) {
        deleteBtn.addEventListener('click', () => {
          this.handleDeleteFriend(friend.id);
        });
      }
    });
  }

  // --- DAILY REWARDS SYSTEM METHODS ---
  checkDailyRewardBadge() {
    const badge = document.getElementById('daily-reward-badge');
    if (!badge) return;
    const profile = this.progression.profile;
    const now = Date.now();
    const lastClaimed = profile.dailyReward.lastClaimed || 0;
    
    const canClaim = (lastClaimed === 0 || (now - lastClaimed >= 24 * 60 * 60 * 1000));
    if (canClaim) {
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  openDailyRewardsModal() {
    const modal = document.getElementById('modal-daily');
    if (!modal) return;

    // Reset streak if > 48 hours since last claim
    const profile = this.progression.profile;
    const now = Date.now();
    const lastClaimed = profile.dailyReward.lastClaimed || 0;
    if (lastClaimed > 0 && (now - lastClaimed > 48 * 60 * 60 * 1000)) {
      profile.dailyReward.streak = 0;
      this.progression.saveProfile();
      this.showToast(this.language === 'tr' ? "Giriş seriniz sıfırlandı!" : "Your daily streak has been reset!", "info");
    }

    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      const inner = modal.querySelector('.transform');
      if (inner) {
        inner.classList.remove('scale-95');
        inner.classList.add('scale-100');
      }
    }, 10);

    this.renderDailyRewardsGrid();
  }

  closeDailyRewardsModal() {
    const modal = document.getElementById('modal-daily');
    if (!modal) return;
    modal.classList.remove('opacity-100');
    const inner = modal.querySelector('.transform');
    if (inner) {
      inner.classList.remove('scale-100');
      inner.classList.add('scale-95');
    }
    setTimeout(() => {
      modal.classList.add('hidden');
    }, 300);
  }

  renderDailyRewardsGrid() {
    const grid = document.getElementById('daily-rewards-grid');
    if (!grid) return;
    grid.innerHTML = "";

    const profile = this.progression.profile;
    const streak = profile.dailyReward.streak || 0;
    const now = Date.now();
    const lastClaimed = profile.dailyReward.lastClaimed || 0;
    const canClaim = (lastClaimed === 0 || (now - lastClaimed >= 24 * 60 * 60 * 1000));

    const rewardAmounts = {
      1: 100,
      2: 200,
      3: 350,
      4: 500,
      5: 750,
      6: 1000,
      7: 2000
    };

    // Update streak label in banner
    const streakLabel = document.getElementById('daily-streak-count');
    if (streakLabel) {
      streakLabel.innerText = this.language === 'tr' ? `${streak} Gün` : `${streak} Days`;
    }

    // Update action button state
    const claimBtn = document.getElementById('btn-daily-claim');
    if (claimBtn) {
      if (canClaim) {
        claimBtn.disabled = false;
        claimBtn.className = "w-full bg-gradient-to-r from-pink-500 to-yellow-500 hover:from-pink-400 hover:to-yellow-400 text-slate-950 font-black py-4 rounded-xl font-bold uppercase tracking-widest transition-all shadow-neon-gold flex items-center justify-center gap-2 cursor-pointer scale-100 hover:scale-[1.02] active:scale-95 duration-150";
        claimBtn.innerHTML = `<i class="fa-solid fa-gift fa-lg"></i> ${this.language === 'tr' ? 'Bugünü Al' : 'Claim Today'}`;
      } else {
        claimBtn.disabled = true;
        claimBtn.className = "w-full bg-slate-800 text-slate-500 border border-white/5 py-4 rounded-xl font-bold uppercase tracking-widest flex items-center justify-center gap-2 cursor-not-allowed text-xs";
        
        // Calculate countdown
        const nextClaimTime = lastClaimed + 24 * 60 * 60 * 1000;
        const diffMs = nextClaimTime - now;
        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        claimBtn.innerHTML = `<i class="fa-solid fa-clock"></i> ${this.language === 'tr' ? `Sıradaki Ödül İçin Bekleyin (${hours}s ${minutes}d)` : `Next Reward In (${hours}h ${minutes}m)`}`;
      }
    }

    for (let day = 1; day <= 7; day++) {
      const card = document.createElement('div');
      const amount = rewardAmounts[day];

      let isClaimed = false;
      let isClaimable = false;

      if (day <= streak) {
        isClaimed = true;
      } else if (day === streak + 1 && canClaim) {
        isClaimable = true;
      }

      // Base classes
      card.className = "relative p-4 rounded-2xl flex flex-col items-center justify-center border text-center transition-all duration-300 ";

      let statusHtml = "";
      let iconClass = day === 7 ? "fa-crown text-yellow-400" : "fa-coins text-yellow-500";

      if (isClaimed) {
        card.className += " bg-emerald-950/20 border-emerald-500/30 text-emerald-400/80";
        statusHtml = `
          <div class="absolute top-2 right-2 w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-[10px]">
            <i class="fa-solid fa-check text-emerald-400"></i>
          </div>
        `;
      } else if (isClaimable) {
        card.className += " bg-gradient-to-br from-pink-500/10 to-yellow-500/10 border-pink-500/50 shadow-neon-pink/30 animate-pulse scale-105";
        statusHtml = `
          <div class="absolute top-2 right-2 w-5 h-5 rounded-full bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-[8px] font-extrabold uppercase text-pink-400">
            AKTİF
          </div>
        `;
      } else {
        card.className += " bg-slate-950/40 border-white/5 text-slate-500";
        statusHtml = `
          <div class="absolute top-2 right-2 w-5 h-5 rounded-full bg-slate-950 border border-white/5 flex items-center justify-center text-[10px]">
            <i class="fa-solid fa-lock text-slate-600"></i>
          </div>
        `;
        iconClass = day === 7 ? "fa-crown text-slate-700" : "fa-coins text-slate-700";
      }

      card.innerHTML = `
        ${statusHtml}
        <span class="text-[10px] font-black uppercase tracking-wider mb-2">Gün ${day}</span>
        <div class="w-12 h-12 rounded-full bg-slate-900 border border-white/5 flex items-center justify-center mb-2">
          <i class="fa-solid ${iconClass} fa-lg"></i>
        </div>
        <span class="text-xs font-black text-slate-100 tracking-wider">${amount} G</span>
        ${day === 7 ? `<span class="text-[8px] font-bold text-yellow-400 uppercase tracking-widest mt-1">+ TAÇ</span>` : ''}
      `;

      grid.appendChild(card);
    }
  }

  claimDailyReward() {
    const profile = this.progression.profile;
    const now = Date.now();
    const lastClaimed = profile.dailyReward.lastClaimed || 0;
    
    // Check if cooldown of 24 hours has passed
    if (lastClaimed > 0 && (now - lastClaimed < 24 * 60 * 60 * 1000)) {
      const remainingMs = (24 * 60 * 60 * 1000) - (now - lastClaimed);
      const hours = Math.floor(remainingMs / (1000 * 60 * 60));
      const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
      const text = this.language === 'tr' 
        ? `Bugünkü ödülünüzü zaten aldınız! Yeni ödül için ${hours} saat ${minutes} dakika bekleyin.` 
        : `You already claimed today's reward! Wait ${hours}h ${minutes}m for the next one.`;
      this.showToast(text, "error");
      return;
    }

    const rewardAmounts = {
      1: 100,
      2: 200,
      3: 350,
      4: 500,
      5: 750,
      6: 1000,
      7: 2000
    };

    // Determine day number we are claiming
    const currentStreak = profile.dailyReward.streak || 0;
    const nextDay = (currentStreak % 7) + 1;
    const amount = rewardAmounts[nextDay];
    const unlocksHat = (nextDay === 7) ? 'crown' : null;

    // Call upgrades claim
    const result = this.progression.claimDailyReward(amount, unlocksHat);
    
    if (result.success) {
      this.sounds.playWhistle('start');
      if (this.sounds.sounds && this.sounds.sounds.goal) {
        this.sounds.sounds.goal.play();
      }

      // Show toast
      const successText = this.language === 'tr'
        ? `Tebrikler! ${nextDay}. Gün ödülü olan ${amount} Altın aldınız!${nextDay === 7 ? ' Efsanevi "Altın Taç" kilidi açıldı!' : ''}`
        : `Congratulations! You claimed Day ${nextDay} reward of ${amount} Gold!${nextDay === 7 ? ' Unlocked the legendary "Gold Crown"!' : ''}`;
      this.showToast(successText, "success");

      // Update UI widgets
      this.updateProfileWidget();
      this.renderDailyRewardsGrid();
      this.checkDailyRewardBadge();
    }
  }

  // --- COSMETIC SHOP SYSTEM METHODS ---
  openShopModal() {
    const modal = document.getElementById('modal-shop');
    if (!modal) return;
    this.currentShopTab = 'hats';
    this.updateShopTabsUI();
    
    // Animate open
    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      const inner = modal.querySelector('.transform');
      if (inner) {
        inner.classList.remove('scale-95');
        inner.classList.add('scale-100');
      }
    }, 10);

    this.renderShop();
  }

  closeShopModal() {
    const modal = document.getElementById('modal-shop');
    if (!modal) return;
    modal.classList.remove('opacity-100');
    const inner = modal.querySelector('.transform');
    if (inner) {
      inner.classList.remove('scale-100');
      inner.classList.add('scale-95');
    }
    setTimeout(() => {
      modal.classList.add('hidden');
      
      // Update character preview selectors to instantly show newly equipped items
      this.renderCharacterPreview();
      this.updateProfileWidget();
    }, 300);
  }

  updateShopTabsUI() {
    const tabs = {
      hats: document.getElementById('tab-shop-hats'),
      boots: document.getElementById('tab-shop-boots'),
      trails: document.getElementById('tab-shop-trails')
    };

    Object.keys(tabs).forEach(tabKey => {
      const tab = tabs[tabKey];
      if (!tab) return;
      if (tabKey === this.currentShopTab) {
        tab.className = "shop-tab-btn active-tab py-2 text-xs font-black rounded-lg border border-transparent transition-all uppercase flex items-center justify-center gap-1.5 text-slate-200 bg-white/5 border-white/10 shadow-neon-pink/10";
      } else {
        tab.className = "shop-tab-btn py-2 text-xs font-black rounded-lg border border-transparent transition-all uppercase flex items-center justify-center gap-1.5 text-slate-400 hover:text-slate-200 hover:bg-white/5";
      }
    });
  }

  renderShop() {
    const container = document.getElementById('shop-items-container');
    if (!container) return;
    container.innerHTML = "";

    // Sync Gold widget inside shop
    const shopGoldBalance = document.getElementById('shop-gold-balance');
    if (shopGoldBalance) {
      shopGoldBalance.innerText = this.progression.profile.gold;
    }

    const cosmetics = this.progression.profile.cosmetics || {
      equippedHat: "",
      equippedBoot: "",
      equippedTrail: "",
      unlockedHats: ["none"],
      unlockedBoots: ["default"],
      unlockedTrails: ["default"]
    };

    // Helper: generate colorful SVG previews for items
    const getItemPreview = (tab, id) => {
      if (tab === 'hats') {
        const previews = {
          none: `<svg width="48" height="48" viewBox="0 0 48 48"><text x="24" y="34" text-anchor="middle" font-size="28">🚫</text></svg>`,
          crown: `<svg width="48" height="48" viewBox="0 0 48 48"><defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#d97706"/></linearGradient></defs><polygon points="6,36 12,18 24,28 36,18 42,36" fill="url(#cg)" stroke="#b45309" stroke-width="1.5"/><circle cx="6" cy="36" r="3" fill="#ef4444"/><circle cx="24" cy="27" r="3" fill="#3b82f6"/><circle cx="42" cy="36" r="3" fill="#ef4444"/></svg>`,
          cowboy: `<svg width="48" height="48" viewBox="0 0 48 48"><defs><linearGradient id="cowg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#92400e"/><stop offset="100%" stop-color="#78350f"/></linearGradient></defs><ellipse cx="24" cy="28" rx="20" ry="5" fill="#78350f"/><rect x="12" y="14" width="24" height="15" rx="6" fill="url(#cowg)"/><rect x="10" y="26" width="28" height="4" rx="2" fill="#451a03"/><rect x="14" y="23" width="20" height="4" rx="2" fill="#d97706"/></svg>`,
          pirate: `<svg width="48" height="48" viewBox="0 0 48 48"><rect x="10" y="14" width="28" height="18" rx="4" fill="#1e293b"/><polygon points="10,14 24,8 38,14" fill="#1e293b"/><rect x="12" y="24" width="24" height="4" rx="2" fill="#ef4444"/><text x="24" y="22" text-anchor="middle" font-size="12" fill="white">☠️</text></svg>`,
          santa: `<svg width="48" height="48" viewBox="0 0 48 48"><polygon points="12,36 24,8 36,36" fill="#dc2626"/><rect x="10" y="34" width="28" height="6" rx="3" fill="white"/><circle cx="24" cy="9" r="4" fill="white"/></svg>`,
          helmet: `<svg width="48" height="48" viewBox="0 0 48 48"><defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#475569"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><path d="M12 28 Q12 10 24 10 Q36 10 36 28 L36 34 Q36 38 32 38 L16 38 Q12 38 12 34 Z" fill="url(#hg)"/><rect x="10" y="30" width="28" height="4" rx="2" fill="#0ea5e9"/><rect x="16" y="18" width="16" height="3" rx="1.5" fill="rgba(255,255,255,0.3)"/></svg>`,
          gentleman: `<svg width="48" height="48" viewBox="0 0 48 48"><rect x="10" y="20" width="28" height="18" rx="2" fill="#0f172a"/><rect x="8" y="18" width="32" height="5" rx="2" fill="#1e293b"/><rect x="12" y="12" width="24" height="12" rx="4" fill="#0f172a"/><rect x="14" y="22" width="20" height="3" rx="1.5" fill="#db2777"/></svg>`,
          wizard: `<svg width="48" height="48" viewBox="0 0 48 48"><defs><linearGradient id="wizg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7c3aed"/><stop offset="100%" stop-color="#4f46e5"/></linearGradient></defs><polygon points="24,4 12,36 36,36" fill="url(#wizg)"/><ellipse cx="24" cy="36" rx="14" ry="4" fill="#6d28d9"/><text x="24" y="28" text-anchor="middle" font-size="10">⭐</text><text x="18" y="22" text-anchor="middle" font-size="7">✨</text><text x="30" y="22" text-anchor="middle" font-size="7">✨</text></svg>`,
          ninja: `<svg width="48" height="48" viewBox="0 0 48 48"><rect x="8" y="24" width="32" height="8" rx="4" fill="#1e293b"/><rect x="10" y="18" width="28" height="10" rx="5" fill="#111827"/><rect x="6" y="26" width="36" height="4" rx="2" fill="#dc2626"/><circle cx="24" cy="22" r="3" fill="#6b7280"/></svg>`
        };
        return previews[id] || previews['none'];
      } else if (tab === 'boots') {
        const previews = {
          default: `<svg width="48" height="48" viewBox="0 0 48 48"><path d="M8 38 L8 16 Q8 10 16 10 L20 10 L20 24 L38 30 L38 38 Z" fill="#854d0e" stroke="#6b3a10" stroke-width="1"/><line x1="8" y1="38" x2="38" y2="38" stroke="white" stroke-width="2"/></svg>`,
          cyber: `<svg width="48" height="48" viewBox="0 0 48 48"><defs><linearGradient id="cyb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0ea5e9"/><stop offset="100%" stop-color="#7c3aed"/></linearGradient></defs><path d="M8 38 L8 16 Q8 10 16 10 L20 10 L20 24 L38 30 L38 38 Z" fill="url(#cyb)"/><line x1="12" y1="32" x2="36" y2="36" stroke="#67e8f9" stroke-width="1.5" stroke-dasharray="3,2"/><line x1="10" y1="22" x2="20" y2="20" stroke="#67e8f9" stroke-width="1" stroke-dasharray="2,2"/><circle cx="32" cy="34" r="2" fill="#22d3ee" opacity="0.8"/></svg>`,
          fire: `<svg width="48" height="48" viewBox="0 0 48 48"><defs><linearGradient id="fireg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs><path d="M8 38 L8 16 Q8 10 16 10 L20 10 L20 24 L38 30 L38 38 Z" fill="url(#fireg)"/><text x="32" y="26" text-anchor="middle" font-size="14">🔥</text></svg>`,
          lava: `<svg width="48" height="48" viewBox="0 0 48 48"><defs><linearGradient id="lavag" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ef4444"/><stop offset="100%" stop-color="#7f1d1d"/></linearGradient></defs><path d="M8 38 L8 16 Q8 10 16 10 L20 10 L20 24 L38 30 L38 38 Z" fill="url(#lavag)"/><ellipse cx="30" cy="34" rx="6" ry="3" fill="#fbbf24" opacity="0.7"/><text x="14" y="26" text-anchor="middle" font-size="12">🌋</text></svg>`,
          diamond: `<svg width="48" height="48" viewBox="0 0 48 48"><defs><linearGradient id="diag" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a5f3fc"/><stop offset="50%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0891b2"/></linearGradient></defs><path d="M8 38 L8 16 Q8 10 16 10 L20 10 L20 24 L38 30 L38 38 Z" fill="url(#diag)" stroke="#67e8f9" stroke-width="1.5"/><polygon points="24,16 30,22 24,28 18,22" fill="rgba(255,255,255,0.4)"/><text x="32" y="36" text-anchor="middle" font-size="12">💎</text></svg>`,
          poison: `<svg width="48" height="48" viewBox="0 0 48 48"><defs><linearGradient id="pois" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4ade80"/><stop offset="100%" stop-color="#16a34a"/></linearGradient></defs><path d="M8 38 L8 16 Q8 10 16 10 L20 10 L20 24 L38 30 L38 38 Z" fill="url(#pois)"/><circle cx="28" cy="26" r="4" fill="#86efac" opacity="0.6"/><circle cx="22" cy="32" r="3" fill="#bbf7d0" opacity="0.5"/><text x="34" y="34" text-anchor="middle" font-size="10">☠️</text></svg>`
        };
        return previews[id] || previews['default'];
      } else {
        const previews = {
          default: `<svg width="48" height="48" viewBox="0 0 48 48"><circle cx="24" cy="24" r="10" fill="none" stroke="#64748b" stroke-width="2"/><line x1="10" y1="24" x2="38" y2="24" stroke="#64748b" stroke-width="2"/></svg>`,
          cyber: `<svg width="48" height="48" viewBox="0 0 48 48"><defs><linearGradient id="ct" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#06b6d4" stop-opacity="0"/><stop offset="50%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#06b6d4" stop-opacity="0"/></linearGradient></defs><rect x="4" y="21" width="40" height="3" rx="1.5" fill="url(#ct)"/><rect x="4" y="27" width="30" height="2" rx="1" fill="url(#ct)" opacity="0.5"/><circle cx="38" cy="22.5" r="3" fill="#22d3ee"/></svg>`,
          flame: `<svg width="48" height="48" viewBox="0 0 48 48"><defs><linearGradient id="ft" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ef4444" stop-opacity="0"/><stop offset="50%" stop-color="#f97316"/><stop offset="100%" stop-color="#ef4444" stop-opacity="0"/></linearGradient></defs><rect x="4" y="21" width="40" height="4" rx="2" fill="url(#ft)"/><text x="20" y="28" text-anchor="middle" font-size="14">🔥</text><text x="34" y="26" text-anchor="middle" font-size="10">🔥</text></svg>`,
          rainbow: `<svg width="48" height="48" viewBox="0 0 48 48"><path d="M6 32 Q24 8 42 32" fill="none" stroke="#ef4444" stroke-width="3"/><path d="M9 32 Q24 12 39 32" fill="none" stroke="#f97316" stroke-width="2.5"/><path d="M12 32 Q24 16 36 32" fill="none" stroke="#eab308" stroke-width="2"/><path d="M15 32 Q24 18 33 32" fill="none" stroke="#22c55e" stroke-width="2"/><path d="M18 32 Q24 20 30 32" fill="none" stroke="#3b82f6" stroke-width="2"/><path d="M21 32 Q24 22 27 32" fill="none" stroke="#8b5cf6" stroke-width="1.5"/></svg>`,
          shadow: `<svg width="48" height="48" viewBox="0 0 48 48"><defs><radialGradient id="shad" cx="50%" cy="50%"><stop offset="0%" stop-color="#7c3aed" stop-opacity="0.8"/><stop offset="100%" stop-color="#1e1b4b" stop-opacity="0"/></radialGradient></defs><ellipse cx="16" cy="28" rx="8" ry="5" fill="url(#shad)"/><ellipse cx="26" cy="26" rx="6" ry="4" fill="url(#shad)"/><ellipse cx="34" cy="24" rx="5" ry="3" fill="url(#shad)"/></svg>`,
          star: `<svg width="48" height="48" viewBox="0 0 48 48"><text x="10" y="32" font-size="14">⭐</text><text x="22" y="28" font-size="10">✨</text><text x="32" y="32" font-size="12">⭐</text><text x="16" y="22" font-size="8">✨</text><text x="36" y="24" font-size="8">✨</text></svg>`
        };
        return previews[id] || previews['default'];
      }
    };

    // Item catalogs - expanded with premium items
    const hatsCatalog = [
      { id: "none", name: "Şapka Yok", desc: "Sade ve aerodinamik saçlar.", cost: 0, color: "#64748b", badge: "Ücretsiz" },
      { id: "crown", name: "Altın Taç", desc: "Liderlere yakışan efsanevi taç.", cost: 1500, color: "#fbbf24", badge: "Efsanevi", isDay7Special: true },
      { id: "cowboy", name: "Kovboy Şapkası", desc: "Vahşi batı rüzgarları estirin.", cost: 1000, color: "#92400e", badge: "Nadir" },
      { id: "pirate", name: "Korsan Şapkası", desc: "Yedi denizlerin hakimi kafa.", cost: 800, color: "#374151", badge: "Serin" },
      { id: "santa", name: "Yılbaşı Şapkası", desc: "Rakiplere buz gibi şutlar hediye edin.", cost: 500, color: "#dc2626", badge: "Sezonluk" },
      { id: "helmet", name: "Kask / Korumalı", desc: "Kafaya darbelere dayanıklı çelik kask.", cost: 1200, color: "#475569", badge: "Nadir" },
      { id: "gentleman", name: "Centilmen Şapkası", desc: "İngiliz tarz, siyah silindir zarafeti.", cost: 900, color: "#0f172a", badge: "Şık" },
      { id: "wizard", name: "Büyücü Şapkası", desc: "Mora boyanmış sihirli sivri şapka.", cost: 1300, color: "#7c3aed", badge: "Sihirli" },
      { id: "ninja", name: "Ninja Bandı", desc: "Kırmızı metal plakalı gizem bandanası.", cost: 1100, color: "#111827", badge: "Gizli" }
    ];

    const bootsCatalog = [
      { id: "default", name: "Standart Krampon", desc: "Klasik deri futbol ayakkabısı.", cost: 0, color: "#854d0e", badge: "Ücretsiz" },
      { id: "cyber", name: "Siber Neon Krampon", desc: "Mavi parlayan siber devre tasarımlı taban.", cost: 600, color: "#0ea5e9", badge: "Teknoloji" },
      { id: "fire", name: "Altın Ateş Krampon", desc: "Şut atarken etrafa kıvılcım saçar.", cost: 1200, color: "#f59e0b", badge: "Ateşli" },
      { id: "lava", name: "Lav Kramponu", desc: "Erimiş magmanın yakıcı gücünü taşıyın.", cost: 1500, color: "#ef4444", badge: "Efsanevi" },
      { id: "diamond", name: "Elmas Krampon", desc: "Kristal berraklığında şeffaf taban.", cost: 1600, color: "#38bdf8", badge: "Premium" },
      { id: "poison", name: "Zehir Krampon", desc: "Toksik yeşil ışıltılı ölümcül kramp.", cost: 1400, color: "#4ade80", badge: "Tehlikeli" }
    ];

    const trailsCatalog = [
      { id: "default", name: "Varsayılan İz", desc: "Klasik şut çizgisi.", cost: 0, color: "#64748b", badge: "Ücretsiz" },
      { id: "cyber", name: "Siber Neon Şut İzi", desc: "Kare neon siber cyan veri çizgileri.", cost: 800, color: "#06b6d4", badge: "Teknoloji" },
      { id: "flame", name: "Alev Şut İzi", desc: "Topun arkasından alevler püskürsün.", cost: 1000, color: "#f97316", badge: "Ateşli" },
      { id: "rainbow", name: "Gökkuşağı İzi", desc: "Rengarenk büyülü yıldızlar ve parıltılar.", cost: 1500, color: "#a855f7", badge: "Sihirli" },
      { id: "shadow", name: "Gölge İzi", desc: "Mor dumanlı karanlık partiküller.", cost: 1200, color: "#7c3aed", badge: "Gizemli" },
      { id: "star", name: "Yıldız İzi", desc: "Parlayan sarı yıldızlar saçılır.", cost: 1100, color: "#eab308", badge: "Parlak" }
    ];

    let activeCatalog = [];
    let listKey = "";
    let equippedKey = "";

    if (this.currentShopTab === 'hats') {
      activeCatalog = hatsCatalog;
      listKey = 'unlockedHats';
      equippedKey = 'equippedHat';
    } else if (this.currentShopTab === 'boots') {
      activeCatalog = bootsCatalog;
      listKey = 'unlockedBoots';
      equippedKey = 'equippedBoot';
    } else {
      activeCatalog = trailsCatalog;
      listKey = 'unlockedTrails';
      equippedKey = 'equippedTrail';
    }

    const unlockedList = cosmetics[listKey] || [];
    const equippedItem = cosmetics[equippedKey] || "";

    const grid = document.createElement('div');
    grid.className = "grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4";

    activeCatalog.forEach(item => {
      const card = document.createElement('div');
      
      const isUnlocked = unlockedList.includes(item.id);
      const isEquipped = (equippedItem === item.id || (item.id === "none" && equippedItem === "") || (item.id === "default" && equippedItem === ""));
      
      let buttonHtml = "";
      let borderClass = "";
      let cardGlow = "";
      
      if (isEquipped) {
        borderClass = "border-2";
        cardGlow = `border-color: ${item.color}; box-shadow: 0 0 20px ${item.color}44; background: ${item.color}10;`;
        buttonHtml = `
          <button class="font-black text-[10px] py-2 px-4 rounded-xl cursor-default uppercase tracking-wider text-slate-950" style="background: ${item.color}">
            <i class="fa-solid fa-circle-check"></i> Kuşanıldı
          </button>
        `;
      } else if (isUnlocked) {
        borderClass = "border";
        cardGlow = `border-color: ${item.color}50; background: ${item.color}08;`;
        buttonHtml = `
          <button onclick="window.gameApp.handleShopEquip('${item.id}')" class="font-black text-[10px] py-2 px-4 rounded-xl transition-all duration-150 uppercase tracking-wider" style="background: ${item.color}20; color: ${item.color}; border: 1px solid ${item.color}50;" onmouseover="this.style.background='${item.color}'; this.style.color='#0f172a'" onmouseout="this.style.background='${item.color}20'; this.style.color='${item.color}'">
            Kuşan
          </button>
        `;
      } else if (item.isDay7Special && item.id === "crown") {
        borderClass = "border";
        cardGlow = `border-color: ${item.color}30; background: #0f172a;`;
        buttonHtml = `
          <button class="bg-slate-800 text-slate-500 border border-white/5 font-black text-[9px] py-2 px-3 rounded-xl cursor-not-allowed uppercase tracking-wide mr-2">
            7. Gün Ödülü
          </button>
          <button onclick="window.gameApp.handleShopBuy('${item.id}', ${item.cost})" class="font-black text-[10px] py-2 px-3 rounded-xl transition-all duration-150 uppercase tracking-wider flex items-center gap-1 text-slate-950" style="background: ${item.color};">
            <i class="fa-solid fa-coins"></i> ${item.cost}
          </button>
        `;
      } else {
        borderClass = "border";
        cardGlow = `border-color: rgba(255,255,255,0.07); background: #0f172a80;`;
        buttonHtml = `
          <button onclick="window.gameApp.handleShopBuy('${item.id}', ${item.cost})" class="font-black text-[10px] py-2 px-4 rounded-xl transition-all duration-200 uppercase tracking-wider flex items-center gap-1 text-slate-950 hover:scale-105" style="background: ${item.color};" onmouseover="this.style.opacity='0.85'" onmouseout="this.style.opacity='1'">
            <i class="fa-solid fa-coins"></i> ${item.cost} Satın Al
          </button>
        `;
      }

      // Badge coloring
      const badgeStyle = `background: ${item.color}20; color: ${item.color}; border: 1px solid ${item.color}40;`;

      card.className = `${borderClass} p-4 rounded-2xl flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5`;
      card.style.cssText = cardGlow;

      card.innerHTML = `
        <div class="flex gap-3 items-start mb-3">
          <div class="w-14 h-14 rounded-xl flex items-center justify-center shrink-0 overflow-hidden" style="background: ${item.color}15; border: 1px solid ${item.color}30;">
            ${getItemPreview(this.currentShopTab, item.id)}
          </div>
          <div class="text-left flex-1">
            <div class="flex items-center gap-2 mb-1">
              <h4 class="text-sm font-black text-slate-100 tracking-wide">${item.name}</h4>
              <span class="text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider" style="${badgeStyle}">${item.badge}</span>
            </div>
            <p class="text-[11px] text-slate-400 leading-relaxed">${item.desc}</p>
          </div>
        </div>
        <div class="flex justify-end items-center gap-2 pt-2" style="border-top: 1px solid ${item.color}20;">
          ${buttonHtml}
        </div>
      `;

      grid.appendChild(card);
    });

    container.appendChild(grid);
  }

  handleShopBuy(itemId, cost) {
    this.sounds.playWhistle('start');
    const result = this.progression.buyCosmetic(this.currentShopTab, itemId, cost);
    if (result.success) {
      this.showToast(this.language === 'tr' ? "Eşya başarıyla satın alındı ve kuşanıldı!" : "Item purchased and equipped successfully!", "success");
      
      // Auto-equip purchased cosmetic immediately
      this.progression.equipCosmetic(this.currentShopTab, itemId);

      this.updateProfileWidget();
      this.renderShop();
    } else {
      this.showToast(result.reason, "error");
    }
  }

  handleShopEquip(itemId) {
    this.sounds.playWhistle('start');
    const result = this.progression.equipCosmetic(this.currentShopTab, itemId);
    if (result.success) {
      this.showToast(this.language === 'tr' ? "Kozmetik kuşanıldı!" : "Cosmetic equipped!", "success");
      this.renderShop();
    } else {
      this.showToast(result.reason, "error");
    }
  }

  // --- STADIUM CHAT & SPEECH BUBBLES ---
  triggerQuickChat(id) {
    // Emoji map for quick chat buttons 1-5
    const emojiMap = {
      1: "😄",
      2: "😠",
      3: "😭",
      4: "🔥",
      5: "😎",
      6: "🎉"
    };

    const emoji = emojiMap[id] || "😄";

    let p = this.p1;
    let senderName = this.progression.profile.name || "P1";

    if (this.gameMode === 'online') {
      if (!this.multiplayer.isHost) {
        p = this.p2;
        senderName = this.multiplayer.opponentName || "P2";
      }
    }

    // Set emoji bubble on player (shown by renderer above head)
    p.activeEmoji = emoji;
    p.chatMessage = emoji; // keep chatMessage for speech bubble renderer
    
    // Clear old timeout
    if (p.emojiTimeout) clearTimeout(p.emojiTimeout);
    p.emojiTimeout = setTimeout(() => {
      p.activeEmoji = null;
      p.chatMessage = null;
    }, 2500);

    // Highlight the clicked button briefly
    const btn = document.getElementById(`btn-quick-chat-${id}`);
    if (btn) {
      btn.classList.add('scale-110', 'brightness-125');
      setTimeout(() => btn.classList.remove('scale-110', 'brightness-125'), 300);
    }

    // If offline against bot, schedule bot emoji reaction
    if (this.gameMode === 'ai') {
      setTimeout(() => {
        this.triggerBotChatReaction(id);
      }, 500 + Math.random() * 1000);
    }
  }

  triggerBotChatReaction(userMsgIdOrText) {
    if (!this.gameActive || this.gameMode !== 'ai') return;

    // Bot reactions - emoji pairs matching user's emoji sends
    const emojiReactions = {
      1: ['😄', '🤝', '👍'],
      2: ['😅', '🥴', '😤'],
      3: ['😂', '🤣', '😤'],
      4: ['🔥', '💪', '⚡'],
      5: ['😎', '😏', '🙄'],
      6: ['🎉', '👏', '🎊']
    };

    const generalEmojis = ['😤', '🔥', '💪', '😎', '🤔', '😏'];

    let possibleEmojis = [];
    if (typeof userMsgIdOrText === 'number' && userMsgIdOrText >= 1 && userMsgIdOrText <= 6) {
      possibleEmojis = emojiReactions[userMsgIdOrText] || generalEmojis;
    } else {
      possibleEmojis = generalEmojis;
    }

    const reply = possibleEmojis[Math.floor(Math.random() * possibleEmojis.length)];
    
    // Set emoji on player 2 (AI Bot)
    this.p2.chatMessage = reply;
    this.p2.activeEmoji = reply;

    if (this.p2.chatTimeout) clearTimeout(this.p2.chatTimeout);
    this.p2.chatTimeout = setTimeout(() => {
      this.p2.chatMessage = null;
      this.p2.activeEmoji = null;
    }, 2500);

    // Add to chat box
    const botName = document.getElementById('hud-p2-name').innerText || "AI Bot";
    this.appendStadiumChatMessage(botName, reply, 'text-pink-400');
  }

  sendStadiumMessage() {
    const chatInput = document.getElementById('input-lobby-chat');
    if (!chatInput) return;

    const text = (chatInput.value || '').trim();
    if (!text) return;

    chatInput.value = "";

    if (this.gameMode === 'online') {
      if (this.multiplayer.socket && this.multiplayer.roomId) {
        this.multiplayer.socket.emit('send_lobby_chat', {
          roomId: this.multiplayer.roomId,
          senderName: this.progression.profile.name,
          message: text
        });
      }
    } else {
      // Local or AI Match
      const myName = this.progression.profile.name || "P1";
      this.appendStadiumChatMessage(myName, text, 'text-cyan-400');

      if (this.gameMode === 'ai') {
        // Trigger a simulated bot reaction to typed chat!
        setTimeout(() => {
          this.triggerBotChatReaction(text);
        }, 800 + Math.random() * 1000);
      }
    }
  }

  appendStadiumChatMessage(sender, text, nameColorClass) {
    const container = document.getElementById('lobby-chat-messages');
    if (!container) return;

    const row = document.createElement('div');
    row.className = "text-[11px] leading-relaxed p-1.5 rounded bg-slate-950/20 border-b border-white/5";
    
    row.innerHTML = `
      <span class="font-extrabold uppercase ${nameColorClass}">${sender}:</span>
      <span class="text-slate-100 font-medium ml-1">${text}</span>
    `;

    container.appendChild(row);

    // Scroll to bottom of chat automatically
    container.scrollTop = container.scrollHeight;
  }

  // --- GOOGLE ACCOUNT MODAL ---
  openGoogleModal() {
    const modal = document.getElementById('modal-google');
    if (!modal) return;

    // Reset to loading state
    const loading = document.getElementById('google-accounts-loading');
    const rendered = document.getElementById('google-accounts-rendered');
    if (loading) loading.classList.remove('hidden');
    if (rendered) { rendered.classList.add('hidden'); rendered.innerHTML = ''; }

    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      const inner = modal.querySelector('.transform');
      if (inner) { inner.classList.remove('scale-95'); inner.classList.add('scale-100'); }
    }, 10);

    // Build account list: saved kafatopu accounts + GIS hint
    setTimeout(() => {
      this.buildGoogleAccountsList();
    }, 300);
  }

  buildGoogleAccountsList() {
    const loading = document.getElementById('google-accounts-loading');
    const rendered = document.getElementById('google-accounts-rendered');
    if (!rendered) return;

    // Gather all previously used Google accounts from kafatopu_accounts in localStorage
    const accounts = JSON.parse(this.safeGetItem('kafatopu_accounts', '{}'));
    const googleAccounts = Object.values(accounts).filter(a => a.isGoogle || a.email);

    // Try to get hint from GIS (which email Google thinks is logged in)
    let gisHintEmail = '';
    try {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        // GIS hint email from cookie (FedCM / One Tap hint)
        const hint = document.cookie.split(';').find(c => c.trim().startsWith('g_state='));
        if (hint) gisHintEmail = ''; // can't decode easily, skip
      }
    } catch (e) {}

    rendered.innerHTML = '';

    if (googleAccounts.length === 0) {
      // No saved accounts — show a prompt to sign in with Google natively
      rendered.innerHTML = `
        <div class="flex flex-col items-center justify-center py-8 px-6 gap-4 text-center">
          <div class="w-16 h-16 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center">
            <i class="fa-brands fa-google text-2xl" style="color: #4285F4"></i>
          </div>
          <div>
            <p class="text-sm font-bold text-slate-200">Kayıtlı hesap bulunamadı</p>
            <p class="text-xs text-slate-400 mt-1">"Başka bir hesap kullan" ile Google hesabına giriş yap</p>
          </div>
        </div>
      `;
    } else {
      // Render saved accounts
      googleAccounts.forEach((acc, i) => {
        const initials = (acc.username || acc.email || 'G').split(/[ .@]/)
          .filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
        const colors = [
          'from-blue-600 to-cyan-500',
          'from-rose-600 to-pink-500',
          'from-emerald-600 to-teal-500',
          'from-violet-600 to-purple-500',
          'from-amber-600 to-orange-500'
        ];
        const color = colors[i % colors.length];
        const displayName = acc.username || acc.email;
        const displayEmail = acc.email;
        const profile = acc.profile || {};
        const level = profile.level || 1;
        const wins = profile.wins || 0;

        const btn = document.createElement('button');
        btn.className = 'w-full flex items-center gap-3 px-4 py-3.5 hover:bg-white/5 transition-all text-left group';
        btn.innerHTML = `
          <div class="w-10 h-10 rounded-full bg-gradient-to-tr ${color} flex items-center justify-center font-black text-white text-sm shadow-md shrink-0">
            ${initials}
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-bold text-slate-100 truncate">${displayName}</div>
            <div class="text-[11px] text-slate-400 font-medium truncate">${displayEmail}</div>
            <div class="flex items-center gap-2 mt-0.5">
              <span class="text-[10px] text-cyan-400 font-bold">LV.${level}</span>
              <span class="text-[10px] text-slate-500">•</span>
              <span class="text-[10px] text-amber-400 font-bold">${wins} Galibiyet</span>
            </div>
          </div>
          <i class="fa-solid fa-chevron-right text-slate-600 group-hover:text-slate-300 text-xs transition-colors"></i>
        `;
        btn.addEventListener('click', () => {
          this.handleGoogleAccountSelect(displayEmail, displayName);
        });
        rendered.appendChild(btn);
      });
    }

    // Hide loading, show accounts
    if (loading) loading.classList.add('hidden');
    rendered.classList.remove('hidden');
  }

  // Trigger real Google Identity Services sign-in popup
  initiateGoogleSignIn() {
    // GOOGLE_CLIENT_ID: Replace this with your own from console.cloud.google.com
    // Create a project > APIs & Services > Credentials > OAuth 2.0 Client ID
    // Add http://localhost:3000 as authorized origin
    const GOOGLE_CLIENT_ID = window.KAFATOPU_GOOGLE_CLIENT_ID || '';

    if (!GOOGLE_CLIENT_ID) {
      // No client ID configured - show setup instructions
      this.showToast('Google Client ID gerekli. Lütfen Google Cloud Console\'dan alın.', 'warning');
      // Open Google accounts in new tab as fallback
      window.open('https://accounts.google.com', '_blank');
      return;
    }

    if (window.google && window.google.accounts) {
      // Use Google Identity Services
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: 'openid email profile',
        callback: (response) => {
          if (response.access_token) {
            // Fetch user info from Google
            fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${response.access_token}` }
            })
            .then(r => r.json())
            .then(userInfo => {
              const email = userInfo.email || '';
              const name = userInfo.name || email.split('@')[0];
              this.handleGoogleAccountSelect(email, name);
            })
            .catch(() => this.showToast('Google bilgileri alınamadı.', 'error'));
          }
        }
      });
      client.requestAccessToken({ prompt: 'select_account' });
    } else {
      this.showToast('Google servisi yüklenemedi. İnternet bağlantınızı kontrol edin.', 'warning');
    }
  }

  closeGoogleModal() {
    const modal = document.getElementById('modal-google');
    if (!modal) return;
    modal.classList.remove('opacity-100');
    const inner = modal.querySelector('.transform');
    if (inner) { inner.classList.remove('scale-100'); inner.classList.add('scale-95'); }
    setTimeout(() => modal.classList.add('hidden'), 300);
  }

  handleGoogleAccountSelect(email, name) {
    this.sounds.init();
    // Load or create this account in persistent storage
    const accounts = JSON.parse(this.safeGetItem('kafatopu_accounts', '{}'));
    if (!accounts[email]) {
      // First time - create fresh profile
      const defaultProfile = {
        name: name,
        team: 'GS',
        gold: 500,
        wins: 0,
        losses: 0,
        xp: 0,
        level: 1,
        stats: { speed: 1, shot: 1, jump: 1 },
        cosmetics: {
          equippedHat: "", equippedBoot: "", equippedTrail: "",
          unlockedHats: ["none"], unlockedBoots: ["default"], unlockedTrails: ["default"]
        },
        dailyReward: { lastClaimed: 0, streak: 0 }
      };
      accounts[email] = { email, password: '', username: name, isGoogle: true, profile: defaultProfile };
      this.safeSetItem('kafatopu_accounts', JSON.stringify(accounts));
    }
    // Log in
    this.safeSetItem('kafatopu_active_email', email);
    this.progression.profile = accounts[email].profile;
    this.progression.saveProfile();
    this.closeGoogleModal();
    this.updateProfileWidget();
    this.sounds.playWhistle('start');
    this.showToast(`Google ile giriş: ${name} 👋`, "success");
    this.showScreen('screen-menu');
  }

  // --- DETAILED PROFILE MODAL ---
  openProfileModal() {
    const modal = document.getElementById('modal-profile');
    if (!modal) return;
    this.renderProfileModalContent();
    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      const inner = modal.querySelector('.transform');
      if (inner) { inner.classList.remove('scale-95'); inner.classList.add('scale-100'); }
    }, 10);
  }

  closeProfileModal() {
    const modal = document.getElementById('modal-profile');
    if (!modal) return;
    modal.classList.remove('opacity-100');
    const inner = modal.querySelector('.transform');
    if (inner) { inner.classList.remove('scale-100'); inner.classList.add('scale-95'); }
    setTimeout(() => modal.classList.add('hidden'), 300);
  }

  renderProfileModalContent() {
    const prof = this.progression.profile;
    const wins = prof.wins || 0;
    const losses = prof.losses || 0;
    const totalGames = wins + losses;
    const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;
    const trophies = wins * 15;
    const xpPct = Math.min(100, Math.round((prof.xp / (prof.level * 100)) * 100));

    // Update modal fields
    const levelEl = document.getElementById('modal-profile-level');
    if (levelEl) levelEl.innerText = `LV.${prof.level}`;

    const xpBarEl = document.getElementById('modal-profile-xp-bar');
    if (xpBarEl) xpBarEl.style.width = `${xpPct}%`;

    const xpTextEl = document.getElementById('modal-profile-xp-text');
    if (xpTextEl) xpTextEl.innerText = `${prof.xp} / ${prof.level * 100}`;

    const trophiesEl = document.getElementById('modal-profile-trophies');
    if (trophiesEl) trophiesEl.innerText = `${trophies} 🏆`;

    const winsEl = document.getElementById('modal-profile-wins-val');
    if (winsEl) winsEl.innerText = wins;

    const lossesEl = document.getElementById('modal-profile-losses-val');
    if (lossesEl) lossesEl.innerText = losses;

    const winRateEl = document.getElementById('modal-profile-winrate-val');
    if (winRateEl) winRateEl.innerText = `${winRate}%`;

    // Cosmetics display
    const cosEl = document.getElementById('modal-profile-cosmetics-val');
    if (cosEl) {
      const hatName = prof.cosmetics?.equippedHat || 'Yok';
      const bootName = prof.cosmetics?.equippedBoot || 'Standart';
      cosEl.innerText = `Şapka: ${hatName} | Krampon: ${bootName}`;
    }

    // Achievements grid
    const achievements = [
      { emoji: '🥉', label: 'Bronz Kupa', threshold: 1 },
      { emoji: '🥈', label: 'Gümüş Kupa', threshold: 5 },
      { emoji: '🥇', label: 'Altın Kupa', threshold: 10 },
      { emoji: '💎', label: 'Elmas Kupa', threshold: 25 },
      { emoji: '🏆', label: 'Efsanevi', threshold: 50 }
    ];

    const achievGrid = document.getElementById('modal-profile-achievements');
    if (achievGrid) {
      achievGrid.innerHTML = achievements.map(a => {
        const unlocked = wins >= a.threshold;
        return `
          <div class="flex flex-col items-center gap-1 p-2 rounded-xl border transition-all"
               style="${unlocked 
                 ? 'border-color: rgba(255,215,0,0.4); background: rgba(255,215,0,0.08);' 
                 : 'border-color: rgba(255,255,255,0.05); background: rgba(15,23,42,0.4); opacity: 0.4; filter: grayscale(1);'}">
            <span style="font-size: 24px; line-height: 1;">${a.emoji}</span>
            <span class="text-[9px] font-black uppercase tracking-wide" style="color: ${unlocked ? '#fbbf24' : '#64748b'}">${a.label}</span>
            <span class="text-[8px] font-bold" style="color: ${unlocked ? '#86efac' : '#475569'}">${a.threshold}+ Galibiyet</span>
          </div>
        `;
      }).join('');
    }
  }
}

// Instantiate game shell on script launch with safe check for already loaded documents
if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', () => {
    new AppCoordinator();
  });
} else {
  new AppCoordinator();
}

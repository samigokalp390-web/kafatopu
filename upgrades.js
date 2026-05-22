/**
 * 2D Kafa Topu (Head Ball) - Progression & Upgrades Manager
 * Expert Full-Stack Developer Edition
 * 
 * Handles:
 * - Load/Save persistent profile data from LocalStorage.
 * - Stat levels (Speed, Shot Power, Jump) ranging from 1 to 10.
 * - Exponential gold upgrade cost scaling.
 * - XP gains and Level-up thresholds.
 * - Standard team/avatar settings.
 */

export class ProgressionManager {
  constructor() {
    this.storageKey = "kafatopu_player_profile";
    this.profile = this.loadProfile();
  }

  // Safe localStorage helper methods to protect against strict browser blocks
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

  // Getter and setter to automatically sanitize profile structures
  get profile() {
    return this._profile;
  }

  set profile(val) {
    this._profile = this.sanitizeProfile(val);
  }

  // Ensure the profile object has all required properties and nested structures
  sanitizeProfile(rawProfile) {
    const defaults = {
      name: "Misafir Oyuncu",
      team: "GS",
      gold: 500, // Starter gold
      wins: 0,
      losses: 0,
      xp: 0,
      level: 1,
      stats: {
        speed: 1, // level 1-10
        shot: 1,  // level 1-10
        jump: 1   // level 1-10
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

    if (!rawProfile) return defaults;

    // Deep merge to guarantee all fields exist
    const sanitized = { ...defaults, ...rawProfile };
    
    // Ensure stats structure exists and is filled
    sanitized.stats = { ...defaults.stats, ...rawProfile.stats };
    
    // Ensure cosmetics structure exists and is filled
    sanitized.cosmetics = { ...defaults.cosmetics, ...rawProfile.cosmetics };
    
    // Ensure dailyReward structure exists and is filled
    sanitized.dailyReward = { ...defaults.dailyReward, ...rawProfile.dailyReward };

    return sanitized;
  }

  // Load profile from storage or initialize defaults
  loadProfile() {
    let rawLoaded = null;
    try {
      const data = this.safeGetItem(this.storageKey);
      if (data) {
        rawLoaded = JSON.parse(data);
      }
    } catch (e) {
      console.warn("Could not read localStorage, using default profile.");
    }

    return this.sanitizeProfile(rawLoaded);
  }

  // Persist current profile to localStorage
  saveProfile() {
    try {
      // Ensure the profile is clean before saving
      this.profile = this.sanitizeProfile(this.profile);
      
      this.safeSetItem(this.storageKey, JSON.stringify(this.profile));
      
      // Auto-sync progression changes to correct account block if logged in
      const activeEmail = this.safeGetItem("kafatopu_active_email");
      if (activeEmail) {
        const accounts = JSON.parse(this.safeGetItem('kafatopu_accounts', '{}'));
        if (accounts[activeEmail]) {
          accounts[activeEmail].profile = this.profile;
          this.safeSetItem('kafatopu_accounts', JSON.stringify(accounts));
        }
      }
    } catch (e) {
      console.error("Failed to save profile to localStorage:", e);
    }
  }

  // Get current upgrade price based on current stat level
  getUpgradeCost(statLevel) {
    if (statLevel >= 10) return Infinity; // Max level reached
    const costs = [0, 150, 250, 400, 600, 900, 1300, 1800, 2500, 3500];
    return costs[statLevel] || 9999;
  }

  // Attempt upgrading a specific stat ('speed', 'shot', 'jump')
  upgradeStat(statName) {
    if (!this.profile.stats[statName]) return { success: false, reason: "Bilinmeyen yetenek" };
    
    const currentLevel = this.profile.stats[statName];
    if (currentLevel >= 10) {
      return { success: false, reason: "Maksimum seviyeye ulaşıldı!" };
    }

    const cost = this.getUpgradeCost(currentLevel);
    if (this.profile.gold < cost) {
      return { success: false, reason: "Yetersiz altın!" };
    }

    // Deduct cost and level up
    this.profile.gold -= cost;
    this.profile.stats[statName]++;
    this.saveProfile();

    return { 
      success: true, 
      newLevel: this.profile.stats[statName], 
      remainingGold: this.profile.gold 
    };
  }

  // Add Gold to player balance
  addGold(amount) {
    this.profile.gold += amount;
    this.saveProfile();
  }

  // Add XP and handle potential level-up
  addXp(amount) {
    this.profile.xp += amount;
    let leveledUp = false;
    
    // XP threshhold is Level * 100
    while (this.profile.xp >= this.profile.level * 100) {
      this.profile.xp -= this.profile.level * 100;
      this.profile.level++;
      this.profile.gold += this.profile.level * 100; // Level up gold reward!
      leveledUp = true;
    }

    this.saveProfile();
    return { leveledUp: leveledUp, currentLevel: this.profile.level, currentXp: this.profile.xp };
  }

  // Record a match outcome (win, loss, or draw)
  recordMatchResult(won, draw) {
    if (won) {
      this.profile.wins++;
    } else if (!draw) {
      this.profile.losses++;
    }
    this.saveProfile();
  }

  // Set Profile Metadata (Auth login integration)
  setProfileMetadata(name, team) {
    this.profile.name = name;
    if (team) this.profile.team = team;
    this.saveProfile();
  }

  // Attempt to purchase a cosmetic item ('hats', 'boots', 'trails')
  buyCosmetic(category, itemId, cost) {
    if (!this.profile.cosmetics) return { success: false, reason: "Veri yüklenemedi" };
    
    let listKey = "";
    if (category === 'hats') listKey = 'unlockedHats';
    if (category === 'boots') listKey = 'unlockedBoots';
    if (category === 'trails') listKey = 'unlockedTrails';
    if (!listKey) return { success: false, reason: "Bilinmeyen kategori" };

    const unlockedList = this.profile.cosmetics[listKey];
    if (unlockedList.includes(itemId)) {
      return { success: false, reason: "Zaten satın alınmış!" };
    }

    if (this.profile.gold < cost) {
      return { success: false, reason: "Yetersiz altın!" };
    }

    this.profile.gold -= cost;
    unlockedList.push(itemId);
    this.saveProfile();
    return { success: true, remainingGold: this.profile.gold };
  }

  // Equip a cosmetic item ('hats', 'boots', 'trails')
  equipCosmetic(category, itemId) {
    if (!this.profile.cosmetics) return { success: false, reason: "Veri yüklenemedi" };

    let listKey = "";
    let equippedKey = "";
    if (category === 'hats') { listKey = 'unlockedHats'; equippedKey = 'equippedHat'; }
    if (category === 'boots') { listKey = 'unlockedBoots'; equippedKey = 'equippedBoot'; }
    if (category === 'trails') { listKey = 'unlockedTrails'; equippedKey = 'equippedTrail'; }

    if (!listKey || !equippedKey) return { success: false, reason: "Bilinmeyen kategori" };

    const unlockedList = this.profile.cosmetics[listKey];
    if (itemId !== "" && itemId !== "none" && itemId !== "default" && !unlockedList.includes(itemId)) {
      return { success: false, reason: "Bu eşya kilitli!" };
    }

    this.profile.cosmetics[equippedKey] = itemId;
    this.saveProfile();
    return { success: true };
  }

  // Claim dynamic daily rewards
  claimDailyReward(amount, unlocksHat = null) {
    if (!this.profile.dailyReward) {
      this.profile.dailyReward = { lastClaimed: 0, streak: 0 };
    }
    
    const now = Date.now();
    this.profile.gold += amount;
    this.profile.dailyReward.lastClaimed = now;
    this.profile.dailyReward.streak = (this.profile.dailyReward.streak % 7) + 1;

    if (unlocksHat) {
      if (!this.profile.cosmetics.unlockedHats.includes(unlocksHat)) {
        this.profile.cosmetics.unlockedHats.push(unlocksHat);
      }
    }

    this.saveProfile();
    return { success: true, newGold: this.profile.gold, newStreak: this.profile.dailyReward.streak };
  }

  // Calculate actual numeric multiplier for physical constants inside game loop
  // Level 1 = 1.0x multiplier, Level 10 = 1.45x multiplier
  getStatMultiplier(statName) {
    const lvl = this.profile.stats[statName] || 1;
    return 1.0 + (lvl - 1) * 0.05; // 5% boost per level
  }
}

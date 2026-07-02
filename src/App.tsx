/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Clock,
  Plus,
  Trash2,
  Bell,
  BellOff,
  Volume2,
  Smartphone,
  Play,
  Check,
  Globe,
  Calendar,
  History,
  Clock3,
  ShoppingBag,
  Sprout,
  Sparkles,
  Coins,
  ZoomIn,
  ZoomOut,
  Move,
  CheckCircle,
  HelpCircle,
  RefreshCw,
  Sliders
} from "lucide-react";
import { Alarm, WorldClock, AlarmHistory, PlantedCrop, SeedDef } from "./types";
import { SEEDS_DB, getSeedById } from "./data/seeds";
import { playTickSound, playDojoBong, startAlarmSound, stopAlarmSound } from "./utils/audio";

// Sound synthesis helper for garden interactions
const playGardenSynthSound = (type: "plant" | "harvest" | "spin") => {
  if (typeof window === "undefined") return;
  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContextClass) return;

  try {
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === "plant") {
      // Warm pop sound
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(350, now + 0.15);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    } else if (type === "harvest") {
      // Ascending chime sparkle
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554.37, now + 0.08); // C#
      osc.frequency.setValueAtTime(659.25, now + 0.16); // E
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.35); // A
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
    } else if (type === "spin") {
      // Science fiction sweep
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.45);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  } catch (err) {
    // Suppress Web Audio autoplay policy blocks
  }
};

const DEFAULT_ALARMS: Alarm[] = [
  {
    id: "alarm-1",
    time: "07:00",
    period: "AM",
    label: "Morning Workout 🏃‍♂️",
    enabled: true,
    repeat: [1, 2, 3, 4, 5], // Mon-Fri
    sound: "melodic",
    vibrate: true,
    snoozeCount: 0
  },
  {
    id: "alarm-2",
    time: "08:30",
    period: "AM",
    label: "Daily Standup Meeting 💼",
    enabled: true,
    repeat: [1, 3, 5], // Mon, Wed, Fri
    sound: "digital",
    vibrate: true,
    snoozeCount: 0
  }
];

const WORLD_CITIES: WorldClock[] = [
  { id: "wc-1", city: "Tokyo", timezone: "Asia/Tokyo", country: "Japan" },
  { id: "wc-2", city: "London", timezone: "Europe/London", country: "United Kingdom" },
  { id: "wc-3", city: "New York", timezone: "America/New_York", country: "United States" },
  { id: "wc-4", city: "Manila", timezone: "Asia/Manila", country: "Philippines" }
];

export default function App() {
  // Splash sequence states
  const [introStep, setIntroStep] = useState<"minu" | "logo" | "ready">("minu");
  const [loadingProgress, setLoadingProgress] = useState(0);

  // Core Alarm states
  const [alarms, setAlarms] = useState<Alarm[]>(() => {
    const saved = localStorage.getItem("dojo_alarms");
    return saved ? JSON.parse(saved) : DEFAULT_ALARMS;
  });

  const [history, setHistory] = useState<AlarmHistory[]>(() => {
    const saved = localStorage.getItem("dojo_alarm_history");
    return saved ? JSON.parse(saved) : [
      {
        id: "hist-1",
        time: "07:00 AM",
        label: "Morning Workout 🏃‍♂️",
        action: "dismissed" as const,
        timestamp: "Today, 7:02 AM"
      }
    ];
  });

  // Current Time State (seconds resolution)
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [is24Hour, setIs24Hour] = useState<boolean>(false);

  // General controls
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"alarms" | "garden" | "world" | "history">("alarms");

  // New Alarm Input Form States
  const [newHour, setNewHour] = useState("07");
  const [newMinute, setNewMinute] = useState("00");
  const [newPeriod, setNewPeriod] = useState<"AM" | "PM">("AM");
  const [newLabel, setNewLabel] = useState("");
  const [newRepeat, setNewRepeat] = useState<number[]>([]);
  const [newSound, setNewSound] = useState("melodic");
  const [newVibrate, setNewVibrate] = useState(true);

  // Active Ringing Alarm States
  const [ringingAlarm, setRingingAlarm] = useState<Alarm | null>(null);
  const [isDemoRinging, setIsDemoRinging] = useState(false);

  // Notification popup
  const [recentNotification, setRecentNotification] = useState<string | null>(null);

  // ==========================================
  // GARDEN GAME STATE AND MECHANICS
  // ==========================================
  const [coins, setCoins] = useState<number>(() => {
    const saved = localStorage.getItem("garden_coins");
    return saved ? parseInt(saved, 10) : 150; // Starter coins
  });

  // Seeds in possession: seedId -> quantity
  const [inventorySeeds, setInventorySeeds] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem("garden_inventory_seeds");
    if (saved) return JSON.parse(saved);
    // Give some starter seeds so they can plant right away!
    return {
      "s-carrot": 2,
      "s-tomato": 2,
      "s-lettuce": 1
    };
  });

  // Harvested trees in possession: seedId -> quantity
  const [inventoryHarvests, setInventoryHarvests] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem("garden_inventory_harvests");
    return saved ? JSON.parse(saved) : {};
  });

  // Hotbar with 4 slots containing seedId or null
  const [hotbar, setHotbar] = useState<(string | null)[]>(() => {
    const saved = localStorage.getItem("garden_hotbar");
    return saved ? JSON.parse(saved) : ["s-carrot", "s-tomato", null, null];
  });

  const [activeHotbarIndex, setActiveHotbarIndex] = useState<number | null>(0); // Default selects slot 1

  // Planted crops on the massive grassland map
  const [plantedCrops, setPlantedCrops] = useState<PlantedCrop[]>(() => {
    const saved = localStorage.getItem("garden_planted_crops");
    if (saved) return JSON.parse(saved);
    // Starter sprouts
    return [
      { id: "starter-1", seedId: "s-carrot", x: 450, y: 400, stage: 1, plantedAt: "Starter" },
      { id: "starter-2", seedId: "s-tomato", x: 550, y: 480, stage: 2, plantedAt: "Starter" }
    ];
  });

  // Zooming & Panning on massive map
  const [zoom, setZoom] = useState<number>(1.0);
  const [panX, setPanX] = useState<number>(-200);
  const [panY, setPanY] = useState<number>(-200);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isSpacePressed, setIsSpacePressed] = useState<boolean>(false);

  // UI States for garden sub-panels
  const [isShopOpen, setIsShopOpen] = useState<boolean>(false);
  const [isGachaSpinning, setIsGachaSpinning] = useState<boolean>(false);
  const [gachaResult, setGachaResult] = useState<SeedDef | null>(null);
  const [activeShopTab, setActiveShopTab] = useState<"gacha" | "sell">("gacha");
  const [isEquipSelectionOpen, setIsEquipSelectionOpen] = useState<number | null>(null); // slot index to assign
  const [panMode, setPanMode] = useState<"plant" | "pan">("plant"); // helpful mobile toggle

  // Ref to the massive map element
  const mapContainerRef = useRef<HTMLDivElement>(null);

  // Tracking spacebar state globally
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === " " && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "SELECT") {
        e.preventDefault();
        setIsSpacePressed(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === " ") {
        setIsSpacePressed(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  // Save garden state
  useEffect(() => {
    localStorage.setItem("garden_coins", String(coins));
  }, [coins]);

  useEffect(() => {
    localStorage.setItem("garden_inventory_seeds", JSON.stringify(inventorySeeds));
  }, [inventorySeeds]);

  useEffect(() => {
    localStorage.setItem("garden_inventory_harvests", JSON.stringify(inventoryHarvests));
  }, [inventoryHarvests]);

  useEffect(() => {
    localStorage.setItem("garden_hotbar", JSON.stringify(hotbar));
  }, [hotbar]);

  useEffect(() => {
    localStorage.setItem("garden_planted_crops", JSON.stringify(plantedCrops));
  }, [plantedCrops]);

  // Alarms and persistent saving
  useEffect(() => {
    localStorage.setItem("dojo_alarms", JSON.stringify(alarms));
  }, [alarms]);

  useEffect(() => {
    localStorage.setItem("dojo_alarm_history", JSON.stringify(history));
  }, [history]);

  // Splash sequence triggers
  useEffect(() => {
    if (introStep === "minu") {
      const timer = setTimeout(() => {
        setIntroStep("logo");
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [introStep]);

  useEffect(() => {
    if (introStep === "logo") {
      const interval = setInterval(() => {
        setLoadingProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(() => {
              setIntroStep("ready");
              playDojoBong();
            }, 500);
            return 100;
          }
          return prev + 4;
        });
      }, 50);
      return () => clearInterval(interval);
    }
  }, [introStep]);

  // Main time clock tick (seconds)
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);

      // Do not double-trigger if alarm overlay is already active
      if (ringingAlarm) return;

      const currentHour = now.getHours();
      const currentMin = now.getMinutes();
      const currentSec = now.getSeconds();
      const currentDay = now.getDay();

      if (currentSec === 0) {
        const triggered = alarms.find(alarm => {
          if (!alarm.enabled) return false;

          const [aHourStr, aMinStr] = alarm.time.split(":");
          let aHour = parseInt(aHourStr, 10);
          const aMin = parseInt(aMinStr, 10);

          if (alarm.period !== "24H") {
            if (alarm.period === "PM" && aHour < 12) aHour += 12;
            if (alarm.period === "AM" && aHour === 12) aHour = 0;
          }

          const timeMatches = aHour === currentHour && aMin === currentMin;
          const dayMatches = alarm.repeat.length === 0 || alarm.repeat.includes(currentDay);

          return timeMatches && dayMatches;
        });

        if (triggered) {
          triggerAlarm(triggered);
        }
      }
    }, 500);

    return () => clearInterval(timer);
  }, [alarms, ringingAlarm]);

  const triggerAlarm = (alarm: Alarm) => {
    setRingingAlarm(alarm);
    startAlarmSound(alarm.sound);
    if ("vibrate" in navigator && alarm.vibrate) {
      navigator.vibrate([500, 300, 500, 300, 500]);
    }
  };

  // Alarm grow core function: random growth of up to 5 sprouts on any alarm attempt!
  const triggerAlarmGrowthEffect = () => {
    setPlantedCrops(prev => {
      const nonFullyGrownIndexes: number[] = [];
      prev.forEach((crop, idx) => {
        if (crop.stage < 3) {
          nonFullyGrownIndexes.push(idx);
        }
      });

      if (nonFullyGrownIndexes.length === 0) return prev;

      // Shuffle and pick up to 5
      const shuffled = [...nonFullyGrownIndexes].sort(() => Math.random() - 0.5);
      const selectedToGrow = shuffled.slice(0, 5);

      return prev.map((crop, idx) => {
        if (selectedToGrow.includes(idx)) {
          return {
            ...crop,
            stage: (crop.stage + 1) as 1 | 2 | 3
          };
        }
        return crop;
      });
    });

    triggerNotification("⚡ DOJO ALARM: 5 random sprouts have grown towards trees!");
  };

  const handleDismissAlarm = () => {
    if (!ringingAlarm) return;

    stopAlarmSound();
    if ("vibrate" in navigator) navigator.vibrate(0);

    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Append history
    const newLog: AlarmHistory = {
      id: "hist-" + Date.now(),
      time: `${ringingAlarm.time} ${ringingAlarm.period === "24H" ? "" : ringingAlarm.period}`,
      label: ringingAlarm.label || "Alarm",
      action: "dismissed",
      timestamp: `Today, ${nowStr}`
    };

    setHistory(prev => [newLog, ...prev]);

    // Apply seed growth
    triggerAlarmGrowthEffect();

    // Disable if one-time and not test mode
    if (ringingAlarm.repeat.length === 0 && !isDemoRinging) {
      setAlarms(prev =>
        prev.map(a => (a.id === ringingAlarm.id ? { ...a, enabled: false } : a))
      );
    }

    setRingingAlarm(null);
    setIsDemoRinging(false);
  };

  const handleSnoozeAlarm = () => {
    if (!ringingAlarm) return;

    stopAlarmSound();
    if ("vibrate" in navigator) navigator.vibrate(0);

    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const now = new Date();
    now.setMinutes(now.getMinutes() + 5);
    const snoozeHour = String(now.getHours()).padStart(2, "0");
    const snoozeMin = String(now.getMinutes()).padStart(2, "0");

    const newLog: AlarmHistory = {
      id: "hist-" + Date.now(),
      time: `${ringingAlarm.time} ${ringingAlarm.period === "24H" ? "" : ringingAlarm.period}`,
      label: ringingAlarm.label || "Alarm",
      action: "snoozed",
      timestamp: `Snoozed to ${snoozeHour}:${snoozeMin}`
    };

    setHistory(prev => [newLog, ...prev]);

    // Apply seed growth on snooze attempt too!
    triggerAlarmGrowthEffect();

    const temporarySnoozeAlarm: Alarm = {
      id: "snooze-" + Date.now(),
      time: `${snoozeHour}:${snoozeMin}`,
      period: is24Hour ? "24H" : (now.getHours() >= 12 ? "PM" : "AM"),
      label: `Snooze: ${ringingAlarm.label || "Alarm"}`,
      enabled: true,
      repeat: [],
      sound: ringingAlarm.sound,
      vibrate: ringingAlarm.vibrate,
      snoozeCount: ringingAlarm.snoozeCount + 1
    };

    setAlarms(prev => [temporarySnoozeAlarm, ...prev]);

    setRingingAlarm(null);
    setIsDemoRinging(false);
  };

  const triggerNotification = (msg: string) => {
    setRecentNotification(msg);
    setTimeout(() => setRecentNotification(null), 4000);
  };

  const handleTestSound = (soundPreset: string) => {
    playTickSound();
    triggerNotification(`🎵 Sound Demo: Playing "${soundPreset}"...`);
    startAlarmSound(soundPreset);
    setTimeout(() => {
      stopAlarmSound();
    }, 2800);
  };

  const handleAddAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    playTickSound();

    const formattedHour = newHour.padStart(2, "0");
    const formattedMin = newMinute.padStart(2, "0");

    const newAlarm: Alarm = {
      id: "alarm-" + Date.now(),
      time: `${formattedHour}:${formattedMin}`,
      period: is24Hour ? "24H" : newPeriod,
      label: newLabel.trim() || "Dojo Alarm ⏱️",
      enabled: true,
      repeat: newRepeat,
      sound: newSound,
      vibrate: newVibrate,
      snoozeCount: 0
    };

    setAlarms(prev => [...prev, newAlarm]);
    setIsAddModalOpen(false);
    setNewLabel("");
    setNewRepeat([]);

    triggerNotification("⏰ Alarm added successfully!");
  };

  const handleDeleteAlarm = (id: string) => {
    playTickSound();
    setAlarms(prev => prev.filter(a => a.id !== id));
    triggerNotification("🗑️ Alarm removed!");
  };

  const toggleAlarmEnabled = (id: string) => {
    playTickSound();
    setAlarms(prev =>
      prev.map(a => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
  };

  const toggleRepeatDay = (day: number) => {
    playTickSound();
    setNewRepeat(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort()
    );
  };

  const formatTimeStr = (date: Date) => {
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    let ampm = "";

    if (!is24Hour) {
      ampm = hours >= 12 ? " PM" : " AM";
      hours = hours % 12;
      hours = hours ? hours : 12;
    }

    const formattedHours = String(hours).padStart(2, "0");
    return {
      time: `${formattedHours}:${minutes}:${seconds}`,
      period: ampm
    };
  };

  const { time: displayTime, period: displayPeriod } = formatTimeStr(currentTime);

  const handleTriggerDemoAlarm = () => {
    playTickSound();
    setIsDemoRinging(true);
    const demoAlarm: Alarm = {
      id: "demo-alarm",
      time: "Now",
      period: "AM",
      label: "🔥 Dojo Alarm Demo Test!",
      enabled: true,
      repeat: [],
      sound: "heavy",
      vibrate: true,
      snoozeCount: 0
    };
    triggerAlarm(demoAlarm);
  };

  const activeAlarmsCount = alarms.filter(a => a.enabled).length;

  // ==========================================
  // MAP DRAG AND PAN SYSTEM
  // ==========================================
  const handleMapMouseDown = (e: React.MouseEvent) => {
    // Only pan if Pan Mode is active, or spacebar is down, or they click with wheel / non-left-click
    if (panMode === "pan" || isSpacePressed || e.button !== 0) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - panX, y: e.clientY - panY });
      e.preventDefault();
    }
  };

  const handleMapMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPanX(e.clientX - dragStart.x);
      setPanY(e.clientY - dragStart.y);
    }
  };

  const handleMapMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  // Plant a crop on the map coordinates computed from click
  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // If dragging or in panning mode, do not plant
    if (isDragging || panMode === "pan" || isSpacePressed) return;

    // Check if hotbar slot has a valid seed equipped
    if (activeHotbarIndex === null) {
      triggerNotification("⚠️ Select a seed slot in your Hotbar (bottom of map) first!");
      return;
    }

    const seedId = hotbar[activeHotbarIndex];
    if (!seedId) {
      triggerNotification("⚠️ This Hotbar slot is empty! Equip a seed by clicking on it.");
      return;
    }

    const ownedQty = inventorySeeds[seedId] || 0;
    if (ownedQty <= 0) {
      triggerNotification("⚠️ You run out of this seed! Buy/spin for more in the Gacha Shop.");
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    // Compute the true coordinate compensating for translation and zoom
    const clickX = (e.clientX - rect.left - panX) / zoom;
    const clickY = (e.clientY - rect.top - panY) / zoom;

    // Check boundary
    if (clickX < 0 || clickX > 2000 || clickY < 0 || clickY > 2000) return;

    // Deduct from inventory
    setInventorySeeds(prev => ({
      ...prev,
      [seedId]: Math.max(0, prev[seedId] - 1)
    }));

    // Plant sprout
    const newCrop: PlantedCrop = {
      id: "crop-" + Date.now() + Math.floor(Math.random() * 1000),
      seedId: seedId,
      x: clickX,
      y: clickY,
      stage: 1, // 1 = sprout
      plantedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    setPlantedCrops(prev => [...prev, newCrop]);
    playGardenSynthSound("plant");
    triggerNotification("🌱 Seed planted successfully! Keep active alarms to grow them.");
  };

  // Harvest tree at max stage
  const handleHarvestCrop = (cropId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering map planting click
    const crop = plantedCrops.find(c => c.id === cropId);
    if (!crop || crop.stage < 3) return;

    // Remove from map
    setPlantedCrops(prev => prev.filter(c => c.id !== cropId));

    // Add to harvested inventory
    setInventoryHarvests(prev => ({
      ...prev,
      [crop.seedId]: (prev[crop.seedId] || 0) + 1
    }));

    playGardenSynthSound("harvest");
    const seedInfo = getSeedById(crop.seedId);
    triggerNotification(`🌳 Collected 1x Mature ${seedInfo?.name || "Tree"}! Go to Shop to sell it.`);
  };

  // Gacha Spin Resolution
  const handleSpinGacha = () => {
    if (coins < 25) {
      triggerNotification("❌ Insufficient funds! You need 25 coins to spin the Gacha Wheel.");
      return;
    }

    playTickSound();
    setIsGachaSpinning(true);
    setGachaResult(null);

    // Cost deduct
    setCoins(prev => prev - 25);

    // Simulate 1.6s rotation delay
    setTimeout(() => {
      // Rates: Common (100% fallback), Rare (80%), Legendary (20%), Mythical (10%)
      // Evaluate from rarest to most common
      let rolledRarity: "common" | "rare" | "legendary" | "mythical" = "common";
      const rollValue = Math.random();

      if (rollValue < 0.10) {
        rolledRarity = "mythical";
      } else if (rollValue < 0.20) {
        rolledRarity = "legendary";
      } else if (rollValue < 0.80) {
        rolledRarity = "rare";
      } else {
        rolledRarity = "common";
      }

      const availableSeeds = SEEDS_DB.filter(s => s.rarity === rolledRarity);
      const chosenSeed = availableSeeds[Math.floor(Math.random() * availableSeeds.length)];

      // Add to seeds inventory
      setInventorySeeds(prev => ({
        ...prev,
        [chosenSeed.id]: (prev[chosenSeed.id] || 0) + 1
      }));

      setGachaResult(chosenSeed);
      setIsGachaSpinning(false);
      playGardenSynthSound("spin");
    }, 1500);
  };

  // Direct purchase options for common seeds (helps starting loops easily)
  const handleBuySeedDirect = (seed: SeedDef) => {
    if (coins < seed.buyPrice) {
      triggerNotification("❌ Insufficient coins!");
      return;
    }
    setCoins(prev => prev - seed.buyPrice);
    setInventorySeeds(prev => ({
      ...prev,
      [seed.id]: (prev[seed.id] || 0) + 1
    }));
    playGardenSynthSound("plant");
    triggerNotification(`🛒 Purchased 1x ${seed.name} seed!`);
  };

  // Sell individual harvest
  const handleSellHarvest = (seedId: string, qty: number) => {
    const seed = getSeedById(seedId);
    if (!seed || qty <= 0) return;

    const earnings = seed.sellPrice * qty;

    setCoins(prev => prev + earnings);
    setInventoryHarvests(prev => ({
      ...prev,
      [seedId]: 0
    }));

    playGardenSynthSound("harvest");
    triggerNotification(`🪙 Sold ${qty}x ${seed.name} crops for +${earnings} Coins!`);
  };

  // Sell ALL harvested crops
  const handleSellAllHarvests = () => {
    let totalEarnings = 0;
    let itemsSold = 0;

    Object.entries(inventoryHarvests).forEach(([seedId, qty]) => {
      const count = qty as number;
      const seed = getSeedById(seedId);
      if (seed && count > 0) {
        totalEarnings += seed.sellPrice * count;
        itemsSold += count;
      }
    });

    if (itemsSold === 0) {
      triggerNotification("ℹ️ No harvested crops available to sell in your inventory.");
      return;
    }

    setCoins(prev => prev + totalEarnings);
    setInventoryHarvests({});
    playGardenSynthSound("harvest");
    triggerNotification(`🪙 Sold ${itemsSold} crops in bulk! Earned +${totalEarnings} Coins!`);
  };

  // Equip seed to hotbar
  const handleEquipSeedToSlot = (slotIdx: number, seedId: string) => {
    playTickSound();
    setHotbar(prev => {
      const updated = [...prev];
      updated[slotIdx] = seedId;
      return updated;
    });
    setIsEquipSelectionOpen(null);
    triggerNotification(`🎒 Equipped ${getSeedById(seedId)?.name} into Hotbar slot ${slotIdx + 1}!`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative selection:bg-rose-500/30 selection:text-white overflow-x-hidden">
      
      {/* Cinematic Intro Splash Screen Sequence */}
      <AnimatePresence mode="wait">
        {introStep === "minu" && (
          <motion.div
            key="minu-splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="fixed inset-0 bg-slate-950 z-50 flex flex-col items-center justify-center text-center p-6 select-none"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1.2, ease: "easeOut" }}
              className="flex flex-col items-center"
            >
              <span className="text-[10px] tracking-[0.4em] text-rose-500/80 font-bold uppercase mb-3 font-mono">
                DEVELOPED BY
              </span>
              <h1 className="text-4xl md:text-6xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-rose-500 via-amber-400 to-rose-500 drop-shadow-[0_0_30px_rgba(244,63,94,0.45)] font-mono">
                MINU_Doapps
              </h1>
              <div className="mt-8 flex gap-2 items-center justify-center">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                </span>
                <span className="text-[9px] text-slate-400 font-mono tracking-[0.2em] uppercase">
                  INITIALIZING GAME ENGINE & ALARMS
                </span>
              </div>
            </motion.div>

            <button
              onClick={() => setIntroStep("ready")}
              className="absolute bottom-10 right-10 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white px-4 py-2 rounded-full text-xs font-mono font-bold tracking-widest transition-all uppercase cursor-pointer z-50"
            >
              Skip Intro
            </button>
          </motion.div>
        )}

        {introStep === "logo" && (
          <motion.div
            key="logo-splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="fixed inset-0 bg-slate-950 z-50 flex flex-col items-center justify-center text-center p-6 select-none"
          >
            <motion.div
              initial={{ y: 20, scale: 0.95, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              transition={{ duration: 0.8, type: "spring" }}
              className="flex flex-col items-center max-w-md"
            >
              <div className="p-4 bg-rose-500/10 rounded-2xl border-2 border-rose-500/25 text-rose-500 flex items-center justify-center shadow-[0_0_45px_rgba(244,63,94,0.3)] mb-6 animate-pulse">
                <Sprout size={50} className="text-rose-400 animate-bounce" />
              </div>

              <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-white font-sans leading-none flex items-center gap-2">
                DOJO GARDEN
                <span className="text-xs text-rose-400 bg-rose-950/60 border border-rose-900/60 px-2 py-0.5 rounded font-mono font-bold">
                  V2.0
                </span>
              </h1>

              <p className="text-slate-400 text-[10px] font-mono uppercase tracking-[0.25em] mt-3">
                Persistent Alarm-Grown Farming RPG
              </p>

              <div className="w-64 bg-slate-900 border border-slate-850 h-2.5 rounded-full mt-10 overflow-hidden relative shadow-inner">
                <motion.div
                  className="bg-gradient-to-r from-rose-500 via-amber-500 to-yellow-400 h-full rounded-full"
                  initial={{ width: "0%" }}
                  animate={{ width: `${loadingProgress}%` }}
                  transition={{ duration: 0.1 }}
                />
              </div>

              <span className="text-[9px] text-slate-400 font-mono uppercase tracking-widest mt-2.5">
                GENERATING GRASSLAND TILES... {loadingProgress}%
              </span>
            </motion.div>

            <button
              onClick={() => setIntroStep("ready")}
              className="absolute bottom-10 right-10 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white px-4 py-2 rounded-full text-xs font-mono font-bold tracking-widest transition-all uppercase cursor-pointer z-50"
            >
              Skip Intro
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top HUD Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4 z-30 sticky top-0 shadow-lg font-mono">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-rose-600 to-amber-500 p-2 rounded-xl text-white shadow-md shadow-rose-950/40">
            <Sprout size={20} className="text-emerald-300" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-black text-rose-400 leading-none tracking-widest">
              MINU_Doapps
            </span>
            <h1 className="text-lg font-black text-white leading-none tracking-tight">
              DOJO ALARM & GARDEN <span className="text-emerald-400 font-mono text-xs">V2</span>
            </h1>
          </div>
        </div>

        {/* HUD Stats */}
        <div className="flex items-center gap-4 flex-wrap">
          {/* Coins indicator */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 flex items-center gap-2 text-yellow-400">
            <Coins size={14} className="animate-pulse" />
            <span className="font-bold text-xs">{coins} Coins</span>
          </div>

          {/* Format Toggle */}
          <button
            onClick={() => {
              playTickSound();
              setIs24Hour(!is24Hour);
              triggerNotification(`🕒 Format: ${!is24Hour ? '24H' : '12H'}`);
            }}
            className="bg-slate-950/80 hover:bg-slate-850 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-xl text-xs transition-all cursor-pointer uppercase font-bold"
          >
            {is24Hour ? "24H" : "12H"}
          </button>

          {/* ZIP Download Button */}
          <a
            href="/project-source.zip"
            download="dojo-garden-project.zip"
            onClick={() => {
              playTickSound();
              triggerNotification("📦 Downloading offline HTML, JS, CSS and React source project ZIP...");
            }}
            className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-slate-950 font-black px-4 py-1.5 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-1.5 border border-emerald-400/20 hover:scale-105 active:scale-95"
            title="Download full project ZIP"
          >
            <span>DOWNLOAD ZIP 📥</span>
          </a>
        </div>
      </header>

      {/* Floating Alerts */}
      <AnimatePresence>
        {recentNotification && (
          <motion.div
            initial={{ opacity: 0, y: -25 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-20 left-1/2 transform -translate-x-1/2 bg-slate-900 border-2 border-emerald-500/50 text-slate-100 text-xs px-4 py-3 rounded-2xl shadow-2xl z-40 flex items-center gap-2.5 font-mono"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
            {recentNotification}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Core Split Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 z-10 relative">
        
        {/* LEFT COLUMN: Time and Alarm HUD panel (4 columns) */}
        <section className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Main Visual Clock */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden backdrop-blur-md shadow-xl">
            <span className="text-[9px] tracking-[0.3em] font-bold text-slate-500 uppercase font-mono mb-2">
              LOCAL SYSTEM TIME
            </span>

            <div className="flex items-baseline gap-1 z-10 font-mono">
              <h2 className="text-4xl md:text-5xl font-black text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.1)]">
                {displayTime}
              </h2>
              {displayPeriod && (
                <span className="text-lg font-black text-rose-400">
                  {displayPeriod}
                </span>
              )}
            </div>

            <div className="mt-4 flex items-center gap-2 text-slate-400 text-xs font-mono bg-slate-950/80 px-4 py-2 rounded-full border border-slate-800 shadow-inner">
              <Calendar size={13} className="text-rose-500" />
              <span>
                {currentTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
              </span>
            </div>

            {/* Quick stats panel */}
            <div className="w-full mt-6 pt-5 border-t border-slate-800/80 flex justify-between text-left text-[11px] font-mono text-slate-400">
              <div>
                <p className="text-slate-500 uppercase text-[9px] font-black">Active Alarms</p>
                <p className="text-sm font-bold text-white mt-0.5">{activeAlarmsCount} Scheduled</p>
              </div>
              <div className="text-right">
                <p className="text-slate-500 uppercase text-[9px] font-black">Planted Crops</p>
                <p className="text-sm font-bold text-emerald-400 mt-0.5">{plantedCrops.length} Crops</p>
              </div>
            </div>
          </div>

          {/* Quick Audio Test Console */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-5 backdrop-blur-md shadow-lg flex flex-col gap-4 font-mono">
            <h3 className="text-xs font-black tracking-wider text-slate-300 uppercase flex items-center gap-2">
              <Volume2 size={14} className="text-rose-500 animate-pulse" />
              ALARM TEST SOUNDS
            </h3>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {[
                { id: "digital", label: "📟 Digital", color: "border-cyan-500/20 hover:border-cyan-500/50 text-cyan-400 bg-cyan-950/10" },
                { id: "retro", label: "👾 Arcade", color: "border-purple-500/20 hover:border-purple-500/50 text-purple-400 bg-purple-950/10" },
                { id: "zen", label: "🔔 Temple Bell", color: "border-emerald-500/20 hover:border-emerald-500/50 text-emerald-400 bg-emerald-950/10" },
                { id: "melodic", label: "🎼 Chord Ring", color: "border-amber-500/20 hover:border-amber-500/50 text-amber-400 bg-amber-950/10" }
              ].map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => handleTestSound(preset.id)}
                  className={`border rounded-xl p-2 text-center text-xs font-semibold cursor-pointer transition-all active:scale-95 ${preset.color}`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

        </section>

        {/* RIGHT COLUMN: Interactive game map vs Alarm controls (8 columns) */}
        <section className="lg:col-span-8 flex flex-col gap-5">
          
          {/* Main Navigation Tabs */}
          <div className="bg-slate-900 border border-slate-800 p-1.5 rounded-2xl flex gap-1 font-mono">
            {[
              { id: "garden" as const, label: "🌾 DOJO GARDEN GAME", icon: Sprout },
              { id: "alarms" as const, label: "⏰ ALARMS", icon: Clock },
              { id: "world" as const, label: "🌐 WORLD", icon: Globe },
              { id: "history" as const, label: "📜 AUDIT LOG", icon: History }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    playTickSound();
                    setActiveTab(tab.id);
                  }}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black tracking-wider transition-all cursor-pointer ${
                    isActive
                      ? "bg-gradient-to-r from-emerald-600 to-emerald-500 text-white shadow-md shadow-emerald-950/40"
                      : "text-slate-400 hover:text-white hover:bg-slate-850"
                  }`}
                >
                  <Icon size={14} />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab contents window */}
          <div className="flex-1 min-h-[580px] bg-slate-900/60 border border-slate-800 rounded-3xl p-5 md:p-6 backdrop-blur-md relative flex flex-col justify-between shadow-xl">
            
            {/* TAB 1: DOJO GARDEN GAME */}
            {activeTab === "garden" && (
              <div className="flex flex-col gap-4 flex-1 h-full relative">
                
                {/* HUD Overlay inside garden header */}
                <div className="flex flex-wrap justify-between items-center gap-3 border-b border-slate-800 pb-3 font-mono">
                  <div>
                    <h3 className="text-sm font-black tracking-wider text-white uppercase flex items-center gap-1.5">
                      🌱 Massive Dojo Grassland
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      Space + Drag or Pan handle to move. Select seed below, then click grass to plant!
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Cheat helper button for testing growth manually! */}
                    <button
                      onClick={() => {
                        playTickSound();
                        triggerAlarmGrowthEffect();
                      }}
                      className="bg-amber-950/60 hover:bg-amber-900/60 border border-amber-850 text-amber-300 font-bold px-2.5 py-1 rounded-lg text-[10px] uppercase cursor-pointer"
                      title="Simulates standard alarm attempts growing random seeds"
                    >
                      ⚡ Grow Alarm Cheat
                    </button>

                    <button
                      onClick={() => {
                        playTickSound();
                        setIsShopOpen(true);
                      }}
                      className="bg-gradient-to-r from-yellow-600 to-amber-500 hover:from-yellow-500 hover:to-amber-400 text-slate-950 font-black px-3.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer"
                    >
                      <ShoppingBag size={13} />
                      SHOP & GACHA WHEEL
                    </button>
                  </div>
                </div>

                {/* Massive Map Control HUD */}
                <div className="absolute top-16 left-2 z-20 flex flex-col gap-2 font-mono text-[9px]">
                  {/* Zoom controls */}
                  <div className="bg-slate-950/80 border border-slate-800/80 p-1.5 rounded-xl flex items-center gap-1.5 shadow-md">
                    <button
                      onClick={() => setZoom(prev => Math.max(0.4, prev - 0.15))}
                      className="p-1 hover:bg-slate-800 rounded text-slate-300 cursor-pointer"
                      title="Zoom Out"
                    >
                      <ZoomOut size={12} />
                    </button>
                    <span className="text-slate-400 font-bold text-center w-8">
                      {Math.round(zoom * 100)}%
                    </span>
                    <button
                      onClick={() => setZoom(prev => Math.min(2.2, prev + 0.15))}
                      className="p-1 hover:bg-slate-800 rounded text-slate-300 cursor-pointer"
                      title="Zoom In"
                    >
                      <ZoomIn size={12} />
                    </button>
                    <button
                      onClick={() => {
                        setZoom(1.0);
                        setPanX(-200);
                        setPanY(-200);
                      }}
                      className="p-1 hover:bg-slate-800 rounded text-rose-400 cursor-pointer text-[8px] font-bold"
                    >
                      RESET
                    </button>
                  </div>

                  {/* Mode Selector for Mobile and Dragging */}
                  <div className="bg-slate-950/80 border border-slate-800/80 p-1 rounded-xl flex shadow-md overflow-hidden font-bold">
                    <button
                      onClick={() => setPanMode("plant")}
                      className={`px-2 py-1 rounded ${
                        panMode === "plant" ? "bg-emerald-500/20 text-emerald-400" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      🧑‍🌾 Plant Mode
                    </button>
                    <button
                      onClick={() => setPanMode("pan")}
                      className={`px-2 py-1 rounded ${
                        panMode === "pan" ? "bg-rose-500/20 text-rose-400" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      🖐️ Pan Mode
                    </button>
                  </div>
                </div>

                {/* COORDINATES STATS */}
                <div className="absolute top-16 right-2 z-20 bg-slate-950/80 border border-slate-800/80 px-2 py-1.5 rounded-xl font-mono text-[9px] text-slate-400 flex flex-col gap-0.5 shadow-md pointer-events-none">
                  <span>PAN X: {panX} | Y: {panY}</span>
                  {isSpacePressed && <span className="text-rose-400 animate-pulse font-bold">SPACEBAR HELD FOR PANNING</span>}
                </div>

                {/* THE MASSIVE GRASSLAND VIEWPORT */}
                <div
                  ref={mapContainerRef}
                  onMouseDown={handleMapMouseDown}
                  onMouseMove={handleMapMouseMove}
                  onMouseUp={handleMapMouseUpOrLeave}
                  onMouseLeave={handleMapMouseUpOrLeave}
                  className={`flex-1 h-[380px] rounded-2xl border-2 border-slate-800/80 overflow-hidden relative bg-slate-950 cursor-crosshair ${
                    (isSpacePressed || panMode === "pan") && "cursor-grab active:cursor-grabbing"
                  }`}
                  style={{
                    backgroundImage: "radial-gradient(#111827 20%, transparent 20%)",
                    backgroundSize: "24px 24px"
                  }}
                >
                  {/* The actual massive tiled lawn container */}
                  <div
                    onClick={handleMapClick}
                    className="absolute transition-transform duration-75 origin-top-left"
                    style={{
                      width: "2000px",
                      height: "2000px",
                      transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
                      backgroundColor: "#1b4d24", // Lawn green
                      backgroundImage: `
                        radial-gradient(#143a1a 1.5px, transparent 1.5px),
                        linear-gradient(rgba(20, 58, 26, 0.15) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(20, 58, 26, 0.15) 1px, transparent 1px)
                      `,
                      backgroundSize: "24px 24px, 48px 48px, 48px 48px"
                    }}
                  >
                    {/* Decorative map boundary indicator */}
                    <div className="absolute inset-0 border-[12px] border-emerald-950/40 pointer-events-none" />

                    <div className="absolute top-6 left-6 text-emerald-800 text-xs tracking-widest font-mono font-black uppercase pointer-events-none">
                      DOJO GRASSLAND MAP • 2000m x 2000m
                    </div>

                    {/* Planted Crops Rendering */}
                    {plantedCrops.map((crop) => {
                      const seedDef = getSeedById(crop.seedId);
                      if (!seedDef) return null;

                      // Display appropriate growth stages
                      let currentEmoji = seedDef.emoji; // stage 1 sprout
                      let stageLabel = "Sprout";
                      if (crop.stage === 2) {
                        currentEmoji = seedDef.plantEmoji;
                        stageLabel = "Young Plant";
                      } else if (crop.stage === 3) {
                        currentEmoji = seedDef.treeEmoji;
                        stageLabel = "Mature Tree";
                      }

                      const isMature = crop.stage === 3;

                      return (
                        <div
                          key={crop.id}
                          className="absolute transform -translate-x-1/2 -translate-y-1/2 group select-none"
                          style={{ left: crop.x, top: crop.y }}
                        >
                          {/* Growth glow / sparkles for mature trees */}
                          {isMature && (
                            <div className="absolute inset-0 w-14 h-14 -left-3 -top-3 rounded-full bg-yellow-400/25 animate-ping" />
                          )}

                          <div className="relative flex flex-col items-center">
                            
                            {/* Tap bubbles for harvest */}
                            {isMature && (
                              <button
                                onClick={(e) => handleHarvestCrop(crop.id, e)}
                                className="absolute -top-10 bg-yellow-400 border-2 border-slate-950 text-slate-950 font-black text-[9px] px-2 py-1 rounded-full animate-bounce shadow-md tracking-wider flex items-center gap-1 z-10 cursor-pointer"
                              >
                                <Sparkles size={8} />
                                HARVEST
                              </button>
                            )}

                            {/* Crop Emojis */}
                            <div
                              onClick={(e) => {
                                if (isMature) {
                                  handleHarvestCrop(crop.id, e);
                                }
                              }}
                              className={`text-4xl filter drop-shadow-lg transition-transform hover:scale-125 duration-150 ${
                                isMature ? "cursor-pointer animate-pulse" : "pointer-events-none"
                              }`}
                            >
                              {currentEmoji}
                            </div>

                            {/* Small hovering tooltip tag */}
                            <div className="opacity-0 group-hover:opacity-100 absolute -bottom-8 bg-slate-950/90 border border-slate-800 text-slate-200 text-[8px] font-mono px-2 py-1 rounded shadow-lg pointer-events-none whitespace-nowrap z-20 transition-opacity">
                              <span className="font-bold block text-white">{seedDef.name}</span>
                              <span className="text-slate-400">{stageLabel} (Stage {crop.stage}/3)</span>
                            </div>

                          </div>
                        </div>
                      );
                    })}

                  </div>
                </div>

                {/* THE 4-BOX HOTBAR PANEL AT BOTTOM */}
                <div className="mt-3 flex flex-col gap-2 font-mono">
                  <div className="flex justify-between items-center text-[10px] text-slate-400">
                    <span className="font-bold flex items-center gap-1">
                      <Sliders size={11} className="text-emerald-400" />
                      4-BOX HOTBAR (Select slot, then click on grass)
                    </span>
                    <button
                      onClick={() => {
                        playTickSound();
                        setIsShopOpen(true);
                        setActiveShopTab("sell");
                      }}
                      className="text-emerald-400 hover:text-emerald-300 hover:underline cursor-pointer"
                    >
                      🎒 Inventory Seeds List
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-3">
                    {hotbar.map((seedId, index) => {
                      const seed = seedId ? getSeedById(seedId) : null;
                      const isSelected = activeHotbarIndex === index;
                      const seedQty = seed ? (inventorySeeds[seed.id] || 0) : 0;

                      return (
                        <div
                          key={index}
                          onClick={() => {
                            playTickSound();
                            if (seed) {
                              setActiveHotbarIndex(index);
                            } else {
                              // If empty, open selection dialog
                              setIsEquipSelectionOpen(index);
                            }
                          }}
                          className={`relative border-2 rounded-2xl p-2.5 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                            isSelected
                              ? "bg-emerald-950/30 border-emerald-400 shadow-lg shadow-emerald-950/50 scale-102"
                              : "bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900/40"
                          }`}
                        >
                          {/* Slot Index Badge */}
                          <span className="absolute top-1 left-2 text-[8px] font-bold text-slate-500">
                            SLOT {index + 1}
                          </span>

                          {seed ? (
                            <div className="flex flex-col items-center py-1.5">
                              <span className="text-2xl mb-1">{seed.emoji}</span>
                              <span className="text-[9px] font-bold text-slate-300 tracking-tight leading-none block max-w-full truncate">
                                {seed.name.split(" ")[1] || seed.name}
                              </span>
                              {/* Quantity Badge */}
                              <span className={`absolute bottom-1 right-2 text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                                seedQty > 0 ? "bg-emerald-950/60 text-emerald-400 border border-emerald-900/55" : "bg-rose-950/60 text-rose-400 border border-rose-900/55"
                              }`}>
                                x{seedQty}
                              </span>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center py-2.5 text-slate-500 hover:text-slate-400">
                              <Plus className="opacity-60" size={16} />
                              <span className="text-[8px] font-bold uppercase mt-1">Equip</span>
                            </div>
                          )}

                          {/* Quick change button if already equipped */}
                          {seed && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                playTickSound();
                                setIsEquipSelectionOpen(index);
                              }}
                              className="absolute top-1 right-1.5 text-[8px] font-bold text-rose-400 hover:text-rose-300"
                            >
                              CHG
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            )}

            {/* TAB 2: ALARM SCHEDULER */}
            {activeTab === "alarms" && (
              <div className="flex flex-col gap-4 flex-1 font-mono">
                <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-black tracking-wider text-white uppercase">
                      Alarm Routines
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      Planted seeds grow up automatically with every alarm Snooze or Dismiss action!
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      playTickSound();
                      setIsAddModalOpen(true);
                    }}
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                  >
                    <Plus size={14} />
                    ADD ALARM
                  </button>
                </div>

                {/* List container */}
                <div className="flex flex-col gap-3 max-h-[360px] overflow-y-auto pr-1">
                  {alarms.length === 0 ? (
                    <div className="py-12 text-center text-slate-500 font-mono flex flex-col items-center gap-3">
                      <BellOff size={36} className="text-slate-600 animate-bounce" />
                      <p className="text-xs">No active alarm routines scheduled.</p>
                      <button
                        onClick={() => setIsAddModalOpen(true)}
                        className="text-emerald-400 font-black text-xs hover:underline uppercase"
                      >
                        Set your first alarm now +
                      </button>
                    </div>
                  ) : (
                    alarms.map((alarm) => {
                      const daysNames = ["S", "M", "T", "W", "T", "F", "S"];
                      return (
                        <div
                          key={alarm.id}
                          className={`bg-slate-950/60 border rounded-2xl p-4 flex items-center justify-between gap-4 transition-all relative overflow-hidden ${
                            alarm.enabled
                              ? "border-emerald-500/30 bg-emerald-950/5"
                              : "border-slate-850 hover:border-slate-800"
                          }`}
                        >
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-2xl md:text-3xl font-black text-white leading-none">
                                {alarm.time}
                              </span>
                              {alarm.period !== "24H" && (
                                <span className="text-xs font-black text-emerald-400">
                                  {alarm.period}
                                </span>
                              )}
                            </div>

                            <span className="text-xs text-slate-300 font-medium">
                              {alarm.label}
                            </span>

                            {/* Repeat indicators */}
                            <div className="flex gap-1 mt-1">
                              {daysNames.map((d, index) => {
                                const isSelected = alarm.repeat.includes(index);
                                return (
                                  <span
                                    key={index}
                                    className={`w-5 h-5 rounded-md text-[9px] font-bold flex items-center justify-center select-none ${
                                      isSelected
                                        ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-400"
                                        : "bg-slate-900 text-slate-500 border border-slate-850"
                                    }`}
                                  >
                                    {d}
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          {/* Controls */}
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => toggleAlarmEnabled(alarm.id)}
                              className={`w-11 h-6 rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                                alarm.enabled ? "bg-emerald-500" : "bg-slate-800"
                              }`}
                            >
                              <div
                                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                                  alarm.enabled ? "translate-x-5" : "translate-x-0"
                                }`}
                              />
                            </button>

                            <button
                              onClick={() => handleDeleteAlarm(alarm.id)}
                              className="text-slate-500 hover:text-rose-400 p-1.5 hover:bg-rose-500/10 rounded-xl transition-all cursor-pointer"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: WORLD TIME */}
            {activeTab === "world" && (
              <div className="flex flex-col gap-4 flex-1 font-mono">
                <div>
                  <h3 className="text-sm font-black tracking-wider text-white uppercase">
                    World Cities Clocks
                  </h3>
                  <p className="text-[10px] text-slate-400 border-b border-slate-800 pb-3">
                    Observe active times across principal international centers
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1 max-h-[360px] overflow-y-auto">
                  {WORLD_CITIES.map((city) => {
                    const cityTimeStr = currentTime.toLocaleTimeString("en-US", {
                      timeZone: city.timezone,
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                      hour12: !is24Hour
                    });

                    const cityDateStr = currentTime.toLocaleDateString("en-US", {
                      timeZone: city.timezone,
                      weekday: "short",
                      month: "short",
                      day: "numeric"
                    });

                    return (
                      <div
                        key={city.id}
                        className="bg-slate-950/60 border border-slate-850 hover:border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="text-sm font-black text-white">{city.city}</h4>
                            <span className="text-[9px] text-slate-500 uppercase tracking-widest">{city.country}</span>
                          </div>
                        </div>

                        <div className="flex justify-between items-baseline mt-1 border-t border-slate-850 pt-2">
                          <span className="text-xs text-slate-400">{cityDateStr}</span>
                          <span className="text-lg font-black text-white tracking-tight">
                            {cityTimeStr}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 4: AUDIT LOG */}
            {activeTab === "history" && (
              <div className="flex flex-col gap-4 flex-1 font-mono">
                <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-black tracking-wider text-white uppercase">
                      Audit Log History
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      Audit of recent actions taken during active alarm triggers
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      playTickSound();
                      setHistory([]);
                      triggerNotification("🗑️ Audit log cleared!");
                    }}
                    className="text-[10px] text-rose-400 hover:text-rose-300 font-black uppercase cursor-pointer"
                  >
                    Clear Log
                  </button>
                </div>

                <div className="flex flex-col gap-2 max-h-[360px] overflow-y-auto pr-1">
                  {history.length === 0 ? (
                    <div className="py-12 text-center text-slate-600 text-xs">
                      No events recorded yet. Configure alarm routines to populate audit data!
                    </div>
                  ) : (
                    history.map((item) => (
                      <div
                        key={item.id}
                        className="bg-slate-950/40 border border-slate-850 p-3 rounded-xl flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="font-bold text-white flex items-center gap-1.5">
                            {item.time} - <span className="text-slate-300 font-normal">{item.label}</span>
                          </span>
                          <span className="text-[9px] text-slate-500">{item.timestamp}</span>
                        </div>

                        <span
                          className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${
                            item.action === "dismissed"
                              ? "bg-emerald-950/30 border-emerald-500/30 text-emerald-400"
                              : "bg-amber-950/30 border-amber-500/30 text-amber-400"
                          }`}
                        >
                          {item.action}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Common static footer watermark */}
            <div className="mt-4 pt-3 border-t border-slate-800/60 text-center text-[9px] text-slate-500 uppercase tracking-[0.25em] font-mono select-none">
              Dojo Utility Ecosystem • Engineered by MINU_Doapps
            </div>

          </div>
        </section>

      </main>

      {/* QUICK QUICK-EQUIP POPUP (ASSIGN SEEDS TO HOTBAR SLOTS) */}
      <AnimatePresence>
        {isEquipSelectionOpen !== null && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="bg-slate-900 border-2 border-emerald-500/30 w-full max-w-md rounded-2xl p-6 shadow-2xl relative font-mono text-slate-200"
            >
              <h3 className="text-sm font-black tracking-widest text-white border-b border-slate-800 pb-3 uppercase flex items-center gap-1.5">
                🎒 EQUIP SEED TO HOTBAR SLOT {isEquipSelectionOpen + 1}
              </h3>

              <p className="text-slate-400 text-[10px] mt-2 leading-normal">
                Select any seed from the Dojo Catalog to assign to this Hotbar slot. If you are out of stock, you can spin the Gacha Wheel or purchase starter seeds to replenish them!
              </p>

              <div className="mt-4 flex flex-col gap-2.5 max-h-[250px] overflow-y-auto pr-1">
                {SEEDS_DB.map((seed) => {
                  const count = inventorySeeds[seed.id] || 0;
                  return (
                    <button
                      key={seed.id}
                      onClick={() => handleEquipSeedToSlot(isEquipSelectionOpen, seed.id)}
                      className="w-full bg-slate-950/80 border border-slate-800 hover:border-emerald-500/50 p-3 rounded-xl flex items-center justify-between gap-3 text-left hover:bg-slate-900 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-3xl">{seed.emoji}</span>
                        <div>
                          <h4 className="text-xs font-bold text-white leading-snug">{seed.name}</h4>
                          <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded ${
                            seed.rarity === "mythical"
                              ? "bg-purple-950/60 text-purple-400 border border-purple-900/40"
                              : seed.rarity === "legendary"
                              ? "bg-amber-950/60 text-amber-400 border border-amber-900/40"
                              : seed.rarity === "rare"
                              ? "bg-blue-950/60 text-blue-400 border border-blue-900/40"
                              : "bg-slate-800 text-slate-400"
                          }`}>
                            {seed.rarity}
                          </span>
                        </div>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-lg border ${
                        count > 0 
                          ? "bg-emerald-950/40 text-emerald-400 border-emerald-500/30" 
                          : "bg-slate-950/60 text-slate-500 border-slate-800"
                      }`}>
                        {count > 0 ? `x${count} Own` : "Out of Stock (x0)"}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex justify-between gap-2 border-t border-slate-800 pt-3">
                <button
                  onClick={() => {
                    playTickSound();
                    // Clear the hotbar slot
                    setHotbar(prev => {
                      const updated = [...prev];
                      updated[isEquipSelectionOpen] = null;
                      return updated;
                    });
                    setIsEquipSelectionOpen(null);
                    triggerNotification(`🗑️ Slot ${isEquipSelectionOpen + 1} cleared.`);
                  }}
                  className="bg-rose-950/40 hover:bg-rose-900/40 border border-rose-900/40 text-rose-400 font-bold px-3 py-2 rounded-xl text-xs uppercase cursor-pointer"
                >
                  Clear Slot
                </button>

                <button
                  onClick={() => setIsEquipSelectionOpen(null)}
                  className="bg-slate-800 hover:bg-slate-750 text-white font-bold px-4 py-2 rounded-xl text-xs uppercase cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: GACHA SHOP & SPIN WHEEL MODAL */}
      <AnimatePresence>
        {isShopOpen && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="bg-slate-900 border-2 border-yellow-500/30 w-full max-w-lg rounded-3xl p-6 shadow-2xl relative font-mono text-slate-200"
            >
              {/* Wallet indicator */}
              <div className="absolute top-6 right-6 bg-slate-950/80 border border-slate-800 px-3 py-1.5 rounded-xl flex items-center gap-2 text-yellow-400 text-xs">
                <Coins size={12} className="animate-spin-slow" />
                <span className="font-bold">{coins} Coins</span>
              </div>

              <h3 className="text-sm font-black tracking-widest text-white border-b border-slate-800 pb-3 flex items-center gap-2">
                🛍️ DOJO GACHA SHOP
              </h3>

              {/* Sub-tabs inside shop */}
              <div className="flex border-b border-slate-850 mt-4 text-xs font-black">
                <button
                  onClick={() => { playTickSound(); setActiveShopTab("gacha"); }}
                  className={`flex-1 pb-3 text-center transition-all cursor-pointer ${
                    activeShopTab === "gacha" ? "text-yellow-400 border-b-2 border-yellow-400" : "text-slate-500 hover:text-slate-300"
                  }`}
                >
                  🎰 SPIN GACHA WHEEL
                </button>
                <button
                  onClick={() => { playTickSound(); setActiveShopTab("sell"); }}
                  className={`flex-1 pb-3 text-center transition-all cursor-pointer ${
                    activeShopTab === "sell" ? "text-emerald-400 border-b-2 border-emerald-400" : "text-slate-500 hover:text-slate-300"
                  }`}
                >
                  💰 SELL HARVESTED CROPS
                </button>
              </div>

              {/* TAB 1: GACHA SPIN WHEEL */}
              {activeShopTab === "gacha" && (
                <div className="mt-4 flex flex-col items-center">
                  
                  {/* The visual Gacha Wheel illustration */}
                  <div className="relative w-44 h-44 rounded-full border-4 border-yellow-500/80 flex items-center justify-center overflow-hidden my-4 bg-slate-950 shadow-[0_0_35px_rgba(234,179,8,0.2)]">
                    
                    {/* Radial light stripes representing wheel slices */}
                    <div className="absolute inset-0 border-r-2 border-yellow-500/30 transform rotate-45 pointer-events-none" />
                    <div className="absolute inset-0 border-r-2 border-yellow-500/30 transform -rotate-45 pointer-events-none" />
                    <div className="absolute inset-0 border-b-2 border-yellow-500/30 pointer-events-none" />
                    
                    {/* Spinning visual wrapper */}
                    <motion.div
                      animate={isGachaSpinning ? { rotate: 1080 } : { rotate: 0 }}
                      transition={{ duration: 1.5, ease: "easeInOut" }}
                      className="absolute inset-0 flex items-center justify-center pointer-events-none"
                    >
                      <span className="absolute top-3 text-lg">🌱</span>
                      <span className="absolute bottom-3 text-lg">🌳</span>
                      <span className="absolute right-3 text-lg">🔮</span>
                      <span className="absolute left-3 text-lg">🌟</span>
                      <span className="absolute text-xl font-bold text-yellow-500 opacity-20">DOJO</span>
                    </motion.div>

                    {/* Center spinner peg */}
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-yellow-600 to-amber-500 text-slate-950 text-xs font-black flex items-center justify-center shadow-lg border-2 border-slate-950 z-10">
                      SPIN
                    </div>
                  </div>

                  {/* Seed rarity probabilities HUD */}
                  <div className="w-full bg-slate-950/60 border border-slate-850 p-3 rounded-xl flex flex-col gap-1 text-[10px] leading-relaxed text-slate-400 font-medium">
                    <span className="text-yellow-400 font-bold uppercase tracking-wider block mb-1">🎯 OFFICAL WIN RATES:</span>
                    <div className="grid grid-cols-2 gap-2 text-[9px]">
                      <div className="flex justify-between border-b border-slate-900 pb-1">
                        <span className="text-slate-300">🟢 COMMON TIER</span>
                        <strong className="text-emerald-400">100%</strong>
                      </div>
                      <div className="flex justify-between border-b border-slate-900 pb-1">
                        <span className="text-slate-300">🔵 RARE TIER</span>
                        <strong className="text-blue-400">80%</strong>
                      </div>
                      <div className="flex justify-between border-b border-slate-900 pb-1">
                        <span className="text-slate-300">🟡 LEGENDARY TIER</span>
                        <strong className="text-amber-400">20%</strong>
                      </div>
                      <div className="flex justify-between border-b border-slate-900 pb-1">
                        <span className="text-slate-300">🟣 MYTHICAL TIER</span>
                        <strong className="text-purple-400">10%</strong>
                      </div>
                    </div>
                    <span className="text-[9px] text-slate-500 mt-1 italic text-center block">
                      * Spin rolls each tier independently. Failures guarantee a common seed.
                    </span>
                  </div>

                  {/* Trigger buttons */}
                  <div className="mt-5 w-full flex flex-col gap-3">
                    <button
                      onClick={handleSpinGacha}
                      disabled={isGachaSpinning}
                      className="w-full bg-gradient-to-r from-yellow-600 via-amber-500 to-yellow-400 hover:from-yellow-500 hover:to-amber-400 text-slate-950 font-black py-3 rounded-2xl text-xs uppercase tracking-widest shadow-xl transition-all cursor-pointer disabled:opacity-50 border border-yellow-400/20"
                    >
                      {isGachaSpinning ? "🎰 SPINNING WHEEL..." : "SPIN GACHA (Costs 25 Coins) 🪙"}
                    </button>
                  </div>

                  {/* Gacha reveal results box */}
                  <AnimatePresence>
                    {gachaResult && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="mt-4 w-full bg-slate-950 border border-yellow-500/40 p-4 rounded-xl flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-4xl animate-bounce">{gachaResult.emoji}</span>
                          <div>
                            <span className="text-[9px] font-black uppercase text-slate-400 block">YOU WON SEED:</span>
                            <h4 className="text-sm font-bold text-white leading-none">{gachaResult.name}</h4>
                            <span className={`text-[8px] font-black uppercase mt-1 inline-block px-1.5 py-0.5 rounded ${
                              gachaResult.rarity === "mythical"
                                ? "bg-purple-950 text-purple-400 border border-purple-900/40"
                                : gachaResult.rarity === "legendary"
                                ? "bg-amber-950 text-amber-400 border border-amber-900/40"
                                : gachaResult.rarity === "rare"
                                ? "bg-blue-950 text-blue-400 border border-blue-900/40"
                                : "bg-slate-800 text-slate-400"
                            }`}>
                              {gachaResult.rarity}
                            </span>
                          </div>
                        </div>

                        <div className="text-right font-mono text-[10px]">
                          <span className="text-slate-500 block">HARVEST VALUE:</span>
                          <strong className="text-emerald-400">{gachaResult.sellPrice} Coins</strong>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                </div>
              )}

              {/* TAB 2: SELL HARVESTED CROPS */}
              {activeShopTab === "sell" && (
                <div className="mt-4 flex flex-col gap-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-bold">Your Harvested Inventory Stock</span>
                    <button
                      onClick={handleSellAllHarvests}
                      className="bg-emerald-950/40 hover:bg-emerald-900/40 border border-emerald-900/60 text-emerald-400 px-3 py-1 rounded-xl text-[10px] font-black uppercase cursor-pointer"
                    >
                      🪙 Sell All Harvests Bulk
                    </button>
                  </div>

                  <div className="flex flex-col gap-2 max-h-[280px] overflow-y-auto pr-1">
                    {Object.entries(inventoryHarvests).filter(([_, qty]) => (qty as number) > 0).length === 0 ? (
                      <div className="py-12 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
                        <span>🥬 You have no harvested mature trees to sell right now.</span>
                        <span className="text-[9px] text-slate-600">Plant seeds on grass, let them hit Stage 3, and collect them!</span>
                      </div>
                    ) : (
                      Object.entries(inventoryHarvests)
                        .filter(([_, qty]) => (qty as number) > 0)
                        .map(([seedId, qty]) => {
                          const count = qty as number;
                          const seed = getSeedById(seedId);
                          if (!seed) return null;

                          return (
                            <div
                              key={seedId}
                              className="bg-slate-950/80 border border-slate-850 p-3 rounded-xl flex items-center justify-between gap-3 font-mono text-xs"
                            >
                              <div className="flex items-center gap-3">
                                <span className="text-3xl">{seed.treeEmoji}</span>
                                <div>
                                  <h4 className="text-xs font-bold text-white">{seed.name} (Fruit)</h4>
                                  <span className="text-[9px] text-emerald-400 font-medium">Value: {seed.sellPrice} Coins each</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <span className="font-bold text-white text-xs">
                                  Qty: x{count}
                                </span>
                                <button
                                  onClick={() => handleSellHarvest(seedId, count)}
                                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-3 py-1.5 rounded-lg text-[10px] uppercase cursor-pointer"
                                >
                                  Sell for {seed.sellPrice * count} 🪙
                                </button>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                  
                  {/* Quick helper starter buy options */}
                  <div className="border-t border-slate-850 pt-3 mt-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1.5">Direct Seeds Purchase (Starter Aids):</span>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: "s-carrot", label: "🥕 Carrot Seed", price: 12 },
                        { id: "s-tomato", label: "🍅 Tomato Seed", price: 15 }
                      ].map((item) => {
                        const seed = getSeedById(item.id);
                        if (!seed) return null;
                        return (
                          <button
                            key={item.id}
                            onClick={() => handleBuySeedDirect(seed)}
                            className="bg-slate-950 border border-slate-850 hover:border-slate-800 p-2 rounded-xl flex justify-between items-center text-[10px] font-bold text-slate-300 cursor-pointer"
                          >
                            <span>Buy {item.label}</span>
                            <span className="text-yellow-400 font-mono">{item.price} 🪙</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                </div>
              )}

              <div className="mt-6 flex justify-end border-t border-slate-800 pt-3">
                <button
                  onClick={() => { playTickSound(); setIsShopOpen(false); }}
                  className="bg-slate-800 hover:bg-slate-750 text-white font-bold px-4 py-2 rounded-xl text-xs uppercase cursor-pointer"
                >
                  Close Shop
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: ADD ALARM SCHEDULER */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="bg-slate-900 border-2 border-emerald-500/30 w-full max-w-md rounded-2xl p-6 shadow-2xl relative font-mono text-slate-200"
            >
              <h3 className="text-sm font-black tracking-widest text-white border-b border-slate-800 pb-3 flex items-center gap-2 uppercase">
                ⏰ ADD NEW ROUTINE
              </h3>

              <form onSubmit={handleAddAlarm} className="mt-4 flex flex-col gap-4 text-xs">
                
                {/* Time picker */}
                <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-850 flex items-center justify-center gap-3">
                  <div className="flex flex-col items-center">
                    <span className="text-[9px] text-slate-500 font-bold mb-1 uppercase">Hour</span>
                    <select
                      value={newHour}
                      onChange={(e) => setNewHour(e.target.value)}
                      className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-base font-bold text-white text-center focus:outline-none focus:border-emerald-500"
                    >
                      {Array.from({ length: is24Hour ? 24 : 12 }, (_, i) => {
                        const h = is24Hour ? i : i + 1;
                        return String(h).padStart(2, "0");
                      }).map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  <span className="text-lg font-bold text-slate-500 self-end mb-1">:</span>

                  <div className="flex flex-col items-center">
                    <span className="text-[9px] text-slate-500 font-bold mb-1 uppercase">Min</span>
                    <select
                      value={newMinute}
                      onChange={(e) => setNewMinute(e.target.value)}
                      className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-base font-bold text-white text-center focus:outline-none focus:border-emerald-500"
                    >
                      {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0")).map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>

                  {!is24Hour && (
                    <div className="flex flex-col items-center ml-2">
                      <span className="text-[9px] text-slate-500 font-bold mb-1 uppercase">Period</span>
                      <div className="flex border border-slate-800 rounded-lg overflow-hidden font-bold">
                        <button
                          type="button"
                          onClick={() => { playTickSound(); setNewPeriod("AM"); }}
                          className={`px-2 py-1.5 text-xs cursor-pointer ${
                            newPeriod === "AM" ? "bg-emerald-500 text-slate-950" : "bg-slate-900 text-slate-400"
                          }`}
                        >
                          AM
                        </button>
                        <button
                          type="button"
                          onClick={() => { playTickSound(); setNewPeriod("PM"); }}
                          className={`px-2 py-1.5 text-xs cursor-pointer ${
                            newPeriod === "PM" ? "bg-emerald-500 text-slate-950" : "bg-slate-900 text-slate-400"
                          }`}
                        >
                          PM
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-bold uppercase">Routine Label</label>
                  <input
                    type="text"
                    placeholder="e.g. Bedside Gym Session! 🥋"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500 w-full font-bold"
                  />
                </div>

                {/* Repeat select days */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-bold uppercase">Repeat Days</label>
                  <div className="flex justify-between gap-1">
                    {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((dayName, index) => {
                      const isSelected = newRepeat.includes(index);
                      return (
                        <button
                          key={index}
                          type="button"
                          onClick={() => toggleRepeatDay(index)}
                          className={`flex-1 h-8 rounded-lg text-[10px] font-black border transition-all cursor-pointer ${
                            isSelected
                              ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                              : "bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300"
                          }`}
                        >
                          {dayName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-bold uppercase">Synthesized Sound Style</label>
                  <select
                    value={newSound}
                    onChange={(e) => { playTickSound(); setNewSound(e.target.value); }}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500 w-full font-bold"
                  >
                    <option value="digital">📟 Digital Beep Loop</option>
                    <option value="retro">👾 Retro Arcade Synth</option>
                    <option value="zen">🔔 Warm Buddhist Temple Bell</option>
                    <option value="melodic">🎼 Harmonious Chord Ring</option>
                    <option value="heavy">🚨 Intense Siren alarm</option>
                  </select>
                </div>

                <div className="flex items-center justify-between border-t border-slate-850 pt-3">
                  <div>
                    <span className="font-bold text-white block">Device Vibration</span>
                    <span className="text-[10px] text-slate-500 leading-none">Rhythm buzzes with sound loop</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { playTickSound(); setNewVibrate(!newVibrate); }}
                    className={`w-11 h-6 rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                      newVibrate ? "bg-emerald-500" : "bg-slate-800"
                    }`}
                  >
                    <div
                      className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        newVibrate ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-4 flex gap-2 justify-end border-t border-slate-800 pt-3">
                  <button
                    type="button"
                    onClick={() => { playTickSound(); setIsAddModalOpen(false); }}
                    className="bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-slate-950 font-black px-5 py-2 rounded-xl shadow-md cursor-pointer"
                  >
                    Schedule Routine
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FULLSCREEN RINGING OVERLAY TRIGGERED BY ACTIVE ALARM */}
      <AnimatePresence>
        {ringingAlarm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950 z-50 flex flex-col items-center justify-center p-6 select-none font-mono text-center overflow-hidden"
          >
            {/* Pulsing visual halo */}
            <div className="absolute inset-0 bg-radial-gradient from-rose-600/35 to-slate-950 animate-pulse pointer-events-none" />

            <motion.div
              initial={{ scale: 0.9, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 10 }}
              className="relative z-10 flex flex-col items-center max-w-md w-full"
            >
              <div className="p-5 bg-rose-500 text-white rounded-full shadow-[0_0_80px_rgba(244,63,94,0.65)] mb-8 animate-bounce">
                <Bell size={64} className="animate-wiggle" />
              </div>

              <span className="text-[10px] tracking-[0.4em] text-rose-400 font-bold uppercase mb-2">
                {ringingAlarm.id.startsWith("demo-") ? "DEMO OVERLAY STATE" : "ACTIVE ALARM TRIGGERED"}
              </span>

              <h1 className="text-4xl md:text-5xl font-black text-white leading-none">
                {ringingAlarm.time}
              </h1>

              <p className="text-xl font-bold text-amber-300 mt-4 px-4 py-2 bg-slate-900/90 border border-amber-500/25 rounded-2xl shadow-lg leading-tight uppercase animate-pulse">
                {ringingAlarm.label}
              </p>

              <div className="mt-8 bg-emerald-950/40 border border-emerald-500/20 rounded-2xl p-3.5 text-xs text-emerald-400 flex items-center gap-2 max-w-xs leading-relaxed animate-pulse">
                <Sprout size={16} className="text-emerald-300 flex-shrink-0 animate-bounce" />
                <span>Dismissing or Snoozing now will grow 5 random crops on your Grassland! 🌱</span>
              </div>

              <div className="mt-10 w-full flex flex-col gap-3">
                {/* Snooze button (Snooze triggers growth too!) */}
                <button
                  onClick={handleSnoozeAlarm}
                  className="w-full bg-amber-500 hover:bg-amber-400 text-amber-950 font-black py-4 rounded-2xl text-sm uppercase tracking-widest shadow-xl transition-all cursor-pointer border border-amber-400/20"
                >
                  😴 Snooze (5 Mins)
                </button>

                {/* Dismiss button */}
                <button
                  onClick={handleDismissAlarm}
                  className="w-full bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-black py-4 rounded-2xl text-sm uppercase tracking-widest shadow-xl transition-all cursor-pointer border border-rose-500/20"
                >
                  🛑 DISMISS ALARM
                </button>
              </div>

              <p className="text-[10px] text-slate-500 uppercase mt-8 tracking-widest">
                Dojo Security Core • Local Synthesizer Active
              </p>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>



    </div>
  );
}

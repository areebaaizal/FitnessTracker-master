import { useState, useEffect } from "react";
import axios from "axios";
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from "recharts";
import {
  Target, TrendingDown, TrendingUp, Calendar,
  Clock, CheckCircle, Edit3, Flame, Utensils,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";

const API      = "http://localhost:5003/api/goals";
const NUTR_API = "http://localhost:5003/api/nutrition/today";

// 1 kg fat ≈ 7700 kcal; average maintenance ≈ 2000 kcal/day
const MAINTENANCE_CALS = 2000;
const CALS_PER_KG      = 7700;

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function daysLeft(deadline) {
  const diff = new Date(deadline) - new Date();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function progressPercent(type, start, current, target) {
  const totalDelta = Math.abs(target - start);
  if (totalDelta === 0) return 100;
  const done = type === "lose" ? start - current : current - start;
  return Math.min(100, Math.max(0, Math.round((done / totalDelta) * 100)));
}

function formatHistoryDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ── Nutrition Impact Card ────────────────────────────────────
function NutritionImpact({ goal, darkMode }) {
  const [cals,    setCals]    = useState(null);
  const [loading, setLoading] = useState(true);

  const card    = darkMode ? "bg-white/5 border border-white/10" : "bg-white border border-gray-200";
  const heading = darkMode ? "text-white" : "text-gray-900";
  const subtext = darkMode ? "text-white/40" : "text-gray-400";

  useEffect(() => {
    async function fetchNutrition() {
      setLoading(true);
      try {
        const { data } = await axios.get(NUTR_API, authHeader());
        setCals(data.summary?.totalCalories ?? 0);
      } catch {
        setCals(null);
      } finally {
        setLoading(false);
      }
    }
    fetchNutrition();
  }, []);

  if (loading) return (
    <div className={`${card} rounded-2xl p-6`}>
      <p className={`${subtext} text-xs uppercase tracking-widest animate-pulse`}>Loading nutrition data…</p>
    </div>
  );

  if (cals === null) return (
    <div className={`${card} rounded-2xl p-6`}>
      <p className={`${subtext} text-sm`}>Could not load nutrition data. Make sure you have logged meals today.</p>
    </div>
  );

  // calorie deficit (negative) or surplus (positive)
  const balance      = cals - MAINTENANCE_CALS;
  // kg change today based on calories
  const kgChange     = +(balance / CALS_PER_KG).toFixed(3);
  // is this helping the goal?
  const helping =
    (goal.type === "lose" && balance <= 0) ||
    (goal.type === "gain" && balance >= 0);

  const absKg        = Math.abs(kgChange).toFixed(3);
  const direction    = kgChange < 0 ? "lose" : kgChange > 0 ? "gain" : "maintain";
  const calLabel     = balance === 0 ? "At maintenance" : balance < 0 ? `${Math.abs(balance)} kcal deficit` : `${balance} kcal surplus`;

  // Projected days to reach goal at today's calorie rate
  const weightRemaining = Math.abs(goal.currentWeight - goal.targetWeight);
  const kgPerDay        = Math.abs(kgChange);
  const projectedDays   = kgPerDay > 0 ? Math.ceil(weightRemaining / kgPerDay) : null;

  return (
    <div className={`${card} rounded-2xl p-6 space-y-5`}>
      {/* Header */}
      <div className="flex items-center gap-3">
        <Utensils className="text-green-400" size={18} />
        <h2 className={`${heading} font-black uppercase text-sm tracking-widest`}>
          Nutrition Impact on Goal
        </h2>
      </div>

      {/* Calories eaten today */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Flame size={16} className="text-yellow-400" />
          <span className={`${subtext} text-sm`}>Calories today</span>
        </div>
        <span className={`${heading} font-black text-lg`}>
          {Math.round(cals)} <span className={`${subtext} text-xs font-normal`}>kcal</span>
        </span>
      </div>

      {/* Calorie balance */}
      <div className={`rounded-xl p-4 border ${
        helping
          ? "bg-green-400/10 border-green-400/20"
          : "bg-red-400/10 border-red-400/20"
      }`}>
        <div className="flex items-center justify-between mb-1">
          <span className={`text-xs uppercase tracking-widest font-bold ${helping ? "text-green-400" : "text-red-400"}`}>
            {helping ? "✓ On track" : "✗ Not aligned with goal"}
          </span>
          <span className={`text-xs font-bold ${helping ? "text-green-400" : "text-red-400"}`}>
            {calLabel}
          </span>
        </div>
        <p className={`text-xs ${darkMode ? "text-white/50" : "text-gray-500"} mt-1`}>
          {goal.type === "lose"
            ? "To lose weight, eat less than 2000 kcal/day (maintenance)."
            : "To gain weight, eat more than 2000 kcal/day (maintenance)."}
        </p>
      </div>

      {/* Weight impact */}
      <div className="grid grid-cols-2 gap-4">
        <div className={`${darkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200"} border rounded-xl p-4 text-center`}>
          <p className={`${subtext} text-xs uppercase tracking-widest mb-1`}>Est. weight change today</p>
          <p className={`font-black text-xl ${
            direction === "lose" ? "text-blue-400"
            : direction === "gain" ? "text-orange-400"
            : "text-green-400"
          }`}>
            {direction === "lose" ? "−" : direction === "gain" ? "+" : "±"}{absKg}
            <span className={`${subtext} text-xs font-normal`}> kg</span>
          </p>
        </div>

        <div className={`${darkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200"} border rounded-xl p-4 text-center`}>
          <p className={`${subtext} text-xs uppercase tracking-widest mb-1`}>Projected days to goal</p>
          <p className={`font-black text-xl ${helping ? "text-green-400" : "text-red-400"}`}>
            {projectedDays ? projectedDays : "∞"}
            <span className={`${subtext} text-xs font-normal`}> days</span>
          </p>
        </div>
      </div>

      <p className={`${subtext} text-xs`}>
        * Based on 2000 kcal/day maintenance average. Actual results vary by age, height, and activity level.
      </p>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────
export default function GoalsPage() {
  const { darkMode } = useTheme();

  const [goal,         setGoal]         = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState("");
  const [success,      setSuccess]      = useState("");
  const [form,         setForm]         = useState({ type: "lose", currentWeight: "", targetWeight: "", deadline: "" });
  const [updateWeight, setUpdateWeight] = useState("");
  const [showForm,     setShowForm]     = useState(false);

  useEffect(() => { fetchGoal(); }, []);

  async function fetchGoal() {
    setLoading(true);
    try {
      const { data } = await axios.get(API, authHeader());
      if (data.goal) { setGoal(data.goal); setShowForm(false); }
      else             { setShowForm(true); }
    } catch { setShowForm(true); }
    finally  { setLoading(false); }
  }

  async function handleSetGoal() {
    setError(""); setSuccess("");
    try {
      const { data } = await axios.post(API, {
        type:          form.type,
        currentWeight: parseFloat(form.currentWeight),
        targetWeight:  parseFloat(form.targetWeight),
        deadline:      form.deadline,
      }, authHeader());
      setGoal(data.goal);
      setSuccess("Goal set successfully!");
      setShowForm(false);
    } catch (err) { setError(err.response?.data?.message || "Something went wrong."); }
  }

  async function handleUpdateWeight() {
    setError(""); setSuccess("");
    try {
      const { data } = await axios.patch(API, {
        currentWeight: parseFloat(updateWeight),
      }, authHeader());
      setGoal(data.goal);
      setSuccess("Weight updated!");
      setUpdateWeight("");
    } catch (err) { setError(err.response?.data?.message || "Failed to update."); }
  }

  const progress   = goal ? progressPercent(goal.type, goal.startWeight, goal.currentWeight, goal.targetWeight) : 0;
  const days       = goal ? daysLeft(goal.deadline) : 0;
  const weightLeft = goal ? Math.abs(goal.currentWeight - goal.targetWeight).toFixed(1) : 0;
  const chartData  = goal?.weightHistory?.map(e => ({ date: formatHistoryDate(e.date), weight: e.weight })) || [];

  // theme classes
  const bg         = darkMode ? "bg-black"                    : "bg-gray-50";
  const card       = darkMode ? "bg-white/5 border border-white/10" : "bg-white border border-gray-200";
  const heading    = darkMode ? "text-white"                  : "text-gray-900";
  const subtext    = darkMode ? "text-white/40"               : "text-gray-400";
  const inputClass = darkMode
    ? "bg-white/5 border border-white/10 text-white placeholder:text-white/20 focus:border-green-400/50"
    : "bg-gray-50 border border-gray-200 text-gray-900 placeholder:text-gray-300 focus:border-green-400";
  const mutedText  = darkMode ? "text-white/60" : "text-gray-600";

  if (loading) return (
    <div className={`min-h-screen ${bg} flex items-center justify-center`}>
      <p className={`${subtext} text-sm uppercase tracking-widest animate-pulse`}>Loading…</p>
    </div>
  );

  return (
    <div className={`min-h-screen ${bg} p-4 md:p-8`}>
      <div className="max-w-3xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className={`${heading} font-black uppercase text-2xl md:text-3xl tracking-tight`}>Weight Goal</h1>
            <p className={`${subtext} text-sm mt-1`}>Track your progress, hit your target.</p>
          </div>
          {goal && !showForm && (
            <button onClick={() => setShowForm(true)}
              className="flex items-center gap-2 text-sm text-green-400 border border-green-400/30 px-4 py-2 rounded-xl hover:bg-green-400/10 transition">
              <Edit3 size={14} /> Edit Goal
            </button>
          )}
        </div>

        {/* Banners */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl">{error}</div>
        )}
        {success && (
          <div className="bg-green-400/10 border border-green-400/30 text-green-400 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
            <CheckCircle size={14} /> {success}
          </div>
        )}

        {/* Set / Edit Form */}
        {showForm && (
          <div className={`${card} rounded-2xl p-6 space-y-5`}>
            <h2 className={`${heading} font-black uppercase text-sm tracking-widest`}>
              {goal ? "Update Goal" : "Set Your Goal"}
            </h2>

            <div className="flex gap-3">
              {["lose", "gain"].map(t => (
                <button key={t} onClick={() => setForm(f => ({ ...f, type: t }))}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-bold uppercase tracking-wider transition ${
                    form.type === t
                      ? "bg-green-400 text-black border-green-400"
                      : darkMode ? "bg-white/5 text-white/50 border-white/10 hover:border-white/30"
                                 : "bg-gray-50 text-gray-400 border-gray-200 hover:border-gray-300"
                  }`}>
                  {t === "lose" ? <TrendingDown size={16} /> : <TrendingUp size={16} />} {t} weight
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[["Current Weight (kg)", "currentWeight", "e.g. 85"], ["Target Weight (kg)", "targetWeight", "e.g. 75"]].map(([label, key, ph]) => (
                <div key={key}>
                  <label className={`${subtext} text-xs uppercase tracking-widest block mb-2`}>{label}</label>
                  <input type="number" value={form[key]} placeholder={ph}
                    onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    className={`w-full ${inputClass} rounded-xl px-4 py-3 text-sm focus:outline-none`} />
                </div>
              ))}
            </div>

            <div>
              <label className={`${subtext} text-xs uppercase tracking-widest block mb-2`}>Deadline</label>
              <input type="date" value={form.deadline} min={new Date().toISOString().split("T")[0]}
                onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
                className={`w-full ${inputClass} rounded-xl px-4 py-3 text-sm focus:outline-none`} />
            </div>

            <div className="flex gap-3 pt-1">
              <button onClick={handleSetGoal}
                className="flex-1 bg-green-400 text-black font-black uppercase text-sm py-3 rounded-xl hover:bg-green-300 transition tracking-wider">
                {goal ? "Save Changes" : "Set Goal"}
              </button>
              {goal && (
                <button onClick={() => setShowForm(false)}
                  className={`px-5 ${subtext} text-sm border ${darkMode ? "border-white/10 hover:border-white/30" : "border-gray-200 hover:border-gray-300"} rounded-xl transition`}>
                  Cancel
                </button>
              )}
            </div>
          </div>
        )}

        {/* Dashboard */}
        {goal && !showForm && (
          <>
            {/* Stat cards */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { icon: goal.type === "lose" ? <TrendingDown className="text-green-400" size={20}/> : <TrendingUp className="text-green-400" size={20}/>, value: goal.currentWeight, unit: "kg", label: "Current" },
                { icon: <Target className="text-green-400" size={20}/>,  value: goal.targetWeight, unit: "kg", label: "Target"  },
                { icon: <Clock  className="text-green-400" size={20}/>,  value: days,              unit: "",   label: "Days Left"},
              ].map(({ icon, value, unit, label }) => (
                <div key={label} className={`${card} rounded-2xl p-4 text-center`}>
                  <div className="flex justify-center mb-2">{icon}</div>
                  <p className={`${heading} font-black text-xl`}>
                    {value}{unit && <span className={`${subtext} text-sm font-normal`}> {unit}</span>}
                  </p>
                  <p className={`${subtext} text-xs uppercase tracking-widest mt-1`}>{label}</p>
                </div>
              ))}
            </div>

            {/* Progress bar */}
            <div className={`${card} rounded-2xl p-6 space-y-4`}>
              <div className="flex items-center justify-between">
                <h2 className={`${heading} font-black uppercase text-sm tracking-widest`}>Progress</h2>
                <span className="text-green-400 font-black text-lg">{progress}%</span>
              </div>
              <div className={`relative w-full h-3 ${darkMode ? "bg-white/5" : "bg-gray-100"} rounded-full overflow-hidden`}>
                <div className="absolute left-0 top-0 h-full bg-green-400 rounded-full transition-all duration-700"
                  style={{ width: `${progress}%` }} />
              </div>
              <div className={`flex justify-between text-xs ${subtext}`}>
                <span>Start: {goal.startWeight} kg</span>
                <span className="text-green-400/70">{weightLeft} kg to go</span>
                <span>Goal: {goal.targetWeight} kg</span>
              </div>
            </div>

            {/* ── Nutrition Impact (new section) ── */}
            <NutritionImpact goal={goal} darkMode={darkMode} />

            {/* Weight history chart */}
            {chartData.length > 1 && (
              <div className={`${card} rounded-2xl p-6`}>
                <h2 className={`${heading} font-black uppercase text-sm tracking-widest mb-4`}>Weight History</h2>
                <ResponsiveContainer width="100%" height={180}>
                  <LineChart data={chartData}>
                    <XAxis dataKey="date" tick={{ fill: darkMode ? "rgba(255,255,255,0.3)" : "#9ca3af", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={["auto","auto"]} tick={{ fill: darkMode ? "rgba(255,255,255,0.3)" : "#9ca3af", fontSize: 11 }} axisLine={false} tickLine={false} width={35} />
                    <Tooltip
                      contentStyle={{ background: darkMode ? "#111" : "#fff", border: darkMode ? "1px solid rgba(255,255,255,0.1)" : "1px solid #e5e7eb", borderRadius: "12px", color: darkMode ? "#fff" : "#111", fontSize: "12px" }}
                      formatter={v => [`${v} kg`, "Weight"]}
                    />
                    <ReferenceLine y={goal.targetWeight} stroke="#4ade80" strokeDasharray="4 4" strokeOpacity={0.5} />
                    <Line type="monotone" dataKey="weight" stroke="#4ade80" strokeWidth={2} dot={{ fill: "#4ade80", r: 3 }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
                <p className={`${subtext} text-xs mt-2`}>Dashed line = target weight</p>
              </div>
            )}

            {/* Deadline */}
            <div className={`${card} rounded-2xl p-6`}>
              <div className="flex items-center gap-3 mb-3">
                <Calendar className="text-green-400" size={18} />
                <h2 className={`${heading} font-black uppercase text-sm tracking-widest`}>Deadline</h2>
              </div>
              <p className={`${mutedText} text-sm`}>
                {new Date(goal.deadline).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </p>
              {days === 0
                ? <p className="text-red-400 text-xs mt-2 uppercase tracking-widest font-bold">Deadline reached!</p>
                : <p className="text-green-400 text-xs mt-2 uppercase tracking-widest font-bold">{days} day{days !== 1 ? "s" : ""} remaining</p>
              }
            </div>

            {/* Log weight */}
            <div className={`${card} rounded-2xl p-6`}>
              <h2 className={`${heading} font-black uppercase text-sm tracking-widest mb-4`}>Log Today's Weight</h2>
              <div className="flex gap-3">
                <input type="number" value={updateWeight} placeholder="Enter current weight (kg)"
                  onChange={e => setUpdateWeight(e.target.value)}
                  className={`flex-1 ${inputClass} rounded-xl px-4 py-3 text-sm focus:outline-none`} />
                <button onClick={handleUpdateWeight} disabled={!updateWeight}
                  className="bg-green-400 text-black font-black uppercase text-sm px-5 py-3 rounded-xl hover:bg-green-300 transition disabled:opacity-30 disabled:cursor-not-allowed">
                  Update
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
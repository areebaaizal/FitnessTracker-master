import Goal from "../models/Goal.js";

// POST /api/goals — set or replace goal
const setGoal = async (req, res) => {
  try {
    const { type, currentWeight, targetWeight, deadline } = req.body;

    if (!type || !currentWeight || !targetWeight || !deadline) {
      return res.status(400).json({ message: "All fields are required." });
    }

    if (!["lose", "gain"].includes(type)) {
      return res.status(400).json({ message: "Type must be 'lose' or 'gain'." });
    }

    if (type === "lose" && targetWeight >= currentWeight) {
      return res.status(400).json({ message: "Target weight must be less than current weight for a lose goal." });
    }

    if (type === "gain" && targetWeight <= currentWeight) {
      return res.status(400).json({ message: "Target weight must be greater than current weight for a gain goal." });
    }

    const goal = await Goal.findOneAndUpdate(
      { user: req.user._id },
      {
        user: req.user._id,
        type,
        currentWeight,
        targetWeight,
        startWeight: currentWeight,
        deadline: new Date(deadline),
        weightHistory: [{ weight: Number(currentWeight), date: new Date() }],
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json({ message: "Goal saved successfully.", goal });
  } catch (err) {
    console.error("setGoal error:", err);
    res.status(500).json({ message: "Server error." });
  }
};

// GET /api/goals — fetch current user's goal
const getGoal = async (req, res) => {
  try {
    const goal = await Goal.findOne({ user: req.user._id });

    if (!goal) {
      return res.status(404).json({ message: "No goal found." });
    }

    res.status(200).json({ goal });
  } catch (err) {
    console.error("getGoal error:", err);
    res.status(500).json({ message: "Server error." });
  }
};

// PATCH /api/goals — update current weight or deadline
const updateGoal = async (req, res) => {
  try {
    const { currentWeight, deadline } = req.body;

    const goal = await Goal.findOne({ user: req.user._id });
    if (!goal) {
      return res.status(404).json({ message: "No goal found. Set a goal first." });
    }

    if (currentWeight !== undefined) {
      if (typeof currentWeight !== "number" || currentWeight <= 0) {
        return res.status(400).json({ message: "currentWeight must be a positive number." });
      }
      goal.currentWeight = currentWeight;

      goal.weightHistory.push({ weight: Number(currentWeight), date: new Date() });
      if (goal.weightHistory.length > 90) {
        goal.weightHistory = goal.weightHistory.slice(-90);
      }
    }

    if (deadline !== undefined) {
      const newDeadline = new Date(deadline);
      if (isNaN(newDeadline.getTime())) {
        return res.status(400).json({ message: "Invalid deadline date." });
      }
      goal.deadline = newDeadline;
    }

    await goal.save();

    res.status(200).json({ message: "Goal updated.", goal });
  } catch (err) {
    console.error("updateGoal error:", err);
    res.status(500).json({ message: "Server error." });
  }
};

export { setGoal, getGoal, updateGoal };

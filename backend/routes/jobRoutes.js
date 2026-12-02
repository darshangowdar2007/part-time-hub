
const express = require("express");
const router = express.Router();

const Job = require("../models/Job");
const protect = require("../middleware/authMiddleware");

// Get all open jobs
router.get("/", async (req, res) => {
  try {
    const jobs = await Job.find({ status: "Open" })
      .populate("employer", "name")
      .sort({ createdAt: -1 });

    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get jobs posted by the logged-in employer
router.get("/mine", protect, async (req, res) => {
  try {
    if (req.user.role !== "employer") {
      return res.status(403).json({
        message: "Only employers can view their jobs."
      });
    }

    const jobs = await Job.find({
      employer: req.user.userId
    }).sort({ createdAt: -1 });

res.json({
  jobs: jobs
});
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create a new job
router.post("/", protect, async (req, res) => {
  try {
    if (req.user.role !== "employer") {
      return res.status(403).json({
        message: "Only employers can post jobs."
      });
    }

    const {
      title,
      company,
      description,
      category,
      location,
      jobType,
      salary
    } = req.body;

    if (!title || !company || !description || !category || !location) {
      return res.status(400).json({
        message: "Please fill in all required fields."
      });
    }

    const job = await Job.create({
      title,
      company,
      description,
      category,
      location,
      jobType,
      salary,
      employer: req.user.userId
    });

    res.status(201).json({
      message: "Job published successfully!",
      job
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete a job posted by the logged-in employer
router.delete("/:id", protect, async (req, res) => {
  try {
    if (req.user.role !== "employer") {
      return res.status(403).json({
        message: "Only employers can delete jobs."
      });
    }

    const job = await Job.findOne({
      _id: req.params.id,
      employer: req.user.userId
    });

    if (!job) {
      return res.status(404).json({
        message: "Job not found or you are not authorized to delete it."
      });
    }

    await Job.findByIdAndDelete(req.params.id);

    res.status(200).json({
      message: "Job deleted successfully!"
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});


module.exports = router;

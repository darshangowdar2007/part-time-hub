
const express = require("express");
const router = express.Router();

const Job = require("../models/job");
const Application = require("../models/Application");
const protect = require("../middleware/authMiddleware");

const ALLOWED_JOB_TYPES = ["Part-time", "Internship", "Remote", "Temporary"];
const ALLOWED_JOB_STATUSES = ["Open", "Closed"];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Get all open jobs (with optional query filters)
router.get("/", async (req, res) => {
  try {
    const { search, category, jobType, location } = req.query;
    const filter = { status: "Open" };

    if (category && category !== "All Categories" && category !== "All Jobs") {
      filter.category = String(category);
    }

    if (jobType && jobType !== "All Types") {
      filter.jobType = String(jobType);
    }

    if (location && String(location).trim()) {
      filter.location = {
        $regex: escapeRegex(String(location).trim()),
        $options: "i",
      };
    }

    if (search && String(search).trim()) {
      const regex = {
        $regex: escapeRegex(String(search).trim()),
        $options: "i",
      };
      filter.$or = [
        { title: regex },
        { company: regex },
        { description: regex },
        { category: regex },
        { location: regex },
      ];
    }

    const jobs = await Job.find(filter)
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
      title: title.trim(),
      company: company.trim(),
      description: description.trim(),
      category,
      location: location.trim(),
      jobType: jobType || "Part-time",
      salary: salary && salary.trim() ? salary.trim() : "Not specified",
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

// Update a job posted by the logged-in employer
router.put("/:id", protect, async (req, res) => {
  try {
    if (req.user.role !== "employer") {
      return res.status(403).json({
        message: "Only employers can update jobs."
      });
    }

    const {
      title,
      company,
      description,
      category,
      location,
      jobType,
      salary,
      status
    } = req.body;

    if (!title || !company || !description || !category || !location) {
      return res.status(400).json({
        message: "Please fill in all required fields."
      });
    }

    if (jobType && !ALLOWED_JOB_TYPES.includes(jobType)) {
      return res.status(400).json({
        message: "Invalid job type selected."
      });
    }

    if (status && !ALLOWED_JOB_STATUSES.includes(status)) {
      return res.status(400).json({
        message: "Status must be Open or Closed."
      });
    }

    const updateFields = {
      title: title.trim(),
      company: company.trim(),
      description: description.trim(),
      category,
      location: location.trim(),
      jobType: jobType || "Part-time",
      salary: salary && salary.trim() ? salary.trim() : "Not specified",
    };

    if (status) {
      updateFields.status = status;
    }

    const job = await Job.findOneAndUpdate(
      {
        _id: req.params.id,
        employer: req.user.userId
      },
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    if (!job) {
      return res.status(404).json({
        message: "Job not found or you are not authorized to update it."
      });
    }

    res.status(200).json({
      message: "Job updated successfully!",
      job
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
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

    await Application.deleteMany({ job: job._id });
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
